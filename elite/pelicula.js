/* Película del implante: 239 cuadros que avanzan con el scroll. Los cuadros se hicieron con código (herramientas/clinica3d/secuencia.py y empaca.py).
   pelicula-taller.js los descomprime por adelantado; aquí solo se dibujan, mezclando los dos más cercanos. Si algo falla, queda una foto con los textos. */
(() => {
  const raiz = document.documentElement, zona = document.querySelector('#proceso'), c = document.querySelector('#peli'), rot = document.querySelector('.rotulos'); if (!zona || !raiz.classList.contains('viva')) return;
  const rinde = () => { raiz.classList.add('quieta'); for (const m of L.values()) m.close(); L.clear(); taller?.terminate(); taller = null; }, L = new Map(); let taller = null;
  if (navigator.connection?.saveData || !window.Worker || !window.createImageBitmap) return rinde();
  const x = c.getContext('2d', { alpha: false }), N = +c.dataset.n, chico = Math.min(innerWidth, innerHeight) < 600; if (chico) c.width = c.height = 720;
  x.fillStyle = '#121110'; x.fillRect(0, 0, c.width, c.height);
  /* Avance del scroll → avance de la película: va más despacio donde hay texto */
  const RITMO = [[0, 0], [.14, .10], [.27, .33], [.44, .44], [.56, .585], [.72, .70], [.86, .92], [1, 1]];
  /* Dónde queda cada pieza en el cuadro cuando están separadas (lo escribe secuencia.py) */
  const PUNTOS = /*P*/[[0.5, 0.1962], [0.5, 0.6264], [0.5069, 0.89]]/*P*/;
  const ritmo = p => { let i = 0; while (i < RITMO.length - 2 && p > RITMO[i + 1][0]) i++; const [a, b] = [RITMO[i], RITMO[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0]))); };
  const tomas = [...zona.querySelectorAll('.toma')]; let t = 0, corre = false, antes = 0, puesto = '', pedido = -1, rumbo = 1, medida = '';
  const mide = () => { const m = innerWidth + 'x' + (Math.abs(innerHeight - (+medida.split('x')[1] || 0)) < 130 ? medida.split('x')[1] : innerHeight); if (m === medida) return; medida = m; const q = c.getBoundingClientRect(), f = c.parentElement.getBoundingClientRect(); [...rot.children].forEach((e, i) => { const lado = q.width * [.075, .075, .125][i]; e.style.transform = `translate(${(q.left - f.left + q.width * PUNTOS[i][0] + lado).toFixed(1)}px,${(q.top - f.top + q.height * (1 - PUNTOS[i][1]) - 12).toFixed(1)}px)`; }); };
  /* Siempre a la mano: uno de cada 16 en toda la película, y todos los que siguen en la dirección en que vas */
  const cerca = (i, k) => i % 16 === 0 || (rumbo > 0 ? i >= k - 6 && i <= k + 16 : i <= k + 6 && i >= k - 16);
  const surte = fuerza => { const k = Math.round(ritmo(t) * (N - 1)); if (!taller || (!fuerza && Math.abs(k - pedido) < 2)) return; pedido = k; const q = []; for (const [i, m] of L) if (!cerca(i, k)) { m.close(); L.delete(i); } for (let i = 0; i < N; i++) if (cerca(i, k) && !L.has(i)) q.push(i); q.sort((a, b) => Math.abs(a - k) - Math.abs(b - k)); taller.postMessage({ quiere: q }); };
  const pinta = fijo => {
    const p = ritmo(t) * (N - 1); let a = Math.floor(p), b = Math.ceil(p); while (a >= 0 && !L.has(a)) a--; while (b < N && !L.has(b)) b++; if (a < 0 && b >= N) return; if (a < 0) a = b; if (b >= N) b = a;
    let f = b > a ? (p - a) / (b - a) : 0; if (fijo || b - a > 3) f = Math.round(f); f = Math.round(f * 12) / 12; const s = f === 1 ? b + '' : f ? a + '/' + f : a + ''; if (s === puesto) return; puesto = s;
    if (f < 1) x.drawImage(L.get(a), 0, 0, c.width, c.height); if (f) { x.globalAlpha = f; x.drawImage(L.get(b), 0, 0, c.width, c.height); x.globalAlpha = 1; }
  };
  const textos = () => { for (const e of tomas) { e.classList.toggle('va', t >= +e.dataset.de && t <= +e.dataset.a); e.classList.toggle('ya', t > +e.dataset.a); } rot.classList.toggle('va', t > .28 && t < .45); };
  const avance = () => { const r = zona.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
  const anda = ahora => { if (!corre) return; const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000)), meta = avance(), v = t; antes = ahora; t += (meta - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(meta - t) < 1e-4) { t = meta; corre = false; } if (Math.abs(t - v) > 1e-5) rumbo = t > v ? 1 : -1; surte(); pinta(!corre); textos(); if (corre) requestAnimationFrame(anda); };
  const va = () => { if (corre) return; const r = zona.getBoundingClientRect(); if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return; corre = true; antes = performance.now(); requestAnimationFrame(anda); };
  const empieza = () => {
    const v = '?v=' + c.dataset.v; taller = new Worker('pelicula-taller.js' + v); taller.onerror = rinde;
    taller.onmessage = ({ data: d }) => { if (d.falla) return rinde(); if (d.m) { if (L.has(d.i) || !cerca(d.i, pedido)) return d.m.close(); L.set(d.i, d.m); if (!corre) { puesto = ''; pinta(true); } } else { surte(true); if (d.todo) raiz.classList.add('conpeli'); } };
    taller.postMessage({ trae: [0, 1, 2, 3].map(k => new URL(`assets/pelicula/${chico ? 'm' : 'g'}${k}.bin${v}`, document.baseURI).href) });
  };
  addEventListener('scroll', va, { passive: true }); addEventListener('resize', () => { mide(); va(); }); t = avance(); mide(); textos();
  if (document.readyState === 'complete') empieza(); else addEventListener('load', empieza);
})();

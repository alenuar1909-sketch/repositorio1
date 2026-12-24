/* Escena 3D de nuvia: 28 dientes anatómicos que siguen el scroll. WebGL directo, sin librerías.
   Si algo falla o la persona pidió menos movimiento, queda la imagen fija y todo el texto.
   Modelos: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japón. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], raiz = document.documentElement;
  const lienzo = $('#escena'); if (!lienzo) return;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  /* Sin 3D: las escenas se juntan y queda la imagen fija */
  const rinde = () => { raiz.classList.remove('con3d'); raiz.classList.add('sin3d'); $$('[data-escena] .txt').forEach(e => e.removeAttribute('style')); };
  if (quieto.matches) return;
  if (!window.DecompressionStream || navigator.connection?.saveData) return rinde();
  const forzar = /[?&]3d=1/.test(location.search);
  const gl = lienzo.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !forzar });
  if (!gl) return rinde();
  /* Equipos que dibujan el 3D con el procesador se trabarían */
  const info = gl.getExtension('WEBGL_debug_renderer_info'), placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!forzar && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa)) return rinde();

  /* ---------- Matemáticas mínimas ---------- */
  const { sin, cos, min, max, PI, exp, hypot } = Math, sujeta = (x, a = 0, b = 1) => min(b, max(a, x)), mezcla = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t), lerp3 = (a, b, t) => a.map((x, i) => mezcla(x, b[i], t));
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qEje = (x, y, z, a) => { const s = sin(a / 2); return [x * s, y * s, z * s, cos(a / 2)]; }, qE = (x, y, z = 0) => qMul(qMul(qEje(1, 0, 0, x), qEje(0, 1, 0, y)), qEje(0, 0, 1, z));
  const qMez = (a, b, t) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, q = a.map((x, i) => mezcla(x, b[i] * s, t)), n = hypot(...q); return q.map(x => x / n); };
  const qM = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; };
  const gira = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

  /* ---------- Luces y materiales ---------- */
  const VS = `attribute vec3 p,n;attribute float a;uniform vec3 lo,ta,ce,po;uniform mat3 R;uniform float s,lado,arriba,dentro;uniform mat4 P;varying vec3 N,W,L;varying float A,H;
void main(){vec3 q=lo+p*ta-ce;H=arriba>.5?p.y:1.-p.y;q-=n*dentro;q.x*=lado;vec3 m=n;m.x*=lado;L=q;N=R*m;W=R*(q*s)+po;A=a*2.-1.;gl_Position=P*vec4(W,1.);}`;
  const FS = `precision highp float;varying vec3 N,W,L;varying float A,H;uniform vec3 ac,mk;uniform float corte,modo,luz,marca,tiempo,cam;
float foco(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}
void main(){vec3 n=normalize(N),v=normalize(vec3(0.,0.,cam)-W);float nv=dot(n,v);
if(modo>.5){if(W.y<corte)discard;float f=pow(1.-abs(nv),modo>1.5?1.3:1.9);vec3 c=modo>1.5?ac*(f*.75+.10):vec3(.50,.72,1.)*(f*1.05+.035);c+=ac*exp(-abs(W.y-corte)*16.)*.5;gl_FragColor=vec4(c*luz,0.);return;}
if(W.y>corte)discard;
nv=max(nv,0.);float hueco=max(A,0.),raiz=smoothstep(.36,.50,H+A*.05);
vec3 col=mix(vec3(.93,.90,.84),vec3(.80,.66,.47),raiz);col*=mix(1.,.30,smoothstep(.12,1.,hueco)*(1.-raiz*.6));col=mix(col,col*vec3(1.,.90,.76),hueco*.8);
float d1=dot(n,normalize(vec3(-.55,.75,.62)))*.62+.38,d2=max(dot(n,normalize(vec3(.8,.1,.35))),0.),d3=max(dot(n,normalize(vec3(0.,-1.,.25)))*.6+.4,0.);
vec3 c=col*(pow(max(d1,0.),1.7)*vec3(1.05,1.02,1.)*1.02+d2*vec3(.20,.24,.34)+d3*ac*.30+.045);
c+=vec3(1.,.62,.42)*pow(1.-nv,2.)*pow(max(d1,0.),1.5)*.10*(1.-raiz);
vec3 r=reflect(-v,n);float br=foco(r,vec3(-.6,.75,.55),.90,.985)*.95+foco(r,vec3(.95,.25,.30),.90,.98)*.45+exp(-pow((r.x+.05)*7.,2.))*smoothstep(.55,.95,r.y)*.35;
c+=br*mix(vec3(1.),vec3(1.,.9,.75),raiz)*mix(.85,.16,raiz)*(1.-hueco*.7);
float f=pow(1.-nv,3.2);c+=ac*f*1.25+ac*foco(r,vec3(.1,-.75,-.65),.35,1.)*.35;
if(marca>.001){float dd=distance(L,mk),bor=.075+.018*sin(L.x*61.)*cos(L.z*47.);c=mix(c,vec3(.13,.045,.02),smoothstep(bor,bor*.35,dd)*.93*marca);float on=fract(tiempo*.55);c+=ac*marca*(exp(-pow((dd-on*.42)*34.,2.))*(1.-on)*1.5+f*.8+.04);}
c+=ac*exp(-abs(W.y-corte)*20.)*1.8;c*=luz;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.94)),1.);}`;
  const VP = `attribute vec4 p;uniform mat4 P;uniform float t,al;varying float o;void main(){vec3 q=p.xyz;q.y=mod(q.y+t*.05*p.w+4.,8.)-4.;q.x+=sin(t*.2+p.w*30.)*.15;gl_Position=P*vec4(q,1.);gl_PointSize=al*(.4+p.w)/gl_Position.w;o=.12+.4*p.w;}`;
  const FP = `precision mediump float;uniform vec3 ac;varying float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(ac,vec3(1.),.45)*smoothstep(.5,.0,d)*o,0.);}`;
  const programa = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[1])); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, a: n => gl.getAttribLocation(p, n) }; };

  /* ---------- Modelos ---------- */
  const lee = async () => {
    const r = await fetch(lienzo.dataset.modelo); if (!r.ok) throw new Error('modelo ' + r.status);
    let b = await r.arrayBuffer(); const c = new Uint8Array(b, 0, 2);
    if (c[0] === 31 && c[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true), lista = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const piezas = [];
    for (const d of lista) {
      const dq = new Int16Array(b, o, d.v * 3); o += d.v * 6; const di = new Int16Array(b, o, d.i); o += d.i * 2; const nn = new Int8Array(b, o, d.v * 3); o += d.v * 3; const aa = new Uint8Array(b, o, d.v); o += d.v; o += (4 - o % 4) % 4;
      const m = new ArrayBuffer(d.v * 12), u = new Uint16Array(m), i8 = new Int8Array(m), u8 = new Uint8Array(m);
      for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < d.v; i++) { s = (s + dq[k * d.v + i]) & 65535; u[i * 6 + k] = s; i8[i * 12 + 6 + k] = nn[k * d.v + i]; }
      for (let i = 0; i < d.v; i++) u8[i * 12 + 9] = aa[i];
      const ix = new Uint16Array(d.i); for (let i = 0, s = 0; i < d.i; i++) ix[i] = s = (s + di[i]) & 65535;
      const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      const ta = d.hi.map((x, k) => x - d.lo[k]), ce = d.hi.map((x, k) => (x + d.lo[k]) / 2), z = d.p % 10, base = { vb, ib, n: d.i, lo: d.lo, ta, ce, arriba: d.p < 40 };
      piezas.push({ ...base, id: d.p, lado: 1, si: ce }, { ...base, id: { 1: 20, 4: 30 }[Math.floor(d.p / 10)] + z, lado: -1, si: [-ce[0], ce[1], ce[2]] });
    }
    return piezas;
  };

  /* ---------- Guion: una pose por escena. a = pantalla ancha, c = celular ---------- */
  const COL = { violeta: [.42, .30, 1], rojo: [1, .27, .16], menta: [.10, .90, .62], azul: [.16, .50, 1] };
  const G = [
    { ac: COL.violeta, solo: 1, sep: 1.7, alza: 0, r: [.1, 0], mr: [.42, .42, .06], ray: 0, mk: 0, a: { g: [0, 0, 0], gs: 1.5, m: [0, .28, 0], ms: 3.5 }, c: { g: [0, .4, 0], gs: .8, m: [0, .42, 0], ms: 2.25 } },
    { ac: COL.rojo, solo: 1, sep: 1, alza: 0, r: [.1, 0], mr: [.9, .9, .5], ray: 0, mk: 0, a: { g: [0, 0, 0], gs: 1.5, m: [1.55, .15, .6], ms: 2.1 }, c: { g: [0, .5, 0], gs: .8, m: [.1, .75, .4], ms: 1.3 } },
    { ac: COL.menta, solo: 0, sep: 0, alza: 0, r: [.06, 0], mr: [.3, 0, 0], ray: 0, mk: 0, a: { g: [0, .60, 0], gs: 1.4, m: [0, 0, 0], ms: 2 }, c: { g: [0, .62, 0], gs: .82, m: [0, 0, 0], ms: 1.2 } },
    { ac: COL.violeta, solo: 0, sep: 0, alza: 1, r: [.92, .62], mr: [.3, 0, 0], ray: 0, mk: 1, a: { g: [1.95, .42, 0], gs: 2, m: [0, 0, 0], ms: 2 }, c: { g: [.12, .95, 0], gs: 1.2, m: [0, 0, 0], ms: 1.2 } },
    { ac: COL.azul, solo: 1, sep: 1.7, alza: 1, r: [.92, .62], mr: [.12, 1.35, 0], ray: 1, mk: 0, a: { g: [1.95, .42, 0], gs: 2, m: [1.6, 0, 0], ms: 4.1 }, c: { g: [.12, .95, 0], gs: 1.2, m: [0, .68, 0], ms: 2.2 } },
    { ac: COL.menta, solo: 1, sep: 1.7, alza: 0, r: [.1, 0], mr: [.42, .5, -.06], ray: 0, mk: 0, a: { g: [0, 0, 0], gs: 1.5, m: [-1.5, .42, 0], ms: 3 }, c: { g: [0, .4, 0], gs: .8, m: [0, .42, 0], ms: 2.2 } }
  ];
  const pose = (t, ancho) => { const i = min(G.length - 2, Math.floor(t)), k = suave(sujeta(t - i)), A = G[i], B = G[i + 1], v = ancho ? 'a' : 'c', x = (q, w) => mezcla(A[q], B[q], w ?? k), o = { ac: lerp3(A.ac, B.ac, k), r: lerp3([...A.r, 0], [...B.r, 0], k), mr: lerp3(A.mr, B.mr, k) }; for (const q of ['solo', 'sep', 'alza', 'mk']) o[q] = x(q); o.ray = x('ray', sujeta((t - i - .62) / .38)); for (const q of ['gs', 'ms']) o[q] = mezcla(A[v][q], B[v][q], k); for (const q of ['g', 'm']) o[q] = lerp3(A[v][q], B[v][q], k); return o; };

  const D = 8, TAN = Math.tan(15 * PI / 180), MK = [.02, .235, .035];
  let piezas, D3, PO, polvo, ancho = 0, alto = 0, dpr = 1, tope = innerWidth < 760 ? 1.75 : 2, t = 0, corre = false, antes = 0, reloj = 0, entro = 0, raton = [0, 0], mira = [0, 0], cuadros = 0, suma = 0, lento = 0, color = '', previo = 0, fijo = false;
  const escenas = $$('[data-escena]').map(e => ({ e, i: +e.dataset.escena, txt: e.querySelector('.txt') })), etiquetas = $$('[data-diente]').map(e => ({ e, d: +e.dataset.diente, i: +e.dataset.en })), cierre = escenas.find(x => x.i === 5), auras = $$('.aura i'), LUCES = [0, 1, 2, 0, 3, 2];
  /* Las medidas se toman una vez y no en cada cuadro: leerlas mientras se anima traba el scroll */
  let H = innerHeight, pegado = null;
  const mapa = () => { const y = scrollY; for (const x of escenas) { const r = x.e.getBoundingClientRect(); x.y = r.top + y; x.h = r.height; if (x.txt && x.i && x.i < 5) { const c = getComputedStyle(x.txt); x.th = x.txt.offsetHeight; x.st = parseFloat(c.top) || 0; x.pt = parseFloat(getComputedStyle(x.e).paddingTop) || 0; } } if (pegado) lienzo.style.top = cierre.y + 'px'; };
  const sitios = () => { const y = scrollY; for (const x of escenas) { x.r = { top: x.y - y, bottom: x.y + x.h - y }; } };
  /* En el cierre el lienzo se pega a su sección: lo mueve el navegador junto con la página, no este código */
  const pega = si => { if (si === pegado) return; pegado = si; lienzo.style.position = si ? 'absolute' : ''; lienzo.style.top = si ? cierre.y + 'px' : ''; lienzo.style.bottom = si ? 'auto' : ''; };
  const mide = () => { H = innerHeight; mapa(); ancho = lienzo.clientWidth; alto = lienzo.clientHeight; dpr = min(devicePixelRatio || 1, tope); lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr); };

  /* En qué punto del guion va la página. null = ninguna escena a la vista */
  const lugar = () => {
    let v = 0, algo = false; sitios();
    for (const x of escenas) { const r = x.r; if (r.bottom > 0 && r.top < H) algo = true; if (x.i && x.i < 5) v += sujeta((H * .92 - r.top) / (H * .82)); /* la última escena tiene dos tiempos: marcar y radiografía */ if (x.i === 3) v += sujeta((-r.top - H * .16) / (H * .62)); }
    if (cierre && cierre.r.top < H && cierre.r.bottom > 0) return 5; return algo ? v : null;
  };
  /* El texto de cada escena entra y sale con el scroll */
  const textos = () => { for (const x of escenas) { if (!x.txt || !x.i || x.i === 5 || x.r.bottom < 0 || x.r.top > H) continue; const c = x.r, abajo = min(max(c.top + x.pt, x.st), c.bottom - x.th) + x.th, entra = sujeta((H * .62 - c.top) / (H * .42)), sale = sujeta((c.bottom - abajo - H * .02) / (H * .16)), o = Math.round(min(entra, x.i === 3 ? 1 : sale) * 200) / 200, s = x.txt.style; if (x.o !== o) { x.o = o; s.opacity = o; } const m = Math.round((1 - entra) * 460) / 10; if (x.m !== m) { x.m = m; s.transform = m ? `translateY(${m}px)` : ''; } } };

  const azar = i => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const dibuja = (ahora) => {
    if (!corre) return; requestAnimationFrame(dibuja);
    const dt = min(.05, (ahora - antes) / 1000 || .016); antes = ahora; reloj += dt;
    /* Si el equipo no alcanza, baja la nitidez antes que la fluidez */
    if (!forzar) { cuadros++; suma += dt; if (cuadros === 50) { const va = suma / 50; if (previo && va > previo * .88) { /* no ayudó: el equipo limita los cuadros, no la nitidez */ tope += .35; fijo = true; previo = 0; mide(); } else if (va > .024 && tope > 1 && !fijo) { previo = va; tope = max(1, tope - .35); mide(); } else if (suma / 50 > .045 && ++lento > 2) { piezas = null; para(); return rinde(); } cuadros = suma = 0; } }
    const meta = lugar(); if (meta === null) return para(); pega(meta === 5); textos();
    t = meta === 5 || t > 4.5 ? meta : mezcla(t, meta, 1 - exp(-dt * 7)); if (!telon || telon.playState === 'finished' || telon.currentTime > 1300) entro = min(1, entro + dt / 1.5);
    mira = mira.map((x, i) => mezcla(x, raton[i], 1 - exp(-dt * 4)));
    const asp = ancho / alto, ga = asp > .95, o = pose(t, ga), ap = 1 - (1 - entro) ** 4;
    /* El fondo cruza capas de color ya pintadas. Cambiar el color en cada cuadro repinta toda la pantalla */
    const e0 = min(4, Math.floor(t)), ek = suave(sujeta(t - e0)), w = [0, 0, 0, 0]; w[LUCES[e0]] += 1 - ek; w[LUCES[e0 + 1]] += ek; w.forEach((v, i) => { v = Math.round(v * 100) / 100; if (auras[i].v !== v) { auras[i].v = v; auras[i].style.opacity = v; } });
    const c = G[Math.round(t)].ac.map(x => Math.round(x * 255)).join(' '); if (c !== color) { color = c; raiz.style.setProperty('--luz', c); }
    const f = 1 / TAN, zn = .1, zf = 40, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    /* cámara en z = D */ P[12] = -D * P[8]; P[13] = 0; P[14] = P[14] - D * P[10]; P[15] = D;
    gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(D3.p); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    const u = D3.u; gl.uniformMatrix4fv(u.P, false, P); gl.uniform3fv(u.ac, o.ac); gl.uniform1f(u.cam, D); gl.uniform1f(u.tiempo, reloj); gl.uniform3fv(u.mk, MK);
    const Rg = qE(o.r[0] + mira[1] * .10, o.r[1] + mira[0] * .22 + sin(reloj * .5) * .06), Mg = qM(Rg), hw = 2.14 * asp; let rayo = null;
    for (const [k, d] of piezas.entries()) {
      const mol = d.id === 46, s0 = gira(Mg, [d.si[0], d.si[1] + (d.arriba ? o.alza * 1.6 : 0), d.si[2]]); let pos = s0.map((x, i) => x * o.gs + o.g[i]), q = Rg, s = o.gs, luz = 1;
      if (mol) { const w = o.solo; if (w > 0) { pos = lerp3(pos, [o.m[0] + mira[0] * .05, o.m[1] + sin(reloj * .9) * .045, o.m[2]], w); q = qMez(q, qE(o.mr[0] + mira[1] * .22, o.mr[1] + sin(reloj * .42) * .38 + mira[0] * .55 + (1 - ap) * -3.2 * (t < 1 ? 1 : 0), o.mr[2]), w); s = mezcla(s, o.ms * mezcla(.55, 1, t < 1 || meta === 5 ? ap : 1), w); luz = t < 1 ? ap : 1; } }
      else {
        const a = k * 2.399963, ra = .42 + .58 * Math.sqrt((k + .5) / piezas.length), e = suave(sujeta(o.sep * 1.6 - azar(k) * .6)), fuera = 1 + max(0, o.sep - 1) * 2.4;
        if (e > 0) { const z = (azar(k + 40) - .55) * 3.4, L = [cos(a) * ra * hw * 1.02 * fuera, sin(a) * ra * 1.85 * fuera + (ga ? 0 : .35), z - max(0, o.sep - 1) * 1.5]; if (ga && L[0] < .12 * hw && Math.abs(L[1]) < 1.55) L[1] = (L[1] < 0 ? -1 : 1) * (1.55 + azar(k + 5) * .3); if (!ga && L[1] < -.25) L[1] = 1.95 - azar(k + 5) * 2; pos = lerp3(pos, [L[0] + mira[0] * (z + 1.5) * .06, L[1] + sin(reloj * .6 + k) * .07, L[2]], e); q = qMez(q, qE(azar(k + 1) * 6 + reloj * .16 * (azar(k + 9) - .5), azar(k + 2) * 6 + reloj * .22, azar(k + 3) * 6), e); s = mezcla(s, ga ? 1.7 : .95, e); }
        if (o.sep > 1.55 || (d.arriba && o.alza > .97 && o.sep < .02)) continue; luz = 1 - max(0, o.sep - 1) / .7;
        if (d.arriba) luz *= 1 - suave(sujeta(o.alza * 1.15)); if (o.mk > 0) luz *= 1 - o.mk * .42; if (luz < .02) continue;
      }
      d.pos = pos; const corte = mol && o.ray > 0 ? pos[1] + mezcla(.36, -.36, o.ray) * s : 99;
      gl.bindBuffer(gl.ARRAY_BUFFER, d.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, d.ib); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 12, 9);
      gl.uniform3fv(u.lo, d.lo); gl.uniform3fv(u.ta, d.ta); gl.uniform3fv(u.ce, d.ce); gl.uniform3fv(u.po, pos); gl.uniformMatrix3fv(u.R, false, qM(q)); gl.uniform1f(u.s, s); gl.uniform1f(u.lado, d.lado); gl.uniform1f(u.arriba, d.arriba ? 1 : 0); gl.uniform1f(u.luz, luz); gl.uniform1f(u.marca, mol ? o.mk : 0); gl.uniform1f(u.corte, corte); gl.uniform1f(u.dentro, 0); gl.uniform1f(u.modo, 0); gl.frontFace(d.lado < 0 ? gl.CW : gl.CCW);
      gl.drawElements(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, 0); if (corte < 90) rayo = d;
    }
    /* Radiografía: el mismo diente visto por dentro, sumando luz */
    if (rayo) { const d = rayo, q = qM(qMez(Rg, qE(o.mr[0] + mira[1] * .22, o.mr[1] + sin(reloj * .42) * .38 + mira[0] * .55, o.mr[2]), o.solo)); gl.bindBuffer(gl.ARRAY_BUFFER, d.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, d.ib); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 12, 9); const s = mezcla(o.gs, o.ms, o.solo); gl.uniform3fv(u.lo, d.lo); gl.uniform3fv(u.ta, d.ta); gl.uniform3fv(u.ce, d.ce); gl.uniform3fv(u.po, d.pos); gl.uniformMatrix3fv(u.R, false, q); gl.uniform1f(u.s, s); gl.uniform1f(u.lado, 1); gl.uniform1f(u.arriba, 0); gl.uniform1f(u.luz, 1); gl.uniform1f(u.corte, d.pos[1] + mezcla(.36, -.36, o.ray) * s); gl.frontFace(gl.CCW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.uniform1f(u.modo, 1); gl.drawElements(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, 0); gl.uniform1f(u.modo, 2); gl.uniform1f(u.dentro, .052); gl.drawElements(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); }
    gl.useProgram(PO.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.bindBuffer(gl.ARRAY_BUFFER, polvo); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(PO.u.P, false, P); gl.uniform1f(PO.u.t, reloj); gl.uniform1f(PO.u.al, 26 * dpr); gl.uniform3fv(PO.u.ac, o.ac); gl.drawArrays(gl.POINTS, 0, 90); gl.depthMask(true);
    for (const x of etiquetas) { const d = piezas.find(p => p.id === x.d), v = sujeta(1 - Math.abs(t - x.i) * 3.2); x.e.style.opacity = v; if (v > 0 && d.pos) { const w = D - d.pos[2]; const px = (d.pos[0] / (w * TAN * asp) * .5 + .5) * ancho, py = (.5 - d.pos[1] / (w * TAN) * .5) * alto; x.e.classList.toggle('volt', px + x.e.offsetWidth > ancho - 16); x.e.style.transform = `translate(${px}px,${py}px)`; } }
    if (!raiz.classList.contains('con3d')) raiz.classList.add('con3d');
  };
  let yaCerro = false; const telon = raiz.classList.contains('intro') && $$('.entrada')[0]?.getAnimations?.()[0];
  const para = () => { corre = false; lienzo.style.visibility = 'hidden'; etiquetas.forEach(x => { x.e.style.opacity = 0; }); };
  const anda = () => { if (corre || !piezas || document.hidden) return; const m = lugar(); if (m === null) return; if (m === 5 && !yaCerro) { entro = 0; yaCerro = true; } pega(m === 5); corre = true; antes = performance.now(); cuadros = suma = 0; lienzo.style.visibility = ''; requestAnimationFrame(dibuja); };

  const empieza = async () => {
    try {
      D3 = programa(`#define X\n${VS}`, FS); PO = programa(VP, FP); for (const [g, l] of [[D3, ['p', 'n', 'a']], [PO, ['p']]]) { l.forEach((n, i) => gl.bindAttribLocation(g.p, i, n)); gl.linkProgram(g.p); for (const n in g.u) g.u[n] = gl.getUniformLocation(g.p, n); }
      polvo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, polvo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: 90 }, (_, i) => [(azar(i) - .5) * 11, (azar(i + 100) - .5) * 8, (azar(i + 200) - .7) * 6, azar(i + 300)]).flat()), gl.STATIC_DRAW);
      const p = await lee(); mide(); t = lugar() ?? 0; piezas = p; if (!telon || telon.playState === 'finished' || telon.currentTime > 1300) entro = 1; /* la imagen fija ya se vio: el 3D la releva sin brincar */ anda();
    } catch (e) { console.warn('nuvia: sin 3D.', e.message); rinde(); }
  };
  addEventListener('scroll', anda, { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) corre = false; else anda(); });
  let ancla = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancla || innerWidth >= 760) { ancla = innerWidth; mide(); } anda(); }); if (window.ResizeObserver) new ResizeObserver(mapa).observe(document.body);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { raton = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); piezas = null; para(); rinde(); });
  const luego = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(empieza, { timeout: 1500 });
  if (document.readyState === 'complete') luego(); else addEventListener('load', luego);
})();

/* Recorrido por la clínica: la cámara camina con el scroll. WebGL directo, sin librerías.
   El consultorio se modeló con código (herramientas/clinica3d) y trae la luz ya calculada, así que el teléfono solo la dibuja.
   Si no hay 3D o la persona pidió menos movimiento, queda una foto fija por cada parada, con su texto. */
(() => {
  const $ = s => document.querySelector(s), raiz = document.documentElement, zona = $('#recorrido'), lienzo = $('#clinica'); if (!zona || !lienzo) return;
  const rinde = () => { raiz.classList.remove('con3d', 'espera3d'); raiz.classList.add('sin3d'); };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (!window.DecompressionStream || !window.createImageBitmap || navigator.connection?.saveData) return rinde();
  const forzar = /[?&]3d=1/.test(location.search), gl = lienzo.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !forzar });
  if (!gl) return rinde();
  const info = gl.getExtension('WEBGL_debug_renderer_info'), placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!forzar && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa)) return rinde();
  const { sin, cos, tan, min, max, PI, exp, hypot, floor } = Math, sujeta = (x, a = 0, b = 1) => min(b, max(a, x)), mez = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t), paso = (a, b, x) => suave(sujeta((x - a) / (b - a)));

  /* ---------- Guion ---------- */
  /* Paradas: posición, hacia dónde mira, ángulo en pantalla ancha, en celular y, si cambian, posición y mira en celular */
  const K = [
[[.25,-5.4,1.6],[.6,3,1.95],50,62,[1.1,-7.4,1.6],[1.1,3,2.05]],
[[-.1,-1.3,1.6],[.5,5,1.45],52,66,[.0,-1.6,1.6],[.3,5,1.45]],
[[-.35,1.0,1.55],[1.0,5.2,1.32],54,68],
[[-.4,5.3,1.55],[.25,10,1.15],58,68],
[[-.7,6.9,1.62],[.55,9.9,.95],58,74],
[[-.38,8.72,1.44],[-.27,9.98,1.42],44,70,[-.4,8.66,1.44],[-.27,9.98,1.42]],
[[.72,8.72,1.32],[1.6,12,1.5],62,76,[.72,8.72,1.32],[.9,12,1.45]],
[[.5,12.1,1.65],[.5,15.5,1.75],62,74]];
  /* Avance del scroll → parada. Donde hay texto la cámara casi se detiene */
  const RITMO = [[0, 0], [.13, 1], [.25, 2], [.35, 2.12], [.45, 3], [.53, 4], [.62, 4.1], [.70, 4.97], [.79, 5.02], [.87, 5.98], [.95, 6.05], [1, 7]];
  const hermita = (P, x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]], h = b[0] - a[0], d = (b[1] - a[1]) / h, pend = j => { if (j <= 0 || j >= P.length - 1) return 0; const u = (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]), v = (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]); return 2 * u * v / (u + v || 1); }, m0 = pend(i), m1 = i + 1 === P.length - 1 ? d * 1.4 : pend(i + 1), t = sujeta((x - a[0]) / h), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m1; };
  const cat = (f, t) => { const i = min(K.length - 2, floor(t)), u = t - i, g = j => f(K[sujeta(j, 0, K.length - 1)]), [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], q = (a, b, c, d) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); return b.length ? b.map((_, k) => q(a[k], b[k], c[k], d[k])) : q(a, b, c, d); };
  const textos = [...zona.querySelectorAll('[data-de]')].map(e => ({ e, de: +e.dataset.de, a: +e.dataset.a }));

  /* ---------- Dibujo ---------- */
  const VS = `attribute vec3 p,n;attribute vec2 u;attribute float g;uniform vec3 lo,ta,mv;uniform vec4 giro;uniform mat4 P;uniform float espejo;varying vec3 W,N;varying vec2 U;varying float G;
void main(){vec3 q=lo+p*ta;vec2 r=q.xy-giro.xy;q.xy=giro.xy+vec2(r.x*giro.z-r.y*giro.w,r.x*giro.w+r.y*giro.z);q+=mv;W=q;N=vec3(n.x*giro.z-n.y*giro.w,n.x*giro.w+n.y*giro.z,n.z);U=vec2(u.x,1.-u.y);G=g;q.z*=espejo;gl_Position=P*vec4(q,1.);}`;
  const FS = `precision highp float;varying vec3 W,N;varying vec2 U;varying float G;uniform sampler2D luz,ref;uniform vec3 ojo;uniform float espejo,piso;
vec3 cielo(vec3 r){return texture2D(ref,vec2(atan(r.x,r.y)*.15915+.5,.5-asin(clamp(r.z,-1.,1.))*.31831)).rgb;}
void main(){if(espejo<0.&&W.z<.004)discard;vec3 c=texture2D(luz,U,-.6).rgb,v=normalize(ojo-W),n=normalize(N);n*=sign(dot(n,v))+.0001;float f=pow(1.-max(dot(n,v),0.),5.),met=step(.5,G),b=met>.5?(G-.5)*2.:G*2.;
if(piso>.5){gl_FragColor=vec4(c,1.-mix(.07,.55,f));return;}
if(b>.02&&espejo>0.){vec3 e=cielo(reflect(-v,n));c=met>.5?mix(c,e*.92,.35+.6*b):c+e*(.035+.75*f)*b;}
gl_FragColor=vec4(c,1.);}`;
  const VQ = `attribute vec3 p;attribute vec2 u;uniform mat4 P;varying vec2 U;varying vec3 W;void main(){U=u;W=p;gl_Position=P*vec4(p,1.);}`;
  const FQ = `precision highp float;varying vec2 U;varying vec3 W;uniform sampler2D t;uniform float modo;uniform vec3 ojo;void main(){if(modo>.5){gl_FragColor=vec4(texture2D(t,U).rgb,1.);return;}vec3 v=normalize(ojo-W);float s=U.x*1.7+U.y*.8+v.x*1.6,b=smoothstep(.42,.5,fract(s*.5))*(1.-smoothstep(.62,.66,fract(s*.5)));float f=pow(1.-abs(v.y),3.);gl_FragColor=vec4(vec3(.93,.97,.97),.035+b*.07+f*.3);}`;
  const programa = (v, f, at) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x))); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const textura = async (url, mip, tex = gl.createTexture()) => {
    const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await createImageBitmap(await r.blob()); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); b.close?.();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mip ? gl.CLAMP_TO_EDGE : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return tex;
  };
  const geo = async url => {
    const r = await fetch(url); if (!r.ok) throw new Error(url); let b = await r.arrayBuffer(); const c = new Uint8Array(b, 0, 2); if (c[0] === 31 && c[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const V = d.v, m = new ArrayBuffer(V * 16), a16 = new Uint16Array(m), i8 = new Int8Array(m), u8 = new Uint8Array(m);
    for (const k of [0, 1, 2, 6, 7]) { const s = new Uint16Array(b, o, V); o += V * 2; for (let i = 0; i < V; i++) a16[i * 8 + k] = s[i]; }
    for (let k = 0; k < 3; k++) { const s = new Int8Array(b, o, V); o += V; for (let i = 0; i < V; i++) i8[i * 16 + 8 + k] = s[i]; } const g = new Uint8Array(b, o, V); o += V; for (let i = 0; i < V; i++) u8[i * 16 + 6] = g[i]; o += (4 - (V * 14) % 4) % 4;
    const di = new Int32Array(b, o, d.i), ix = new Uint16Array(d.i); for (let i = 0, s = 0; i < d.i; i++) ix[i] = s += di[i];
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    return { vb, ib, lo: d.lo, ta: d.hi.map((x, k) => x - d.lo[k]), partes: Object.fromEntries(d.partes.map(p => [p.n, p])) };
  };

  /* ---------- La pantalla del consultorio: el escaneo del paciente ---------- */
  const tv = document.createElement('canvas'), tx = tv.getContext('2d'); tv.width = 1024; tv.height = 600; let arcada = null, tvAntes = -1, tvTex = null;
  const pintaTv = a => {
    a = Math.round(a * 60) / 60; if (a === tvAntes) return; tvAntes = a; const W = 1024, H = 600; tx.fillStyle = '#0d1b1a'; tx.fillRect(0, 0, W, H);
    tx.font = '600 26px Archivo,sans-serif'; tx.fillStyle = '#eef4f1'; tx.fillText('Tu escaneo', 44, 62); tx.font = '400 20px Archivo,sans-serif'; tx.fillStyle = '#9db8b0'; tx.textAlign = 'right'; tx.fillText(a < .55 ? 'Leyendo ' + Math.round(min(1, a / .5) * 100) + '%' : 'Listo', W - 44, 62); tx.textAlign = 'left';
    if (arcada) { const x = 70, y = 82, w = 600, h = 500, v = sujeta(a / .5); tx.globalAlpha = .13; tx.drawImage(arcada, x, y, w, h); tx.globalAlpha = 1; tx.save(); tx.beginPath(); tx.rect(x, y, w, h * v); tx.clip(); tx.drawImage(arcada, x, y, w, h); tx.restore(); if (v < 1) { tx.fillStyle = '#7fe0c4'; tx.fillRect(x, y + h * v - 1.5, w, 3); } }
    [['Etapa 1', 'Limpieza'], ['Etapa 2', 'Corona'], ['Etapa 3', 'Revisión']].forEach(([t, s], i) => { const v = paso(.55 + i * .1, .7 + i * .1, a), y = 170 + i * 118; if (!v) return; tx.globalAlpha = v; tx.fillStyle = i === 1 ? '#1c6a60' : '#18302d'; tx.beginPath(); tx.rect(716 + (1 - v) * 40, y, 264, 98); tx.fill(); tx.fillStyle = '#a9c9c0'; tx.font = '400 19px Archivo,sans-serif'; tx.fillText(t, 740 + (1 - v) * 40, y + 38); tx.fillStyle = '#fff'; tx.font = '600 27px Archivo,sans-serif'; tx.fillText(s, 740 + (1 - v) * 40, y + 73); tx.globalAlpha = 1; });
    gl.bindTexture(gl.TEXTURE_2D, tvTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tv); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };

  let A, B, PR, PQ, cuadro, listo = false, corre = false, antes = 0, t = 0, ancho = 0, alto = 0, tope = innerWidth < 760 ? 2 : 1.75, y0 = 0, largo = 1, raton = [0, 0], mira = [0, 0], cuadros = 0, suma = 0, lento = 0, previo = 0, fijo = false, ultimo = '';
  const mide = () => { const r = zona.getBoundingClientRect(); y0 = r.top + scrollY; largo = max(1, r.height - innerHeight); ancho = lienzo.clientWidth; alto = lienzo.clientHeight; const d = min(devicePixelRatio || 1, tope), w = Math.round(ancho * d), h = Math.round(alto * d); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } ultimo = ''; };
  const avance = () => (scrollY - y0) / largo;
  const letras = p => { for (const x of textos) { const si = p >= x.de && p <= x.a; if (si !== x.si) { x.si = si; x.e.classList.toggle('va', si); x.e.classList.toggle('ya', !si && p > x.a); } } };
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3]; return r; };
  const usa = g => { gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 16, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 8); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 16, 6); gl.uniform3fv(PR.u.lo, g.lo); gl.uniform3fv(PR.u.ta, g.ta); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.luz); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.ref); gl.activeTexture(gl.TEXTURE0); };
  const parte = (g, n, mv = [0, 0, 0], giro = [0, 0, 1, 0]) => { const q = g.partes[n]; if (!q) return; gl.uniform3fv(PR.u.mv, mv); gl.uniform4fv(PR.u.giro, giro); gl.drawElements(gl.TRIANGLES, q.c, gl.UNSIGNED_SHORT, q.i * 2); };
  const pinta = p => {
    const k = hermita(RITMO, p), ga = ancho / alto > .95, asp = ancho / alto, o = cat(x => (!ga && x[4]) || x[0], k), m = cat(x => (!ga && x[5]) || x[1], k), fov = cat(x => x[ga ? 2 : 3], k) * PI / 180;
    o[0] += mira[0] * .07; o[2] -= mira[1] * .04;
    const F = m.map((x, i) => x - o[i]), nf = hypot(...F); F.forEach((x, i) => { F[i] = x / nf; }); const D = [F[1], -F[0], 0], nd = hypot(...D); D[0] /= nd; D[1] /= nd; const S = [D[1] * F[2], -D[0] * F[2], D[0] * F[1] - D[1] * F[0]], f = 1 / tan(fov / 2), zn = .06, zf = 60, c = v => -(v[0] * o[0] + v[1] * o[1] + v[2] * o[2]);
    /* El encuadre se corre hacia donde no hay texto */
    const w = 1 - paso(.95, 1, p), sx = ga ? mez(.36, .24, paso(.02, .13, p)) * w : 0, sy = ga ? 0 : .24 * w;
    const P = mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]), new Float32Array([D[0], S[0], -F[0], 0, D[1], S[1], -F[1], 0, D[2], S[2], -F[2], 0, c(D), c(S), -c(F), 1]));
    const abre = paso(.035, .125, p), gir = (1 - paso(.8, .9, p)) * -1.25, lam = [.75, 9.95, cos(gir), sin(gir)];
    gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(.80, .88, .93, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(PR.p); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.uniformMatrix4fv(PR.u.P, false, P); gl.uniform3fv(PR.u.ojo, o); gl.uniform1i(PR.u.luz, 0); gl.uniform1i(PR.u.ref, 1); gl.uniform1f(PR.u.piso, 0);
    const zonas = k > 3.35 ? [B] : [A, B];
    /* El piso pulido refleja la sala: se dibuja de cabeza y luego el piso encima, casi opaco */
    if (k > .5) { gl.uniform1f(PR.u.espejo, -1); for (const g of zonas) { usa(g); parte(g, 'fijo'); if (g === B) parte(g, 'lampara', [0, 0, 0], lam); } gl.clear(gl.DEPTH_BUFFER_BIT); }
    gl.uniform1f(PR.u.espejo, 1); gl.uniform1f(PR.u.piso, 1); if (k > .5) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } for (const g of zonas) { usa(g); parte(g, 'piso'); } gl.disable(gl.BLEND); gl.uniform1f(PR.u.piso, 0);
    for (const g of zonas) { usa(g); parte(g, 'fijo'); if (g === B) parte(g, 'lampara', [0, 0, 0], lam); else { parte(g, 'puertai', [-1.3 * abre, .05, 0]); parte(g, 'puertad', [1.3 * abre, .05, 0]); } }
    /* Pantalla y cristales */
    pintaTv(paso(.63, .755, p)); gl.useProgram(PQ.p); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.uniformMatrix4fv(PQ.u.P, false, P); gl.uniform3fv(PQ.u.ojo, o); gl.uniform1i(PQ.u.t, 0); gl.bindTexture(gl.TEXTURE_2D, tvTex); gl.bindBuffer(gl.ARRAY_BUFFER, cuadro);
    const q = [], pon = (a, b, c, d) => { for (const [v, u] of [[a, [0, 1]], [b, [1, 1]], [c, [1, 0]], [a, [0, 1]], [c, [1, 0]], [d, [0, 0]]]) q.push(...v, ...u); }, ca = cos(.24435), sa = sin(.24435), cb = cos(-.0698), sb = sin(-.0698), T = (x, z) => { const y = -.0192, y1 = y * cb - z * sb, z1 = y * sb + z * cb; return [-.27 + x * ca - y1 * sa, 9.98 + x * sa + y1 * ca, 1.42 + z1]; }, vid = (x0, x1, y, z0, z1) => pon([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
    pon(T(-.405, -.24), T(.405, -.24), T(.405, .24), T(-.405, .24)); vid(-3.05, 3.05, 12.56, .36, 2.66); if (k < 2) { vid(1.42, 3.62, .02, .06, 2.62); vid(-1.38 - 1.3 * abre, -.03 - 1.3 * abre, .07, .07, 2.58); vid(.03 + 1.3 * abre, 1.38 + 1.3 * abre, .07, .07, 2.58); }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.uniform1f(PQ.u.modo, 1); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.uniform1f(PQ.u.modo, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 6, q.length / 5 - 6); gl.depthMask(true);
  };
  const velo = $('#velo'); let veloAntes = -1;
  const anda = ahora => {
    if (!corre) return; requestAnimationFrame(anda); const dt = sujeta((ahora - antes) / 1000 || .016, 0, .05); antes = ahora; const meta = avance(); if (meta > 1.02 + innerHeight / largo) { corre = false; return; }
    t = mez(t, sujeta(meta), 1 - exp(-dt * 9)); if (Math.abs(t - meta) < 2e-5) t = sujeta(meta); mira = mira.map((x, i) => mez(x, raton[i], 1 - exp(-dt * 3.5))); letras(t);
    const v = Math.round(paso(.968, .998, t) * 100) / 100; if (v !== veloAntes) { veloAntes = v; velo.style.opacity = v; }
    /* Si nada se movió no se vuelve a dibujar: la batería lo agradece */
    const firma = t.toFixed(5) + mira.map(x => x.toFixed(3)); if (firma === ultimo) { cuadros = suma = 0; return; } ultimo = firma;
    if (!forzar) { cuadros++; suma += dt; if (cuadros === 50) { const va = suma / 50; if (previo && va > previo * .88) { tope += .3; fijo = true; previo = 0; mide(); } else if (va > .022 && tope > 1 && !fijo) { previo = va; tope = max(1, tope - .3); mide(); } else if (va > .045 && ++lento > 2) { corre = false; return rinde(); } cuadros = suma = 0; } }
    pinta(t);
  };
  const arranca = () => { if (corre || !listo || document.hidden || avance() > 1 + innerHeight / largo) return; corre = true; antes = performance.now(); cuadros = suma = 0; requestAnimationFrame(anda); };
  const empieza = async () => {
    try {
      const v = lienzo.dataset.v, L = min(gl.getParameter(gl.MAX_TEXTURE_SIZE), innerWidth < 760 ? 2048 : 4096), u = n => `assets/clinica/${n}?v=${v}`;
      PR = programa(VS, FS, ['p', 'n', 'u', 'g']); PQ = programa(VQ, FQ, ['p', 'u']); cuadro = gl.createBuffer(); tvTex = gl.createTexture();
      const [a, b, la, lb, ra, rb, ar] = await Promise.all([geo(u('geo-a.bin')), geo(u('geo-b.bin')), textura(u('luz-a-2048.webp'), 1), textura(u('luz-b-2048.webp'), 1), textura(u('reflejo-a.webp')), textura(u('reflejo-b.webp')), fetch(u('arcada.webp')).then(r => r.blob()).then(createImageBitmap)]);
      A = { ...a, luz: la, ref: ra }; B = { ...b, luz: lb, ref: rb }; arcada = ar; mide(); t = sujeta(avance()); letras(t); listo = true; pinta(t); raiz.classList.remove('espera3d'); raiz.classList.add('con3d'); arranca();
      if (L >= 4096) setTimeout(() => (window.requestIdleCallback || (f => f()))(async () => { try { for (const [g, n] of [[A, 'a'], [B, 'b']]) { g.luz = await textura(u(`luz-${n}-4096.webp`), 1); ultimo = ''; } } catch (e) { /* se queda la versión ligera */ } }), 600);
    } catch (e) { console.warn('Élite: sin 3D.', e.message); rinde(); }
  };
  addEventListener('scroll', arranca, { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) corre = false; else arranca(); });
  let ancla = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancla || innerWidth >= 760) { ancla = innerWidth; if (listo) mide(); } arranca(); }); if (window.ResizeObserver) new ResizeObserver(() => { if (listo) mide(); }).observe(document.body);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { raton = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); corre = listo = false; rinde(); });
  zona.addEventListener('focusin', e => { const x = textos.find(q => q.e.contains(e.target)); if (x && !x.si && raiz.classList.contains('con3d')) scrollTo({ top: y0 + largo * (x.de + x.a) / 2 }); });
  letras(sujeta((mide(), avance()))); raiz.classList.add('espera3d'); if (document.readyState === 'complete') empieza(); else addEventListener('load', empieza);
  if (forzar) window.__pinta = p => { corre = false; t = p; letras(p); pinta(p); };
})();

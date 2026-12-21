/* ===== Laboratorio: representaciones visuales didácticas (SVG generado) ===== */
(function () {
  const V = MG.vis, esc = MG.esc;
  const wrap = (spec, body, extra) => `<figure class="vis v-${spec.t}"><div class="vtitle">${esc(spec.title || '')}</div><div class="vbody">${body}</div>${spec.cap ? `<figcaption>${esc(spec.cap)}</figcaption>` : ''}${extra || ''}</figure>`;
  const R = (seed) => MG.mulberry(seed || 5);

  /* --- PCR / RT-PCR: curvas de amplificación --- */
  V.pcr = function (s) {
    const W = 360, H = 190, L = 34, B = 24, colors = ['#34d399', '#60a5fa', '#fbbf24', '#f472b6', '#c084fc'];
    const X = c => L + c / 40 * (W - L - 8), Y = f => H - B - f * (H - B - 14);
    let g = `<rect width="${W}" height="${H}" fill="#0c1a27" rx="10"/>`;
    for (let c = 0; c <= 40; c += 10) g += `<text x="${X(c)}" y="${H - 8}" fill="#7f97ab" font-size="10" text-anchor="middle">${c}</text><path d="M${X(c)} 10 V${H - B}" stroke="#1d3347"/>`;
    g += `<text x="${W / 2}" y="${H - 0}" fill="#7f97ab" font-size="9" text-anchor="middle">ciclos</text><path d="M${L} ${Y(0.2)} H${W - 8}" stroke="#ef6b6b" stroke-dasharray="4 4"/><text x="${W - 10}" y="${Y(0.2) - 4}" fill="#ef6b6b" font-size="9" text-anchor="end">umbral</text>`;
    const wells = (s.wells || []).concat(s.ic ? [{ n: 'Control interno', ct: s.ic.ct, ic: true }] : []);
    const leg = [];
    wells.forEach((w, i) => {
      const r = R(i + 3), k = 0.8, m = w.ct == null ? null : w.ct + 1.386 / k, col = w.ic ? '#94a3b8' : colors[i % colors.length];
      let d = '';
      for (let c = 0; c <= 40; c += 0.5) { const f = m == null ? 0.02 + r() * 0.015 : 1 / (1 + Math.exp(-k * (c - m))) * 0.98 + 0.01 * r(); d += (c ? 'L' : 'M') + X(c).toFixed(1) + ' ' + Y(f).toFixed(1); }
      g += `<path class="pcrc" d="${d}" fill="none" stroke="${col}" stroke-width="2.4" pathLength="1" style="animation-delay:${i * 0.15}s"/>`;
      leg.push(`<li><i style="background:${col}"></i><b>${esc(w.n)}</b><span class="${w.ct == null ? 'neg' : 'pos'}">${w.ct == null ? 'No detectado' : 'Detectado · Ct ' + w.ct}</span></li>`);
    });
    return wrap(s, `<svg viewBox="0 0 ${W} ${H}" class="vsvg">${g}</svg><ul class="pcrleg">${leg.join('')}</ul>`);
  };

  /* --- Prueba rápida de antígeno (inmunocromatografía) --- */
  V.strip = function (s) {
    const L = s.lines || [{ n: 'C', on: true }, { n: 'T', on: false }];
    let g = `<rect x="6" y="6" width="348" height="104" rx="16" fill="#e9eef2" stroke="#9fb0bd" stroke-width="3"/><rect x="26" y="34" width="250" height="44" rx="8" fill="#fbfdff" stroke="#b8c6d1" stroke-width="2"/><circle cx="312" cy="56" r="16" fill="#d3dde5" stroke="#9fb0bd" stroke-width="2"/>`;
    L.forEach((l, i) => {
      const x = 60 + i * 70;
      g += `<rect class="${l.on ? 'sline on' : 'sline'}" style="animation-delay:${0.5 + i * 0.5}s" x="${x}" y="36" width="9" height="40" fill="${l.on ? '#c4224a' : 'none'}"/><text x="${x + 4}" y="28" font-size="11" text-anchor="middle" fill="#445a6a" font-weight="700">${esc(l.n)}</text>`;
      if (l.lab) g += `<text x="${x + 4}" y="96" font-size="9" text-anchor="middle" fill="#445a6a">${esc(l.lab)}</text>`;
    });
    return wrap(s, `<svg viewBox="0 0 360 116" class="vsvg">${g}</svg>`);
  };

  /* --- Serología / panel de marcadores con índice frente a punto de corte --- */
  V.sero = function (s) {
    const rows = (s.rows || []).map((r, i) => {
      const max = Math.max(r.cut * 3, r.idx * 1.1, 0.01), w = Math.min(100, r.idx / max * 100), c = Math.min(100, r.cut / max * 100);
      return `<div class="serow"><div class="sname">${esc(r.m)}</div><div class="sbar"><i class="${r.idx >= r.cut ? 'pos' : 'neg'}" style="width:${w}%;animation-delay:${i * .08}s"></i><u style="left:${c}%"></u></div><div class="sres ${r.idx >= r.cut ? 'pos' : 'neg'}">${esc(r.res || (r.idx >= r.cut ? 'Reactivo' : 'No reactivo'))}${r.note ? `<small>${esc(r.note)}</small>` : ''}</div></div>`;
    }).join('');
    return wrap(s, `<div class="serpanel">${rows}<div class="sleg"><u></u> punto de corte</div></div>`);
  };

  /* --- Tabla de laboratorio (hemograma, química, LCR…) --- */
  V.table = function (s) {
    const b = (s.rows || []).map(r => `<tr class="${r[3] ? 'fl-' + r[3].replace(/[^A-Za-z]/g, '') : ''}"><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b>${r[3] ? `<em>${esc(r[3])}</em>` : ''}</td><td>${esc(r[2] || '')}</td></tr>`).join('');
    return wrap(s, `<table class="ltab"><thead><tr><th>${esc((s.cols || [])[0] || 'Parámetro')}</th><th>${esc((s.cols || [])[1] || 'Resultado')}</th><th>${esc((s.cols || [])[2] || 'Referencia')}</th></tr></thead><tbody>${b}</tbody></table>`);
  };

  /* --- Informe textual --- */
  V.report = s => wrap(s, `<div class="rep">${(s.lines || []).map(l => `<p>${esc(l)}</p>`).join('')}</div>`);

  /* --- Curvas cinéticas (marcadores en el tiempo) --- */
  V.kin = function (s) {
    const W = 360, H = 200, L = 34, B = 26, T = 14, xmax = s.xmax || 100;
    const X = x => L + x / xmax * (W - L - 10), Y = y => H - B - y * (H - B - T);
    let g = `<rect width="${W}" height="${H}" fill="#0c1a27" rx="10"/><path d="M${L} ${T} V${H - B} H${W - 10}" stroke="#2c455b" fill="none"/>`;
    (s.ticks || []).forEach(t => { g += `<path d="M${X(t)} ${H - B} v4" stroke="#7f97ab"/><text x="${X(t)}" y="${H - 10}" font-size="9" fill="#7f97ab" text-anchor="middle">${t}</text>`; });
    g += `<text x="${W / 2}" y="${H}" font-size="9" fill="#7f97ab" text-anchor="middle">${esc(s.xlab || 'días')}</text>`;
    if (s.win) g += `<rect x="${X(s.win[0])}" y="${T}" width="${X(s.win[1]) - X(s.win[0])}" height="${H - B - T}" fill="#fbbf24" opacity=".13"/><text x="${(X(s.win[0]) + X(s.win[1])) / 2}" y="${T + 12}" font-size="9" fill="#fbbf24" text-anchor="middle">${esc(s.winLab || 'ventana')}</text>`;
    (s.series || []).forEach((q, i) => {
      const d = q.pts.map((p, j) => (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
      g += `<path class="pcrc" d="${d}" fill="none" stroke="${q.c}" stroke-width="2.6" stroke-linejoin="round" pathLength="1" style="animation-delay:${i * .2}s"/>`;
    });
    if (s.mark != null) g += `<path d="M${X(s.mark)} ${T} V${H - B}" stroke="#fff" stroke-dasharray="3 3"/><text x="${X(s.mark) + 4}" y="${T + 22}" font-size="10" fill="#fff">${esc(s.markLab || 'hoy')}</text>`;
    const leg = (s.series || []).map(q => `<li><i style="background:${q.c}"></i><b>${esc(q.n)}</b></li>`).join('');
    return wrap(s, `<svg viewBox="0 0 ${W} ${H}" class="vsvg">${g}</svg><ul class="pcrleg">${leg}</ul>`);
  };

  /* --- Cultivo en placa --- */
  V.culture = function (s) {
    const r = R(s.seed || 9), cols = s.cols || [];
    let g = `<defs><radialGradient id="ag${s.seed || 9}"><stop offset="0" stop-color="${s.agar || '#e8d9a8'}"/><stop offset="1" stop-color="${s.agar2 || '#d9c58b'}"/></radialGradient></defs><circle cx="150" cy="150" r="140" fill="#e8f3f8" opacity=".55" stroke="#a9c2d0" stroke-width="4"/><circle cx="150" cy="150" r="128" fill="url(#ag${s.seed || 9})"/>`;
    const n = s.n || 7;
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 98, x = 150 + Math.cos(a) * d, y = 150 + Math.sin(a) * d, rad = (s.size || 16) * (0.6 + r() * 0.7);
      const c = s.colony || {};
      if (c.tex === 'fuzzy') { g += `<g class="colg" style="animation-delay:${i * .12}s">`; for (let k = 0; k < 9; k++) g += `<circle cx="${x + (r() - .5) * rad * 1.2}" cy="${y + (r() - .5) * rad * 1.2}" r="${rad * (0.5 + r() * .5)}" fill="${c.color || '#f6f6f2'}" opacity=".75"/>`; g += `<circle cx="${x}" cy="${y}" r="${rad * .5}" fill="${c.center || '#e6e0cf'}" opacity=".8"/></g>`; }
      else if (c.tex === 'powder') g += `<g class="colg" style="animation-delay:${i * .12}s"><circle cx="${x}" cy="${y}" r="${rad}" fill="${c.color || '#7fae7a'}"/><circle cx="${x}" cy="${y}" r="${rad * .62}" fill="${c.center || '#5f9a62'}" opacity=".8"/><circle cx="${x}" cy="${y}" r="${rad}" fill="none" stroke="#f1f1e6" stroke-width="2.5" opacity=".9"/></g>`;
      else g += `<circle class="colg" style="animation-delay:${i * .12}s" cx="${x}" cy="${y}" r="${rad * .8}" fill="${c.color || '#f3ead2'}" stroke="rgba(0,0,0,.12)" stroke-width="1.4"/><circle cx="${x - rad * .22}" cy="${y - rad * .25}" r="${rad * .22}" fill="#fff" opacity=".5"/>`;
    }
    if (n === 0) g += `<text x="150" y="154" text-anchor="middle" fill="#8a7a50" font-size="13" opacity=".7">sin desarrollo</text>`;
    return wrap(s, `<svg viewBox="0 0 300 300" class="vsvg sq">${g}</svg>`, `<div class="vmeta">${esc(s.medium || '')}</div>`);
  };

  /* --- Campo microscópico --- */
  const FIELD = { bg: '#e3ecef' };
  V.micro = function (s) {
    const r = R(s.seed || 4), k = s.kind;
    let bg = '#e6edf0', g = '';
    const cell = (x, y, rad, stroke, fill) => { let d = ''; const n = 6 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .3, rr = rad * (0.85 + r() * .3); d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return `<path d="${d}Z" fill="${fill || 'none'}" stroke="${stroke}" stroke-width="1.4"/>`; };
    const hypha = (x, y, a, len, w, col, sept, step, branch, depth) => {
      let out = '', x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      out += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
      if (sept) for (let t = step; t < len - 3; t += step) { const px = x + Math.cos(a) * t, py = y + Math.sin(a) * t, nx = -Math.sin(a) * w * .8, ny = Math.cos(a) * w * .8; out += `<path d="M${(px - nx).toFixed(1)} ${(py - ny).toFixed(1)} L${(px + nx).toFixed(1)} ${(py + ny).toFixed(1)}" stroke="${s.septCol || '#fff'}" stroke-width="1.3"/>`; }
      if (depth > 0) { const ba = branch; out += hypha(x2, y2, a + ba, len * .7, w, col, sept, step, branch, depth - 1) + hypha(x2, y2, a - (s.single ? -ba : ba) * (s.single ? .0 : 1), len * .75, w, col, sept, step, branch, depth - 1); }
      return out;
    };
    if (k === 'koh') {
      bg = '#dde8ea'; for (let i = 0; i < 26; i++) g += cell(r() * 300, r() * 300, 26 + r() * 10, '#9fb3b8', 'rgba(255,255,255,.18)');
      for (let i = 0; i < 4; i++) g += hypha(30 + r() * 80, 40 + r() * 220, -0.5 + r() * 1.0, 110, 4, '#3d5f55', true, 15, 0.7, 1);
    } else if (k === 'candida') {
      bg = '#f2e9f0'; for (let i = 0; i < 16; i++) { const x = 30 + r() * 240, y = 30 + r() * 240; g += `<ellipse cx="${x}" cy="${y}" rx="${9 + r() * 3}" ry="${7 + r() * 3}" fill="#5b3c93" stroke="#3f2a70" stroke-width="1.5" transform="rotate(${r() * 180} ${x} ${y})"/><circle cx="${x + 11}" cy="${y - 6}" r="4.5" fill="#5b3c93"/>`; }
      if (s.pseudo) for (let i = 0; i < 3; i++) g += hypha(40 + r() * 100, 60 + r() * 180, -0.4 + r() * .8, 90, 5, '#5b3c93', false, 20, .6, 0);
      for (let i = 0; i < 24; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${3 + r() * 3}" fill="#e6c9d7" opacity=".8"/>`;
    } else if (k === 'ink') {
      bg = '#16151b'; for (let i = 0; i < 20; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${1 + r() * 2}" fill="#2a2933"/>`;
      for (let i = 0; i < (s.n || 9); i++) { const x = 40 + r() * 220, y = 40 + r() * 220, c = 10 + r() * 6, h = c + 9 + r() * 12; g += `<circle cx="${x}" cy="${y}" r="${h}" fill="#e8e8f0" opacity=".92"/><circle cx="${x}" cy="${y}" r="${c}" fill="#9aa1b5" stroke="#3b4156" stroke-width="2"/><circle cx="${x + c * .9}" cy="${y - c * .7}" r="${c * .42}" fill="#9aa1b5" stroke="#3b4156" stroke-width="1.5"/>`; }
      if (!s.n && s.n === 0) g = '';
    } else if (k === 'gms') {
      bg = '#cfe4c9'; for (let i = 0; i < 30; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${2 + r() * 4}" fill="#aacb9f" opacity=".6"/>`;
      for (let i = 0; i < 16; i++) { const x = 25 + r() * 250, y = 25 + r() * 250, a = r() * 6.28; if (r() > .45) g += `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#151a14" stroke-width="2.6"/><circle cx="${x - 2}" cy="${y - 1}" r="1.4" fill="#151a14"/><circle cx="${x + 3}" cy="${y + 2}" r="1.4" fill="#151a14"/>`; else g += `<path d="M${x + Math.cos(a) * 9} ${y + Math.sin(a) * 9} A9 9 0 1 1 ${x - Math.cos(a) * 9} ${y - Math.sin(a) * 9} Q${x + Math.sin(a) * 2} ${y - Math.cos(a) * 2} ${x + Math.cos(a) * 9} ${y + Math.sin(a) * 9}Z" fill="#151a14" opacity=".92"/>`; }
    } else if (k === 'histo') {
      bg = '#f3d9e2'; for (let i = 0; i < 70; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${2 + r() * 3}" fill="#d9a3bd" opacity=".55"/>`;
      for (let i = 0; i < 5; i++) { const x = 55 + r() * 190, y = 55 + r() * 190; g += `<ellipse cx="${x}" cy="${y}" rx="30" ry="24" fill="#f9e9ef" stroke="#c98ba8" stroke-width="2"/><ellipse cx="${x + 14}" cy="${y - 4}" rx="7" ry="10" fill="#6a3d8c"/>`; for (let j = 0; j < 14; j++) g += `<circle cx="${x - 10 + r() * 24 - 6}" cy="${y - 10 + r() * 22}" r="2.4" fill="#4a2f7a"/><circle cx="${x - 10 + r() * 24 - 6}" cy="${y - 10 + r() * 22}" r="3.8" fill="none" stroke="#fff" stroke-width=".9" opacity=".9"/>`; }
    } else if (k === 'owl') {
      bg = '#f3d9e2'; for (let i = 0; i < 40; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${5 + r() * 4}" fill="#e8b7cd" stroke="#bd7a9f" stroke-width="1.2" opacity=".8"/>`;
      g += `<ellipse cx="150" cy="150" rx="62" ry="55" fill="#f7dfe9" stroke="#b9759a" stroke-width="3"/><ellipse cx="150" cy="148" rx="40" ry="38" fill="#fff" stroke="#8a4a85" stroke-width="3"/><circle cx="150" cy="148" r="22" fill="#5b2d86"/><circle cx="150" cy="148" r="22" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/>`;
    } else if (k === 'tzanck') {
      bg = '#d9dcef'; for (let i = 0; i < 22; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${4 + r() * 3}" fill="#9c8cc7" opacity=".7"/>`;
      g += `<path d="M82 120 Q70 70 130 66 Q200 56 226 108 Q248 170 190 212 Q130 240 92 196 Q64 160 82 120Z" fill="#c1b6e3" stroke="#6b5aa8" stroke-width="3"/>` + [[120, 120], [168, 108], [190, 160], [136, 176], [96, 158]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="21" fill="#a89bd9" stroke="#4d3d8b" stroke-width="3"/><circle cx="${p[0]}" cy="${p[1]}" r="21" fill="none" stroke="#e9e5fa" stroke-width="1.6" opacity=".6"/>`).join('');
    } else if (k === 'mucor') {
      bg = s.stain === 'gms' ? '#cfe4c9' : '#f3e0e8'; const col = s.stain === 'gms' ? '#1a2018' : '#d9a8c0', ed = s.stain === 'gms' ? '#1a2018' : '#a35c86';
      const rib = (x, y, a, len, w, d) => { const x2 = x + Math.cos(a) * len + (r() - .5) * 16, y2 = y + Math.sin(a) * len + (r() - .5) * 16; let o = `<path d="M${x} ${y} Q${(x + x2) / 2 + (r() - .5) * 26} ${(y + y2) / 2 + (r() - .5) * 26} ${x2} ${y2}" stroke="${ed}" stroke-width="${w + 3}" fill="none" stroke-linecap="round"/><path d="M${x} ${y} Q${(x + x2) / 2 + 3} ${(y + y2) / 2 + 3} ${x2} ${y2}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity=".85"/>`; if (d > 0) { o += rib(x2, y2, a + 1.5708, len * .8, w, d - 1); o += rib(x2, y2, a - .2, len * .9, w, d - 1); } return o; };
      g += rib(30, 60, .5, 100, 13, 2) + rib(40, 230, -.4, 110, 14, 2) + rib(180, 40, 1.6, 90, 12, 1);
    } else if (k === 'asper') {
      bg = s.stain === 'gms' ? '#cfe4c9' : '#f3e0e8'; const col = s.stain === 'gms' ? '#151a14' : '#8c4c78';
      const br = (x, y, a, len, d) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; let o = `<path d="M${x} ${y} L${x2} ${y2}" stroke="${col}" stroke-width="5.2" stroke-linecap="round"/>`; for (let t = 14; t < len - 4; t += 15) o += `<path d="M${x + Math.cos(a) * t - Math.sin(a) * 4} ${y + Math.sin(a) * t + Math.cos(a) * 4} l${Math.sin(a) * 8} ${-Math.cos(a) * 8}" stroke="${bg}" stroke-width="1.4"/>`; if (d > 0) { o += br(x2, y2, a + .75, len * .75, d - 1) + br(x2, y2, a - .75, len * .75, d - 1); } return o; };
      g += br(20, 150, 0, 88, 3) + br(40, 40, .6, 70, 2) + br(40, 270, -.6, 70, 2);
    } else if (k === 'sphere') {
      bg = '#f3d9e2'; for (let i = 0; i < 30; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${2 + r() * 3}" fill="#d9a3bd" opacity=".5"/>`;
      g += `<circle cx="150" cy="140" r="62" fill="#fbeaf0" stroke="#7a3f8a" stroke-width="6"/>`; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 50; g += `<circle cx="${150 + Math.cos(a) * d}" cy="${140 + Math.sin(a) * d}" r="${3.4 + r() * 1.4}" fill="#8a56b2" stroke="#5b3585" stroke-width=".8"/>`; }
      g += `<circle cx="62" cy="236" r="22" fill="#fbeaf0" stroke="#7a3f8a" stroke-width="4"/><circle cx="250" cy="236" r="30" fill="#fbeaf0" stroke="#7a3f8a" stroke-width="4"/>`;
    } else if (k === 'rose') {
      bg = '#cfe3f2'; g += `<path d="M20 240 Q90 190 150 150 T270 40" stroke="#3b5ea8" stroke-width="3" fill="none"/>`; [[70, 215], [120, 175], [180, 130], [228, 80]].forEach(p => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g += `<ellipse cx="${p[0] + Math.cos(a) * 15}" cy="${p[1] + Math.sin(a) * 15}" rx="8" ry="4.6" fill="#7da0de" stroke="#2f4f9a" stroke-width="1.2" transform="rotate(${a * 57.3} ${p[0] + Math.cos(a) * 15} ${p[1] + Math.sin(a) * 15})"/>`; } g += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#3b5ea8"/>`; });
    } else if (k === 'negri') {
      bg = '#f3d9e2'; g += `<path d="M90 90 Q130 40 190 70 Q240 110 220 170 Q190 230 120 210 Q70 180 90 90Z" fill="#c9a2d6" stroke="#6b3d86" stroke-width="3"/><circle cx="150" cy="130" r="26" fill="#e6d3ef" stroke="#4b2a72" stroke-width="3"/><circle cx="150" cy="130" r="9" fill="#6a3d8c"/>`; [[112, 152, 8], [190, 112, 7], [176, 172, 6]].forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="#d9467a" stroke="#a02a58" stroke-width="1.6"/>`);
    } else if (k === 'smear') {
      bg = '#f2dcd8'; for (let i = 0; i < 60; i++) { const x = r() * 300, y = r() * 300; g += `<circle cx="${x}" cy="${y}" r="8" fill="#e58a86" stroke="#c96a68" stroke-width="1.2" opacity=".9"/>`; }
      [[100, 110], [200, 190]].forEach(p => g += `<path d="M${p[0] - 40} ${p[1]} Q${p[0] - 38} ${p[1] - 44} ${p[0]} ${p[1] - 42} Q${p[0] + 46} ${p[1] - 40} ${p[0] + 44} ${p[1] + 6} Q${p[0] + 40} ${p[1] + 46} ${p[0]} ${p[1] + 42} Q${p[0] - 44} ${p[1] + 40} ${p[0] - 40} ${p[1]}Z" fill="#8f8fd1" stroke="#4d4d9a" stroke-width="2.4" opacity=".92"/><ellipse cx="${p[0]}" cy="${p[1]}" rx="22" ry="20" fill="#5a4fa0"/>`);
    } else if (k === 'coilo') {
      bg = '#f3dce6'; [[90, 90], [200, 100], [140, 190], [230, 220], [70, 230]].forEach(p => g += `<ellipse cx="${p[0]}" cy="${p[1]}" rx="40" ry="34" fill="#f9e8ee" stroke="#b97ca0" stroke-width="2"/><ellipse cx="${p[0]}" cy="${p[1]}" rx="22" ry="19" fill="#fff" opacity=".9"/><ellipse cx="${p[0]}" cy="${p[1]}" rx="11" ry="10" fill="#4a2a78"/>`);
    } else if (k === 'tricrom') {
      bg = '#d6e8de'; for (let i = 0; i < 34; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${2 + r() * 5}" fill="#9fc6b3" opacity=".6"/>`;
      for (let i = 0; i < 22; i++) { const x = 20 + r() * 260, y = 20 + r() * 260; g += `<ellipse cx="${x}" cy="${y}" rx="7" ry="4.6" fill="#ffd6dc" stroke="#d11d63" stroke-width="1.6" transform="rotate(${r() * 180} ${x} ${y})"/><path d="M${x - 4} ${y} h8" stroke="#d11d63" stroke-width="1.4" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
    } else if (k === 'plasmo') {
      bg = '#f4e0dc'; for (let i = 0; i < 54; i++) { const x = 14 + r() * 272, y = 14 + r() * 272, inf = i % 4 === 0; g += `<circle cx="${x}" cy="${y}" r="13" fill="#e9a7a2" stroke="#c96a68" stroke-width="1.2"/>`; if (inf) g += `<circle cx="${x - 2}" cy="${y}" r="5.5" fill="none" stroke="#5a3d9a" stroke-width="2.2"/><circle cx="${x + 3}" cy="${y - 3}" r="2" fill="#5a3d9a"/>`; }
      g += `<ellipse cx="220" cy="236" rx="10" ry="30" fill="#bda3d9" stroke="#5a3d9a" stroke-width="2" transform="rotate(35 220 236)"/>`;
    } else if (k === 'afb') {
      bg = '#cfe0f0'; for (let i = 0; i < 40; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="${2 + r() * 4}" fill="#a9c4de" opacity=".7"/>`;
      for (let i = 0; i < 16; i++) { const x = 30 + r() * 240, y = 30 + r() * 240; g += `<rect x="${x}" y="${y}" width="20" height="5" rx="2.5" fill="#d0202e" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
    } else if (k === 'dark') {
      bg = '#07090c'; for (let i = 0; i < 3; i++) { const x = 60 + i * 80 + r() * 30, y = 90 + r() * 110; let d = `M${x} ${y}`; for (let j = 1; j <= 8; j++) d += ` q${j % 2 ? 6 : -6} -8 ${12} 0`; g += `<path d="${d}" fill="none" stroke="#f1f5f9" stroke-width="2.6" stroke-linecap="round" transform="rotate(${r() * 60 - 30} ${x + 50} ${y})"/>`; }
      for (let i = 0; i < 30; i++) g += `<circle cx="${r() * 300}" cy="${r() * 300}" r="1.3" fill="#64748b" opacity=".5"/>`;
    } else if (k === 'gram') {
      bg = '#f3ecf1'; const pm = s.pmn || 0; for (let i = 0; i < pm; i++) { const x = 30 + r() * 240, y = 30 + r() * 240; g += `<circle cx="${x}" cy="${y}" r="14" fill="#e9b9d6" stroke="#b97aa4"/><circle cx="${x - 5}" cy="${y}" r="5" fill="#a3417d"/><circle cx="${x + 3}" cy="${y - 5}" r="5" fill="#a3417d"/><circle cx="${x + 6}" cy="${y + 4}" r="5" fill="#a3417d"/>`; }
      const m = s.morph || 'none', col = s.gram === 'neg' ? '#d9457a' : '#4b2b8f';
      for (let i = 0; i < (m === 'none' ? 0 : 26); i++) { const x = 30 + r() * 240, y = 30 + r() * 240; if (m === 'bacilli') g += `<rect x="${x}" y="${y}" width="14" height="5" rx="2.5" fill="${col}" transform="rotate(${r() * 180} ${x} ${y})"/>`; else g += `<circle cx="${x}" cy="${y}" r="4" fill="${col}"/><circle cx="${x + 7}" cy="${y + 2}" r="4" fill="${col}"/>`; }
      if (m === 'none') g += `<text x="150" y="156" text-anchor="middle" font-size="12" fill="#8a7a88" opacity=".8">sin microorganismos visibles</text>`;
    }
    g = `<rect width="300" height="300" fill="${bg}"/>` + g;
    return wrap(s, `<div class="scope"><svg viewBox="0 0 300 300" class="vsvg sq"><defs><clipPath id="cp${s.seed || 4}"><circle cx="150" cy="150" r="146"/></clipPath><radialGradient id="vg${s.seed || 4}"><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs><g clip-path="url(#cp${s.seed || 4})">${g}<rect width="300" height="300" fill="url(#vg${s.seed || 4})"/></g><circle cx="150" cy="150" r="146" fill="none" stroke="#10202d" stroke-width="8"/></svg></div>`, `<div class="vmeta">${esc(s.stainName || '')}</div>`);
  };

  /* --- Imagen torácica esquemática (Rx / TC) --- */
  V.chest = function (s) {
    const p = s.pattern || 'normal', r = R(s.seed || 2), ct = s.mode === 'ct';
    let g = `<rect width="300" height="240" fill="${ct ? '#0b0d10' : '#101820'}" rx="10"/>`;
    const lungL = 'M42 40 Q98 22 128 52 Q140 130 120 200 Q84 214 52 190 Q26 120 42 40Z', lungR = 'M258 40 Q202 22 172 52 Q160 130 180 200 Q216 214 248 190 Q274 120 258 40Z';
    g += `<g fill="${ct ? '#1b1f24' : '#2a3947'}" opacity=".9"><path d="${lungL}"/><path d="${lungR}"/></g>`;
    if (!ct) g += `<path d="M150 20 V210" stroke="#c6d3de" stroke-width="22" opacity=".42" stroke-linecap="round"/><g stroke="#c6d3de" stroke-width="3" opacity=".25" fill="none"><path d="M120 60 Q70 70 38 100M120 90 Q70 100 36 134M120 120 Q74 132 38 166M180 60 Q230 70 262 100M180 90 Q230 100 264 134M180 120 Q226 132 262 166"/></g>`;
    const blob = (x, y, rad, op, col) => { let d = ''; for (let i = 0; i < 6; i++) d += `<circle cx="${x + (r() - .5) * rad * 1.3}" cy="${y + (r() - .5) * rad * 1.3}" r="${rad * (.5 + r() * .5)}" fill="${col || '#cfe0ee'}" opacity="${op}"/>`; return d; };
    if (p === 'ground') { [[84, 80], [78, 130], [100, 160], [216, 80], [222, 130], [200, 162]].forEach(q => g += blob(q[0], q[1], 24, .2)); }
    else if (p === 'interstitial') g += [...Array(60)].map(() => `<circle cx="${40 + r() * 220}" cy="${50 + r() * 150}" r="${1.2 + r() * 2}" fill="#cfe0ee" opacity=".35"/>`).join('');
    else if (p === 'lobar') g += blob(224, 150, 30, .42);
    else if (p === 'bilateral') [[86, 130], [214, 130], [90, 80], [212, 82], [92, 170], [208, 168]].forEach(q => g += blob(q[0], q[1], 26, .34));
    else if (p === 'halo') g += `<circle cx="${ct ? 100 : 92}" cy="98" r="22" fill="#e6eef5" opacity=".75"/><circle cx="${ct ? 100 : 92}" cy="98" r="34" fill="#cfe0ee" opacity=".22"/>` + blob(206, 150, 14, .22);
    else if (p === 'reversehalo') g += `<circle cx="214" cy="110" r="32" fill="#cfe0ee" opacity=".16"/><circle cx="214" cy="110" r="32" fill="none" stroke="#e6eef5" stroke-width="7" opacity=".8"/>`;
    else if (p === 'effusion') g += `<path d="M258 150 Q240 130 200 150 L190 205 Q235 215 250 190Z" fill="#cfe0ee" opacity=".55"/>`;
    else if (p === 'cavity') g += `<circle cx="90" cy="92" r="26" fill="#e6eef5" opacity=".55"/><circle cx="90" cy="92" r="14" fill="${ct ? '#0b0d10' : '#101820'}"/><path d="M80 82 Q92 70 102 84" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>`;
    else if (p === 'nodules') [[80, 80], [100, 150], [210, 100], [222, 170], [190, 70]].forEach(q => g += `<circle cx="${q[0]}" cy="${q[1]}" r="${5 + r() * 4}" fill="#e6eef5" opacity=".8"/>`);
    else if (p === 'hilar') g += `<circle cx="112" cy="92" r="16" fill="#e6eef5" opacity=".6"/><circle cx="190" cy="92" r="14" fill="#e6eef5" opacity=".55"/><circle cx="150" cy="82" r="12" fill="#e6eef5" opacity=".5"/>`;
    g += `<text x="12" y="20" fill="#7f97ab" font-size="11" font-family="monospace">${ct ? 'TC · corte axial' : 'Rx PA'}</text><text x="270" y="230" fill="#7f97ab" font-size="11" font-family="monospace" text-anchor="end">D</text>`;
    return wrap(s, `<svg viewBox="0 0 300 240" class="vsvg">${g}</svg>`);
  };

  /* --- Cerebro (RM axial esquemática) --- */
  V.brain = function (s) {
    const p = s.pattern; let g = `<rect width="300" height="240" fill="#0b0d10" rx="10"/><ellipse cx="150" cy="120" rx="108" ry="92" fill="#4a4f57"/><ellipse cx="150" cy="120" rx="98" ry="82" fill="#5a606a"/><path d="M150 40 V200" stroke="#2a2e34" stroke-width="3"/><ellipse cx="150" cy="116" rx="10" ry="30" fill="#1b2430"/>`;
    const glow = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#f4f6fa" opacity=".78"/>`;
    if (p === 'temporal') g += glow(78, 130, 26, 38) + glow(116, 108, 12, 16);
    else if (p === 'ribbon') g += `<path d="M60 90 Q150 20 240 90" stroke="#f4f6fa" stroke-width="9" fill="none" opacity=".7"/><path d="M62 150 Q76 190 110 190" stroke="#f4f6fa" stroke-width="8" fill="none" opacity=".6"/>`;
    else if (p === 'pulvinar') g += glow(124, 150, 9, 14) + glow(176, 150, 9, 14);
    g += `<text x="12" y="20" fill="#7f97ab" font-size="11" font-family="monospace">RM · FLAIR / DWI</text>`;
    return wrap(s, `<svg viewBox="0 0 300 240" class="vsvg">${g}</svg>`);
  };

  /* --- Hallazgo cutáneo / exploración (ilustración) --- */
  V.skin = function (s) {
    const r = R(s.seed || 3), k = s.kind; let bg = '#f0c9a6', g = '';
    const tone = ['#f7d9c0', '#eebb97', '#cf9468', '#a8704a'][s.skin == null ? 1 : s.skin]; bg = tone;
    if (k === 'rash') for (let i = 0; i < 60; i++) g += `<circle cx="${r() * 300}" cy="${r() * 220}" r="${3 + r() * 4}" fill="#d64a42" opacity=".62"/>`;
    else if (k === 'lace') { for (let i = 0; i < 14; i++) { const x = 20 + r() * 260, y = 20 + r() * 180; g += `<circle cx="${x}" cy="${y}" r="${14 + r() * 8}" fill="none" stroke="#d6574d" stroke-width="5" opacity=".55"/>`; } }
    else if (k === 'ring') g += `<circle cx="150" cy="110" r="70" fill="none" stroke="#c4473f" stroke-width="12" opacity=".7"/><circle cx="150" cy="110" r="58" fill="${tone}" opacity=".6"/>` + [...Array(60)].map(() => { const a = r() * 6.28, d = 62 + r() * 12; return `<circle cx="${150 + Math.cos(a) * d}" cy="${110 + Math.sin(a) * d}" r="1.8" fill="#fff" opacity=".8"/>`; }).join('');
    else if (k === 'vesicles') { g += `<path d="M0 150 Q150 60 300 120 L300 170 Q150 110 0 200Z" fill="#e0645a" opacity=".35"/>`; for (let i = 0; i < 24; i++) { const t = r(), x = t * 300, y = 150 - Math.sin(t * 3.14) * 62 + (r() - .5) * 40 + t * 20; g += `<circle cx="${x}" cy="${y}" r="${4 + r() * 3.5}" fill="#fff6f2" stroke="#c9514a" stroke-width="1.8"/>`; } }
    else if (k === 'koplik') { bg = '#e58c8f'; g += `<path d="M0 0 H300 V220 H0Z" fill="#e58c8f"/><ellipse cx="220" cy="130" rx="90" ry="70" fill="#d77276" opacity=".6"/>`; for (let i = 0; i < 22; i++) g += `<circle cx="${150 + r() * 120}" cy="${100 + r() * 70}" r="${2 + r() * 1.8}" fill="#f6f6ee"/>`; g += `<circle cx="60" cy="60" r="30" fill="#f2f0ea" opacity=".5"/>`; }
    else if (k === 'nodules') { g += `<path d="M20 180 Q90 120 150 120 T280 40" stroke="#c9514a" stroke-width="6" fill="none" opacity=".4"/>`; [[40, 170], [90, 140], [150, 118], [210, 80], [262, 46]].forEach((p, i) => g += `<circle cx="${p[0]}" cy="${p[1]}" r="${12 - i}" fill="#c9524e" stroke="#8d2f2f" stroke-width="2"/><circle cx="${p[0] - 3}" cy="${p[1] - 3}" r="2.6" fill="#fff" opacity=".6"/>`); }
    else if (k === 'scalp') { bg = tone; g += `<path d="M0 0 H300 V220 H0Z" fill="${tone}"/>`; for (let i = 0; i < 140; i++) g += `<path d="M${r() * 300} ${r() * 220} l${(r() - .5) * 14} ${(r() - .5) * 14}" stroke="#2e2118" stroke-width="2"/>`; g += `<ellipse cx="150" cy="110" rx="72" ry="56" fill="#d8d0c6" opacity=".85"/>` + [...Array(18)].map(() => `<path d="M${100 + r() * 100} ${70 + r() * 80} l${(r() - .5) * 6} -4" stroke="#2e2118" stroke-width="2"/>`).join('') + `<circle cx="150" cy="110" r="72" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`; }
    else if (k === 'petechiae') for (let i = 0; i < 70; i++) g += `<circle cx="${r() * 300}" cy="${r() * 220}" r="${1.6 + r() * 2.6}" fill="#8c1f35" opacity=".85"/>`;
    else if (k === 'kaposi') { [[80, 100, 34, 22], [190, 70, 40, 24], [210, 160, 30, 20]].forEach(p => g += `<ellipse cx="${p[0]}" cy="${p[1]}" rx="${p[2]}" ry="${p[3]}" fill="#6a2b6e" opacity=".85" stroke="#4a1d4d" stroke-width="2"/>`); }
    else if (k === 'micetoma') { g += `<path d="M20 180 Q70 40 150 60 Q250 40 285 170 Q150 220 20 180Z" fill="${tone}" stroke="#8a5a3a" stroke-width="4"/>`; [[100, 110], [140, 90], [190, 120], [150, 150], [220, 150]].forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#3a1d16"/><circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#f3e3a0"/>`); }
    else if (k === 'verrucous') { g += `<path d="M30 190 Q60 40 170 56 Q270 60 280 180Z" fill="#b66a52" stroke="#7b3a2b" stroke-width="3"/>` + [...Array(40)].map(() => `<circle cx="${60 + r() * 190}" cy="${70 + r() * 110}" r="${3 + r() * 4}" fill="#5e2a22" opacity=".8"/>`).join(''); }
    else if (k === 'escara') { g += `<path d="M30 40 Q150 -10 270 40 L260 190 Q150 230 40 190Z" fill="#d38a86" opacity=".7"/><path d="M110 50 Q150 80 190 50 L180 120 Q150 150 120 120Z" fill="#1c1517"/>`; }
    else if (k === 'jaund') { bg = '#e3cf6a'; g += `<ellipse cx="150" cy="110" rx="100" ry="56" fill="#f7f4e4"/><ellipse cx="150" cy="110" rx="100" ry="56" fill="#e8d24a" opacity=".85"/><circle cx="150" cy="110" r="30" fill="#2a1d16"/><circle cx="142" cy="102" r="6" fill="#fff"/>`; }
    return wrap(s, `<svg viewBox="0 0 300 220" class="vsvg"><rect width="300" height="220" fill="${bg}" rx="10"/>${g}</svg>`, '<div class="vmeta">Ilustración didáctica</div>');
  };

  V.render = function (spec) { const f = V[spec.t]; if (!f) return `<div class="rep">${esc(spec.title || 'Resultado')}</div>`; return f(spec); };
})();

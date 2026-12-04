/* ===== Arte: personajes caricaturizados, escenarios e iconos (SVG original) ===== */
MG.art.skins = ['#f7d9c0', '#eebb97', '#cf9468', '#a8704a', '#7b4b2f'];

MG.art.char = function (o) {
  o = Object.assign({ age: 'adult', sex: 'm', skin: 1, hair: '#3a2a20', style: 'short', glasses: false, shirt: '#5b8def', mood: 'calm', fx: [], gown: false, coat: false, beard: false }, o);
  const sk = MG.art.skins[o.skin] || MG.art.skins[1];
  const shade = 'rgba(80,40,20,.14)';
  const baby = o.age === 'baby', child = o.age === 'child', elder = o.age === 'elder';
  const hr = o.age === 'elder' ? (o.hairElder || '#d8dde2') : o.hair;
  const sc = baby ? 0.78 : child ? 0.84 : o.age === 'teen' ? 0.94 : 1;
  const m = o.mood, fx = o.fx || [];
  let s = `<svg class="char" viewBox="0 0 240 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g transform="translate(${120 * (1 - sc)} ${300 * (1 - sc)}) scale(${sc})">`;
  /* pelo trasero */
  if (o.style === 'long') s += `<path d="M68 112 Q60 46 120 44 Q180 46 172 112 L180 200 L60 200Z" fill="${hr}"/>`;
  if (o.style === 'bunback') s += `<circle cx="120" cy="40" r="19" fill="${hr}"/>`;
  /* cuerpo */
  if (baby) {
    s += `<path d="M34 300 Q36 196 84 184 L156 184 Q204 196 206 300Z" fill="#f4f1e6"/><path d="M60 216 Q120 252 180 216" stroke="#d9d3bf" stroke-width="3" fill="none"/><path d="M52 248 Q120 286 188 248" stroke="#d9d3bf" stroke-width="3" fill="none"/>`;
  } else {
    const col = o.coat ? '#f7fbff' : o.gown ? '#bcd7ee' : o.shirt;
    s += `<path d="M26 300 Q30 202 84 188 L156 188 Q210 202 214 300Z" fill="${col}"/>`;
    if (o.gown) s += `<g fill="#8fb4d6" opacity=".7"><circle cx="70" cy="240" r="3"/><circle cx="110" cy="262" r="3"/><circle cx="150" cy="238" r="3"/><circle cx="176" cy="268" r="3"/><circle cx="92" cy="286" r="3"/></g><path d="M96 190 L120 214 L144 190" fill="none" stroke="#8fb4d6" stroke-width="3"/>`;
    else if (o.coat) s += `<path d="M96 190 L120 262 L144 190 L130 188 L120 208 L110 188Z" fill="#dce8f2"/><path d="M92 214 Q92 252 120 256 Q148 252 148 214" fill="none" stroke="#2f3b4a" stroke-width="4"/><circle cx="120" cy="262" r="7" fill="#9aa9b8"/>`;
    else s += `<path d="M98 190 L120 212 L142 190" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="4"/>`;
  }
  /* cuello */
  s += `<rect x="104" y="158" width="32" height="36" rx="12" fill="${sk}"/><path d="M104 176 Q120 188 136 176 L136 190 L104 190Z" fill="${shade}"/>`;
  /* orejas + cabeza */
  const hw = baby ? 52 : 46, hh = baby ? 48 : 52, cy = baby ? 118 : 112;
  s += `<ellipse cx="${120 - hw}" cy="${cy + 6}" rx="8" ry="12" fill="${sk}"/><ellipse cx="${120 + hw}" cy="${cy + 6}" rx="8" ry="12" fill="${sk}"/>`;
  s += `<ellipse cx="120" cy="${cy}" rx="${hw}" ry="${hh}" fill="${sk}"/>`;
  /* tintes de enfermedad */
  if (fx.includes('jaund')) s += `<ellipse cx="120" cy="${cy}" rx="${hw}" ry="${hh}" fill="#e4c93a" opacity=".38"/>`;
  if (fx.includes('pale')) s += `<ellipse cx="120" cy="${cy}" rx="${hw}" ry="${hh}" fill="#9bb0c4" opacity=".34"/>`;
  if (m === 'crit') s += `<ellipse cx="120" cy="${cy}" rx="${hw}" ry="${hh}" fill="#8aa0b4" opacity=".3"/>`;
  if (fx.includes('flush') || m === 'ill') s += `<circle cx="92" cy="${cy + 26}" r="12" fill="#ff6b6b" opacity=".38"/><circle cx="148" cy="${cy + 26}" r="12" fill="#ff6b6b" opacity=".38"/>`;
  if (fx.includes('parotid')) s += `<ellipse cx="164" cy="${cy + 24}" rx="17" ry="24" fill="${sk}" stroke="rgba(180,70,50,.35)" stroke-width="2"/><ellipse cx="162" cy="${cy + 26}" rx="9" ry="14" fill="#e88970" opacity=".28"/>`;
  if (fx.includes('rash')) { let r = MG.mulberry(7), d = ''; for (let i = 0; i < 26; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 0.9; d += `<circle cx="${120 + Math.cos(a) * hw * rr}" cy="${cy + 4 + Math.sin(a) * hh * rr}" r="${2 + r() * 2.2}" fill="#d9493f" opacity=".75"/>`; } s += d; }
  if (fx.includes('lace')) s += `<g fill="#e0645a" opacity=".5"><circle cx="90" cy="${cy + 22}" r="14"/><circle cx="150" cy="${cy + 22}" r="14"/></g><g stroke="#fff" stroke-width="2" opacity=".6"><path d="M80 ${cy + 20} h20 M140 ${cy + 20} h20"/></g>`;
  if (fx.includes('vesic')) { let r = MG.mulberry(11), d = ''; for (let i = 0; i < 9; i++) d += `<circle cx="${68 + r() * 22}" cy="${cy - 24 + r() * 30}" r="${2.4 + r() * 1.6}" fill="#fff" stroke="#c9514a" stroke-width="1.5"/>`; s += `<ellipse cx="80" cy="${cy - 10}" rx="17" ry="24" fill="#e57368" opacity=".28"/>` + d; }
  if (fx.includes('periorb')) s += `<ellipse cx="142" cy="${cy}" rx="17" ry="13" fill="#b46f9c" opacity=".42"/>`;
  /* ojos */
  const ey = cy;
  const blink = 'class="eyes"';
  const red = fx.includes('conj');
  s += `<g ${blink}><ellipse cx="98" cy="${ey}" rx="10" ry="11" fill="${fx.includes('jaund') ? '#efe38b' : red ? '#ffd2cc' : '#fff'}"/><ellipse cx="142" cy="${ey}" rx="10" ry="11" fill="${fx.includes('jaund') ? '#efe38b' : red ? '#ffd2cc' : '#fff'}"/>`;
  if (red) s += `<path d="M90 ${ey} l6 -2 M104 ${ey + 3} l-6 -1 M134 ${ey} l6 -2 M148 ${ey + 3} l-6 -1" stroke="#e24c43" stroke-width="1.2"/>`;
  if (m !== 'crit') s += `<circle cx="${m === 'confused' ? 101 : 99}" cy="${ey + 1}" r="5" fill="#2a1d16"/><circle cx="${m === 'confused' ? 137 : 141}" cy="${ey + 1}" r="5" fill="#2a1d16"/><circle cx="101" cy="${ey - 1}" r="1.8" fill="#fff"/><circle cx="143" cy="${ey - 1}" r="1.8" fill="#fff"/>`;
  s += `</g>`;
  if (m === 'ill' || m === 'dyspnea') s += `<path d="M86 ${ey - 12} Q98 ${ey - 8} 110 ${ey - 12} L110 ${ey - 1} L86 ${ey - 1}Z M130 ${ey - 12} Q142 ${ey - 8} 154 ${ey - 12} L154 ${ey - 1} L130 ${ey - 1}Z" fill="${sk}"/><path d="M86 ${ey - 1} h24 M130 ${ey - 1} h24" stroke="#2a1d16" stroke-width="2"/>`;
  if (m === 'crit') s += `<path d="M88 ${ey} Q98 ${ey + 5} 108 ${ey} M132 ${ey} Q142 ${ey + 5} 152 ${ey}" stroke="#2a1d16" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  /* cejas */
  const brow = { calm: ['M86 %y Q98 %y2 110 %y', 'M130 %y Q142 %y2 154 %y'], worried: ['M86 %y1 Q98 %y2 110 %y3', 'M130 %y3 Q142 %y2 154 %y1'], better: ['M86 %y Q98 %y2 110 %y', 'M130 %y Q142 %y2 154 %y'] }[m] || null;
  const by = ey - 22;
  let b1, b2;
  if (m === 'worried' || m === 'dyspnea' || m === 'pain') { b1 = `M86 ${by + 4} Q98 ${by - 2} 110 ${by - 5}`; b2 = `M130 ${by - 5} Q142 ${by - 2} 154 ${by + 4}`; }
  else if (m === 'confused') { b1 = `M86 ${by} Q98 ${by - 6} 110 ${by + 1}`; b2 = `M130 ${by + 3} Q142 ${by + 1} 154 ${by + 5}`; }
  else if (m === 'ill' || m === 'crit') { b1 = `M86 ${by + 2} Q98 ${by + 3} 110 ${by - 2}`; b2 = `M130 ${by - 2} Q142 ${by + 3} 154 ${by + 2}`; }
  else { b1 = `M86 ${by + 1} Q98 ${by - 4} 110 ${by + 1}`; b2 = `M130 ${by + 1} Q142 ${by - 4} 154 ${by + 1}`; }
  s += `<path d="${b1}" stroke="${hr}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="${b2}" stroke="${hr}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  if (elder) s += `<path d="M82 ${ey + 8} q-4 4 -8 3 M158 ${ey + 8} q4 4 8 3 M96 ${cy - 34} h28 M112 ${cy - 40} h20" stroke="rgba(90,50,30,.28)" stroke-width="1.6" fill="none"/>`;
  /* nariz */
  s += `<path d="M120 ${ey + 6} q-6 20 -2 24 q4 2 8 0" stroke="rgba(110,60,40,.45)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  /* boca */
  const my = cy + 42, lipc = fx.includes('cyan') ? '#5d7fc4' : '#b5453c';
  let mouth;
  if (m === 'dyspnea') mouth = `<ellipse cx="120" cy="${my}" rx="9" ry="7" fill="#5a1e1a"/><ellipse cx="120" cy="${my - 1}" rx="9" ry="7" fill="none" stroke="${lipc}" stroke-width="2.5"/>`;
  else if (m === 'crit') mouth = `<path d="M108 ${my + 2} Q120 ${my + 6} 132 ${my + 2}" stroke="${lipc}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  else if (m === 'better' || m === 'happy') mouth = `<path d="M104 ${my - 3} Q120 ${my + 14} 136 ${my - 3}" stroke="${lipc}" stroke-width="4" fill="#fff" stroke-linecap="round"/>`;
  else if (m === 'worried' || m === 'pain') mouth = `<path d="M106 ${my + 5} Q113 ${my - 2} 120 ${my + 3} Q127 ${my + 8} 134 ${my + 1}" stroke="${lipc}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  else if (m === 'confused') mouth = `<path d="M106 ${my + 2} q7 -5 14 0 t14 0" stroke="${lipc}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  else if (m === 'ill') mouth = `<path d="M108 ${my + 4} Q120 ${my - 1} 132 ${my + 4}" stroke="${lipc}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
  else mouth = `<path d="M106 ${my - 1} Q120 ${my + 9} 134 ${my - 1}" stroke="${lipc}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
  s += mouth;
  if (o.beard) s += `<path d="M78 ${cy + 22} Q80 ${cy + 62} 120 ${cy + 66} Q160 ${cy + 62} 162 ${cy + 22} Q146 ${cy + 40} 120 ${cy + 36} Q94 ${cy + 40} 78 ${cy + 22}Z" fill="${hr}" opacity=".92"/>` + mouth;
  /* pelo frontal */
  if (!baby) {
    if (o.style === 'short' || o.style === 'long' || o.style === 'bunback') s += `<path d="M72 ${cy - 8} Q70 ${cy - 62} 120 ${cy - 62} Q170 ${cy - 62} 168 ${cy - 8} Q158 ${cy - 36} 120 ${cy - 38} Q84 ${cy - 36} 72 ${cy - 8}Z" fill="${hr}"/>`;
    if (o.style === 'curly') { let d = ''; for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; d += `<circle cx="${120 + Math.cos(a) * 46}" cy="${cy - 8 + Math.sin(a) * 52}" r="14" fill="${hr}"/>`; } s += d + `<path d="M76 ${cy - 14} Q120 ${cy - 46} 164 ${cy - 14} Q150 ${cy - 34} 120 ${cy - 36} Q90 ${cy - 34} 76 ${cy - 14}Z" fill="${hr}"/>`; }
    if (o.style === 'side' || (elder && o.style === 'bald')) s += `<path d="M74 ${cy - 6} Q70 ${cy - 30} 82 ${cy - 34} Q76 ${cy - 14} 80 ${cy + 8}Z M166 ${cy - 6} Q170 ${cy - 30} 158 ${cy - 34} Q164 ${cy - 14} 160 ${cy + 8}Z" fill="${hr}"/>`;
  } else s += `<path d="M112 ${cy - 52} Q120 ${cy - 70} 130 ${cy - 54} Q122 ${cy - 56} 112 ${cy - 52}Z" fill="${hr}"/>`;
  if (o.glasses) s += `<g fill="rgba(255,255,255,.18)" stroke="#2b333d" stroke-width="3"><circle cx="98" cy="${ey}" r="15"/><circle cx="142" cy="${ey}" r="15"/></g><path d="M113 ${ey} h14" stroke="#2b333d" stroke-width="3"/>`;
  if (fx.includes('sweat')) s += `<g class="sweat" fill="#9fd8ff"><path d="M64 ${cy - 10} q5 9 0 13 q-5 -4 0 -13z"/><path d="M176 ${cy + 6} q5 9 0 13 q-5 -4 0 -13z"/><path d="M84 ${cy - 44} q4 7 0 10 q-4 -3 0 -10z"/></g>`;
  if (fx.includes('mask')) s += `<path d="M82 ${cy + 16} Q120 ${cy + 8} 158 ${cy + 16} L154 ${cy + 56} Q120 ${cy + 70} 86 ${cy + 56}Z" fill="#cfe9f5" stroke="#8cc1db" stroke-width="2"/>`;
  s += `</g></svg>`;
  return s;
};

/* Escenarios (fondo) */
MG.art.room = function (kind) {
  const win = `<rect x="560" y="60" width="170" height="130" rx="8" fill="#a8d8ee"/><path d="M560 190 l50 -70 40 40 30 -30 50 60z" fill="#6aa7c2" opacity=".55"/><rect x="560" y="60" width="170" height="130" rx="8" fill="none" stroke="#e8f2f8" stroke-width="8"/><path d="M645 60 v130 M560 125 h170" stroke="#e8f2f8" stroke-width="5"/>`;
  const plant = `<g transform="translate(70 270)"><rect x="-20" y="40" width="40" height="46" rx="6" fill="#c97b58"/><path d="M0 40 Q-34 6 -22 -40 Q-2 -6 0 40 M0 40 Q30 0 22 -46 Q4 -4 0 40 M0 40 Q-4 -12 4 -52" stroke="#3f9a6b" stroke-width="10" stroke-linecap="round" fill="none"/></g>`;
  const wall = { consulta: ['#c9dde6', '#b6cfdb'], urg: ['#d3e0e0', '#bfd1d1'], ped: ['#d9e6ee', '#c3d6e4'], hosp: ['#cfdfe7', '#bcd2dd'], uci: ['#2a4a63', '#1d3a50'] }[kind] || ['#c9dde6', '#b6cfdb'];
  let s = `<svg class="bgsvg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="wl${kind}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${wall[0]}"/><stop offset="1" stop-color="${wall[1]}"/></linearGradient></defs><rect width="800" height="450" fill="url(#wl${kind})"/><rect y="330" width="800" height="120" fill="${kind === 'uci' ? '#162c3e' : '#8fa9b6'}"/><rect y="326" width="800" height="8" fill="rgba(0,0,0,.12)"/>`;
  if (kind === 'consulta' || kind === 'ped') {
    s += win + plant + `<g transform="translate(120 70)"><rect width="150" height="104" rx="6" fill="#fdfaf0" stroke="#7b8a96" stroke-width="5"/><path d="M20 78 L52 40 L78 66 L104 30 L130 78Z" fill="#9ec9dc"/><circle cx="104" cy="30" r="8" fill="#f6c453"/></g>`;
    s += `<g transform="translate(330 84)"><rect width="150" height="98" rx="4" fill="#fff" stroke="#9fb3c0" stroke-width="3"/><path d="M75 16 q-18 6 -18 26 q0 16 14 20 v22 h8 v-22 q14 -4 14 -20 q0 -20 -18 -26z" fill="#e8776b" opacity=".85"/><text x="75" y="92" font-size="9" text-anchor="middle" fill="#506573" font-family="sans-serif">ANATOMÍA</text></g>`;
  } else if (kind === 'urg') {
    s += `<rect x="0" y="40" width="250" height="290" fill="#6fb3b8" opacity=".85"/><g stroke="rgba(255,255,255,.35)" stroke-width="3">${[...Array(10)].map((_, i) => `<path d="M${12 + i * 24} 40 v290"/>`).join('')}</g><rect x="0" y="36" width="250" height="8" fill="#4d8e94"/>`;
    s += `<g transform="translate(520 100)"><rect width="220" height="26" rx="4" fill="#e04e4e"/><text x="110" y="18" fill="#fff" font-size="13" text-anchor="middle" font-family="sans-serif" font-weight="700">URGENCIAS</text></g><g transform="translate(540 190)"><rect width="190" height="124" rx="6" fill="#dde8ee" stroke="#9fb3c0" stroke-width="3"/><rect x="14" y="14" width="162" height="96" rx="4" fill="#0e1a24"/><path d="M20 70 h30 l8 -28 l12 52 l8 -24 h80" stroke="#37e08f" stroke-width="3" fill="none"/></g>` + plant;
  } else if (kind === 'hosp') {
    s += win + `<g transform="translate(90 190)"><rect width="260" height="120" rx="10" fill="#f2f6f8"/><rect x="8" y="22" width="244" height="64" rx="8" fill="#dfe9ef"/><rect y="-22" width="22" height="144" rx="6" fill="#c8d4dc"/></g><g transform="translate(430 90)" stroke="#8a9aa6" stroke-width="5" fill="none"><path d="M40 0 v230 M10 230 h60 M10 0 h60"/><rect x="18" y="30" width="44" height="64" rx="10" fill="#e6f3fb" stroke="#7fb1cf"/><path d="M40 94 q0 30 -20 60" stroke="#7fb1cf"/></g>`;
  } else if (kind === 'uci') {
    s += `<g transform="translate(60 80)"><rect width="260" height="170" rx="10" fill="#0f2231" stroke="#46667d" stroke-width="3"/><path d="M14 90 h46 l8 -36 l12 72 l10 -52 l8 16 h140" stroke="#37e08f" stroke-width="3" fill="none" opacity=".85"/><path d="M14 140 q40 -26 80 0 t80 0 t80 0" stroke="#4fb8ff" stroke-width="2.5" fill="none" opacity=".8"/></g><g transform="translate(540 90)"><rect width="190" height="230" rx="10" fill="#274660" stroke="#46667d" stroke-width="3"/><circle cx="95" cy="70" r="36" fill="#0f2231" stroke="#4fb8ff" stroke-width="3"/><rect x="30" y="140" width="130" height="14" rx="7" fill="#4fb8ff" opacity=".5"/><rect x="30" y="170" width="90" height="14" rx="7" fill="#4fb8ff" opacity=".35"/></g>`;
  }
  return s + `</svg>`;
};
MG.art.desk = `<svg class="deskfg" viewBox="0 0 800 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect y="30" width="800" height="90" fill="#7a5a43"/><rect y="22" width="800" height="16" rx="6" fill="#a37b5b"/><rect x="60" y="0" width="120" height="30" rx="4" fill="#2b3946"/><rect x="66" y="4" width="108" height="20" fill="#5fc8e8" opacity=".5"/><g transform="translate(640 6)"><rect width="52" height="18" rx="9" fill="#e8f2f6"/><path d="M10 18 q-14 24 6 24 M42 18 q14 24 -6 24" stroke="#2d3a47" stroke-width="3" fill="none"/></g></svg>`;

/* Iconos de línea consistentes */
MG.art.icons = {
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7 15h10"/>',
  steth: '<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-1"/><circle cx="20" cy="12" r="2"/>', clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8.5 11h7M8.5 15h5"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M13 16V8M18 16v-8"/>', trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8"/>',
  scope: '<path d="M9 3l4 8M7 5l4 8M12 15a5 5 0 0 0 6-4M6 21h12M10 21v-3"/>', pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.5 8.5l6 6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.500-7 10-7 10z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>', home: '<path d="M3 11l9-8 9 8M5 9.500V21h5v-6h4v6h5V9.500"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>', skip: '<path d="M5 4l10 8-10 8zM19 5v14"/>', warn: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>', check: '<path d="M4 12l5 5L20 6"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>'
};
MG.art.icon = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MG.art.icons[n] || ''}</svg>`;

/* Hospital: fachada con áreas clicables */
MG.art.hospital = function () {
  const rooms = [['urg', 26, 40], ['ce', 206, 40], ['ped', 386, 40], ['hosp', 26, 160], ['uci', 206, 160], ['lab', 386, 160]];
  const lab = { n: 'Laboratorio', c: '#34d399' };
  let s = `<svg class="hospsvg" viewBox="0 0 580 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa del hospital"><rect x="14" y="14" width="552" height="272" rx="18" fill="#10263a" stroke="#2a4a66" stroke-width="3"/><rect x="250" y="0" width="80" height="26" rx="6" fill="#ff6b6b"/><path d="M290 5 v16 M282 13 h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  rooms.forEach(([k, x, y]) => {
    const a = k === 'lab' ? lab : MG.meta.areas[k];
    s += `<g class="room" data-area="${k}" tabindex="0" role="button" aria-label="${a.n}" transform="translate(${x + 10} ${y + 22})"><rect width="160" height="100" rx="12" fill="${a.c}" opacity=".16" stroke="${a.c}" stroke-width="2.5"/><rect class="win" x="12" y="12" width="136" height="48" rx="8" fill="${a.c}" opacity=".22"/><text x="80" y="82" text-anchor="middle" fill="#e8f3fa" font-size="14" font-weight="700" font-family="-apple-system,Segoe UI,sans-serif">${a.n}</text><g transform="translate(66 20) scale(1.1)" fill="none" stroke="${a.c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${MG.art.icons[{ urg: 'bolt', ce: 'steth', ped: 'heart', hosp: 'home', uci: 'shield', lab: 'flask' }[k]]}</g></g>`;
  });
  return s + `</svg>`;
};
MG.art.doctor = (sz) => `<span class="docav" style="width:${sz}px;height:${sz}px">${MG.art.char({ age: 'adult', sex: 'f', skin: 2, hair: '#2a2a33', style: 'bunback', coat: true, mood: 'calm', glasses: true })}</span>`;

/* Laboratorio (fondo del modo laboratorio) */
MG.art.lab = function () {
  return `<svg class="bgsvg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="lbw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#17384b"/><stop offset="1" stop-color="#0f2736"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#lbw)"/><g stroke="rgba(255,255,255,.06)" stroke-width="2">${[...Array(16)].map((_, i) => `<path d="M${i * 50} 0 V330"/>`).join('')}</g>
  <rect y="318" width="800" height="132" fill="#1c3f55"/><rect y="312" width="800" height="14" fill="#2d6180"/>
  <g transform="translate(60 120)"><rect width="150" height="190" rx="8" fill="#20495f" stroke="#3d7592" stroke-width="3"/><rect x="12" y="14" width="126" height="76" rx="4" fill="#0e2230"/><circle cx="40" cy="48" r="8" fill="#37e08f" class="blinkl"/><rect x="62" y="38" width="64" height="8" rx="4" fill="#4fb8ff" opacity=".6"/><rect x="62" y="54" width="46" height="8" rx="4" fill="#4fb8ff" opacity=".4"/><rect x="12" y="104" width="126" height="72" rx="4" fill="#2b5a74"/><text x="75" y="146" text-anchor="middle" fill="#8fc6e0" font-size="13" font-weight="700" font-family="sans-serif">INCUBADORA 37 °C</text></g>
  <g transform="translate(300 230)"><rect x="0" y="62" width="180" height="22" rx="6" fill="#d9e4ea"/><rect x="62" y="-20" width="46" height="82" rx="8" fill="#e9f0f4"/><rect x="48" y="-34" width="74" height="22" rx="6" fill="#c5d3dc"/><path d="M122 -6 q38 22 20 62" stroke="#c5d3dc" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="85" cy="40" r="14" fill="#7aa9c4"/><rect x="24" y="68" width="132" height="8" fill="#9fb4c1"/></g>
  <g transform="translate(580 130)"><rect width="170" height="180" rx="10" fill="#274d63" stroke="#3d7592" stroke-width="3"/>${[0, 1, 2, 3].map(i => `<rect x="14" y="${16 + i * 40}" width="142" height="30" rx="6" fill="#19384a"/><circle cx="${30 + i * 8}" cy="${31 + i * 40}" r="7" fill="${['#34d399', '#fbbf24', '#60a5fa', '#f472b6'][i]}" opacity=".9"/>`).join('')}</g></svg>`;
};

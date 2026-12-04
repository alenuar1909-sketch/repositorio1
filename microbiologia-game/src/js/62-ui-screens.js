/* ===== UI: portada, hospital, debrief, perfil clínico, atlas, historial, logros, ajustes ===== */
(function () {
  const U = MG.ui, h = MG.h, E = MG.eng, A = MG.art, esc = MG.esc, S = () => MG.store.d;
  const OC = MG.meta.outcomes;

  function startCase(id) {
    const go = () => { const r = E.start(id); U.go('case', r); };
    if (E.resume()) U.confirm('Ya tienes una consulta en curso', 'Si comienzas otra, se abandonará la consulta guardada.', 'Comenzar otra', go, true); else go();
  }
  const topbar = (title, back) => h('header', { class: 'tb' }, h('button', { class: 'btn ghost sm', onclick: () => U.go(back || 'hub') }, A.icon('home'), ' Hospital'), h('h2', null, title), h('span'));
  const stat = (v, l, c) => h('div', { class: 'kpi ' + (c || '') }, h('b', null, v), h('span', null, l));

  /* ---------- portada ---------- */
  U.screens.splash = function () {
    const d = S(), run = E.resume();
    const virus = [...Array(14)].map((_, i) => { const r = MG.mulberry(i + 3); return `<i class="vir" style="left:${r() * 100}%;top:${r() * 100}%;--s:${.5 + r() * 1.1};animation-delay:${-r() * 12}s;animation-duration:${12 + r() * 14}s"></i>`; }).join('');
    const el = h('div', { class: 'splash' });
    el.innerHTML = `<div class="sp-bg">${virus}</div>
      <svg class="sp-ecg" viewBox="0 0 800 120" preserveAspectRatio="none"><path d="M0 60 H160 l16 -4 l12 4 H240 l12 8 l12 -62 l14 90 l10 -36 H420 l20 -14 l22 14 H620 l12 8 l12 -62 l14 90 l10 -36 H800" fill="none" stroke="#3df59a" stroke-width="3" stroke-linejoin="round" pathLength="1"/></svg>
      <div class="sp-in"><div class="sp-cross">${A.icon('cross')}</div><small class="sp-kicker">Simulador clínico de microbiología</small><h1><span>MICROBIOLOGY</span><em>The Clinical Experience</em></h1>
      <p class="sp-sub">Atiende pacientes, interroga, pide estudios en el laboratorio, interpreta resultados y decide el tratamiento. Cada decisión tiene consecuencias.</p>
      <div class="sp-btns"></div><small class="sp-foot">${MG.cases.length} casos clínicos · funciona sin conexión · progreso guardado en este dispositivo</small></div>`;
    const bx = el.querySelector('.sp-btns');
    bx.append(h('button', { class: 'btn primary xl', onclick: () => { MG.audio.tap(); U.go('hub'); } }, A.icon('play'), d.profile.xp || Object.keys(d.done).length ? ' Entrar al hospital' : ' Comenzar'));
    if (run) bx.append(h('button', { class: 'btn ghost xl', onclick: () => U.go('case', run) }, 'Continuar consulta en curso'));
    return el;
  };

  /* ---------- hospital ---------- */
  U.screens.hub = function () {
    const d = S(), p = d.profile, lv = MG.meta.levelOf(p.xp), lo = lv > 1 ? MG.meta.levelXP(lv - 1) : 0, hi = MG.meta.levelXP(lv), pctx = MG.pct(p.xp - lo, hi - lo);
    const done = Object.keys(d.done).length, total = MG.cases.length, run = E.resume(), rec = E.recommend('normal', 1)[0];
    const el = h('div', { class: 'hub' });
    el.innerHTML = `<header class="hb"><div class="prof">${A.doctor(58)}<div class="pi"><input class="pname" value="${esc(p.name)}" maxlength="26" aria-label="Nombre del médico"><small>${MG.meta.titleOf(lv)} · Nivel ${lv}</small>
      <div class="pbar xp"><i style="width:${pctx}%"></i></div><small class="xpl">${p.xp} XP · faltan ${hi - p.xp} para el nivel ${lv + 1}</small></div></div>
      <div class="hbtn"><button class="btn ghost sm" data-a="snd" aria-label="Sonido">${A.icon(p.sound ? 'sound' : 'mute')}</button><button class="btn ghost sm" data-a="set" aria-label="Ajustes">${A.icon('gear')}</button></div></header>
      <div class="hgrid"><section class="card map"><h3>${A.icon('home')} Hospital Universitario «San Mateo»</h3><div class="mapw">${A.hospital()}</div><small class="mut">Toca un servicio para ver sus pacientes.</small></section>
      <section class="card act"><div class="prog"><div class="ring" style="--p:${MG.pct(done, total)}"><b>${MG.pct(done, total)}%</b></div><div><b>${done}/${total} casos</b><small>del temario atendidos</small></div></div>
      <div class="acts"></div></section></div>
      <section class="card dir"><div class="dirh"><h3>${A.icon('clip')} Directorio de pacientes</h3><span class="cnt"></span></div><div class="flt"><div class="fl"><label>Servicio</label><div class="chips ar" role="tablist"></div></div><div class="fl"><label>Tema</label><div class="chips gr" role="tablist"></div></div></div><div class="cases"></div></section>`;
    el.querySelector('.pname').addEventListener('change', e => { p.name = e.target.value.trim() || 'Dr./Dra. Residente'; MG.store.save(); });
    el.querySelector('[data-a=snd]').addEventListener('click', () => { p.sound = !p.sound; MG.store.save(); U.go('hub'); });
    el.querySelector('[data-a=set]').addEventListener('click', () => U.go('settings'));
    const ac = el.querySelector('.acts');
    if (run) { const c = E.caseById(run.cid); ac.append(h('button', { class: 'btn primary xl', onclick: () => U.go('case', run) }, A.icon('play'), ' Continuar: ' + c.title)); }
    ac.append(h('button', { class: (run ? 'btn ghost' : 'btn primary') + ' xl', onclick: () => startCase(rec.c.id) }, A.icon('steth'), ' Nueva consulta', h('small', null, rec.c ? E.reasonFor(rec.c) : '')));
    ac.append(h('button', { class: 'btn warn xl', onclick: () => U.go('rescue') }, A.icon('bolt'), ' Sesión de recuperación', h('small', null, 'Casos enfocados en tus puntos débiles')));
    const row = h('div', { class: 'row3' }, h('button', { class: 'btn ghost', onclick: () => U.go('profile') }, A.icon('chart'), ' Mi perfil clínico'), h('button', { class: 'btn ghost', onclick: () => U.go('atlas') }, A.icon('flask'), ' Laboratorio'), h('button', { class: 'btn ghost', onclick: () => U.go('hist') }, A.icon('clock'), ' Historial'), h('button', { class: 'btn ghost', onclick: () => U.go('ach') }, A.icon('trophy'), ' Logros'));
    ac.append(row);
    /* mapa */
    el.querySelectorAll('.room').forEach(r => { const f = () => { const k = r.dataset.area; if (k === 'lab') U.go('atlas'); else { setFilter(k); el.querySelector('.dir').scrollIntoView({ behavior: 'smooth', block: 'start' }); } }; r.addEventListener('click', f); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); });
    /* directorio */
    let fa = 'all', fg = 'all'; const chipsA = el.querySelector('.chips.ar'), chipsG = el.querySelector('.chips.gr'), list = el.querySelector('.cases'), cnt = el.querySelector('.cnt');
    function setFilter(f) { fa = f; paint(); }
    const match = (c, a, g) => (a === 'all' || c.area === a) && (g === 'all' || c.group === g);
    function paint() {
      chipsA.innerHTML = ''; chipsG.innerHTML = '';
      [['all', 'Todos']].concat(Object.entries(MG.meta.areas).map(([k, v]) => [k, v.n])).forEach(([k, n]) => chipsA.append(h('button', { class: 'chip' + (fa === k ? ' on' : ''), onclick: () => setFilter(k) }, n, h('i', null, MG.cases.filter(c => match(c, k, fg)).length))));
      [['all', 'Todos los temas']].concat(Object.entries(MG.meta.groups)).filter(([k]) => k === 'all' || MG.cases.some(c => c.group === k)).forEach(([k, n]) => chipsG.append(h('button', { class: 'chip' + (fg === k ? ' on' : ''), onclick: () => { fg = k; paint(); } }, n, h('i', null, MG.cases.filter(c => match(c, fa, k)).length))));
      list.innerHTML = '';
      const shown = MG.cases.filter(c => match(c, fa, fg)); cnt.textContent = shown.length + ' de ' + MG.cases.length + ' casos'; [chipsA, chipsG].forEach(r => { const a = r.querySelector('.on,.active,[aria-selected="true"]'); if (a && r.scrollTo) r.scrollLeft = Math.max(0, r.scrollLeft + a.getBoundingClientRect().left - r.getBoundingClientRect().left - 8); });
      if (!shown.length) list.append(h('p', { class: 'muted' }, 'No hay casos con esta combinación de servicio y tema. Prueba con otro filtro.'));
      shown.forEach(c => {
        const dn = d.done[c.id], ar = MG.meta.areas[c.area];
        const b = h('button', { class: 'ccard', style: '--ac:' + ar.c, onclick: () => startCase(c.id) }, h('span', { class: 'cc-a' }, ar.n), h('b', null, c.title), h('small', null, MG.meta.groups[c.group] + ' · ' + U.stars(c.diff || 1)),
          dn ? h('span', { class: 'cc-s ' + dn.last }, OC[dn.last].n + ' · ' + dn.acc + ' %') : h('span', { class: 'cc-s new' }, 'Nuevo'));
        list.append(b);
      });
    }
    paint(); return el;
  };

  U.screens.rescue = function () {
    const picks = E.recommend('rescue', 3), el = h('div', { class: 'sub' }, topbar('Sesión de recuperación'));
    const st = S().stats, weak = Object.entries(st.cat).filter(([k, m]) => m.ok + m.bad >= 2).map(([k, m]) => [k, m.bad / (m.ok + m.bad)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    el.append(h('div', { class: 'card' }, h('p', null, weak.length ? 'El sistema detectó que necesitas reforzar: ' : 'Aún hay pocos datos para detectar debilidades; se prioriza material nuevo.'),
      weak.length ? h('div', { class: 'chips' }, weak.map(([k, f]) => h('span', { class: 'chip on r' }, MG.meta.cats[k] + ' · ' + Math.round((1 - f) * 100) + ' % de dominio'))) : null));
    picks.forEach(({ c }) => el.append(h('button', { class: 'ccard wide', style: '--ac:' + MG.meta.areas[c.area].c, onclick: () => startCase(c.id) }, h('span', { class: 'cc-a' }, MG.meta.areas[c.area].n), h('b', null, c.title), h('small', null, E.reasonFor(c) + ' · ' + U.stars(c.diff || 1)))));
    return el;
  };

  /* ---------- debrief ---------- */
  U.screens.debrief = function (r) {
    const c = E.caseById(r.cid), res = r.result || E.finish(r), oc = OC[res.oc], el = h('div', { class: 'debrief ' + res.oc });
    const d = S(), errs = d.errors.filter(e => e.cid === c.id && e.ts >= r.t0), db = c.debrief || {};
    const missed = []; c.nodes.forEach((n, i) => { if (n.k === 'ask') (n.opts || []).forEach((o, j) => { if (o.rel && !(r.asks[i] || []).includes(j) && o.c) missed.push(o.c); }); });
    const lvUp = res.lv1 > res.lv0;
    el.innerHTML = `<div class="dbn"><div class="ocb" style="--oc:${oc.c}">${res.oc === 'over' ? '<h1>GAME OVER</h1>' : `<h1>${esc(oc.n)}</h1>`}<p>${esc((c.end[res.oc] && (c.end[res.oc].t || c.end[res.oc])) || '')}</p></div>
      <div class="kpis"><div class="kpi"><b>${r.pts}</b><span>Puntuación</span></div><div class="kpi"><b>+${r.xp}</b><span>XP</span></div><div class="kpi"><b>${res.acc}%</b><span>Aciertos a la primera</span></div><div class="kpi"><b>${r.errs}</b><span>Errores</span></div><div class="kpi"><b>${r.omits}</b><span>Omitidas</span></div></div>
      ${lvUp ? `<div class="lvup">${A.icon('trophy')} ¡Subiste al nivel ${res.lv1}! — ${esc(MG.meta.titleOf(res.lv1))}</div>` : ''}
      ${res.newAch.length ? `<div class="newach">${res.newAch.map(a => `<div>${A.icon('trophy')}<b>${esc(a.n)}</b><small>${esc(a.d)}</small></div>`).join('')}</div>` : ''}
      <section class="card"><h3>${A.icon('book')} Análisis clínico del caso</h3><dl class="dbl">
        ${db.org ? `<dt>Microorganismo</dt><dd>${esc(db.org)}</dd>` : ''}${db.clue ? `<dt>Dato clínico clave que debías reconocer</dt><dd>${esc(db.clue)}</dd>` : ''}${db.mech ? `<dt>Mecanismo fisiopatológico</dt><dd>${esc(db.mech)}</dd>` : ''}${db.wrong ? `<dt>Qué ocurre cuando falla la conducta</dt><dd>${esc(db.wrong)}</dd>` : ''}${db.prev ? `<dt>Cómo prevenirlo</dt><dd>${esc(db.prev)}</dd>` : ''}${db.pearl ? `<dt>Perla clínica</dt><dd>${esc(db.pearl)}</dd>` : ''}</dl></section>
      ${errs.length ? `<section class="card"><h3>${A.icon('warn')} Decisiones que debes revisar</h3><ul class="errl">${errs.map(e => `<li><small>${esc(e.st)}</small><b>${esc(e.q.length > 140 ? e.q.slice(0, 140) + '…' : e.q)}</b><span class="x">Tu respuesta: ${esc(e.chosen)}</span><span class="v">Conducta adecuada: ${esc(e.right)}</span></li>`).join('')}</ul></section>` : ''}
      ${missed.length ? `<section class="card"><h3>${A.icon('clip')} Pistas que no exploraste</h3><ul class="plain">${missed.map(m => `<li>${esc(m)}</li>`).join('')}</ul></section>` : ''}
      <div class="row end wrapr"></div></div>`;
    const bx = el.querySelector('.wrapr');
    const nxt = E.recommend('normal', 1)[0];
    bx.append(h('button', { class: 'btn ghost', onclick: () => U.go('hub') }, A.icon('home'), ' Hospital'), h('button', { class: 'btn ghost', onclick: () => U.go('profile') }, A.icon('chart'), ' Mi perfil'), h('button', { class: 'btn ghost', onclick: () => { const rr = E.start(c.id); U.go('case', rr); } }, 'Repetir caso'),
      h('button', { class: 'btn primary', onclick: () => { const rr = E.start(nxt.c.id); U.go('case', rr); } }, 'Siguiente paciente ▶', h('small', null, E.reasonFor(nxt.c))));
    if (res.oc === 'over') MG.audio.bad(); else if (lvUp) MG.audio.level(); else MG.audio.ok();
    return el;
  };

  /* ---------- Mi perfil clínico ---------- */
  U.screens.profile = function () {
    const d = S(), st = d.stats, p = d.profile, lv = MG.meta.levelOf(p.xp), done = Object.keys(d.done).length;
    const el = h('div', { class: 'sub prof-s' }, topbar('MI PERFIL CLÍNICO'));
    const dx = d.totals.dx, tx = d.totals.tx, q = d.totals.q;
    el.append(h('div', { class: 'kpis big' }, stat(done + '/' + MG.cases.length, 'Casos resueltos'), stat(MG.pct(dx[0], dx[1]) + '%', 'Diagnósticos correctos', U.col(MG.pct(dx[0], dx[1]))), stat(MG.pct(tx[0], tx[1]) + '%', 'Tratamientos correctos', U.col(MG.pct(tx[0], tx[1]))), stat(MG.pct(q[0], q[0] + q[1]) + '%', 'Precisión global'), stat(p.bestStreak, 'Mejor racha'), stat(q[2], 'Omitidas (aparte)')));
    const barRow = (name, m) => { const n = m ? m.ok + m.bad : 0, pc = n ? Math.round(100 * m.ok / n) : null; return `<div class="brow"><span class="bn">${esc(name)}</span><div class="pbar ${pc == null ? '' : U.col(pc)}"><i style="width:${pc == null ? 0 : pc}%"></i></div><b>${pc == null ? '—' : pc + '%'}</b><small>${n ? n + ' resp.' : 'sin datos'}${m && m.omit ? ' · ' + m.omit + ' omit.' : ''}</small></div>`; };
    const sect = (title, map, names) => h('section', { class: 'card', html: `<h3>${title}</h3>${Object.entries(names).map(([k, n]) => barRow(n, st[map][k])).join('')}` });
    /* fortalezas / debilidades */
    const all = []; Object.entries(MG.meta.cats).forEach(([k, n]) => { const m = st.cat[k]; if (m && m.ok + m.bad >= 2) all.push([n, m.ok / (m.ok + m.bad)]); }); Object.entries(MG.meta.groups).forEach(([k, n]) => { const m = st.group[k]; if (m && m.ok + m.bad >= 2) all.push([n, m.ok / (m.ok + m.bad)]); });
    all.sort((a, b) => b[1] - a[1]);
    el.append(h('div', { class: 'two' }, h('section', { class: 'card good', html: `<h3>Temas más fuertes</h3>${all.length ? all.slice(0, 3).map(a => `<div class="sw"><b>${esc(a[0])}</b><span>${Math.round(a[1] * 100)}%</span></div>`).join('') : '<p class="mut">Completa más decisiones para ver tus fortalezas.</p>'}` }),
      h('section', { class: 'card bad', html: `<h3>Temas por reforzar</h3>${all.length ? all.slice(-3).reverse().map(a => `<div class="sw"><b>${esc(a[0])}</b><span>${Math.round(a[1] * 100)}%</span></div>`).join('') : '<p class="mut">Sin datos suficientes todavía.</p>'}<div class="row"><button class="btn warn sm" data-r>Iniciar sesión de recuperación</button></div>` })));
    el.querySelector('[data-r]') && el.querySelector('[data-r]').addEventListener('click', () => U.go('rescue'));
    el.append(sect('Dominio por categoría', 'cat', MG.meta.cats), sect('Dominio por tipo de razonamiento', 'skill', MG.meta.skills), sect('Dominio por grupo del temario', 'group', MG.meta.groups));
    /* errores frecuentes */
    const bySk = {}; d.errors.forEach(e => { bySk[e.skill] = (bySk[e.skill] || 0) + 1; }); const tot = d.errors.length;
    el.append(h('section', { class: 'card', html: `<h3>Errores más frecuentes</h3>${tot ? Object.entries(bySk).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="brow"><span class="bn">${esc(MG.meta.skills[k] || k)}</span><div class="pbar r"><i style="width:${Math.round(100 * n / tot)}%"></i></div><b>${n}</b><small>${Math.round(100 * n / tot)}% de errores</small></div>`).join('') : '<p class="mut">Aún no has cometido errores registrados.</p>'}
      ${tot ? `<h4>Historial de errores recientes</h4><ul class="errl">${d.errors.slice(-6).reverse().map(e => `<li><small>${esc(MG.meta.cats[e.cat] || '')} · ${esc(e.st)}</small><b>${esc(e.q.length > 110 ? e.q.slice(0, 110) + '…' : e.q)}</b><span class="v">Correcto: ${esc(e.right)}</span></li>`).join('')}</ul>` : ''}` }));
    /* evolución */
    const tr = d.trend.slice(-20), W = 360, H = 140;
    let svg = '';
    if (tr.length >= 2) { const pts = tr.map((t, i) => [20 + i / (tr.length - 1) * (W - 40), H - 20 - t.acc / 100 * (H - 40)]); svg = `<svg viewBox="0 0 ${W} ${H}" class="vsvg trend"><path d="M20 ${H - 20} H${W - 20} M20 ${H - 20 - (H - 40) * .7} H${W - 20}" stroke="#2c455b" stroke-dasharray="3 4"/><text x="${W - 20}" y="${H - 20 - (H - 40) * .7 - 4}" font-size="9" fill="#7f97ab" text-anchor="end">70 %</text><path d="${pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('')}" fill="none" stroke="#2dd4bf" stroke-width="3" stroke-linejoin="round"/>${pts.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="#0b1b2b" stroke="#2dd4bf" stroke-width="2.4"/>`).join('')}</svg>`; }
    el.append(h('section', { class: 'card', html: `<h3>Evolución de tu rendimiento</h3>${svg || '<p class="mut">Completa al menos dos casos para ver la curva de aciertos a la primera.</p>'}<small class="mut">Cada punto es un caso (aciertos a la primera, %).</small>` }));
    return el;
  };

  /* ---------- atlas del laboratorio ---------- */
  U.screens.atlas = function () {
    const el = h('div', { class: 'sub atlas' }, topbar('Laboratorio de Microbiología · Atlas'));
    el.append(h('p', { class: 'mut intro' }, 'Referencia interactiva de los estudios que puedes solicitar durante las consultas: muestra adecuada, momento óptimo, representación del resultado y limitaciones.'));
    const sel = h('div', { class: 'tests' }), det = h('div', { class: 'tdet card' });
    MG.atlas.forEach((t, i) => sel.append(h('button', { class: 'tbtn', onclick: () => show(i) }, A.icon('flask'), h('span', null, t.n))));
    el.append(h('div', { class: 'atl' }, sel, det));
    function show(i) {
      const t = MG.atlas[i]; MG.$$('.tbtn', sel).forEach((b, j) => b.classList.toggle('on', i === j));
      det.innerHTML = `<h3>${esc(t.n)}</h3><dl class="dbl"><dt>Muestra</dt><dd>${esc(t.muestra)}</dd><dt>Cuándo solicitarla</dt><dd>${esc(t.cuando)}</dd><dt>Limitaciones e interpretación</dt><dd>${esc(t.lim)}</dd></dl><div class="chips vt"></div><div class="vv"></div>`;
      const vt = det.querySelector('.vt'), vv = det.querySelector('.vv');
      const showV = j => { MG.$$('.chip', vt).forEach((b, k) => b.classList.toggle('on', k === j)); vv.innerHTML = MG.vis.render(t.vis[j].s); };
      t.vis.forEach((v, j) => vt.append(h('button', { class: 'chip', onclick: () => showV(j) }, v.l))); showV(0);
      det.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    show(0); return el;
  };

  /* ---------- historial / logros / ajustes ---------- */
  U.screens.hist = function () {
    const d = S(), el = h('div', { class: 'sub' }, topbar('Historial de pacientes'));
    if (!d.hist.length) el.append(h('div', { class: 'card mut' }, 'Aún no has atendido pacientes.'));
    d.hist.forEach(x => { const c = E.caseById(x.cid); if (!c) return; const o = OC[x.oc]; el.append(h('div', { class: 'hrow', style: '--oc:' + o.c }, h('span', { class: 'hd' }, MG.fmtDate(x.ts)), h('b', null, c.title), h('span', { class: 'ho' }, o.n), h('small', null, `${x.pts} pts · +${x.xp} XP · ${x.acc}% a la primera · ${x.errs} err. · ${x.omits} omit.`), h('button', { class: 'btn ghost sm', onclick: () => startCase(x.cid) }, 'Repetir'))); });
    return el;
  };
  U.screens.ach = function () {
    const d = S(), el = h('div', { class: 'sub' }, topbar('Logros')), g = h('div', { class: 'achg' });
    MG.meta.ach.forEach(a => { const on = d.ach[a.id]; g.append(h('div', { class: 'ach' + (on ? ' on' : '') }, A.icon('trophy'), h('b', null, a.n), h('small', null, a.d), on ? h('em', null, 'Desbloqueado · ' + MG.fmtDate(on)) : h('em', null, 'Bloqueado'))); });
    el.append(g); return el;
  };
  U.screens.settings = function () {
    const d = S(), p = d.profile, el = h('div', { class: 'sub' }, topbar('Ajustes'));
    const row = (l, ctl) => h('div', { class: 'setrow' }, h('span', null, l), ctl);
    el.append(h('div', { class: 'card' },
      row('Sonido', h('button', { class: 'btn ghost sm', onclick: e => { p.sound = !p.sound; MG.store.save(); e.target.textContent = p.sound ? 'Activado' : 'Silenciado'; } }, p.sound ? 'Activado' : 'Silenciado')),
      row('Animaciones', h('button', { class: 'btn ghost sm', onclick: e => { p.motion = !p.motion; document.body.classList.toggle('nomotion', !p.motion); MG.store.save(); e.target.textContent = p.motion ? 'Completas' : 'Reducidas'; } }, p.motion ? 'Completas' : 'Reducidas')),
      row('Almacenamiento', h('span', { class: 'mut' }, MG.store.persistent() ? 'Guardado en este dispositivo (localStorage)' : '⚠ Almacenamiento no disponible (modo privado): el progreso solo dura esta sesión')),
      row('Respaldo', h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: () => { const b = new Blob([MG.store.exportJSON()], { type: 'application/json' }), a = h('a', { href: URL.createObjectURL(b), download: 'microbiology-progreso.json' }); document.body.append(a); a.click(); a.remove(); } }, 'Exportar'),
        h('button', { class: 'btn ghost sm', onclick: () => { const t = h('textarea', { rows: 6, placeholder: 'Pega aquí el JSON exportado' }); const m = U.modal(h('div', null, h('h3', null, 'Importar progreso'), t, h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => { try { MG.store.importJSON(t.value); m.close(); U.toast('Progreso importado', 'ok'); U.go('hub'); } catch (e) { U.toast('Archivo inválido', 'bad'); } } }, 'Importar')))); } }, 'Importar'))),
      row('Reiniciar', h('button', { class: 'btn danger sm', onclick: () => U.confirm('¿Borrar todo el progreso?', 'Se eliminarán XP, logros, estadísticas e historial. No se puede deshacer.', 'Borrar todo', () => { MG.store.reset(); U.go('splash'); }, true) }, 'Borrar progreso'))));
    return el;
  };
})();

/* ===== UI: pantalla de caso clínico (escena, diálogos, decisiones, laboratorio, evolución) ===== */
(function () {
  const U = MG.ui, h = MG.h, E = MG.eng, A = MG.art, esc = MG.esc;
  const LET = ['A', 'B', 'C', 'D'];

  U.screens.case = function (r) {
    const c = E.caseById(r.cid), P = c.pt, prof = MG.store.d.profile;
    const nDec = c.nodes.filter(n => n.k === 'mcq' || n.k === 'lab').length;
    const el = h('div', { class: 'case' });
    el.innerHTML = `
      <header class="ctop">
        <button class="btn ghost sm back" data-act="exit">${A.icon('home')}<span>Salir</span></button>
        <div class="ctitle"><small>${esc(MG.meta.areas[c.area].n)} · ${esc(P.age)}</small><b>${esc(c.title)}</b></div>
        <div class="pips" aria-label="Progreso de la consulta"></div>
        <div class="stab"><label>Estado</label><div class="pbar st"><i></i></div><span class="stlab"></span></div>
        <button class="btn ghost sm expbtn" aria-label="Expediente">${A.icon('clip')}</button><div class="xpc"><b class="xpv">+0</b><small>XP</small><span class="stk" title="Racha">${A.icon('bolt')}<b>0</b></span></div>
      </header>
      <div class="cgrid">
        <section class="scene" data-mode="consult">
          <div class="layer consult">${A.room(P.room || { urg: 'urg', ped: 'ped', hosp: 'hosp', uci: 'uci', ce: 'consulta' }[c.area] || 'consulta')}<div class="actors"><div class="actor comp" hidden></div><div class="actor pat"></div></div><div class="deskfg">${A.desk}</div></div>
          <div class="layer labl">${A.lab()}<div class="labtag">${A.icon('flask')} Laboratorio de Microbiología</div></div>
          <div class="stamp" hidden></div><div class="alertflash"></div>
          <div class="nameplate"><b>${esc(P.name)}</b><span>${esc(P.age)}</span></div>
        </section>
        <aside class="side"><div class="monhost"></div><div class="exp card"><h4>${A.icon('clip')} Expediente</h4><ul class="clues"></ul></div></aside>
        <section class="panel"><div class="pn"></div></section>
      </div>`;
    const $ = s => el.querySelector(s), pn = $('.pn'), patEl = $('.actor.pat'), compEl = $('.actor.comp'), scene = $('.scene');
    const mon = MG.monitor($('.monhost'));
    let fxCur = (P.fx || []).slice(), moodCur = P.mood || 'calm', kill = false, typer = null;
    U.cleanup = () => { kill = true; mon.stop(); document.removeEventListener('keydown', onKey); };

    /* ---- piezas de interfaz ---- */
    function paintPips() {
      const done = new Set(r.log.filter(l => l.res !== 'bad1').map(l => l.id)); let k = 0, cur = r.i >= 0 ? c.nodes[r.i] : null;
      $('.pips').innerHTML = c.nodes.filter(n => n.k === 'mcq' || n.k === 'lab').map(n => { const cls = done.has(n.id) ? 'done' : (cur && cur.id === n.id ? 'cur' : ''); return `<i class="${cls}" title="${esc(n.st || '')}"></i>`; }).join('');
    }
    function paintStatus() {
      const st = E.status(r.S); const b = $('.pbar.st'); b.className = 'pbar st ' + st.c; b.firstChild.style.width = st.p + '%'; $('.stlab').textContent = st.n; $('.stlab').className = 'stlab ' + st.c;
      $('.xpv').textContent = '+' + r.xp; $('.stk b').textContent = prof.streak;
    }
    function paintClues(fresh) {
      const ul = $('.clues'); ul.innerHTML = [`<li class="base">${esc(P.age)} · ${esc(P.reason || 'Motivo de consulta: ver relato')}</li>`].concat(r.clues.map((q, i) => `<li class="${fresh && i === r.clues.length - 1 ? 'new' : ''}">${esc(q.t)}</li>`)).join('');
    }
    function paintPatient(talk) {
      const mood = E.mood(c, r, moodCur), fx = E.fxFor(c, r, fxCur);
      patEl.innerHTML = A.char(Object.assign({}, P.look, { mood, fx }));
      patEl.className = 'actor pat ' + (talk ? 'talk ' : '') + (r.S >= 1.5 ? 'sick ' : '') + (r.S >= 2.2 ? 'crit ' : '') + (c.pt.cough && r.S >= .8 ? 'cough' : '');
      if (P.comp) { compEl.hidden = false; compEl.innerHTML = A.char(Object.assign({}, P.comp.look, { mood: r.S >= 1.5 ? 'worried' : P.comp.mood || 'calm', fx: [] })); compEl.classList.toggle('talk', talk === 'c'); }
    }
    function sync(instant) { mon.set(E.vitals(c, r.S), instant); paintStatus(); paintPatient(); paintPips(); }
    function setPanel(...kids) { pn.innerHTML = ''; kids.flat().forEach(k => k && pn.append(k)); pn.scrollTop = 0; $('.panel').scrollTop = 0; }
    function speakerName(w) { return { p: P.name, c: P.comp ? P.comp.name : 'Acompañante', d: prof.name, n: 'Enfermera Lupita', x: '' }[w] || ''; }
    function dialogBox(w, text, onDone) {
      const box = h('div', { class: 'dlg w-' + w }, w !== 'x' ? h('div', { class: 'who' }, speakerName(w)) : null, h('p', { class: 'say' }));
      const p = box.querySelector('.say'); typer = U.type(p, text, () => { patEl.classList.remove('talk'); compEl.classList.remove('talk'); onDone && onDone(); });
      if (w === 'p') patEl.classList.add('talk'); if (w === 'c') compEl.classList.add('talk');
      box.addEventListener('click', () => typer && typer.skip());
      return box;
    }
    function contBtn(label, fn, cls) { const b = h('button', { class: 'btn primary big cont ' + (cls || ''), onclick: () => { MG.audio.tap(); fn(); } }, label || 'Continuar', ' ▶'); b.dataset.cont = '1'; return b; }
    function stamp(text) {
      const s = $('.stamp'); s.textContent = text; s.hidden = false; s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
      setTimeout(() => { s.hidden = true; }, 2200);
    }
    function alertFlash() { const f = $('.alertflash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    function setMode(m) { scene.dataset.mode = m; }
    const keyHandlers = {};
    function onKey(e) {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      const k = e.key.toLowerCase(); const opts = MG.$$('.opt:not(.dis):not(.locked)', pn);
      const idx = ['a', 'b', 'c', 'd', '1', '2', '3', '4'].indexOf(k);
      if (idx >= 0 && opts[idx % 4] !== undefined) { const o = MG.$$('.opt', pn)[idx % 4]; if (o && !o.disabled) o.click(); return; }
      if (k === 'enter' || k === ' ') { const b = pn.querySelector('[data-cont]'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    }
    document.addEventListener('keydown', onKey);

    /* ---- flujo ---- */
    function advance() {
      if (kill) return; const n = E.next(r);
      if (!n) { return finish(); }
      render(n);
    }
    function render(n) {
      if (kill) return; paintPips();
      ({ say: doSay, exam: doExam, ask: doAsk, mcq: doMcq, lab: doLab, evolve: doEvolve })[n.k](n);
    }
    function pushClues(list) { if (list && list.length) { E.addClue(r, list); paintClues(true); MG.store.save(); } }

    function doSay(n) {
      if (n.m) moodCur = n.m; if (n.fx) fxCur = n.fx.slice(); if (n.cough) patEl.classList.add('cough'); paintPatient(n.w);
      pushClues(n.clue);
      const btn = contBtn('Continuar', advance); btn.disabled = true;
      const box = dialogBox(n.w || 'p', typeof n.t === 'function' ? n.t(E.helpers(r)) : n.t, () => { btn.disabled = false; });
      setPanel(box, h('div', { class: 'acts' }, btn));
      if (n.vis) pn.insertBefore(h('div', { class: 'viswrap', html: [].concat(n.vis).map(MG.vis.render).join('') }), btn.parentNode);
    }
    function doExam(n) {
      pushClues(n.clue); if (n.m) moodCur = n.m; paintPatient();
      const btn = contBtn('Continuar', advance); btn.disabled = true;
      const box = dialogBox('x', n.t, () => { btn.disabled = false; });
      box.classList.add('exam'); box.prepend(h('div', { class: 'who' }, A.icon('steth'), ' Exploración física'));
      setPanel(box, n.vis ? h('div', { class: 'viswrap', html: [].concat(n.vis).map(MG.vis.render).join('') }) : null, h('div', { class: 'acts' }, btn));
    }
    function doEvolve(n) {
      E.evolve(r, n); if (n.m) moodCur = n.m; if (n.fx) fxCur = n.fx.slice(); setMode('consult');
      if (n.tag) stamp(n.tag); sync(false); if (n.dS > 0) alertFlash(); if (r.over) { return setTimeout(gameOver, 900); }
      const txt = typeof n.t === 'function' ? n.t(E.helpers(r)) : n.t;
      const btn = contBtn('Continuar', advance); btn.disabled = true;
      const box = dialogBox(n.w || 'x', txt, () => { btn.disabled = false; });
      pushClues(n.clue); setPanel(box, n.vis ? h('div', { class: 'viswrap', html: [].concat(n.vis).map(MG.vis.render).join('') }) : null, h('div', { class: 'acts' }, btn));
    }

    function doAsk(n) {
      const k = r.i, got = r.asks[k] || [], quota = n.picks || 2;
      const holder = h('div', { class: 'askwrap' }), reply = h('div', { class: 'replies' });
      const box = dialogBox(n.w || 'p', n.t, () => paintOpts());
      const head = h('div', { class: 'stg' }, n.st || 'Interrogatorio');
      function paintOpts() {
        holder.innerHTML = '';
        const left = quota - (r.asks[k] || []).length;
        holder.append(h('div', { class: 'hint' }, left > 0 ? `Elige ${left === quota ? 'hasta ' + quota : 'otra'} pregunta${left > 1 ? 's' : ''} (${left} restante${left > 1 ? 's' : ''}) — el tiempo de consulta es limitado.` : 'Tiempo de interrogatorio agotado.'));
        n.opts.forEach((o, i) => {
          const used = (r.asks[k] || []).includes(i), b = h('button', { class: 'opt ask' + (used ? ' dis used' : ''), disabled: used || left <= 0 }, h('span', { class: 'ltr' }, LET[i]), h('span', { class: 'txt' }, o.t));
          b.addEventListener('click', () => pick(i)); holder.append(b);
        });
        const cb = contBtn(left > 0 ? 'Ya tengo suficiente información' : 'Continuar', advance); cb.classList.toggle('sec', left > 0); cb.disabled = (r.asks[k] || []).length === 0; holder.append(h('div', { class: 'acts' }, cb));
      }
      function pick(i) {
        MG.audio.tap(); const o = E.ask(r, i); if (!o) return; paintClues(true);
        const rb = h('div', { class: 'dlg w-p reply' }, h('div', { class: 'who' }, speakerName(n.w || 'p')), h('p', { class: 'say' })); reply.append(rb);
        const you = h('div', { class: 'youask' }, h('b', null, prof.name + ': '), o.t); reply.insertBefore(you, rb);
        patEl.classList.add('talk'); U.type(rb.querySelector('.say'), o.r, () => { patEl.classList.remove('talk'); }); paintOpts();
        setTimeout(() => rb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
      }
      setPanel(head, box, reply, holder); (got || []).forEach(i => { /* reanudar: re-mostrar respuestas previas */
        const o = n.opts[i]; reply.append(h('div', { class: 'youask' }, h('b', null, prof.name + ': '), o.t), h('div', { class: 'dlg w-p reply' }, h('div', { class: 'who' }, speakerName(n.w || 'p')), h('p', { class: 'say' }, o.r)));
      });
    }

    /* --- decisión de opción múltiple --- */
    function visBlock(n) { return n.vis ? h('div', { class: 'viswrap', html: [].concat(n.vis).map(MG.vis.render).join('') }) : null; }
    function doMcq(n) { decision(n, false); }
    function doLab(n) { decision(n, true); }
    function decision(n, isLab) {
      if (isLab) { setMode('lab'); } else setMode('consult');
      const lay = E.layout(r, r.i), a = r.att || (r.att = { tries: 0, wrong: [], resolved: false, results: [] });
      const stem = h('div', { class: 'stem' }, h('div', { class: 'stg' + (isLab ? ' lab' : '') }, n.st || (isLab ? 'Laboratorio' : 'Decisión clínica')), h('p', { class: 'q' }, n.q));
      const vis = visBlock(n), list = h('div', { class: 'opts' }), fb = h('div', { class: 'fb' }), res = h('div', { class: 'labres' }), tools = h('div', { class: 'acts tools' });
      const btns = lay.map((orig, pos) => {
        const b = h('button', { class: 'opt', 'data-pos': pos }, h('span', { class: 'ltr' }, LET[pos]), h('span', { class: 'txt' }, n.o[orig]));
        b.addEventListener('click', () => choose(pos)); list.append(b); return b;
      });
      const omitB = h('button', { class: 'btn ghost sm omit', onclick: () => doOmit() }, A.icon('skip'), ' Diferir / no sé');
      tools.append(omitB);
      setPanel(stem, vis, list, res, fb, tools);
      // reanudar intentos previos
      a.wrong.forEach(orig => { const b = btns[lay.indexOf(orig)]; b.classList.add('wrong', 'dis'); b.disabled = true; });
      if (isLab) a.results.forEach(orig => showLabResult(n, orig, true));
      if (a.resolved) { btns.forEach(b => b.disabled = true); const cp = lay.indexOf(0); btns[cp].classList.add(a.failed || a.omitted ? 'reveal' : 'right'); showExplain(n, lay, a); omitB.hidden = true; }

      function lock(on) { btns.forEach((b, i) => { if (!a.wrong.includes(lay[i])) b.disabled = on; }); omitB.disabled = on; }
      function choose(pos) {
        MG.audio.tap(); const res0 = E.answer(r, pos); if (!res0) return; const b = btns[pos], orig = lay[pos];
        if (isLab) showLabResult(n, orig, false);
        const finishChoice = () => {
          if (res0.correct) {
            b.classList.add('right'); MG.audio.ok(); U.floatXP(b, '+' + res0.xp + ' XP', res0.first ? 'good' : 'mid'); lock(true);
            if (!res0.first) fb.innerHTML = '<div class="fbx good">Corregiste a tiempo: el paciente responde, aunque se perdió tiempo valioso.</div>';
            if (isLab) pushClues(n.rc ? [n.rc] : []); sync(false); mon.beep(false); showExplain(n, lay, a); omitB.hidden = true;
          } else {
            b.classList.add('wrong', 'dis'); b.disabled = true; MG.audio.bad(); alertFlash(); sync(false);
            const f = n.fail || {}; if (f.m) moodCur = f.m;
            const say = f.t || (isLab ? 'El resultado no responde a la pregunta clínica y se pierde tiempo mientras el paciente sigue en evolución.' : 'La conducta elegida no corresponde con el cuadro y el paciente no mejora.');
            fb.innerHTML = '';
            const box = h('div', { class: 'conseq' }, h('div', { class: 'ctag' }, A.icon('warn'), isLab ? ' Estudio no apropiado' : ' Consecuencia clínica'), h('p', { class: 'say' }, say));
            fb.append(box);
            if (res0.over) { lock(true); return setTimeout(gameOver, 1400); }
            if (res0.failed) { lock(true); const cp = lay.indexOf(0); btns[cp].classList.add('reveal'); fb.append(h('div', { class: 'fbx bad' }, 'No lograste corregir a tiempo. Revisa la explicación para entender la conducta adecuada.')); showExplain(n, lay, a); omitB.hidden = true; }
            else { fb.append(h('div', { class: 'acts' }, h('button', { class: 'btn warn big', onclick: () => { fb.innerHTML = ''; MG.audio.tap(); lock(false); omitB.disabled = false; pn.scrollTop = 0; } }, A.icon('bolt'), ' Reconsiderar la decisión'))); lock(true); }
            setTimeout(() => fb.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80);
          }
        };
        if (isLab && !res0.correct) { lock(true); finishChoice(); } else finishChoice();
      }
      function doOmit() {
        MG.audio.tap(); const o = E.omit(r); if (!o) return; lock(true); omitB.hidden = true; sync(false); alertFlash();
        const cp = lay.indexOf(0); btns[cp].classList.add('reveal'); fb.innerHTML = '';
        fb.append(h('div', { class: 'conseq' }, h('div', { class: 'ctag' }, A.icon('clock'), ' Decisión diferida'), h('p', { class: 'say' }, 'Postergar la decisión también tiene costo: el tiempo clínico avanza y el paciente continúa evolucionando. Se registra como omitida, no como incorrecta.')));
        if (o.over) return setTimeout(gameOver, 1400); showExplain(n, lay, a);
      }
    }
    function showLabResult(n, orig, silent) {
      const holder = pn.querySelector('.labres'); if (!holder) return; const spec = n.res && n.res[orig];
      const wrapEl = h('div', { class: 'labcard' });
      if (silent) { wrapEl.innerHTML = spec ? MG.vis.render(spec) : ''; holder.append(wrapEl); return; }
      wrapEl.innerHTML = `<div class="proc"><div class="spin"></div><div><b>${esc(n.o[orig].split(':')[0])}</b><span class="procs">Rotulando muestra…</span><div class="pbar"><i></i></div></div></div>`;
      holder.append(wrapEl); const steps = ['Rotulando muestra…', 'Procesando en el laboratorio…', 'Validando y liberando resultado…'], fill = wrapEl.querySelector('.pbar i'), lab = wrapEl.querySelector('.procs');
      const t0 = U.reduced() ? 80 : 520; steps.forEach((s, i) => setTimeout(() => { if (kill) return; lab.textContent = s; fill.style.width = ((i + 1) / 3 * 100) + '%'; }, i * t0));
      setTimeout(() => { if (kill) return; wrapEl.innerHTML = (spec ? MG.vis.render(spec) : '<div class="rep"><p>Resultado liberado.</p></div>'); wrapEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, steps.length * t0 + 80);
    }

    /* --- explicación didáctica --- */
    function showExplain(n, lay, a) {
      const e = n.e || {}, right = n.o[0];
      const wrongs = [];
      lay.forEach((orig, pos) => { if (orig !== 0) wrongs.push(`<li><b>${LET[pos]}. ${esc(n.o[orig])}</b><span>${esc((n.w || [])[orig - 1] || '')}</span></li>`); });
      const sec = (t, body) => body ? `<section><h5>${t}</h5><p>${esc(body)}</p></section>` : '';
      const html = `<div class="expl"><div class="exh">${A.icon('book')}<div><b>Explicación paso a paso</b><small>${a.omitted ? 'Decisión diferida' : a.failed ? 'Respuesta no lograda' : a.tries > 1 ? 'Respuesta corregida' : 'Respuesta acertada'}</small></div></div>
        ${sec('1 · Qué datos del caso eran importantes', e.clue)}${sec('2 · Cómo interpretar los hallazgos', e.read)}${sec('3 · Mecanismo microbiológico', e.mech)}
        <section class="best"><h5>4 · Por qué la mejor respuesta es «${LET[lay.indexOf(0)]}»</h5><p><b>${esc(right)}.</b> ${esc(e.why || '')}</p></section>
        <section><h5>5 · Por qué las otras tres no</h5><ul class="why">${wrongs.join('')}</ul></section>
        ${sec('6 · Para recordar en el examen', e.pearl)}${sec('7 · Cómo se conecta con otros temas', e.link)}</div>`;
      const box = h('div', { html }); const cb = h('div', { class: 'acts sticky' }, contBtn('Continuar con el caso', () => { setMode('consult'); advance(); }));
      pn.append(box, cb); setTimeout(() => box.scrollIntoView({ block: 'start', behavior: 'smooth' }), 120);
    }

    /* --- fin de caso / game over --- */
    function finish() {
      const res = E.finish(r);
      if (!U.reduced()) patEl.classList.add('walkout');
      setTimeout(() => { if (!kill) U.go('debrief', r); }, U.reduced() ? 50 : 1300);
    }
    function gameOver() {
      if (kill) return; E.finish(r); mon.flat(true); scene.classList.add('dead'); MG.audio.bad();
      const ov = h('div', { class: 'gameover' }, h('div', { class: 'go-in' }, h('h1', null, 'GAME OVER'), h('p', null, (c.end.over && c.end.over.t) || 'El paciente desarrolló una complicación grave debido a una decisión clínica inadecuada.'),
        h('button', { class: 'btn primary big', onclick: () => U.go('debrief', r) }, 'Ver análisis de lo ocurrido ▶')));
      el.append(ov); setTimeout(() => ov.classList.add('on'), 30);
    }

    /* ---- eventos de cabecera ---- */
    $('[data-act=exit]').addEventListener('click', () => U.confirm('¿Salir de la consulta?', 'Tu progreso en este caso se guarda y podrás continuarlo desde el hospital.', 'Guardar y salir', () => { MG.store.save(); U.go('hub'); }));

    /* ---- arranque ---- */
    sync(true); paintClues(); paintStatus();
    if (r.i < 0) {
      patEl.classList.add('walkin'); paintPatient();
      const btn = contBtn('Comenzar consulta', () => { patEl.classList.remove('walkin'); advance(); }); btn.disabled = true; setTimeout(() => btn.disabled = false, U.reduced() ? 0 : 1500);
      setPanel(h('div', { class: 'intro' }, h('div', { class: 'stg' }, 'Nuevo paciente · ' + MG.meta.areas[c.area].n), h('p', { class: 'say' }, c.intro), h('div', { class: 'acts' }, btn)));
      if (!U.reduced()) setTimeout(() => patEl.classList.add('seated'), 1500); else patEl.classList.add('seated');
    } else { patEl.classList.add('seated'); const n = c.nodes[r.i]; if (n) render(n); else finish(); }
    return el;
  };
})();

/* ===== Motor del juego: ejecución de casos, signos vitales, puntuación y aprendizaje adaptativo ===== */
(function () {
  const E = MG.eng, S = () => MG.store.d;
  const CASE = id => MG.cases.find(c => c.id === id);
  E.caseById = CASE;

  /* --- bolsa global de posiciones correctas (reparto uniforme sin rachas largas) --- */
  function nextPos() {
    const d = S();
    if (!d.bag.length) { d.bag = MG.shuffle([0, 1, 2, 3, 0, 1, 2, 3], Math.random); }
    const last = d.lastPos || [];
    let k = d.bag.findIndex(p => !(last.length >= 2 && last[last.length - 1] === p && last[last.length - 2] === p));
    if (k < 0) k = 0;
    const p = d.bag.splice(k, 1)[0];
    d.lastPos = (last.concat([p])).slice(-3); d.posCount[p]++;
    return p;
  }

  /* --- signos vitales a partir del nivel de gravedad S (0 recuperado · 1 inicial · 2 deterioro · 3 crítico) --- */
  E.vitals = function (c, s) {
    const A = [c.v.g, c.v.b, c.v.w, c.v.c], t = MG.clamp(s, 0, 3), i = Math.min(2, Math.floor(t)), f = t - i;
    const keys = ['hr', 'sbp', 'dbp', 'rr', 'spo2', 'temp'], out = {};
    keys.forEach((k, j) => { out[k] = MG.lerp(A[i][j], A[i + 1][j], f); });
    if (c.v.x) { const X = [c.v.x.g, c.v.x.b, c.v.x.w, c.v.x.c]; out.x = { l: c.v.x.l, v: MG.lerp(X[i], X[i + 1], f), low: c.v.x.low }; }
    return out;
  };
  E.status = function (s) {
    if (s <= 0.35) return { n: 'Recuperándose', c: 'good', p: 100 };
    if (s <= 1.2) return { n: 'Estable', c: 'ok', p: Math.round((3 - s) / 3 * 100) };
    if (s <= 2.0) return { n: 'Deterioro', c: 'warn', p: Math.round((3 - s) / 3 * 100) };
    return { n: 'Crítico', c: 'bad', p: Math.max(4, Math.round((3 - s) / 3 * 100)) };
  };
  E.mood = function (c, r, said) {
    if (r.S >= 2.2) return 'crit'; if (r.S >= 1.5) return c.pt.badMood || 'dyspnea'; if (r.S <= 0.35) return 'better'; return said || 'calm';
  };
  E.fxFor = function (c, r, base) {
    let f = (base || c.pt.fx || []).slice();
    if (r.S >= 1.5) f = f.concat(['sweat', 'pale']); if (r.S >= 2.2 && c.pt.hypox) f.push('cyan'); if (r.S <= 0.35) f = f.filter(x => !['sweat', 'pale', 'flush'].includes(x));
    return f;
  };

  /* --- aplicación de efectos sobre S --- */
  function bump(c, r, d) {
    r.S = MG.clamp(r.S + d, 0, 3);
    if (r.S >= 3 && c.lethal) { r.over = true; } else if (r.S > 2.6 && !c.lethal) r.S = 2.6;
  }

  /* --- inicio / reanudación --- */
  E.start = function (cid, opts) {
    const c = CASE(cid); if (!c) throw new Error('Caso desconocido ' + cid);
    const r = {
      cid, seed: Math.floor(Math.random() * 1e9), i: -1, S: c.S0 == null ? 1 : c.S0, clues: [], log: [], pos: {}, att: null, asks: {}, over: false,
      xp: 0, pts: 0, errs: 0, omits: 0, firstOk: 0, total: 0, rescued: 0, dxFirst: false, txFirst: false, t0: Date.now(), mode: (opts && opts.mode) || 'normal', labGood: 0, labTotal: 0, done: false, ending: null
    };
    c.nodes.forEach((n, i) => { if (n.k === 'mcq' || n.k === 'lab') r.pos[i] = nextPos(); });
    S().run = r; MG.store.save(); return r;
  };
  E.resume = function () { const r = S().run; return r && !r.done && CASE(r.cid) ? r : null; };
  E.helpers = r => ({
    S: r.S, clues: r.clues, has: id => r.clues.some(x => x.id === id), ok: id => r.log.some(l => l.id === id && l.res === 'ok'),
    bad: id => r.log.some(l => l.id === id && l.res !== 'ok'), errs: r.errs
  });
  const live = (c, r, n) => !n.when || n.when(E.helpers(r));
  E.node = (c, r) => c.nodes[r.i];
  E.next = function (r) {
    const c = CASE(r.cid); r.att = null;
    do { r.i++; } while (r.i < c.nodes.length && !live(c, r, c.nodes[r.i]));
    if (r.over || r.i >= c.nodes.length) { E.finish(r); return null; }
    MG.store.save(); return c.nodes[r.i];
  };
  /* orden de opciones: la correcta (índice 0) en la posición sorteada, el resto barajado */
  E.layout = function (r, i) {
    const c = CASE(r.cid), n = c.nodes[i], rnd = MG.mulberry(r.seed + i * 7919), p = r.pos[i] == null ? 0 : r.pos[i];
    const others = MG.shuffle([1, 2, 3], rnd), out = new Array(4); out[p] = 0; let k = 0;
    for (let j = 0; j < 4; j++) if (j !== p) out[j] = others[k++];
    return out;   // out[posición] = índice original
  };

  /* --- registro estadístico --- */
  function stat(map, key, field) { const m = S().stats[map]; if (!m[key]) m[key] = { ok: 0, bad: 0, omit: 0 }; m[key][field]++; }
  function record(c, n, field, chosenTxt) {
    const cats = n.cat || c.cats || ['viro'], sk = n.skill || 'clin';
    cats.forEach(x => stat('cat', x, field)); stat('skill', sk, field); stat('group', c.group, field); stat('area', c.org || c.id, field);
    if (field === 'bad') {
      S().errors.push({ ts: Date.now(), cid: c.id, id: n.id, st: n.st || '', q: n.q, chosen: chosenTxt, right: n.o ? n.o[0] : '', cat: cats[0], skill: sk, grp: c.group });
      if (S().errors.length > 300) S().errors.shift();
    }
  }
  function totals(n, field) { const t = S().totals; if (n.dx) { t.dx[0] += field === 'ok' ? 1 : 0; t.dx[1]++; } if (n.tx) { t.tx[0] += field === 'ok' ? 1 : 0; t.tx[1]++; } t.q[field === 'ok' ? 0 : field === 'bad' ? 1 : 2]++; }

  /* --- respuesta a una decisión (mcq o lab). pos = posición mostrada --- */
  E.answer = function (r, shownPos) {
    const c = CASE(r.cid), n = c.nodes[r.i], lay = E.layout(r, r.i), orig = lay[shownPos];
    const a = r.att || (r.att = { tries: 0, wrong: [], resolved: false, results: [] });
    if (a.resolved || a.wrong.includes(orig)) return null;
    a.tries++;
    const correct = orig === 0, first = a.tries === 1, out = { correct, first, orig, node: n, tries: a.tries };
    if (n.k === 'lab') { r.labTotal += first ? 1 : 0; a.results.push(orig); }
    const streak = S().profile.streak;
    if (correct) {
      a.resolved = true; r.total++;
      if (first) {
        r.firstOk++; r.pts += 100; const gain = 18 + 6 * (c.diff || 1) + Math.min(streak, 6) * 2; r.xp += gain; out.xp = gain;
        S().profile.streak++; S().profile.bestStreak = Math.max(S().profile.bestStreak, S().profile.streak);
        record(c, n, 'ok'); totals(n, 'ok'); if (n.dx) r.dxFirst = true; if (n.tx) r.txFirst = true; if (n.k === 'lab') { r.labGood++; S().lab.good++; }
        if (n.tx || n.heal) bump(c, r, n.ok && n.ok.dS != null ? n.ok.dS : -0.7);
      } else {
        r.pts += 40; r.xp += 6; out.xp = 6; r.rescued++;
        if (n.tx || n.heal) bump(c, r, (n.ok && n.ok.dS != null ? n.ok.dS : -0.7));
        bump(c, r, -(n.cost || .4) * 0.45);
      }
      if (n.k === 'lab') S().lab.orders++;
      r.log.push({ id: n.id, res: first ? 'ok' : 'retry', tries: a.tries });
    } else {
      a.wrong.push(orig); const cost = n.cost == null ? .4 : n.cost; bump(c, r, cost); out.cost = cost;
      S().profile.streak = 0; r.errs++;
      if (first) { record(c, n, 'bad', n.o[orig]); totals(n, 'bad'); if (n.k === 'lab') S().lab.orders++; }
      if (a.tries >= 2 || a.wrong.length >= 3) { a.resolved = true; a.failed = true; r.total++; r.log.push({ id: n.id, res: 'fail', tries: a.tries }); if (n.k === 'lab') {/* el laboratorio ya fue consultado */ } }
      else if (first) r.log.push({ id: n.id, res: 'bad1', tries: 1 });
      out.failed = !!a.failed;
    }
    out.over = r.over; out.S = r.S; r.pts = Math.max(0, r.pts); MG.store.save(); return out;
  };
  E.omit = function (r) {
    const c = CASE(r.cid), n = c.nodes[r.i], a = r.att || (r.att = { tries: 0, wrong: [], resolved: false, results: [] });
    if (a.resolved) return null; a.resolved = true; a.omitted = true; r.omits++; r.total++;
    const cost = (n.cost == null ? .4 : n.cost) * 0.6; bump(c, r, cost);
    record(c, n, 'omit'); totals(n, 'omit'); r.log.push({ id: n.id, res: 'omit', tries: 0 }); MG.store.save();
    return { omitted: true, cost, over: r.over, S: r.S, node: n };
  };
  /* --- interrogatorio --- */
  E.ask = function (r, optIdx) {
    const c = CASE(r.cid), n = c.nodes[r.i], o = n.opts[optIdx], k = r.i, ar = r.asks[k] || (r.asks[k] = []);
    if (ar.includes(optIdx)) return null; ar.push(optIdx);
    if (o.c) r.clues.push({ id: o.cid || ('q' + k + '_' + optIdx), t: o.c, ask: true });
    if (o.rel) { r.xp += 4; r.pts += 10; }
    MG.store.save(); return o;
  };
  E.addClue = function (r, cl) { cl.forEach(t => { if (!r.clues.some(x => x.t === t)) r.clues.push({ id: 'x' + r.clues.length, t }); }); };
  E.evolve = function (r, n) { if (n.dS) { const c = CASE(r.cid); bump(c, r, n.dS); } if (n.setS != null) r.S = n.setS; MG.store.save(); };

  /* --- final de caso --- */
  E.finish = function (r) {
    if (r.done) return r.result; const c = CASE(r.cid), d = S();
    r.done = true;
    let oc = r.over ? 'over' : r.S < 0.6 ? 'rec' : r.S < 1.5 ? 'sec' : 'comp';
    const bonus = { rec: 150, sec: 80, comp: 30, over: 0 }[oc]; r.pts += bonus;
    r.xp += { rec: 60, sec: 35, comp: 15, over: 6 }[oc]; const perfect = r.errs === 0 && r.omits === 0 && oc === 'rec'; if (perfect) r.xp += 40;
    const lv0 = MG.meta.levelOf(d.profile.xp); d.profile.xp += r.xp; const lv1 = MG.meta.levelOf(d.profile.xp);
    const prev = d.done[c.id], acc = MG.pct(r.firstOk, r.total);
    d.done[c.id] = { n: (prev ? prev.n : 0) + 1, best: Math.max(prev ? prev.best : 0, r.pts), last: oc, ts: Date.now(), acc, perfect: perfect || (prev && prev.perfect) || false, bestOc: prev && ['rec', 'sec', 'comp', 'over'].indexOf(prev.bestOc) < ['rec', 'sec', 'comp', 'over'].indexOf(oc) ? prev.bestOc : oc };
    d.hist.unshift({ cid: c.id, ts: Date.now(), oc, pts: r.pts, xp: r.xp, acc, dx: r.dxFirst, tx: r.txFirst, errs: r.errs, omits: r.omits });
    if (d.hist.length > 200) d.hist.pop();
    d.trend.push({ ts: Date.now(), acc }); if (d.trend.length > 60) d.trend.shift();
    d.ach._stats = d.ach._stats || { perfect: 0, rescued: 0, dxFirst: 0 };
    if (perfect) d.ach._stats.perfect++; d.ach._stats.rescued += r.rescued ? 1 : 0; d.ach._stats.dxFirst += r.dxFirst ? 1 : 0;
    d.run = null; r.result = { oc, perfect, lv0, lv1, acc, newAch: [] };
    r.result.newAch = E.checkAch();
    MG.store.save(); return r.result;
  };
  E.checkAch = function () {
    const d = S(), done = Object.keys(d.done), st = d.ach._stats || {}, byGroup = g => done.filter(id => { const c = CASE(id); return c && c.group === g; }).length;
    const virOk = done.filter(id => { const c = CASE(id); return c && MG.meta.nonViral.indexOf(c.group) < 0 && d.done[id].acc >= 70; }).length;
    const s = {
      n: done.length, total: MG.cases.length, dxFirst: st.dxFirst || 0, best: d.profile.bestStreak, perfect: st.perfect || 0, virDone: virOk, micDone: byGroup('mico'),
      labGood: d.lab.good, txGood: d.totals.tx[0], rescued: st.rescued || 0, level: MG.meta.levelOf(d.profile.xp)
    };
    const got = [];
    MG.meta.ach.forEach(a => { if (!d.ach[a.id] && a.t(s)) { d.ach[a.id] = Date.now(); got.push(a); } });
    return got;
  };

  /* --- dominio y aprendizaje adaptativo --- */
  E.mastery = function (map, key) { const m = S().stats[map][key]; if (!m) return null; const n = m.ok + m.bad; return n ? Math.round(100 * m.ok / n) : null; };
  E.weakness = function (c) {   // 0 = sin debilidad · 1 = muy débil: promedia dominio en las categorías, el razonamiento y el grupo del caso
    const st = S().stats, vals = [];
    const add = (map, k, w) => { const m = st[map][k]; if (m && m.ok + m.bad >= 2) vals.push([1 - m.ok / (m.ok + m.bad), w]); };
    (c.cats || []).forEach(k => add('cat', k, 1)); (c.skills || []).forEach(k => add('skill', k, 1)); add('group', c.group, 1.2);
    let a = 0, b = 0; vals.forEach(v => { a += v[0] * v[1]; b += v[1]; }); return b ? a / b : 0.25;
  };
  E.recommend = function (mode, n) {
    const d = S(), recent = d.hist.slice(0, 4).map(h => h.cid);
    const pool = MG.cases.map(c => {
      const dn = d.done[c.id], w = E.weakness(c);
      let score = 1.2 + (dn ? -0.9 - Math.min(dn.n, 3) * 0.2 : 0.8) + (mode === 'rescue' ? w * 3.2 : w * 1.6) + Math.random() * 0.5;
      if (recent.includes(c.id)) score -= 1.5;
      const lastErr = d.errors.filter(e => e.cid === c.id).length; if (mode === 'rescue' && dn && lastErr) score += 0.4;
      return { c, score, w };
    }).sort((a, b) => b.score - a.score);
    return pool.slice(0, n || 1);
  };
  E.reasonFor = function (c) {
    const st = S().stats; const weak = [];
    (c.cats || []).forEach(k => { const m = st.cat[k]; if (m && m.ok + m.bad >= 2 && m.bad / (m.ok + m.bad) >= 0.4) weak.push(MG.meta.cats[k]); });
    const g = st.group[c.group]; if (g && g.ok + g.bad >= 2 && g.bad / (g.ok + g.bad) >= 0.4) weak.push(MG.meta.groups[c.group]);
    if (weak.length) return 'Refuerza: ' + weak.slice(0, 2).join(' · ');
    if (!S().done[c.id]) return 'Caso nuevo del temario'; return 'Repaso espaciado';
  };
})();

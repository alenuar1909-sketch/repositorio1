/* Constructor compacto de casos: MG.mk({...}) genera el flujo estándar de 6 etapas.
   q: {q,o[4] (o[0]=correcta),w[3],e:[clue,read,mech,why,pearl,link]} */
MG.mk = function (c) {
  const E = a => ({ clue: a[0], read: a[1], mech: a[2], why: a[3], pearl: a[4], link: a[5] });
  const N = [];
  N.push({ k: 'say', w: 'p', m: c.pt.mood || 'ill', t: c.say });
  N.push({ k: 'exam', t: c.exam, clue: c.clues });
  N.push({ k: 'ask', t: c.askQ || '¿Qué le gustaría preguntar, doctor?', st: 'Etapa 1 · Evaluación inicial', picks: 2, opts: c.ask.map(a => ({ t: a[0], r: a[1], c: a[2], rel: a[3] })) });
  const q = (id, st, o, extra) => Object.assign({ k: 'mcq', id, st, q: o.q, o: o.o, w: o.w, e: E(o.e) }, extra || {});
  N.push(q('dx', 'Etapa 2 · Razonamiento diagnóstico', c.dx, { dx: true, skill: 'org', cat: c.dxCat || ['viro', 'pato'], cost: c.dx.cost || .3 }));
  const L = c.lab; N.push(Object.assign(q('lab', 'Etapa 3 · Laboratorio · Muestra y método', L, { skill: 'met', cat: ['diag'], cost: L.cost || .35 }), { k: 'lab', res: L.res, rc: L.rc, fail: { t: L.fail || 'El estudio elegido no aporta el dato clave y el diagnóstico se retrasa mientras el paciente empeora.' } }));
  const R = c.res; N.push(q('res', 'Etapa 4 · Interpretación de resultados', R, { skill: 'res', cat: ['diag', 'pato'], cost: R.cost || .3, vis: R.vis }));
  const T = c.tx; N.push(q('tx', 'Etapa 5 · Tratamiento', T, { tx: true, skill: 'tx', cat: T.cat || ['trat', 'viro'], cost: T.cost || 1.0, ok: { dS: T.dS || -.75 }, fail: { t: T.fail, m: T.mood || 'ill' } }));
  if (c.ev) N.push({ k: 'evolve', tag: c.ev[0], dS: 0, t: c.ev[1] });
  const F = c.fu; N.push(q('comp', 'Etapa 6 · Seguimiento y evolución', F, { skill: F.skill || 'comp', cat: F.cat || ['trat', 'pato'], cost: F.cost || .5, fail: F.fail ? { t: F.fail, m: 'ill' } : undefined }));
  const o = { id: c.id, title: c.title, area: c.area, group: c.group, diff: c.diff || 2, lethal: !!c.lethal, org: c.org, cats: c.cats, skills: c.skills || ['org', 'clin', 'met', 'res', 'tx', 'comp'], pt: c.pt, v: c.v, intro: c.intro, nodes: N, end: { rec: c.end[0], sec: c.end[1], comp: c.end[2], over: { t: c.end[3] || '' } }, debrief: { org: c.deb[0], clue: c.deb[1], mech: c.deb[2], wrong: c.deb[3], prev: c.deb[4], pearl: c.deb[5] } };
  if (c.S0 != null) o.S0 = c.S0;
  MG.cases.push(o);
};

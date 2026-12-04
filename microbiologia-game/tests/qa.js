// QA estático de los casos: node tests/qa.js
global.window = global; global.MG = { cases: [] };
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../src/js/data/cases'); new Function(fs.readFileSync(path.join(__dirname, '../src/js/45-mk.js'), 'utf8'))();
fs.readdirSync(dir).sort().forEach(f => { new Function(fs.readFileSync(path.join(dir, f), 'utf8'))(); });
let issues = 0, longest = 0, total = 0;
const bad = m => { issues++; console.log('  ✗', m); };
MG.cases.forEach(c => {
  console.log(c.id, '-', c.title);
  if (c.title.toLowerCase().includes((c.org || '').toLowerCase().split(' ')[0]) && c.org) bad('el título revela el organismo');
  c.nodes.filter(n => n.k === 'mcq' || n.k === 'lab').forEach(n => {
    total++;
    if (!n.o || n.o.length !== 4) return bad(n.id + ': no tiene 4 opciones');
    if (!n.w || n.w.length !== 3) bad(n.id + ': w != 3');
    if (!n.e || !['clue', 'read', 'mech', 'why', 'pearl', 'link'].every(k => n.e[k])) bad(n.id + ': explicación incompleta');
    if (n.k === 'lab' && (!n.res || n.res.length !== 4)) bad(n.id + ': res != 4');
    const L = n.o.map(s => s.length), max = Math.max(...L), min = Math.min(...L);
    if (L[0] === max && L.filter(x => x === max).length === 1) longest++;
    if (max / min > 1.8) bad(n.id + ': longitudes desiguales ' + L.join('/'));
    if (/\(.*\)/.test(n.o.join(''))) bad(n.id + ': paréntesis en opciones');
  });
});
console.log('Preguntas:', total, '· correcta es la única más larga:', longest, '(' + Math.round(100 * longest / total) + '%)');
console.log(issues ? issues + ' problemas' : 'QA OK');
if (process.argv[2] === 'list') MG.cases.forEach(c => c.nodes.filter(n => n.o).forEach(n => { const L = n.o.map(s => s.length), s = [...L].sort((a, b) => b - a); if (L[0] === s[0] && s[0] > s[1] * 1.12) console.log(c.id + '.' + n.id, L.join('/')); }));

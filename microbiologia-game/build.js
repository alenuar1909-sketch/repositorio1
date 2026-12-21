/* Une los módulos de src/ en un único archivo HTML autónomo: dist/microbiology.html (y copia en index.html) */
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'src');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const jsDir = path.join(src, 'js');
const core = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
const cases = fs.readdirSync(path.join(jsDir, 'data/cases')).filter(f => f.endsWith('.js')).sort();
// orden: núcleo (00-60), casos, arranque (99)
const order = core.filter(f => !f.startsWith('99')).map(f => path.join(jsDir, f)).concat(cases.map(f => path.join(jsDir, 'data/cases', f)), core.filter(f => f.startsWith('99')).map(f => path.join(jsDir, f)));
const js = order.map(f => `/* ---- ${path.relative(src, f)} ---- */\n` + fs.readFileSync(f, 'utf8')).join('\n');
const css = fs.readFileSync(path.join(src, 'css/style.css'), 'utf8');
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js.replace(/<\/script>/g, '<\\/script>'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/microbiology.html'), html);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('OK · ' + (html.length / 1024).toFixed(0) + ' KB · ' + order.length + ' módulos · ' + cases.length + ' archivos de casos');

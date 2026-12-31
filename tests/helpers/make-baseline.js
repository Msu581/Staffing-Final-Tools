// Records what the ORIGINAL (one-page) portal did, before Page 2 was added.
// Usage: node helpers/make-baseline.js <path to the original folder>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { loadMirage, readConfig } = require('./mirage');
const root = path.resolve(process.argv[2]);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mk = loadMirage(root), answers = {};
for (const e of mk.KB) for (const q of [e.t, ...e.q]) answers[q] = (mk.top(q) || {}).id;
const targets = {};
for (const t of ['tool 1', 'tool 2', 'tool 3', 'tool 4', 'tool 5', 'tool 6', 'marksheet vs tr', 'white vs original', 'consolidated checker', 'provisional result', 'tr-tru eligibility', 'improvement re-check', 'allinone', 'eligibility checker', 'overview', 'tools', 'how it works', 'about', 'portal']) targets[t] = mk.resolveTarget(t);
const text = {};
for (const e of mk.KB) text[e.id] = typeof e.a === 'string' ? crypto.createHash('sha256').update(e.a).digest('hex') : null;
mk.close();
const files = {};
(function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (/node_modules|\.git|tests/.test(n)) continue; fs.statSync(p).isDirectory() ? walk(p) : files[path.relative(root, p).split(path.sep).join('/')] = sha(p); } })(root);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const cards = html.slice(html.indexOf('<div class="tools">'), html.lastIndexOf('</article>', html.indexOf('<!-- WORKFLOW -->')) + 10).trimEnd();
fs.writeFileSync(path.join(__dirname, '..', 'fixtures', 'baseline.json'), JSON.stringify({ toolUrls: readConfig(root).TOOL_URLS, files, answers, targets, answerText: text, toolCards: crypto.createHash('sha256').update(cards).digest('hex') }, null, 1));
console.log(Object.keys(answers).length, 'questions,', Object.keys(files).length, 'files recorded');

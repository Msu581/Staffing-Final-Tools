// Page 1 must keep working exactly as it did before Page 2 was added.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { loadMirage, readConfig, ROOT } = require('../helpers/mirage');
const B = require('../fixtures/baseline.json');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const mk = loadMirage(); test.after(() => mk.close());

test('the six old tools and the shared effects are byte-for-byte unchanged', () => {
  const same = Object.keys(B.files).filter(f => /^(apps|assets)\//.test(f) || ['season.js', 'season.css', 'riso-trail.js'].includes(f));
  assert.equal(same.length, 10);
  for (const f of same) assert.equal(sha(fs.readFileSync(path.join(ROOT, f))), B.files[f], f);
});
test('the old tool links are unchanged', () => { const now = readConfig().TOOL_URLS; for (const k in B.toolUrls) assert.equal(now[k], B.toolUrls[k]); });
test('the six old tool cards are unchanged', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), a = html.indexOf('<div class="tools">');
  assert.equal(sha(html.slice(a, html.lastIndexOf('</article>', html.indexOf('<!-- /page 1 cards -->', a)) + 10)), B.toolCards);
});
test('Mirage gives the same topic for all ' + Object.keys(B.answers).length + ' old questions', () => {
  const moved = []; for (const q in B.answers) { const r = (mk.top(q) || {}).id; if (r !== B.answers[q]) moved.push(`${q}: ${B.answers[q]} -> ${r}`); }
  assert.deepEqual(moved, []);
});
test('Mirage opens the same targets for the old names', () => { for (const t in B.targets) assert.deepEqual(JSON.parse(JSON.stringify(mk.resolveTarget(t))), B.targets[t], t); });
test('answers about the six old tools are word-for-word the same', () => {
  const ids = Object.keys(B.answerText).filter(i => /^t\d-/.test(i) && B.answerText[i]); assert.ok(ids.length > 30);
  for (const i of ids) assert.equal(sha(mk.KB.find(e => e.id === i).a), B.answerText[i], i);
});

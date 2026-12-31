const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { JSDOM } = require('jsdom');
const { readConfig, ROOT } = require('../helpers/mirage');
const TOOLS = require('../helpers/tools');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const doc = new JSDOM(read('index.html')).window.document;

test('CONFIG has a folder for every staffing tool, and each folder has a page', () => {
  const C = readConfig();
  for (const t of TOOLS) { assert.equal(C.TOOL_URLS[t.key], t.dir + '/'); assert.ok(fs.existsSync(path.join(ROOT, t.dir, 'index.html')), t.dir); }
});
test('CONFIG names the two pages', () => {
  assert.deepEqual(readConfig().PAGES, { sectoral: 'Sectoral Code (OLD)', staffing: 'Staffing Code' });
});
test('each staffing tool is the supplied file apart from its one toolbar line, nothing else', () => {
  for (const t of TOOLS) {
    const buf = fs.readFileSync(path.join(ROOT, t.dir, 'index.html')), line = Buffer.from('<script src="../../portal-bar.js" data-page="staffing"></script>\n');
    const at = buf.indexOf(line); assert.ok(at > 0, t.name + ' has no toolbar line'); assert.equal(buf.indexOf(line, at + 1), -1);
    const rest = Buffer.concat([buf.subarray(0, at), Buffer.from(t.hadBar ? t.hadBar + '\n' : ''), buf.subarray(at + line.length)]);
    assert.equal(crypto.createHash('sha256').update(rest).digest('hex'), t.sha, t.name);
  }
});
test('the switcher offers both pages; Page 1 shows first', () => {
  const b = [...doc.querySelectorAll('[data-page-go]')].filter(x => x.closest('.pages'));
  assert.deepEqual(b.map(x => x.dataset.pageGo), ['sectoral', 'staffing']);
  assert.equal(doc.querySelector('[data-portal-page="sectoral"]').hidden, false);
  assert.equal(doc.querySelector('[data-portal-page="staffing"]').hidden, true);
});
test('Page 2 has the same four sections as Page 1, with five numbered tool cards', () => {
  const p = doc.querySelector('[data-portal-page="staffing"]');
  for (const s of ['overview', 'tools', 'workflow', 'about']) assert.ok(p.querySelector('#staffing-' + s), s);
  const cards = [...p.querySelectorAll('.tool')];
  assert.deepEqual(cards.map(c => c.querySelector('.tool__index').textContent), ['01', '02', '03', '04', '05']);
  assert.deepEqual(cards.map(c => c.querySelector('.tool__cta').dataset.tool), TOOLS.map(t => t.key));
  assert.deepEqual(cards.map(c => c.querySelector('.tool__name').textContent), TOOLS.map(t => t.name));
});
test('Page 1 links to every staffing tool too', () => {
  const p = doc.querySelector('[data-portal-page="sectoral"]');
  for (const t of TOOLS) assert.ok(p.querySelector(`[data-tool="${t.key}"]`), t.name);
});
test('ids are unique and every data-tool exists in CONFIG', () => {
  const ids = [...doc.querySelectorAll('[id]')].map(e => e.id); assert.equal(new Set(ids).size, ids.length);
  const urls = readConfig().TOOL_URLS; for (const e of doc.querySelectorAll('[data-tool]')) assert.ok(urls[e.dataset.tool], e.dataset.tool);
});
test('no tool writes to a storage key that the portal or Mirage uses', () => {
  for (const t of TOOLS) assert.ok(!/['"](vsuite\.|mirage_)/.test(read(t.dir + '/index.html')), t.name);
});

function bar(attrs) {
  const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'http://localhost/apps/x/', runScripts: 'dangerously' });
  const s = dom.window.document.createElement('script'); for (const k in attrs) s.setAttribute(k, attrs[k]);
  s.textContent = read('portal-bar.js').replace(/window\.location\.href = /g, 'window.__went = '); dom.window.document.body.appendChild(s);
  return new Promise(ok => setTimeout(() => ok(dom.window), 30));
}
test('the tool toolbar returns to the page the tool belongs to', async () => {
  for (const [attrs, want] of [[{}, '../../'], [{ 'data-page': 'staffing' }, '../../#staffing']]) {
    const w = await bar(attrs), b = w.document.getElementById('msu-portal-bar').shadowRoot.querySelectorAll('button');
    b[0].click(); assert.equal(w.__went, want);
    w.localStorage.setItem('vsuite.session', 'x'); b[1].click(); assert.equal(w.__went, want); assert.equal(w.localStorage.getItem('vsuite.session'), null);
  }
});

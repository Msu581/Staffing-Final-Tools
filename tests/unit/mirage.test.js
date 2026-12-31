const test = require('node:test'), assert = require('node:assert');
const { loadMirage } = require('../helpers/mirage');
const TOOLS = require('../helpers/tools');
const mk = loadMirage(); test.after(() => mk.close());
const target = t => { const r = mk.resolveTarget(t); return r && (r.key || r.id); };

test('Mirage knows the five staffing tools and takes their links from CONFIG', () => {
  for (const t of TOOLS) { assert.equal(mk.CFG.tools[t.mirage].url, t.dir + '/'); assert.equal(mk.CFG.tools[t.mirage].name, t.name); assert.equal(mk.CFG.tools[t.mirage].page, 'staffing'); }
});
test('every topic belongs to a category, every category has topics, every button has a target', () => {
  for (const e of mk.KB) {
    assert.ok(mk.CATS.some(c => c.id === e.cat), e.id);
    for (const b of e.b || []) if (/^open/.test(b[1])) assert.ok(mk.CFG.tools[b[1].split(':')[1]], e.id + ' ' + b[1]);
  }
  for (const c of mk.CATS) assert.ok(mk.KB.some(e => e.cat === c.id), c.id);
  assert.equal(new Set(mk.KB.map(e => e.id)).size, mk.KB.length);
});
test('every follow-up chip leads to an answer', () => {
  for (const e of mk.KB) for (const f of e.f || []) { if (/^(sgpa|percentage|total credits|round|max marks|credit points|bracket|is .+ a fail|\/)/i.test(f)) continue; /* calculators and commands */ const r = mk.top(f); assert.ok(r && r.s >= 0.4, `${e.id}: ${f} -> ${JSON.stringify(r)}`); }
});
test('each new topic answers its own title and example questions', () => {
  const bad = [];
  for (const e of mk.KB.filter(e => /^(stf|p2-)/.test(e.id))) for (const q of [e.t, ...e.q]) { const r = mk.top(q); if (r.id !== e.id) bad.push(`${q} -> ${r.id}, wanted ${e.id}`); }
  assert.deepEqual(bad, []);
});
test('spoken names open the right staffing tool', () => {
  const say = {
    stf1: ['staffing tool 1', 'tool 1 of staffing', 'page 2 tool 1', 'TR-Marksheet checker', 'tr marksheet checker', 'staffing tr checker'],
    stf2: ['staffing tool 2', 'staffing white vs original', 'white vs original + QR check', 'white vs original qr', 'qr check tool', 'page 2 tool 2'],
    stf3: ['staffing tool 3', 'notice tool', 'Notice Tool for Staffing', 'exam notice generator', 'notice generator'],
    stf4: ['staffing tool 4', 'jury tool', 'attendance tool', 'jury/attendance tool', 'exam sheet maker', 'staffing document tool', 'jury sheet', 'attendance sheet'],
    stf5: ['staffing tool 5', 'NAD converter', 'truscholar to nad converter', 'nad', 'nad tool'],
  };
  for (const k in say) for (const t of say[k]) assert.equal(target(t), k, t);
});
test('spoken names open the right page', () => {
  for (const t of ['page 2', 'staffing', 'staffing code', 'staffing page', 'second page']) assert.equal(target(t), 'staffing-overview', t);
  for (const t of ['page 1', 'sectoral', 'sectoral code', 'sectoral code (old)', 'first page']) assert.equal(target(t), 'sectoral-overview', t);
  assert.equal(target('staffing tools'), 'staffing-tools'); assert.equal(target('page 1 tools'), 'sectoral-tools');
});
test('"tool 2" means the tool numbered 02 on the page that is open', () => {
  assert.equal(target(mk.pageText('open tool 2', 'staffing')), 'stf2'); assert.equal(target(mk.pageText('tool four', 'staffing')), 'stf4'); assert.equal(target(mk.pageText('open tool 5', 'staffing')), 'stf5');
  assert.equal(target(mk.pageText('open tool 2', 'sectoral')), 'tool2');
  assert.equal(target(mk.pageText('open tool 6', 'staffing')), 'tool6');
  assert.equal(target(mk.pageText('open sectoral tool 2', 'staffing')), 'tool2');
  assert.equal(target(mk.pageText('page 1 tool 2', 'staffing')), 'tool2');
  assert.equal(target(mk.pageText('staffing tool 3', 'staffing')), 'stf3');
});
test('commands exist for the staffing tools and both pages', () => {
  const c = mk.COMMANDS.map(x => x.cmd); for (const k of ['/staffing1', '/staffing2', '/staffing3', '/staffing4', '/staffing5', '/page1', '/page2']) assert.ok(c.includes(k), k);
});
test('no answer still says the suite has only six tools, or that Page 2 has four', () => {
  for (const e of mk.KB) { const a = String(e.a); assert.ok(!/six (independent |verification )?tools|\ball six\b/i.test(a) || /page 1/i.test(a), e.id); assert.ok(!/\*\* \(four tools\)|has four tools|: four tools|\bten (independent )?tools/.test(a), e.id); }
});
test('asking about "page 2" explains the staffing page', () => {
  for (const q of ['what is on page 2', 'what is on page 2 of the portal']) assert.equal(mk.top(q).id, 'p2-pages', q);
});
test('on Page 2, general questions prefer the staffing tools; on Page 1 they do not', () => {
  const at = page => q => mk.top(q, { level: 1, page }).id;
  for (const [q, two] of [['grade system', 'stf1-grade'], ['how do i check marksheets against the tr', 'stf1-steps']]) { assert.equal(at('staffing')(q), two, q); assert.ok(!/^stf/.test(at('sectoral')(q)), q); }
  assert.equal(at('staffing')('how do i sign in'), 'login'); assert.equal(at('staffing')('what is cgpa'), at('sectoral')('what is cgpa'));
});
test('"white vs original" means the tool on the page that is open', () => {
  assert.equal(target(mk.pageText('open white vs original', 'staffing')), 'stf2'); assert.equal(target(mk.pageText('open white vs original', 'sectoral')), 'tool2');
  assert.equal(target(mk.pageText('open sectoral white vs original', 'staffing')), 'tool2');
});

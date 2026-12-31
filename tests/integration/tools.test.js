const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const XLSX = require('xlsx'), JSZip = require('jszip');
const { start } = require('../helpers/browser'), F = require('../helpers/files'), T = require('../helpers/tools');
let b; test.before(async () => { b = await start(); }); test.after(async () => { await b.close(); });
const open = async i => { const p = await b.newPage(); await p.goto(b.url + T[i].dir + '/'); return p; };
const grab = async (p, sel) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]); return { name: d.suggestedFilename(), buffer: fs.readFileSync(await d.path()) }; };
const notices = {};

test('Tool 3 (Notice): schedule in, Word and PDF notices out, wrong weekday flagged', async () => {
  const p = await open(2); await p.setInputFiles('#file', F.schedule()); await p.waitForSelector('#app:not([hidden])');
  assert.match(await p.textContent('#warn'), /Excel says Wed, but 05-Jan-2027 is a Tue/);
  notices.docx = await grab(p, '#one'); assert.match(notices.docx.name, /^Ref\. No\.1888_End-Term Examination_.*\.docx$/);
  const xml = await (await JSZip.loadAsync(notices.docx.buffer)).file('word/document.xml').async('string'); for (const t of ['HOL100', 'Principles of Management', 'Facilities Management']) assert.ok(xml.includes(t), t);
  await p.check('#mPdf', { force: true }); notices.pdf = await grab(p, '#one'); assert.equal(notices.pdf.buffer.subarray(0, 5).toString(), '%PDF-'); await p.close();
});
for (const kind of ['docx', 'pdf']) test(`Tool 4 (Jury / Attendance): reads the ${kind} notice made by Tool 3 and makes every sheet`, async () => {
  const p = await open(3); await p.waitForFunction(() => document.getElementById('msg').textContent === '');
  await p.setInputFiles('#rawFile', F.rawData()); await p.waitForFunction(() => /3 students/.test(document.getElementById('rawInfo').textContent));
  await p.setInputFiles('#notFile', { name: 'notice.' + kind, mimeType: 'application/octet-stream', buffer: notices[kind].buffer }); await p.waitForFunction(() => /notices? read/.test(document.getElementById('notInfo').textContent));
  assert.equal(await p.textContent('#n-done'), '3'); assert.equal(await p.textContent('#n-left'), '0');
  assert.deepEqual(await p.$$eval('#slots [data-s=name]', l => l.map(x => x.value)), ['Introduction to Hospitality', 'Principles of Management']);
  assert.deepEqual(await p.$$eval('#slots [data-s=date]', l => l.map(x => x.value)), ['04/01/2027', '05/01/2027']);
  const z = Object.keys((await JSZip.loadAsync((await grab(p, '#allb')).buffer)).files).join('\n'); for (const r of [/Attendance_sheet.*\.pdf/, /Jury_sheet.*\.pdf/, /Jury_Evaluation_sheet.*\.xlsx/, /Summary\.xlsx/]) assert.match(z, r); await p.close();
});
async function nad(dob) {
  const p = await open(4), v = { exam_year: '2026', session: '2026-27', admission_year: '2026', academic_course_id: 'C1', department: 'Test', dor: '2027-01-15' };
  await p.setInputFiles('#fi1', F.learners(dob)); await p.setInputFiles('#fi2', F.gradesheet());
  await p.click('#cvt'); assert.match(await p.textContent('#alert'), /mandatory fields/);
  for (const k in v) await p.fill('#' + k, v[k]); await p.selectOption('#sem', 'I'); await p.selectOption('#exam_month', 'December'); await p.selectOption('#skill_level', '4.5');
  const f = await grab(p, '#cvt'); await p.waitForSelector('#preview', { state: 'visible' }); const text = await p.textContent('#preview'); await p.close();
  return { ...f, text, rows: XLSX.utils.sheet_to_json(XLSX.read(f.buffer).Sheets['NAD Data'], { defval: '' }), styles: XLSX.read(f.buffer, { cellStyles: true }) };
}
test('Tool 5 (NAD): credits, totals, SGPA and result', async () => {
  const { name, rows: [a, z], text } = await nad(F.EXCEL_DATE); assert.match(name, /^NAD_Output_\d{8}\.xlsx$/);
  assert.deepEqual([a.SUB1_TH_MRKS, a.SUB1_PR_MRKS, a.SUB2_PR_MRKS, a.SUB3_PR_MRKS], [72, '', 65, 76]);
  assert.deepEqual([a.TOT_MRKS, a.TOT_MAX, a.TOT_CREDIT, a.TOT_CREDIT_POINTS, a.RESULT], [213, 300, 15, 116, 'Pass']); assert.ok(Math.abs(a.SGPA - 116 / 15) < 1e-5);
  assert.equal(z.RESULT, 'Fail'); assert.match(z.Convesion_Fail_Reason, /Theory One/); assert.match(text, /Missing: 1/);
});
// This records what the supplied file does today, not what is right. When fmtDate() in the
// converter is corrected, change every expected value here to 10/05/2004.
test('KNOWN BEHAVIOUR of the supplied NAD Converter: dates of birth come out one day late unless typed as DD/MM/YYYY text', async () => {
  const got = {}; for (const [k, d] of [['excelDate', F.EXCEL_DATE], ['plainNumber', 38117], ['iso', '2004-05-10'], ['dashes', '10-05-2004'], ['slashes', '10/05/2004']]) got[k] = (await nad(d)).rows[0].DOB;
  console.log('NAD DOB for 10 May 2004:', JSON.stringify(got)); assert.equal(got.excelDate, '11/05/2004'); assert.equal(got.slashes, '10/05/2004'); assert.equal(got.iso, '11/05/2004'); assert.equal(got.dashes, '11/05/2004');
});
test('Tool 1 (TR-Marksheet): uploads locked until a grade system is chosen; learner and date checks run', async () => {
  const p = await open(0); assert.equal(await p.isDisabled('#pdfInput'), true); await p.check('#gsNEW'); assert.equal(await p.isDisabled('#pdfInput'), false);
  await p.setInputFiles('#pdfInput', [await F.marksheet('260100101', 'Asha Test', 'Ram Test'), await F.marksheet('260100102', 'Bina Test', 'Ravy Test')]);
  await p.click('#pg3Btn'); await p.setInputFiles('#s3In', F.learnerExcel()); await p.waitForSelector('#s3Go:not([disabled])'); await p.click('#s3Go'); await p.waitForSelector('#s3Res:not([hidden])', { timeout: 60000 });
  const t = await p.textContent('#s3Table'), k = await p.textContent('#s3Cards'); assert.match(t, /Ravi/); assert.match(k, /1Mismatch/); assert.match(k, /1Learners without a PDF/);
  await p.click('#pg2Btn'); await p.click('#s2Go'); await p.waitForSelector('#s2Res:not([hidden])', { timeout: 60000 }); assert.match(await p.textContent('#s2DateT'), /07\/01\/2027/); await p.close();
});
test('Tool 2 (White vs Original + QR): same sheets match; a changed name, a wrong photo, a wrong QR and a missing original are caught', async () => {
  const p = await open(1), link = r => 'https://example.com/v/' + r, W = o => F.gradesheetPdf(o), up = async (id, l) => p.setInputFiles(id, await Promise.all(l));
  assert.equal(await p.isDisabled('#p1Run'), true);
  await up('#p1wInput', [W({ reg: '260100101', name: 'Asha Test', qr: link(1) }), W({ reg: '260100102', name: 'Bina Tset', qr: link(2), face: 3 }), W({ reg: '260100103', name: 'Chaya Test', qr: link(9) }), W({ reg: '260100104', name: 'Divya Test', qr: link(4) })]);
  await up('#p1oInput', [W({ reg: '260100103', name: 'Chaya Test', qr: link(3), sealed: 1 }), W({ reg: '260100101', name: 'Asha Test', qr: link(1), sealed: 1 }), W({ reg: '260100102', name: 'Bina Test', qr: link(2), sealed: 1 })]);
  await p.click('#p1Run'); await p.waitForSelector('#p1Dl:not([disabled])', { timeout: 90000 });
  const rows = await p.$$eval('#p1Panels tbody tr', l => l.map(r => [...r.cells].map(c => c.textContent)));       // Reg, Student, Overall, Text, matched, Images, matched, QR ...
  const by = Object.fromEntries(rows.map(r => [r[0], { text: r[3], img: r[5], qr: r[7], all: r[2] }]));
  assert.deepEqual(by['260100101'], { text: 'MATCH', img: 'MATCH', qr: 'MATCH', all: 'MATCH' }); assert.equal(by['260100102'].text, 'MISMATCH'); assert.equal(by['260100102'].img, 'MISMATCH'); assert.equal(by['260100102'].qr, 'MATCH');
  assert.equal(by['260100103'].text, 'MATCH'); assert.equal(by['260100103'].qr, 'MISMATCH'); assert.equal(by['260100104'].all, 'NO COUNTERPART');
  await p.click('#p1Dl'); const f = await grab(p, '#fnOk'); assert.deepEqual(XLSX.read(f.buffer).SheetNames, ['1 Text check', '2 Image check', '3 QR check']); await p.close();
});
test('no tool raised a script error', () => assert.deepEqual(b.errors, []));

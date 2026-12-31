// Small made-up input files. No real student data.
const XLSX = require('xlsx'); const { PDFDocument, StandardFonts } = require('pdf-lib');
const XL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const book = (name, rows, opt = {}) => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows, opt), 'Sheet1'); return { name, mimeType: XL, buffer: XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) }; };
const BATCH = 'Pune - 2026 - Jul - Sec A - Test Security - TST - B.Voc FM';
const schedule = () => book('Schedule.xlsx', [
  ['Batch:-1 ' + BATCH, '', '', 'End Term Examination (Mode: Online)'],
  ['Industry Name (Partner Name): Test Security Pvt. Ltd. (Test Academy)', '', '', 'Industry Location: Pune, Maharashtra'],
  ['Programme: B.Voc in Facilities Management | Sem 1', '', '', 'Exam window: 4th Jan to 8th Jan 2027'],
  ['Sl. No.', 'Course Name', 'Course Code', 'Theory/ Practical', 'Date', 'Time Slot 1', 'Time Slot 2'],
  [1, 'Introduction to Hospitality', 'HOL100', 'Practical', '04-Jan-2027 (Mon)', '9:30 AM to 12:30 PM', '1:00 PM to 4:00 PM'],
  [2, 'Principles of Management', 'CML500', 'Theory', '05-Jan-2027 (Wed)', '9:30 AM to 12:30 PM', '1:00 PM to 4:00 PM']]);
const rawData = () => book('Raw.xlsx', [['Reg No', 'Name', 'Batch', 'Semester', 'Program', 'Name of Industry Partner', 'School'],
  ...[1, 2, 3].map(i => ['26010010' + i, 'Test Student ' + 'ABC'[i - 1], BATCH, 'Sem 1', 'B.Voc in Facilities Management', 'Test Security Pvt. Ltd.', 'School of Testing'])]);
const learners = dob => book('Learner.xlsx', [['ENROLLMENT_NO', 'FIRST_NAME', 'PROGRAM_NAME', 'DATE_OF_BIRTH', 'ABC_ID', 'CONTACT_EMAIL'],
  ['1001', 'Asha', 'B.Voc Test', dob, '111122223333', 'a@x.in'], ['1002', 'Bina', 'B.Voc Test', dob, '', 'b@x.in']]);
// A date typed in Excel: a day number with a date format, which has no time zone.
const EXCEL_DATE = { t: 'n', v: 38117, z: 'dd/mm/yyyy' };   // 10 May 2004
const sub = (n, name, code, cred, marks, g, gp, cp) => ({ [`SUBJ_NAME__0${n}`]: name, [`SUBJ_CODE__0${n}`]: code, [`MAX_MARKS_TH__0${n}`]: 100, [`MAX_CREDS_TH__0${n}`]: cred, [`OBT_CREDS_TH__0${n}`]: marks, [`GRD_LETTR_TH__0${n}`]: g, [`GRD_POINT_TH__0${n}`]: gp, [`CRD_POINT_TH__0${n}`]: cp });
const gradesheet = () => { const rows = [
  { ENROLLMENT_NO: '1001', NAME: 'Asha', SGPA: '', PERCENTAGE: 71, ...sub(1, 'Theory One', 'T1', '3-0-0', 72, 'A', 8, 24), ...sub(2, 'Lab', 'P1', '0-4-0', 65, 'B+', 7, 28), ...sub(3, 'OJT', 'O1', '0-0-8', 76, 'A', 8, 64) },
  { ENROLLMENT_NO: '1002', NAME: 'Bina', SGPA: '', PERCENTAGE: 40, ...sub(1, 'Theory One', 'T1', '3-0-0', 20, 'F', 0, 0), ...sub(2, 'Lab', 'P1', '0-4-0', 65, 'B+', 7, 28), ...sub(3, 'OJT', 'O1', '0-0-8', 76, 'A', 8, 64) }];
  const h = Object.keys(rows[0]); return book('Grades.xlsx', [h, ...rows.map(r => h.map(k => r[k]))]); };
async function marksheet(reg, name, father) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  [`Registration No. : ${reg}`, `Name of Student : ${name}`, `Father's Name : ${father}`, `Mother's Name : Mina Test`, `Aadhaar No. : XXXXXXXX1234`, 'Date of Publication : 07/01/2027'].forEach((t, i) => p.drawText(t, { x: 50, y: 780 - i * 22, size: 11, font: f }));
  return { name: reg + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await d.save()) };
}
// A one-page grade sheet with a course table, a photo block and a QR code. sealed adds a full-page background.
function photo(seed) { // a made-up portrait: a shape on a coloured ground, different for every seed
  const { PNG } = require('pngjs'), g = new PNG({ width: 90, height: 110 });
  for (let y = 0, i = 0; y < 110; y++) for (let x = 0; x < 90; x++, i += 4) { const on = Math.hypot(x - 20 - seed * 12, y - 30 - seed * 12) < 22; g.data.set(on ? [70, 40, 30, 255] : [120, 150 + x / 3, 190 - seed * 20, 255], i); }
  return PNG.sync.write(g);
}
async function gradesheetPdf({ reg, name, qr, sealed, face = 1 }) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]), QR = require('qrcode');
  if (sealed) p.drawImage(await d.embedPng(await QR.toBuffer('x', { color: { dark: '#fdf6e3', light: '#fffaf0' } })), { x: 0, y: 0, width: 595, height: 842 });
  p.drawImage(await d.embedPng(await QR.toBuffer(qr, { margin: 4, scale: 8 })), { x: 440, y: 40, width: 110, height: 110 });
  p.drawImage(await d.embedPng(photo(face)), { x: 460, y: 690, width: 75, height: 92 });
  const t = (s, x, y) => p.drawText(s, { x, y, size: 10, font: f });
  t('Name of Student : ' + name, 50, 780); t('Registration No. : ' + reg, 50, 760); t('Programme : B.Voc Test', 50, 740); t('Semester : I', 50, 720);
  [['Code', 'Course Name', 'Credits', 'Grade'], ['HOL100', 'Introduction to Hospitality', '3', 'A'], ['CML500', 'Principles of Management', '4', 'B+']].forEach((r, i) => r.forEach((c, k) => t(c, [50, 140, 360, 450][k], 680 - i * 20)));
  t('SGPA : 7.60', 50, 600); return { name: reg + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await d.save()) };
}
const learnerExcel = () => book('Learners.xlsx', [['EnrollmentNo', 'First Name', 'Last Name', 'Father Name', 'Mother Name', 'Aadhar', 'ABC ID'],
  ['260100101', 'Asha', 'Test', 'Ram Test', 'Mina Test', '999988881234', ''], ['260100102', 'Bina', 'Test', 'Ravi Test', 'Mina Test', '999988881234', ''], ['260100103', 'Chaya', 'Test', 'Hari Test', 'Mina Test', '999988881234', '']]);
module.exports = { EXCEL_DATE, BATCH, schedule, rawData, learners, gradesheet, marksheet, gradesheetPdf, learnerExcel };

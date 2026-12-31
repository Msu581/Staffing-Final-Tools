// A small static server plus a Chromium page. The CDN libraries are served from
// node_modules, so the tests run without internet and always use the same versions.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const NM = path.join(__dirname, '..', 'node_modules');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const LIBS = [
  [/pdf\.js\/3\.11\.174\/pdf\.min\.js/, 'pdfjs-dist/build/pdf.min.js'],
  [/pdf\.js\/3\.11\.174\/pdf\.worker\.min\.js/, 'pdfjs-dist/build/pdf.worker.min.js'],
  [/xlsx\/0\.18\.5\/xlsx\.full\.min\.js/, 'xlsx/dist/xlsx.full.min.js'],
  [/exceljs\/4\.\d\.0\/exceljs\.min\.js/, 'exceljs/dist/exceljs.min.js'],
];
function serve(root = ROOT) {
  const srv = http.createServer((req, res) => {
    let p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() })));
}
async function start({ root, timezoneId = 'Asia/Kolkata', viewport = { width: 1366, height: 900 } } = {}) {
  const srv = await serve(root), browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const context = await browser.newContext({ acceptDownloads: true, ...(timezoneId ? { timezoneId } : {}), viewport, reducedMotion: 'reduce' });
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
    const hit = LIBS.find(l => l[0].test(r.request().url()));
    return hit ? r.fulfill({ path: path.join(NM, hit[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.abort();
  });
  const errors = [];
  const newPage = async () => { const p = await context.newPage(); p.on('pageerror', e => errors.push(p.url() + ' :: ' + e.message)); return p; };
  return { url: srv.url, context, newPage, errors, close: async () => { await browser.close(); srv.close(); } };
}
// Puts a valid session in place, as if the person had just signed in.
async function signIn(page, url, user = 'Mahi', hash = '') {
  await page.goto(url);
  await page.evaluate(u => sessionStorage.setItem('vsuite.session', JSON.stringify({ user: u, expires: Date.now() + 36e5 })), user);
  await page.goto('about:blank'); await page.goto(url + hash);
  await page.waitForSelector('#app:not([hidden])');
}
// Asks Mirage something and returns its reply.
async function ask(page, text) {
  return page.evaluate(async t => {
    const root = document.querySelector('.mirage-companion').shadowRoot, box = root.getElementById('msgs');
    MirageCompanion.open();                       // the first open adds a welcome message
    for (let i = 0; i < 80 && !box.querySelector('.m-bot .bubble'); i++) await new Promise(r => setTimeout(r, 50));
    const n = box.querySelectorAll('.m-bot .bubble').length;
    MirageCompanion.ask(t);
    for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 50)); const b = box.querySelectorAll('.m-bot .bubble'); if (b.length > n) { const m = b[b.length - 1]; return { text: m.textContent, acts: [...m.parentNode.querySelectorAll('[data-act]')].map(a => a.dataset.act), chips: [...root.querySelectorAll('.chip')].map(c => c.textContent) }; } }
    return null;
  }, text);
}
module.exports = { start, serve, signIn, ask, ROOT };

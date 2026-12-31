const test = require('node:test'), assert = require('node:assert');
const { start, signIn, ask } = require('../helpers/browser');
const { readConfig } = require('../helpers/mirage');
const TOOLS = require('../helpers/tools');
let b; test.before(async () => { b = await start(); }); test.after(async () => { await b.close(); });
const page = p => p.evaluate(() => [...document.querySelectorAll('[data-portal-page]')].filter(x => !x.hidden).map(x => x.dataset.portalPage).join());

test('real sign-in opens Page 1; the switcher opens Page 2; reload stays there; sign out works', async () => {
  const p = await b.newPage(), c = readConfig().CREDENTIALS[1]; await p.goto(b.url);
  assert.equal(await p.isVisible('#app'), false);
  await p.fill('#userId', c.id); await p.fill('#password', 'wrong'); await p.click('#submitBtn'); await p.waitForSelector('#formError:has-text("Access denied")');
  await p.fill('#userId', c.id); await p.fill('#password', c.password); await p.click('#submitBtn');
  await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); assert.equal(await page(p), 'sectoral');
  await p.click('.pages [data-page-go="staffing"]'); assert.equal(await page(p), 'staffing');
  await p.reload(); await p.waitForSelector('#app:not([hidden])'); assert.equal(await page(p), 'staffing');
  await p.click('.pages [data-page-go="sectoral"]'); assert.equal(await page(p), 'sectoral'); assert.ok(!p.url().includes('#'));
  await p.click('#logoutBtn'); assert.equal(await p.isVisible('#login'), true); assert.equal(await p.isVisible('#app'), false); await p.close();
});
test('Page 2 cannot be seen without signing in', async () => {
  const p = await (await b.context.browser().newContext()).newPage(); await p.goto(b.url + '#staffing'); await p.waitForSelector('#login:not([hidden])');
  assert.equal(await p.isVisible('#staffing-tools'), false); await p.context().close();
});
test('header links scroll to the section of the open page', async () => {
  const p = await b.newPage(); await signIn(p, b.url, 'Mahi', '#staffing');
  for (const s of ['tools', 'workflow', 'about', 'overview']) {
    await p.click(`.nav__link[data-section="${s}"]`); await p.waitForTimeout(900); assert.ok(p.url().endsWith('#staffing-' + s)); assert.equal(await page(p), 'staffing');
    const top = await p.evaluate(i => document.getElementById(i).getBoundingClientRect().top, 'staffing-' + s); assert.ok(top < 500, s + ' ' + top);
  }
  await p.close();
});
test('all eleven tools open from their cards without errors, and Portal returns to the right page', async () => {
  const p = await b.newPage(); await signIn(p, b.url); const urls = readConfig().TOOL_URLS;
  for (const k in urls) {
    const staff = k.startsWith('staffing'); await p.goto('about:blank'); await p.goto(b.url + (staff ? '#staffing' : '')); await p.waitForSelector('#app:not([hidden])');
    await p.click(`[data-portal-page="${staff ? 'staffing' : 'sectoral'}"] .tool [data-tool="${k}"]`); await p.waitForURL(u => decodeURIComponent(u.pathname).endsWith('/' + urls[k])); await p.waitForTimeout(500);
    if (staff) { await p.click('#msu-portal-bar button:first-of-type'); await p.waitForSelector('#app:not([hidden])'); assert.equal(await page(p), 'staffing', k); }
  }
  assert.deepEqual(b.errors, []); await p.close();
});
test('Mirage switches pages, reads "tool N" by page, and opens tools', async () => {
  const p = await b.newPage(); await signIn(p, b.url);
  assert.match((await ask(p, 'open page 2')).text, /Page 2, Staffing Code/); assert.equal(await page(p), 'staffing');
  assert.match((await ask(p, 'go to tools')).text, /Jumped to Tools/); assert.ok(p.url().endsWith('#staffing-tools'));
  assert.match((await ask(p, 'what does tool 5 do')).text, /NAD Converter/);
  assert.match((await ask(p, '/page1')).text, /Page 1/); assert.equal(await page(p), 'sectoral');
  assert.match((await ask(p, 'what does tool 4 do')).text, /Provisional Result/);
  await ask(p, '/page2'); await ask(p, 'open tool 2'); await p.waitForURL('**/' + TOOLS[1].dir + '/'); await p.close();
});
test('Mirage does not open tools or pages for a guest', async () => {
  const c = await b.context.browser().newContext(), p = await c.newPage(); await p.goto(b.url);
  assert.match((await ask(p, 'open NAD converter')).text, /sign in/i); assert.match((await ask(p, 'open page 2')).text, /sign in/i); await c.close();
});
test('phone width: no sideways scroll and both page tabs usable', async () => {
  const p = await b.newPage(); await p.setViewportSize({ width: 375, height: 780 }); await signIn(p, b.url);
  for (const g of ['staffing', 'sectoral']) { await p.click(`.pages [data-page-go="${g}"]`); assert.equal(await page(p), g); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), g); }
  await p.close();
});

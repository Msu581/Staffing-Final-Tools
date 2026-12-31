// Loads mirage-companion-widget.js in jsdom and hands back its internals
// (knowledge base, matcher, open-target resolver) so they can be unit tested.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..', '..');

function readConfig(root = ROOT) {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const m = src.match(/const CONFIG = (\{[\s\S]*?\n\});/);
  return new Function('return ' + m[1])();
}

function loadMirage(root = ROOT) {
  let src = fs.readFileSync(path.join(root, 'mirage-companion-widget.js'), 'utf8');
  const mark = 'function boot() {';
  if (src.split(mark).length !== 2) throw new Error('boot() marker not found once');
  src = src.replace(mark, 'window.__mk = { CFG: CFG, CATS: CATS, KB: KB, COMMANDS: COMMANDS, norm: norm, tokens: tokens, rank: rank, resolveTarget: resolveTarget, pageText: typeof pageText === "function" ? pageText : null };\n  ' + mark);
  const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {} });
  dom.window.eval('var CONFIG = ' + JSON.stringify(readConfig(root)) + ';' + src);
  const mk = dom.window.__mk;
  mk.top = (q, ctx = { level: 1 }) => { const r = mk.rank(q, ctx)[0]; return r ? { id: r.e.id, s: r.s } : null; };
  mk.close = () => dom.window.close();
  return mk;
}
module.exports = { loadMirage, readConfig, ROOT };

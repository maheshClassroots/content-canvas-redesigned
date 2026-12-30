// Draw the guide's pictures with the runtime itself, into guide/img.
// A picture is drawn when it is missing or older than the files it shows (card.json, draw.js,
// widget.json, a board); ALL=1 draws every picture again.
//   one per component (its first example, light and dark), one per variant (light),
//   one per widget (its first reference board, light and dark), the guide's example boards, and every chapter kit
//   board (kits/<CHAPTER>/<name>/presets/*.json and kits/<CHAPTER>/presets/*.json, light and dark) for guide/kits.html.
// Run through `node bin/ccr.mjs guide`, which then rebuilds guide/index.html.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'guide/img'); fs.mkdirSync(OUT, { recursive: true });
const ALL = !!process.env.ALL;
const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
// what every picture is painted with: a change here makes them all stale
const PAINT = ['base/tokens.json', 'base/type.json', 'base/states.json', 'runtime/style.js'].map((f) => mtime(path.join(ROOT, f)));
const stale = (name, sources) => ALL || mtime(path.join(OUT, `${name}.png`)) < Math.max(...PAINT, ...sources.map(mtime));

const jobs = [];
const add = (name, spec, themes, sources, end = false) => { for (const th of themes) if (stale(`${name}-${th}`, sources)) jobs.push({ name, spec, th, end }); };
const board = (key, comp, kind) => ({ ccr: 1, key, band: 'middle', ...(kind ? { kind } : {}), frame: 'stack', flow: 'one', components: [comp], steps: [] });

for (const type of fs.readdirSync(path.join(ROOT, 'components'))) {
  const dir = path.join(ROOT, 'components', type), f = path.join(dir, 'card.json');
  if (!fs.existsSync(f)) continue;
  const card = JSON.parse(fs.readFileSync(f, 'utf8')), ex = card.examples || [];
  const src = [f, path.join(dir, 'draw.js')];
  const kind = ['text', 'list'].includes(type) ? 'intro' : undefined;
  const comp = (x) => ({ id: 'c', slot: 'v1', type, ...(x.variant ? { variant: x.variant } : {}), ...(x.preset ? { preset: x.preset } : {}), ...(x.values ? { values: x.values } : {}) });
  if (ex[0]) add(`c-${type}`, board(`${type}-example`, comp(ex[0]), kind), ['light', 'dark'], src);
  const vids = Object.keys(card.variants || {});
  for (const vid of vids) {
    const x = ex.find((e) => (e.variant || vids[0]) === vid);
    if (x) add(`c-${type}--${vid}`, board(`${type}-${vid}`, comp({ ...x, variant: vid }), kind), ['light'], src);
  }
}
for (const w of fs.readdirSync(path.join(ROOT, 'widgets'))) {
  const d = path.join(ROOT, 'widgets', w, 'boards'), f = fs.existsSync(d) && fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort()[0];
  if (f) add(`w-${w}`, JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), ['light', 'dark'], [path.join(d, f), path.join(ROOT, 'widgets', w, 'widget.json')]);
}
// chapter kits: every preset, named k-<CHAPTER>-<widget or board>-<preset>, played to its end
const { kitPresets } = await import(pathToFileURL(path.join(ROOT, 'tools/specs.mjs')).href);
for (const kp of kitPresets(ROOT)) {
  const f = path.join(ROOT, kp.path), spec = JSON.parse(fs.readFileSync(f, 'utf8'));
  const own = kp.widget.includes('/'); // a kit widget's preset (else a chapter board on a shared widget)
  const name = own ? `k-${kp.widget.replace('/', '-')}-${kp.name}` : `k-${kp.chapter}-${kp.name}`;
  const wdir = own ? path.join(ROOT, 'kits', kp.widget) : path.join(ROOT, 'widgets', kp.widget);
  // an old-style kit is drawn by the classic component: its fit is in every one of these pictures
  const classic = own && fs.readFileSync(path.join(wdir, 'widget.json'), 'utf8').includes('"classic"') ? [path.join(ROOT, 'components/classic/draw.js')] : [];
  add(name, spec, ['light', 'dark'], [f, ...classic, ...['widget.json', 'card.json', 'draw.js'].map((x) => path.join(wdir, x))], true);
}
const sample = path.join(ROOT, 'guide/sample-board.json');
add('b-name-the-part', JSON.parse(fs.readFileSync(sample, 'utf8')), ['light', 'dark'], [sample]);
for (const k of ['ask-pick', 'compose-balance-tip', 'story-tank', 'fraction-compare', 'number-line-hops', 'tape-missing-part']) {
  const f = path.join(ROOT, 'check/examples', k + '.json');
  if (fs.existsSync(f)) add(`b-${k}`, JSON.parse(fs.readFileSync(f, 'utf8')), ['light', 'dark'], [f]);
}

if (!jobs.length) { console.log('guide pictures: all current'); process.exit(0); }
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
let ok = 0; const failed = [];
// each page draws one board after another; a few pages share the list, since a kit board plays in real time to its end
let at = 0;
const draw = async () => {
 const page = await browser.newPage({ viewport: { width: 988, height: 555 }, deviceScaleFactor: 1 });
 await page.goto(`http://127.0.0.1:${srv.address().port}/check/harness.html`); await page.waitForFunction(() => window.ccrReady === true);
 while (at < jobs.length) {
  const { name, spec, th, end } = jobs[at++];
  try {
    await page.evaluate(([s, t]) => window.ccr.mount(s, { frame: '988', theme: t }), [spec, th]);
    // a kit board plays to its end (learner steps answered right); the others stop at their first ask
    await page.evaluate(async (toEnd) => { const n = (window.__board.spec.steps || []).length; for (let i = 0; i < n; i++) { const r = await window.ccr.begin(); if (r.waiting) { if (!toEnd) break; const g = await window.ccr.give('right'); if (!g || g.none) break; } } await window.ccr.rest(); }, end);
    await page.waitForTimeout(150);
    await ((await page.$('.ccr-board')) || page).screenshot({ path: path.join(OUT, `${name}-${th}.png`) });
    ok++;
  } catch (e) { failed.push(`${name}-${th}: ${e.message.slice(0, 100)}`); }
 }
};
await Promise.all(Array.from({ length: Math.min(5, jobs.length) }, draw));
await browser.close(); srv.close();
console.log(`guide pictures: ${ok} drawn, ${failed.length} failed`); failed.forEach((f) => console.log('  FAIL', f));
process.exit(failed.length ? 1 : 0);

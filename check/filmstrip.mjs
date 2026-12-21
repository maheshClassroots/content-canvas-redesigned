#!/usr/bin/env node
// Filmstrip: what a board does BETWEEN its rest states. Plays every step with full motion at pacing 1 and
// screenshots the board every --every ms (default 90) while the step runs, then writes a contact sheet
// (one row per step, frames left to right) and filmstrip.json (per step: frames, ms, peak running animations).
//
//   node check/filmstrip.mjs <spec.json> --out <dir>                    a ccr board or widget instance
//   node check/filmstrip.mjs --old <kit> --preset "<label>" --out <dir>  the status-quo Chapter-Kits preset
//                                                                         (design-system/content_canvas, read-only)
// Options: --theme light|dark, --every <ms>, --max <frames per step>.
// check:motion-snap: an app step that runs a move (a state-only step is not a jump) while no animation runs is listed in
// filmstrip.json snaps[] (the step jumped). Exit 1 when there are snaps (ccr boards only).
// Run from the workspace root env (source env.sh; NODE_PATH holds playwright).

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CC = path.resolve(ROOT, '../design-system/content_canvas');

const o = { theme: 'light', every: 90, max: 14 };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--out') o.out = argv[++i];
  else if (a === '--old') o.old = argv[++i];
  else if (a === '--preset') o.preset = argv[++i];
  else if (a === '--theme') o.theme = argv[++i];
  else if (a === '--every') o.every = +argv[++i];
  else if (a === '--max') o.max = +argv[++i];
  else o.spec = a;
}
if (!o.out || (!o.spec && !o.old)) { console.error('usage: filmstrip.mjs <spec.json> | --old <kit> --preset <label>  --out <dir>'); process.exit(2); }
fs.mkdirSync(o.out, { recursive: true });

const require = createRequire(pathToFileURL(path.join(process.env.NODE_PATH || '.', 'x')).href);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

// sample the running animations under a root, every frame, into window.__peak
const PEAK = `(() => { window.__peak = 0; window.__sampling = true; const root = () => document.querySelector(window.__root) || document.body;
  const tick = () => { if (!window.__sampling) return; const n = root().getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity).length;
  window.__peak = Math.max(window.__peak, n); requestAnimationFrame(tick); }; requestAnimationFrame(tick); })()`;

let steps = [], clip, runStep;
if (o.old) {
  const qs = new URLSearchParams({ chapter: 'CBG06P1C01', component: o.old });
  if (o.theme === 'dark') qs.set('theme', 'dark');
  await page.goto('file://' + CC.split('/').map(encodeURIComponent).join('/') + '/Chapter-Kits.html?' + qs);
  const sel = `section#component-${o.old}`;
  await page.waitForFunction((s) => document.querySelector(s + ' .kits-preview')?.ccPreview, sel, { timeout: 30000 });
  const ok = await page.evaluate(({ sel, label }) => {
    const sec = document.querySelector(sel);
    let btn = [...sec.querySelectorAll('button.kp-preset')].find((b) => b.textContent.includes(label));
    if (!btn) for (const idea of sec.querySelectorAll('button.kp-idea')) { idea.click(); btn = [...sec.querySelectorAll('button.kp-preset')].find((b) => b.textContent.includes(label)); if (btn) break; }
    if (!btn) return false; btn.click(); return true;
  }, { sel, label: o.preset || '' });
  if (!ok) throw new Error('preset not found: ' + o.preset);
  await page.waitForFunction((s) => !document.querySelector(s + ' .kits-preview').ccPreview.state().loading, sel, { timeout: 30000 });
  await page.evaluate((s) => document.querySelector(s + ' .kp-stage').scrollIntoView({ block: 'start' }), sel);
  await page.waitForTimeout(600);
  steps = await page.evaluate((s) => document.querySelector(s + ' .kits-preview').ccPreview.steps().map((x) => ({ id: x.id, line: x.line })), sel);
  await page.evaluate((s) => { window.__root = s + ' .kp-stage'; }, sel);
  clip = page.locator(sel + ' .kp-stage');
  runStep = () => page.evaluate((s) => document.querySelector(s + ' .kits-preview').ccPreview.next(), sel);
} else {
  const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
  const srv = createServer();
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  process.on('exit', () => srv.close());
  await page.goto(`http://127.0.0.1:${srv.address().port}/check/harness.html`);
  await page.waitForFunction(() => window.ccrReady === true);
  const spec = JSON.parse(fs.readFileSync(o.spec, 'utf8'));
  const m = await page.evaluate(([s, t]) => window.ccr.mount(s, { frame: '988', theme: t, reducedMotion: false, pacing: 1 }), [spec, o.theme]);
  steps = m.steps;
  await page.evaluate(() => { window.__root = '#frame'; });
  clip = page.locator('#frame');
  runStep = () => page.evaluate(async () => { const b = await window.ccr.begin(); if (b.waiting) await window.ccr.give('right'); await window.ccr.rest(); });
}

const rows = [];
for (let i = 0; i < steps.length; i++) {
  await page.evaluate(PEAK);
  const t0 = Date.now();
  let done = false;
  const run = runStep().then(() => { done = true; }, (e) => { done = true; errors.push(String(e)); });
  const frames = [];
  while (!done) {
    const f = `${String(i).padStart(2, '0')}-${String(frames.length).padStart(2, '0')}.png`;
    await clip.screenshot({ path: path.join(o.out, f), animations: 'allow' });
    frames.push({ f, ms: Date.now() - t0 });
    await new Promise((r) => setTimeout(r, o.every));
  }
  await run;
  const last = `${String(i).padStart(2, '0')}-rest.png`;
  await clip.screenshot({ path: path.join(o.out, last) });
  const peak = await page.evaluate(() => { window.__sampling = false; return window.__peak; });
  // keep at most --max frames, evenly spread, and always the rest
  const keep = frames.length <= o.max ? frames : Array.from({ length: o.max }, (_, k) => frames[Math.round((k * (frames.length - 1)) / (o.max - 1))]);
  for (const fr of frames) if (!keep.includes(fr)) fs.rmSync(path.join(o.out, fr.f));
  rows.push({ id: steps[i].id, by: steps[i].by || 'app', moves: (steps[i].do || []).some((d) => d.move), line: steps[i].line || '', ms: Date.now() - t0, peak, frames: [...keep, { f: last, ms: Date.now() - t0, rest: true }] });
}

const snaps = o.old ? [] : rows.filter((r) => r.peak === 0 && r.by !== 'learner' && r.moves).map((r) => r.id);
fs.writeFileSync(path.join(o.out, 'filmstrip.json'), JSON.stringify({ source: o.old ? `old:${o.old}` : o.spec, theme: o.theme, steps: rows, snaps, errors }, null, 2));
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
fs.writeFileSync(path.join(o.out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Filmstrip ${esc(o.old || o.spec)}</title>
<style>body{font:14px system-ui;margin:16px;background:#fafafa}h2{font-size:14px;margin:18px 0 4px}.row{display:flex;gap:6px;overflow-x:auto}
figure{margin:0;flex:none}img{width:220px;border:1px solid #ccc;background:#fff}figcaption{font-size:11px;color:#666}.rest img{border-color:#5b2bb5}</style>
<h1>${esc(o.old ? 'Old: ' + o.old + ' (' + (o.preset || '') + ')' : 'ccr: ' + path.basename(o.spec))}</h1>
${rows.map((r) => `<h2>${esc(r.id)} - ${r.ms} ms, ${r.peak} animations at peak${r.peak === 0 && !o.old ? ' <b style="color:#b00">SNAP</b>' : ''}</h2><div>${esc(r.line)}</div>
<div class="row">${r.frames.map((f) => `<figure class="${f.rest ? 'rest' : ''}"><img src="${f.f}"><figcaption>${f.rest ? 'rest' : f.ms + ' ms'}</figcaption></figure>`).join('')}</div>`).join('\n')}`);
await browser.close();
console.log(JSON.stringify({ steps: rows.map((r) => `${r.id}:${r.ms}ms/${r.peak}`), snaps, errors }));
process.exit(snaps.length && !o.old ? 1 : 0);

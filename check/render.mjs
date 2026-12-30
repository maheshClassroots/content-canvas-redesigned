#!/usr/bin/env node
// Drawn checks (acceptance B) with Playwright, found through NODE_PATH (never installed here).
// node check/render.mjs <spec.json> --out <dir> [--frames 988,776,phone] [--themes light,dark] [--no-wrong] [--no-motion]
// Frame `player` (544 x 306) is the board inside the relay player's safe area at its small frame: 776 x 437 cut to
// 76% x 70% (applet-fit-03), 16:9. Opt in with --frames 988,776,phone,player.
//
// For each frame and theme: mount, play every step to rest (learner steps answered right),
// measure, and write a PNG per step. Then, at the first frame in each theme, each learner step is
// answered with every wrong entry first (the ladder), measured at each rung. Then check:reduced-motion
// compares the rest states of a full-motion run with a reduced-motion run.
// Writes <out>/report.json: { errors, warnings, measures, shots }. Exit 1 when there are errors.

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { applyAllow } from '../runtime/allow.js';
import { visualFindings } from './visual.mjs';

const LOST = Symbol('an answer no part can give');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function args(argv) {
  const o = { frames: ['988', '776', 'phone'], themes: ['light', 'dark'], wrong: true, motion: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--frames') o.frames = argv[++i].split(',');
    else if (a === '--themes') o.themes = argv[++i].split(',');
    else if (a === '--no-wrong') o.wrong = false;
    else if (a === '--no-motion') o.motion = false;
    else if (!o.spec) o.spec = a;
  }
  return o;
}

async function server() {
  let create;
  try { ({ createServer: create } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href)); } catch { /* fall back */ }
  const srv = create ? create() : http.createServer((req, res) => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type }); res.end(fs.readFileSync(p));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { srv, url: `http://127.0.0.1:${srv.address().port}` };
}

// ---- a small PNG reader (8-bit RGB or RGBA, not interlaced), for sampling the screenshot ----
export function readPng(buf) {
  let pos = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? px[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, at(x, y) { x = Math.max(0, Math.min(w - 1, Math.round(x))); y = Math.max(0, Math.min(h - 1, Math.round(y))); const i = y * stride + x * bpp; return [px[i], px[i + 1], px[i + 2]]; } };
}
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/**
 * Run the drawn checks on a spec (a board or a widget instance) and return the report.
 * opts: { out (a folder for the PNGs and report.json), frames, themes, wrong, motion, key, quiet }.
 * Throws { code: 'no-playwright' } when Playwright cannot be found through NODE_PATH.
 */
export async function render(spec, opts = {}) {
  const o = { frames: ['988', '776', 'phone'], themes: ['light', 'dark'], wrong: true, motion: true, ...opts };
  const require = createRequire(import.meta.url);
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { const e = new Error('Playwright not found: set NODE_PATH to a node_modules that has it.'); e.code = 'no-playwright'; throw e; }
  const key = o.key || spec.key || 'board';
  if (!o.out) o.out = path.join(ROOT, 'check', 'out', 'render', String(key).replace(/[^\w.-]+/g, '-'));
  fs.mkdirSync(o.out, { recursive: true });
  const { srv, url } = await server();
  const browser = await chromium.launch();
  const report = { spec: o.specPath || key, key, out: o.out, errors: [], warnings: [], measures: { renderMs: {}, domNodes: 0, bytesLoaded: 0 }, shots: [] };
  const seen = new Set();
  const record = (f, at) => {
    const id = `${f.check}|${f.path}|${f.message}`;
    if (seen.has(id)) { const e = [...report.errors, ...report.warnings].find((x) => x.id === id); if (e && !e.at.includes(at)) e.at.push(at); return; }
    seen.add(id);
    (f.severity === 'warn' ? report.warnings : report.errors).push({ id, ...f, at: [at] });
  };

  async function page(frame, theme) {
    const [w, h] = { 988: [988, 555], 776: [776, 437], phone: [667, 375], player: [544, 306] }[frame];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const p = await ctx.newPage();
    let bytes = 0;
    p.on('response', async (r) => { try { bytes += (await r.body()).length; } catch { /* ignore */ } });
    p.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com|use\.typekit|fonts\.bunny/.test(r.url())) record({ check: 'check:font-local', severity: 'error', path: 'network', message: `a font came from the network: ${r.url().slice(0, 80)}`, fix: 'The font ships in base/fonts; never load one from a CDN.' }, `${frame}/${theme}`); });
    p.on('pageerror', (e) => record({ check: 'check:runtime', severity: 'error', path: 'page', message: e.message, fix: 'Fix the runtime error.' }, `${frame}/${theme}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/moves\.js|404/.test(m.text())) record({ check: 'check:runtime', severity: 'error', path: 'console', message: m.text(), fix: 'Fix the console error.' }, `${frame}/${theme}`); });
    await p.goto(`${url}/check/harness.html`);
    await p.waitForFunction(() => window.ccrReady === true);
    return { p, ctx, bytes: () => bytes };
  }

  // The right answer by a real pointer where a child would tap (check:hit-reachable): the centre of the target.
  // A tap that never reaches the runtime is an error; the step is then answered through code so the run goes on.
  async function giveRight(p, frame, theme, st) {
    const pt = await p.evaluate(() => window.ccr.pointFor());
    if (pt && pt.missing !== undefined) {
      record({ check: 'check:answer-shape', severity: 'error', path: 'steps.expect.answer', message: `the answer is ${pt.path} ${pt.missing}, but the parts a child can tap are ${pt.has.slice(0, 12).join(', ')}`, fix: 'Give the index of a drawn part; open(type.variant) says how its parts are numbered.' }, `${frame}/${theme}`);
      throw LOST; // the step can never end: the rest of the run would wait for it
    }
    if (pt && pt.none) record({ check: 'check:hit-reachable', severity: 'error', path: pt.path, message: `${pt.path} draws no hit area, so a child cannot tap the answer`, fix: 'Give the target a look that takes a press (surface kind "tappable" or "card"), or ask on a control.' }, `${frame}/${theme}`);
    else if (pt) {
      await p.mouse.click(pt.x, pt.y);
      await p.mouse.move(1, 1); // the pointer leaves: no later picture shows a hover nobody makes
      const r = await p.evaluate(() => window.ccr.afterPointer());
      if (r.acted && r.result === 'right') return r;
      record({ check: 'check:hit-reachable', severity: 'error', path: pt.path, message: r.acted ? `a real tap on ${pt.path} gave "${r.result}", not the right answer` : `a real tap on ${pt.path} reached nothing (${pt.cover || 'something'} is drawn on top and takes it)`, fix: 'What is drawn over a target must let the pointer through (pointer-events: none), or route its tap to the target.' }, `${frame}/${theme}`);
      if (r.acted) return r;
    }
    return p.evaluate(() => window.ccr.give('right'));
  }

  async function check(p, frame, theme, label) {
    await p.evaluate(() => window.ccr.rest());
    const m = await p.evaluate(() => window.ccr.measure());
    const file = `${key}-${frame}-${theme}-${label}.png`;
    const png = await p.screenshot({ path: path.join(o.out, file) });
    report.shots.push(file);
    const img = readPng(png);
    for (const s of m.samples) {
      let best = 0;
      for (let i = 0; i < s.a.length; i++) for (const dx of [-1, 0, 1]) best = Math.max(best, ratio(img.at(s.a[i][0] + dx, s.a[i][1]), img.at(...s.b[i])));
      if (best < 3 - 0.01) record({ check: 'check:contrast-graphic', severity: 'error', path: s.path, message: `${s.what} is ${best.toFixed(2)}:1 against its neighbour; needs 3:1`, fix: 'The paint comes from the state matrix and tokens: check the state and theme.' }, `${frame}/${theme}/${label}`);
    }
    // zone-share grades itself by the board's drawn size (measure.js)
    for (const f of m.findings) record(f, `${frame}/${theme}/${label}`);
    const fk = `${frame}/${theme}`;
    if (!label.startsWith('ladder')) { (fills[fk] ||= []).push(m.fill); kinds[fk] = m.kind; if (frame === o.frames[0] && theme === o.themes[0]) states.push({ label, things: m.things, room: m.room, flow: m.flow }); }
    report.measures.domNodes = Math.max(report.measures.domNodes, m.nodes);
    return m;
  }

  const restStates = {};
  let lost = false;
  const fills = {}, kinds = {}, states = [];
  try { for (const theme of o.themes) {
    for (const frame of o.frames) {
      const { p, ctx, bytes } = await page(frame, theme);
      const mnt = await p.evaluate(([s, f, t]) => window.ccr.mount(s, { frame: f, theme: t, reducedMotion: true }), [spec, frame, theme]);
      report.measures.renderMs[`${frame}/${theme}`] = Math.round(mnt.ms * 10) / 10;
      for (const e of mnt.errors) record({ severity: 'error', path: 'mount', ...e }, `${frame}/${theme}`);
      await check(p, frame, theme, '0-mount');
      let n = 1;
      for (const st of mnt.steps) {
        const b = await p.evaluate(() => window.ccr.begin());
        if (b.waiting) {
          await check(p, frame, theme, `${n}-${st.id}-asked`); // the question as the learner meets it
          await giveRight(p, frame, theme, st);
        }
        await check(p, frame, theme, `${n++}-${st.id}`);
        if (frame === o.frames[0] && theme === o.themes[0]) (restStates.reduced ||= []).push(await p.evaluate(() => window.ccr.snapshot()));
      }
      report.measures.bytesLoaded = Math.max(report.measures.bytesLoaded, bytes());
      // the ladder, at the first frame of each theme
      if (o.wrong && frame === o.frames[0] && mnt.steps.some((s) => s.by === 'learner')) {
        await p.evaluate(([s, f, t]) => window.ccr.mount(s, { frame: f, theme: t, reducedMotion: true }), [spec, frame, theme]);
        let k = 1;
        for (const st of mnt.steps) {
          const b = await p.evaluate(() => window.ccr.begin());
          if (!b.waiting) continue;
          const wrongs = await p.evaluate(() => window.ccr.wrongCount());
          let done = false;
          for (let i = 0; i < wrongs && !done; i++) {
            const r = await p.evaluate((j) => window.ccr.give(j), i);
            done = r.done;
            await check(p, frame, theme, `ladder-${k++}-${st.id}-${r.rung || r.result}`);
          }
          if (!done) { await giveRight(p, frame, theme, st); await check(p, frame, theme, `ladder-${k++}-${st.id}-right`); }
        }
      }
      await ctx.close();
    }
  } } catch (e) { if (e !== LOST) throw e; lost = true; }

  // check:fill (L8): the tight box of the teaching content over the usable height, at the board's fullest step
  const layoutJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'base/layout.json'), 'utf8'));
  for (const [at, list] of Object.entries(lost ? {} : fills)) {
    const kind = kinds[at] || 'content';
    let [lo, hi] = ((layoutJson.kinds || {})[kind] || {}).fill || [0, 1];
    // a flat model (one line) cannot fill a tall room honestly: its own floor (base/layout.json kinds.<kind>.flat)
    const focus = (spec.components || []).find((c) => c.focus);
    const flats = ((layoutJson.kinds || {})[kind] || {}).flat || {};
    const flat = flats[`${focus?.type}.${focus?.variant}`] ?? flats[focus?.type];
    if (flat != null) lo = Math.min(lo, flat);
    const most = Math.max(0, ...list);
    report.measures.fill = { ...(report.measures.fill || {}), [at]: Math.round(most * 100) / 100 };
    if (most < lo - 0.005) record({ check: 'check:fill', severity: 'error', path: 'board', message: `a ${kind} board fills ${Math.round(most * 100)}% of the usable height at its fullest moment (every question as it opens and every step at rest, before anything leaves); at least ${Math.round(lo * 100)}%`, fix: 'Lines of working: values.size "figure". Otherwise draw the model to its room (one visual that explains), or set the board kind; never add empty panels or bigger type.' }, at);
    if (most > hi + 0.005) record({ check: 'check:fill', severity: 'error', path: 'board', message: `a ${kind} board fills ${Math.round(most * 100)}% of the usable height; at most ${Math.round(hi * 100)}%`, fix: `Say less on a ${kind} board, or make it a content board.` }, at);
  }

  // the whole picture (check/visual.mjs): size, use of the board, what leads. In board units, so one frame settles it
  if (!lost) for (const f of visualFindings(states, { kind: kinds[`${o.frames[0]}/${o.themes[0]}`] || 'content' })) record(f, `${o.frames[0]}/${o.themes[0]}`);

  // check:reduced-motion: the same rest states with full motion
  if (o.motion && !lost) {
    const frame = o.frames[0], theme = o.themes[0];
    const { p, ctx } = await page(frame, theme);
    const mnt = await p.evaluate(([s, f, t]) => window.ccr.mount(s, { frame: f, theme: t, reducedMotion: false, pacing: 1 }), [spec, frame, theme]);
    const full = [];
    for (let i = 0; i < mnt.steps.length; i++) {
      const b = await p.evaluate(() => window.ccr.begin());
      if (b.waiting) await p.evaluate(() => window.ccr.give('right'));
      await p.evaluate(() => window.ccr.rest());
      full.push(await p.evaluate(() => window.ccr.snapshot()));
    }
    (restStates.reduced || []).forEach((r, i) => {
      const a = JSON.stringify(r), b = JSON.stringify(full[i]);
      if (a !== b) record({ check: 'check:reduced-motion', severity: 'error', path: `$.steps[${i}]`, message: `step "${r.step}" rests differently with reduced motion`, fix: 'A move must land on the same end state with and without motion.', detail: { reduced: r, full: full[i] } }, `${frame}/${theme}`);
    });
    await ctx.close();
  }

  await browser.close();
  srv.close();
  report.allowed = [];
  for (const k of ['errors', 'warnings']) { const r = applyAllow(report[k], spec); report[k] = r.kept; report.allowed.push(...r.allowed); }
  for (const e of [...report.errors, ...report.warnings]) delete e.id;
  report.counts = { errors: report.errors.length, warnings: report.warnings.length, shots: report.shots.length };
  fs.writeFileSync(path.join(o.out, 'report.json'), JSON.stringify(report, null, 2));
  return report;
}

async function main() {
  const o = args(process.argv.slice(2));
  if (!o.spec || !o.out) { console.error('usage: node check/render.mjs <spec.json> --out <dir> [--frames 988,776,phone] [--themes light,dark]'); process.exit(2); }
  const spec = JSON.parse(fs.readFileSync(o.spec, 'utf8'));
  let report;
  try { report = await render(spec, { ...o, key: spec.key || path.basename(o.spec, '.json'), specPath: path.relative(process.cwd(), o.spec) }); }
  catch (e) { if (e.code === 'no-playwright') { console.error(e.message); process.exit(2); } throw e; }
  const key = report.key;
  console.log(`${key}: ${report.errors.length} errors, ${report.warnings.length} warnings, ${report.shots.length} shots -> ${path.join(o.out, 'report.json')}`);
  for (const e of report.errors.slice(0, 20)) console.log(`  ${e.check} ${e.path}: ${e.message} @ ${e.at.slice(0, 3).join(' ')}`);
  for (const e of report.warnings.slice(0, 10)) console.log(`  (warn) ${e.check} ${e.path}: ${e.message}`);
  process.exit(report.errors.length ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main().catch((e) => { console.error(e); process.exit(2); });

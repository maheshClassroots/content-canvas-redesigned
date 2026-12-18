#!/usr/bin/env node
// moves-test.mjs - plays every move on check/moves.html in Chromium (Playwright through NODE_PATH, never installed here).
// Checks, per scenario:
//   resolves        the move's promise resolves
//   check:reduced-motion   the end state is the same with reduced motion on and off (light and dark)
//   timing          at pacing 1 the move rests within 10% of its planned length from the tokens (expectedMs)
//   pacing          at pacing 2 a sample rests in about half the time
//   sounds          reduced motion plays the end sound once
// Plus: every sound renders (OfflineAudioContext) under the sfx peak and is audible; Node imports stay silent.
// Writes screenshots (mid-motion and at rest) of ring, highlight, flash, carry and point to check/out/moves/.
// Usage: NODE_PATH=<node_modules with playwright> node check/moves-test.mjs [--quick] [scenario ...]

import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'check/out/moves');
const argv = process.argv.slice(2);
const QUICK = argv.includes('--quick');
const ONLY = argv.filter((a) => !a.startsWith('--'));

async function server() {
  let create;
  try { ({ createServer: create } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href)); } catch { /* fall back */ }
  const srv = create ? create() : http.createServer((req, res) => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(p, (e, b) => {
      if (e) { res.writeHead(404); return res.end(); }
      const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': type }); res.end(b);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { srv, url: `http://127.0.0.1:${srv.address().port}` };
}

const fails = [];
const fail = (what, msg) => { fails.push(`${what}: ${msg}`); console.log(`  FAIL ${what}: ${msg}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Node: the modules import and stay silent with no DOM
{
  const snd = await import(pathToFileURL(path.join(ROOT, 'runtime/sound.js')).href);
  const mv = await import(pathToFileURL(path.join(ROOT, 'runtime/moves.js')).href);
  await snd.ready();
  if (snd.play('sound:right') !== false) fail('node', 'sound.play made a sound in Node');
  const r = await mv.run('enter', [], {}, {});
  if (!r || r.ms !== 0) fail('node', 'moves.run did not resolve at once in Node');
  if (snd.list().length !== 20) fail('sounds.json', `${snd.list().length} sounds, want 20`);
  const mj = JSON.parse(fs.readFileSync(path.join(ROOT, 'base/moves.json'), 'utf8'));
  if (mj.moves.length !== 22) fail('moves.json', `${mj.moves.length} moves, want 22`);
  const prim = mj.moves.filter((m) => m.kind === 'primitive').length;
  if (prim !== 14) fail('moves.json', `${prim} primitives, want 14 (M1)`);
  // every old move id in the reference resolves to a move
  const ref = JSON.parse(fs.readFileSync(path.join(ROOT, 'spec/motion-reference.json'), 'utf8'));
  await mv.ready();
  const unmapped = Object.entries(ref.oldMoveMap).filter(([old, to]) => !/^(pack|op |the state|composition|split)/.test(to) && !mv.resolve(old)).map(([o]) => o);
  if (unmapped.length) fail('aliases', `old moves with no alias: ${unmapped.join(', ')}`);
  const unmappedS = Object.entries(ref.sounds.oldSoundMap).filter(([old]) => !snd.resolve(old)).map(([o]) => o);
  if (unmappedS.length) fail('aliases', `old sounds with no alias: ${unmappedS.join(', ')}`);
  const RULED = { 'hint-loop': 'M7' }; // tokens a ruling changed on purpose (spec/rulings.md)
  for (const [tok, v] of Object.entries(ref.tokens.duration)) {
    if (RULED[tok]) continue;
    const want = v.value.endsWith('ms') ? parseFloat(v.value) : parseFloat(v.value) * 1000;
    if (mj.tokens.duration[tok].ms !== want) fail('tokens', `${tok} ${mj.tokens.duration[tok].ms} != ${want}`);
  }
  console.log(`node: ok (22 moves, 20 sounds, ${Object.keys(ref.oldMoveMap).length} old moves and ${Object.keys(ref.sounds.oldSoundMap).length} old sounds resolve)`);
}

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('Playwright not found: set NODE_PATH to a node_modules that has it.'); process.exit(2); }

const { srv, url } = await server();
const browser = await chromium.launch();
const pageAt = async () => {
  const ctx = await browser.newContext({ viewport: { width: 988, height: 555 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail('pageerror', e.message));
  await page.goto(`${url}/check/moves.html`);
  await page.evaluate(() => window.checkReady);
  return page;
};

// ---- sounds: render each recipe offline, measure its peak
{
  const page = await pageAt();
  const res = await page.evaluate(async () => {
    const { sound } = window.check;
    await sound.ready();
    const out = [];
    const json = await (await fetch('../base/sounds.json')).json();
    for (const s of json.sounds) {
      for (const arg of [null, ...Object.keys(s.recipe.args || {})]) {
        const { recipe } = sound.recipeOf(s.id, arg);
        const ctx = new OfflineAudioContext(1, 44100 * 1.5, 44100);
        sound.schedule(ctx, recipe, { at: 0, peak: json.peak });
        const buf = await ctx.startRendering();
        const d = buf.getChannelData(0);
        let peak = 0; let sum = 0;
        for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
        out.push({ id: s.id + (arg ? ` (${arg})` : ''), peak, rms: Math.sqrt(sum / d.length) });
      }
    }
    const allowedNo = sound.play('sound:tick', { allowed: ['sound:pop'] });
    const muted = sound.play('sound:tick', { muted: true });
    const invented = sound.play('sound:trumpet');
    return { out, allowedNo, muted, invented };
  });
  for (const s of res.out) {
    if (s.peak > 0.36) fail('sound', `${s.id} peak ${s.peak.toFixed(3)} > .35`);
    if (s.peak < 0.003) fail('sound', `${s.id} is silent (peak ${s.peak.toFixed(4)})`);
  }
  if (res.allowedNo || res.muted || res.invented) fail('sound', 'played when not allowed, muted, or not in the palette');
  console.log(`sounds: ${res.out.length} recipes rendered; peaks ${Math.min(...res.out.map((s) => s.peak)).toFixed(3)}..${Math.max(...res.out.map((s) => s.peak)).toFixed(3)}`);
  await page.context().close();
}

// ---- moves
const names = await (async () => { const p = await pageAt(); const n = await p.evaluate(() => window.check.names); await p.context().close(); return n; })();
const todo = ONLY.length ? names.filter((n) => ONLY.includes(n)) : names;
const POOL = 3;
const pages = await Promise.all(Array.from({ length: POOL }, pageAt));
const rows = [];
let next = 0;
const PACED = ['enter-write', 'move-arc', 'ring-object', 'count', 'carry-fill', 'drag-drop'];

async function worker(page) {
  while (next < todo.length) {
    const name = todo[next++];
    for (const theme of QUICK ? ['light'] : ['light', 'dark']) {
      let on; let off;
      try {
        off = await page.evaluate(([n, th]) => window.check.scenario(n, { theme: th, reduced: false }), [name, theme]);
        on = await page.evaluate(([n, th]) => window.check.scenario(n, { theme: th, reduced: true }), [name, theme]);
      } catch (e) { fail(name, `did not resolve: ${e.message.split('\n')[0]}`); continue; }
      const a = JSON.stringify(off.snapshot); const b = JSON.stringify(on.snapshot);
      if (a !== b) {
        const d = off.snapshot.map((x, i) => [x, on.snapshot[i]]).filter(([x, y]) => JSON.stringify(x) !== JSON.stringify(y));
        fail(`${name} ${theme}`, `check:reduced-motion end states differ: ${JSON.stringify(d.slice(0, 2)).slice(0, 600)} (${off.snapshot.length} vs ${on.snapshot.length} nodes)`);
      }
      if (on.sounds.length > 1) fail(`${name} ${theme}`, `reduced motion played ${on.sounds.length} sounds (${on.sounds.join(', ')})`);
      if (theme === 'light') {
        const tol = Math.max(0.1 * off.expected, 17); // 10%, or one frame on the shortest moves
        const ok = off.expected === 0 ? off.ms < 40 : Math.abs(off.ms - off.expected) <= tol;
        const row = { name, expected: off.expected, ms: Math.round(off.ms), dev: off.expected ? +((off.ms - off.expected) / off.expected * 100).toFixed(1) : null, rm: Math.round(on.ms), sounds: off.sounds.join(' '), ok };
        if (PACED.includes(name)) {
          const p2 = await page.evaluate((n) => window.check.scenario(n, { reduced: false, pacing: 2 }), name);
          row.pace2 = Math.round(p2.ms);
          if (Math.abs(p2.ms - off.expected / 2) > Math.max(0.1 * off.expected / 2, 17)) fail(name, `pacing 2: ${Math.round(p2.ms)}ms, want ${off.expected / 2}`);
        }
        rows.push(row);
        if (!ok) fail(name, `rested at ${Math.round(off.ms)}ms, planned ${off.expected}ms (${row.dev}%)`);
      }
    }
  }
}
await Promise.all(pages.map(worker));
rows.sort((x, y) => names.indexOf(x.name) - names.indexOf(y.name));
console.log('\nscenario                     planned  rested  dev%   rm   pace2  sounds');
for (const r of rows) console.log(`${r.ok ? ' ' : '!'} ${r.name.padEnd(26)} ${String(r.expected).padStart(6)} ${String(r.ms).padStart(7)} ${String(r.dev ?? '-').padStart(5)} ${String(r.rm).padStart(5)} ${String(r.pace2 ?? '').padStart(6)}  ${r.sounds}`);
for (const p of pages) await p.context().close();

// ---- screenshots, mid-motion and at rest
if (!ONLY.length && !argv.includes('--no-shots')) {
  fs.mkdirSync(OUT, { recursive: true });
  const SHOTS = [['ring-object', 560], ['ring-svg-part-object', 560], ['ring-control', 560], ['ring-stressed', 3100], ['highlight-html', 200], ['highlight-svg', 200], ['flash', 180], ['flash-html', 180], ['carry-fill', 300], ['point-press', 1050], ['point-first-cue', 1200], ['point-choose', 1400], ['point-drag', 2300], ['point-place', 2400], ['point-tap-tap', 2700], ['frame-answer', 400], ['count', 1400], ['shade-auto', 200], ['annotate-brace', 400], ['drag-drop', 500]];
  const page = await pageAt();
  for (const theme of ['light', 'dark']) {
    for (const [name, mid] of SHOTS) {
      await page.evaluate(([n, th]) => { window.__p = window.check.scenario(n, { theme: th, reduced: false }); }, [name, theme]);
      await sleep(mid);
      await page.screenshot({ path: path.join(OUT, `${name}-mid-${theme}.png`) });
      await page.evaluate(() => window.__p);
      await page.screenshot({ path: path.join(OUT, `${name}-rest-${theme}.png`) });
    }
  }
  console.log(`\nscreenshots: ${SHOTS.length * 4} in ${path.relative(ROOT, OUT)}/`);
  await page.context().close();
}

await browser.close();
srv.close();
console.log(fails.length ? `\n${fails.length} failure(s)` : '\nall move checks passed');
process.exit(fails.length ? 1 : 0);

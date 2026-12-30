#!/usr/bin/env node
// Kits preview test (render): every board on guide/kits.html fills its preview, at every step.
// It opens the built page, plays each board one step at a time and measures what is drawn (kits-preview-measure.js):
//   fill      an old-style (classic) board reaches 80% of its slot's width or height at every step it draws anything;
//             a teacher page covers the whole preview (97%);
//             a native board, which keeps room for its later steps, reaches 65% of the preview at its fullest step
//   inside    nothing leaves the slot, no teacher page is cut by its window, nothing covers the caption
//             and nothing of the board takes a tap meant for a button outside it
//   shape     a teacher page keeps its proportions
//   leak      a teacher page's own caption and bars are hidden without hiding anything on its board
//   drawn     every board draws something by its last step; no message on the card; no page error
//   buttons   Next, Back, Start over and Play to the end, on one board of each sort
// Usage: node check/kits-preview-test.mjs [text in a board's id ...] [--width 1280] [--theme light|dark] [--jobs 5]
//          [--one] (one board per kit widget) [--motion] (full motion) [--shots <dir>] [--out <file.json>]
// Needs Playwright through NODE_PATH. About 40 s for all boards; run themes and widths side by side.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from '../tools/serve.mjs';
import { kitPresets } from '../tools/specs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILL = 0.8, PAGE = 0.97, NATIVE = 0.65;
// a sample of the bare component before anything is built: it has no steps and draws nothing in Content Canvas either
const BLANK = new Set(['kits-CBG08P1C01-dot-field-presets-at-rest-triangle']);
const idOf = (p) => p.replace(/\//g, '-').replace('.json', '');

/** judge(rows of one board) -> [problem]. Pure, so tests can feed it a shrunk board. */
export function judge(id, rows) {
  const bad = [], say = (r, m) => bad.push(`${id} step ${r.step}: ${m}`), pc = (v) => `${Math.round(v * 100)}%`;
  const right = (b) => b.x + b.w, foot = (b) => b.y + b.h;
  let best = 0;
  for (const r of rows) {
    if (r.err) say(r, `the card says "${r.err.trim().slice(0, 120)}"`);
    const s = r.piece ? r.piece.slot : r.panel, b = r.piece ? r.piece.board : r.ink;
    if (!b) continue;
    const fill = Math.max(b.w / s.w, b.h / s.h); best = Math.max(best, fill);
    if (r.piece && fill < (r.piece.frame ? PAGE : FILL)) say(r, `fills ${pc(b.w / s.w)} of its slot's width and ${pc(b.h / s.h)} of its height`);
    const tol = 1.5;
    if (b.x < s.x - tol || b.y < s.y - tol || right(b) > right(s) + tol || foot(b) > foot(s) + tol) say(r, 'leaves its slot');
    if (r.piece && r.piece.cut > tol) say(r, `its window cuts ${Math.round(r.piece.cut)} px off the page's board`);
    if (r.piece && r.piece.leak) say(r, `the teacher page's own styles reach into its board and hide or mark "${r.piece.leak}"`);
    if (r.piece && r.piece.frame && Math.abs(b.w / b.h - 924 / 520) > 0.02) say(r, `is drawn ${(b.w / b.h).toFixed(2)}:1, not 16:9`);
    if (r.caption && r.ink && r.ink.y < foot(r.caption) - 1) say(r, 'covers the caption');
  }
  if (!best && !BLANK.has(id)) bad.push(`${id}: nothing is drawn at any step`);
  if (best && !rows.some((r) => r.piece) && best < NATIVE) bad.push(`${id}: fills only ${pc(best)} of the preview at its fullest`);
  return bad;
}

export async function run(o = {}) {
  const { width = 1280, theme = 'light', jobs = 5, only = [], one = false, motion = false, shots = '' } = o;
  const { chromium } = createRequire(import.meta.url)('playwright');
  const presets = kitPresets(ROOT), seen = new Set(), bad = [], rows = [];
  const picked = presets.filter((p) => { const f = !one || !seen.has(p.widget); seen.add(p.widget); return f; }).map((p) => idOf(p.path)).filter((id) => !only.length || only.some((t) => id.includes(t)));
  const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch();
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const open = async () => {
    const p = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: motion ? 'no-preference' : 'reduce' });
    p.on('pageerror', (e) => bad.push(`page error: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') bad.push(`console error: ${m.text()}`); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/guide/kits.html`);
    await p.addScriptTag({ path: path.join(ROOT, 'check/kits-preview-measure.js') });
    if (theme === 'dark') await p.click('[data-theme-set=dark]');
    return p;
  };
  const ready = async (p, id) => {
    await p.locator(`#${id}`).scrollIntoViewIfNeeded();
    await p.waitForFunction((i) => document.getElementById(i).classList.contains('ready'), id, { timeout: 60000 });
    await p.waitForFunction((i) => { const f = document.getElementById(i).querySelector('iframe'); return !f || !!f.contentDocument?.documentElement?.classList.contains('ccr-host'); }, id);
    await p.waitForTimeout(500); // an old piece has laid itself out
  };
  let at = 0;
  const work = async () => {
    const p = await open();
    if (!at) { const on = await p.$$eval('.playcard', (c) => c.map((x) => x.id)); for (const x of presets.map((q) => idOf(q.path))) if (!on.includes(x)) bad.push(`${x}: not on the page (rebuild the guide)`); }
    while (at < picked.length) {
      const id = picked[at++], mine = [];
      try {
        await ready(p, id);
        const n = await p.evaluate((i) => (document.getElementById(i).ccrBoard.spec.steps || []).length, id);
        for (let s = 0; s <= n; s++) {
          if (s) await p.evaluate(async (i) => { const b = document.getElementById(i).ccrBoard, go = b.next(), st = b.step; if (st && st.by === 'learner' && st.expect) await b.verbs.autoAnswer('right'); await go; }, id);
          await p.waitForTimeout(motion ? 450 : 150);
          mine.push({ id, step: s, of: n, ...(await p.evaluate((i) => { const c = document.getElementById(i); return { ...window.previewMeasure(c), err: c.querySelector('.playerr').textContent }; }, id)) });
          if (shots) await p.locator(`#${id} .ccr-panel`).screenshot({ path: path.join(shots, `${id.replace('kits-', '').replace('-presets', '')}-${String(s).padStart(2, '0')}.png`) });
        }
        // an applet's panel does not clip its board: with that off, nothing of the board may take a tap outside the panel
        const spill = await p.evaluate((i) => {
          const c = document.getElementById(i), f = c.querySelector('.ccr-panel'); c.scrollIntoView({ block: 'center' });
          f.style.overflow = 'visible'; const r = f.getBoundingClientRect(), x = [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => r.left + k * r.width);
          const hit = x.some((q) => [r.top - 6, r.bottom + 6, r.bottom + 40].some((y) => f.contains(document.elementFromPoint(q, y)))); f.style.overflow = ''; return hit;
        }, id);
        if (spill) bad.push(`${id}: the board takes taps outside its panel`);
        bad.push(...judge(id, mine)); rows.push(...mine);
      } catch (e) { bad.push(`${id}: ${String(e.message).split('\n')[0]}`); }
    }
  };
  const buttons = async (id) => {
    const p = await open(); await ready(p, id);
    const where = (t) => p.waitForFunction(([i, w]) => { const c = document.getElementById(i), b = c.querySelectorAll('.playbar button'); return c.querySelector('.ccr-where').textContent === w && !(b[3].disabled && !/of|steps?$/.test(w)); }, [id, t], { timeout: 60000 });
    const press = (t) => p.locator(`#${id} .playbar button`, { hasText: t }).click({ timeout: 60000 });
    try {
      const n = await p.evaluate((i) => document.getElementById(i).ccrBoard.spec.steps.length, id), rest = `${n} step${n === 1 ? '' : 's'}`;
      await press('Next'); await where(`Step 1 of ${n}`);
      if (n > 1) { await press('Next'); await where(`Step 2 of ${n}`); await press('Back'); await where(`Step 1 of ${n}`); }
      await press('Start over'); await where(rest);
      await press('Play to the end'); await where(`Step ${n} of ${n}`);
      await press('Start over'); await where(rest);
    } catch (e) { bad.push(`${id}: the buttons: ${String(e.message).split('\n')[0]}`); }
    await p.close();
  };
  const sorts = only.length ? [] : ['kits-CBG07P1C03-run-row-presets-train', 'kits-CBG08P1C02-power-line-presets-climb', ...(one ? [] : ['kits-CBG06P1C01-picture-table-presets-table'])];
  try { await Promise.all([...Array.from({ length: Math.min(jobs, picked.length) }, work), (async () => { for (const s of sorts) await buttons(s); })()]); } finally { await browser.close(); srv.close(); }
  return { bad: [...new Set(bad)], rows, boards: new Set(rows.map((r) => r.id)).size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const a = process.argv.slice(2), o = { only: [] };
  for (let i = 0; i < a.length; i++) {
    const k = a[i].replace(/^--/, '');
    if (!a[i].startsWith('--')) o.only.push(a[i]);
    else if (k === 'one' || k === 'motion') o[k] = true;
    else o[k] = /^(width|jobs)$/.test(k) ? Number(a[++i]) : a[++i];
  }
  const r = await run(o);
  if (o.out) fs.writeFileSync(o.out, JSON.stringify(r, null, 1));
  r.bad.forEach((b) => console.log('FAIL', b));
  console.log(`${r.bad.length ? 'FAILED' : 'passed'}: ${r.boards} boards, ${r.rows.length} steps measured at ${o.width || 1280} px, ${o.theme || 'light'}; ${r.bad.length} problem(s)`);
  process.exitCode = r.bad.length ? 1 : 0;
}

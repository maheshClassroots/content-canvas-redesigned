// capture-status-quo.mjs: black-box screenshots and measures of the current Content Canvas (read-only) for the bench targets.
// Run from the workspace root after `source env.sh` with NODE_PATH pointing at a node_modules that holds playwright.
// Writes bench/status-quo/<key>-<rest|end>-<light|dark>.png and bench/status-quo/measures.json. file:// only, no network.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire((process.env.NODE_PATH || '.') + '/');
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BENCH = path.resolve(HERE, '..');
const OUT = path.join(BENCH, 'status-quo');
const CC = path.resolve(BENCH, '../../design-system/content_canvas');
const CC_URL = 'file://' + CC.split('/').map(encodeURIComponent).join('/');
const INTENTS = JSON.parse(fs.readFileSync(path.join(CC, 'reference/routes/intents.json'), 'utf8')).intents;
fs.mkdirSync(OUT, { recursive: true });

const ONLY = process.argv.slice(2);
const THEMES = ['light', 'dark'];

const BOARDS = ['target-option-states', 'target-zone-states', 'three-quarters-keyed', 'roti-in-quarters', 'cookies-one-dealt-group',
  'mo-12-hundred-grid', 'question-and-answer-number-line', 'story-scene', 'claim-and-judge-fraction-chart'];
const KITS = [
  { key: 'sequence-strip-odd-numbers', kit: 'sequence-strip', preset: 'Odd numbers 1, 3, 5, 7' },
  { key: 'sequence-strip-rule-on-the-steps', kit: 'sequence-strip', preset: 'Test a rule on the steps' },
  { key: 'growing-picture-squares-as-dots', kit: 'growing-picture', preset: 'Square numbers as dots' },
  { key: 'cube-to-hexagon-side-4', kit: 'cube-to-hexagon', preset: 'A cube from its corner' },
];
const ROUTES = [{ key: 'intent-i6', n: 6 }, { key: 'intent-i10', n: 10 }];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const measures = fs.existsSync(path.join(OUT, 'measures.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'measures.json'), 'utf8')) : { targets: {} };
measures.about = 'Status-quo Content Canvas (design-system/content_canvas, upstream c16b8849) measured black-box in Chromium (Playwright) at a 1280x800 viewport, file:// only. firstRenderMs: navigation start to the board first drawn (Board-Player: its player made and measured; Chapter-Kits: the first board drawn on the page, which draws all six kits of the chapter; presetRenderMs is the click on the preset to its board drawn). bytes: the page file plus every file it loaded, split by inline script, inline style and the rest (markup and inline data). domNodes: elements in the page; boardNodes: elements under the board root.';
measures.measuredAt = new Date().toISOString();

// Bytes the page shipped: the HTML file plus any loaded resources, by kind.
async function bytesOf(page, htmlFile) {
  const inline = await page.evaluate(() => {
    const enc = s => new TextEncoder().encode(s).length;
    let js = 0, css = 0, jsonData = 0;
    document.querySelectorAll('script').forEach(s => { const t = s.textContent || ''; if ((s.type || '').includes('json')) jsonData += enc(t); else js += enc(t) });
    document.querySelectorAll('style').forEach(s => { css += enc(s.textContent || '') });
    const res = performance.getEntriesByType('resource').map(e => e.name);
    return { js, css, jsonData, res };
  });
  const htmlBytes = fs.statSync(htmlFile).size;
  let extJs = 0, extCss = 0, extData = 0, extOther = 0;
  const loaded = [];
  for (const r of inline.res) {
    if (!r.startsWith('file://')) { loaded.push({ url: r, bytes: null }); continue }
    const f = decodeURIComponent(r.replace('file://', '').split('?')[0]);
    const b = fs.existsSync(f) ? fs.statSync(f).size : 0;
    loaded.push({ file: path.relative(CC, f), bytes: b });
    if (/\.m?js$/.test(f)) extJs += b; else if (/\.css$/.test(f)) extCss += b; else if (/\.json$/.test(f)) extData += b; else extOther += b;
  }
  return {
    total: htmlBytes + extJs + extCss + extData + extOther,
    htmlFile: htmlBytes,
    inlineJs: inline.js, inlineCss: inline.css, inlineJsonData: inline.jsonData,
    markupAndInlineData: htmlBytes - inline.js - inline.css - inline.jsonData,
    externalJs: extJs, externalCss: extCss, externalData: extData, externalOther: extOther,
    loaded,
  };
}

async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  // first drawn board: the first moment a .cc-board holds a drawn svg shape, stamped from navigation start
  await page.addInitScript(() => {
    window.__firstDraw = null;
    const seen = () => { const b = document.querySelector('.cc-board svg :is(path,rect,circle,polygon,line,text,ellipse)'); if (b && window.__firstDraw == null) { window.__firstDraw = performance.now(); mo.disconnect() } };
    const mo = new MutationObserver(seen);
    document.addEventListener('DOMContentLoaded', () => { mo.observe(document.documentElement, { childList: true, subtree: true }); seen() });
  });
  page.__errors = [];
  page.on('pageerror', e => page.__errors.push(String(e.message || e)));
  page.on('console', m => { if (m.type() === 'error') page.__errors.push('console: ' + m.text()) });
  return { ctx, page };
}

// ---- Board-Player boards ----
async function boardRun(browser, key, theme, play, routeNeed) {
  const { ctx, page } = await newPage(browser);
  const qs = new URLSearchParams({ frame: '988' });
  if (!routeNeed) qs.set('board', key);
  if (theme === 'dark') qs.set('theme', 'dark');
  const url = CC_URL + '/Board-Player.html?' + qs.toString() + (play && !routeNeed ? '&play&mode=video' : '');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => window.__board && window.__board.player, null, { timeout: 30000 });
  // first render: wait until the fit has been measured (two frames after drawing)
  await page.waitForFunction(() => window.__firstDraw != null, null, { timeout: 30000 });
  const firstRenderMs = await page.evaluate(() => Math.round(window.__firstDraw));
  const loadEventMs = await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0));
  let routed = null;
  if (routeNeed) {
    routed = await page.evaluate(async need => {
      const r = window.__board.route(need);
      const pick = r && r.choice ? { layout: r.choice.layout || null, choice: JSON.parse(JSON.stringify(r.choice, (k, v) => typeof v === 'function' ? undefined : v)) } : { refused: JSON.parse(JSON.stringify(r || null)) };
      const p = await window.__board.build(need);
      return { ...pick, built: !!p, errors: window.__board.errors };
    }, routeNeed);
    if (play) await page.evaluate(() => window.__board.play('video'));
  }
  if (play) {
    await page.waitForFunction(() => window.__board.done === true, null, { timeout: 180000, polling: 250 });
  }
  await sleep(play ? 1500 : 1200);
  const info = await page.evaluate(() => {
    const board = document.querySelector('#stage .cc-board') || document.querySelector('.cc-board');
    return {
      domNodes: document.getElementsByTagName('*').length,
      boardNodes: board ? board.getElementsByTagName('*').length : null,
      lines: (window.__board.lines || []).map(l => (l && l.textContent != null ? l.textContent : String(l))),
      errors: (window.__board.errors || []).map(e => e.code ? e.code + ' ' + (e.message || '') : String(e)),
      fit: (window.__board.fit || []).map(e => e.code ? e.code + ' ' + (e.message || '') : String(e)),
      done: window.__board.done,
    };
  });
  const file = `${key}-${play ? 'end' : 'rest'}-${theme}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  const bytes = await bytesOf(page, path.join(CC, 'Board-Player.html'));
  const pageErrors = page.__errors.slice();
  await ctx.close();
  return { file, firstRenderMs, loadEventMs, ...info, bytes, pageErrors, routed };
}

// ---- Chapter-Kits presets ----
async function kitRun(browser, t, theme, play) {
  const { ctx, page } = await newPage(browser);
  const qs = new URLSearchParams({ chapter: 'CBG06P1C01', component: t.kit });
  if (theme === 'dark') qs.set('theme', 'dark');
  const url = CC_URL + '/Chapter-Kits.html?' + qs.toString();
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  const sel = `section#component-${t.kit}`;
  await page.waitForFunction(s => document.querySelector(s + ' .kits-preview')?.ccPreview, sel, { timeout: 30000 });
  await page.waitForFunction(() => window.__firstDraw != null, null, { timeout: 30000 });
  const pageFirstDrawMs = await page.evaluate(() => Math.round(window.__firstDraw));
  const loadEventMs = await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0));
  // pick the preset (the idea first when it differs) and time to a drawn board
  const t0 = await page.evaluate(() => performance.now());
  const clicked = await page.evaluate(({ sel, label }) => {
    const sec = document.querySelector(sel);
    let btn = [...sec.querySelectorAll('button.kp-preset')].find(b => b.textContent.includes(label));
    if (!btn) {
      // the preset lives under another idea: try each idea
      for (const idea of sec.querySelectorAll('button.kp-idea')) {
        idea.click();
        btn = [...sec.querySelectorAll('button.kp-preset')].find(b => b.textContent.includes(label));
        if (btn) break;
      }
    }
    if (!btn) return false;
    btn.click(); return btn.textContent.trim();
  }, { sel, label: t.preset });
  if (!clicked) throw new Error('preset not found: ' + t.preset);
  await page.waitForFunction(s => { const a = document.querySelector(s + ' .kits-preview').ccPreview; const st = a.state(); return !st.loading && document.querySelector(s + ' .kp-host svg, ' + s + ' .kp-host *') }, sel, { timeout: 30000 });
  const presetRenderMs = await page.evaluate(t0 => Math.round(performance.now() - t0), t0);
  const firstRenderMs = pageFirstDrawMs;
  await page.evaluate(s => document.querySelector(s + ' .kp-stage').scrollIntoView({ block: 'start' }), sel);
  const steps = await page.evaluate(s => document.querySelector(s + ' .kits-preview').ccPreview.steps(), sel);
  // learner questions: switch on "Learners answer", read what is asked, then switch back to "I show"
  const asked = await page.evaluate(async s => {
    const sec = document.querySelector(s);
    const seg = [...sec.querySelectorAll('.kp-seg button')];
    const lb = seg.find(b => /Learners answer/.test(b.textContent));
    if (!lb) return null;
    lb.click(); await new Promise(r => setTimeout(r, 400));
    const a = sec.querySelector('.kits-preview').ccPreview.asked();
    const out = JSON.parse(JSON.stringify(a || [], (k, v) => typeof v === 'function' ? undefined : v));
    seg.find(b => /I show/.test(b.textContent))?.click(); await new Promise(r => setTimeout(r, 400));
    return out;
  }, sel);
  await page.waitForFunction(s => !document.querySelector(s + ' .kits-preview').ccPreview.state().loading, sel, { timeout: 30000 });
  if (play) {
    await page.evaluate(s => document.querySelector(s + ' .kits-preview').ccPreview.playAll(), sel);
    await page.waitForFunction(s => { const st = document.querySelector(s + ' .kits-preview').ccPreview.state(); return st.cur >= st.n && !st.playing && !st.loading }, sel, { timeout: 240000, polling: 300 });
  }
  await sleep(play ? 1500 : 1200);
  await page.evaluate(s => document.querySelector(s + ' .kp-stage').scrollIntoView({ block: 'start' }), sel);
  await sleep(200);
  const info = await page.evaluate(s => {
    const sec = document.querySelector(s), st = sec.querySelector('.kits-preview').ccPreview.state();
    const board = sec.querySelector('.kp-stage .cc-board');
    return { domNodes: document.getElementsByTagName('*').length, boardNodes: board ? board.getElementsByTagName('*').length : null, state: st, kitErrors: window.__kits?.errors || [] };
  }, sel);
  const file = `${t.key}-${play ? 'end' : 'rest'}-${theme}.png`;
  // the viewport, scrolled to the kit's stage, and the stage alone beside it
  await page.screenshot({ path: path.join(OUT, file) });
  await page.locator(sel + ' .kp-stage').screenshot({ path: path.join(OUT, file.replace('.png', '-stage.png')) });
  const bytes = await bytesOf(page, path.join(CC, 'Chapter-Kits.html'));
  const pageErrors = page.__errors.slice();
  await ctx.close();
  return { file, stageFile: file.replace('.png', '-stage.png'), preset: clicked, firstRenderMs, loadEventMs, presetRenderMs, ...info, steps, asked, bytes, pageErrors };
}

const browser = await chromium.launch();
const want = k => !ONLY.length || ONLY.includes(k);
for (const key of BOARDS) {
  if (!want(key)) continue;
  const m = measures.targets[key] = { page: 'Board-Player.html', runs: {} };
  for (const theme of THEMES) for (const play of [false, true]) {
    const id = `${play ? 'end' : 'rest'}-${theme}`;
    try { m.runs[id] = await boardRun(browser, key, theme, play); console.log('ok', key, id, m.runs[id].firstRenderMs + 'ms') }
    catch (e) { m.runs[id] = { error: String(e.message || e) }; console.log('FAIL', key, id, e.message) }
  }
}
for (const t of KITS) {
  if (!want(t.key)) continue;
  const m = measures.targets[t.key] = { page: 'Chapter-Kits.html', kit: t.kit, preset: t.preset, runs: {} };
  for (const theme of THEMES) for (const play of [false, true]) {
    const id = `${play ? 'end' : 'rest'}-${theme}`;
    try { m.runs[id] = await kitRun(browser, t, theme, play); console.log('ok', t.key, id, m.runs[id].firstRenderMs + 'ms') }
    catch (e) { m.runs[id] = { error: String(e.message || e) }; console.log('FAIL', t.key, id, e.message) }
  }
}
for (const r of ROUTES) {
  if (!want(r.key)) continue;
  const intent = INTENTS[r.n - 1];
  const m = measures.targets[r.key] = { page: 'Board-Player.html (router: window.__board.build(need))', intent: intent.name, runs: {} };
  for (const theme of THEMES) for (const play of [false, true]) {
    const id = `${play ? 'end' : 'rest'}-${theme}`;
    try { m.runs[id] = await boardRun(browser, r.key, theme, play, intent.need); console.log('ok', r.key, id) }
    catch (e) { m.runs[id] = { error: String(e.message || e) }; console.log('FAIL', r.key, id, e.message) }
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'measures.json'), JSON.stringify(measures, null, 1));
console.log('wrote', path.join(OUT, 'measures.json'));

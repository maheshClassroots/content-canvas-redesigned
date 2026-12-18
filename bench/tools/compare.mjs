// compare.mjs: Content Canvas redesigned (ccr) against the status quo Content Canvas, for the 15 bench targets (SPEC.md section 7).
// Run from anywhere after `source env.sh` with NODE_PATH pointing at a node_modules that holds playwright:
//   node bench/tools/compare.mjs [--runs 3] [key ...]
// Writes bench/results/applets/<key>.html, bench/results/shots/<key>-end-<theme>.png, bench/results/sheet-<n>.png,
// bench/results/results.json and bench/results/REPORT.md. The status quo (design-system/content_canvas) is a black box:
// its pages are opened and its files measured, never copied. Its end screenshots are the ones in bench/status-quo/.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { specPath } from '../../tools/specs.mjs';

const require = createRequire((process.env.NODE_PATH || '.') + '/');
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BENCH = path.resolve(HERE, '..');
const REPO = path.resolve(BENCH, '..');
const OUT = path.join(BENCH, 'results');
const APPLETS = path.join(OUT, 'applets');
const SHOTS = path.join(OUT, 'shots');
const CC = path.resolve(REPO, '../design-system/content_canvas');
const RELAY_DOCS = path.resolve(REPO, '../context/relay-2026-12-17/docs');
const fileUrl = (p) => 'file://' + p.split('/').map(encodeURIComponent).join('/');
const CC_URL = fileUrl(CC);
for (const d of [OUT, APPLETS, SHOTS]) fs.mkdirSync(d, { recursive: true });

const argv = process.argv.slice(2);
const RUNS = argv.includes('--runs') ? Number(argv[argv.indexOf('--runs') + 1]) : 3;
const ONLY = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--runs');
const TARGETS = JSON.parse(fs.readFileSync(path.join(BENCH, 'targets.json'), 'utf8')).targets.filter((t) => !ONLY.length || ONLY.includes(t.key));
const SQ_MEASURES = JSON.parse(fs.readFileSync(path.join(BENCH, 'status-quo/measures.json'), 'utf8')).targets;
const INTENTS = JSON.parse(fs.readFileSync(path.join(CC, 'reference/routes/intents.json'), 'utf8')).intents;
const KITS = {
  'sequence-strip-odd-numbers': { kit: 'sequence-strip', preset: 'Odd numbers 1, 3, 5, 7' },
  'sequence-strip-rule-on-the-steps': { kit: 'sequence-strip', preset: 'Test a rule on the steps' },
  'growing-picture-squares-as-dots': { kit: 'growing-picture', preset: 'Square numbers as dots' },
  'cube-to-hexagon-side-4': { kit: 'cube-to-hexagon', preset: 'A cube from its corner' },
};
const ROUTES = { 'intent-i6': 6, 'intent-i10': 10 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => { const v = xs.filter((x) => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const size = (p) => (fs.existsSync(p) ? fs.statSync(p).size : 0);
const lines = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8').split('\n').length : 0);
const walk = (dir, keep = () => true) => {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, keep)); else if (keep(p)) out.push(p);
  }
  return out;
};
const kb = (b) => (b == null ? '-' : (b / 1024).toFixed(1) + ' KB');
const ratio = (a, b) => (a && b ? (a / b) : null);
const fx = (r) => (r == null ? '-' : (r >= 10 ? r.toFixed(0) : r.toFixed(1)) + 'x');

// ---------------------------------------------------------------- page instrumentation (both systems)
// firstDraw: first drawn svg shape inside the board root. rest: board drawn and no finite animation running for
// two frames (the same rule for both systems). ccr also stamps when the applet set window.board (mount resolved).
const INIT = (boardSel) => `(() => {
  window.__firstDraw = null; window.__mountedAt = null; window.__restAt = null;
  let b = null;
  Object.defineProperty(window, 'board', { configurable: true, get: () => b, set: (v) => { b = v; if (window.__mountedAt == null) window.__mountedAt = performance.now(); } });
  const seen = () => { if (window.__firstDraw == null && document.querySelector(${JSON.stringify(boardSel)} + ' svg :is(path,rect,circle,polygon,line,text,ellipse)')) window.__firstDraw = performance.now(); };
  const mo = new MutationObserver(() => {
    seen();
    if (window.__ccrFrame && document.head && !document.getElementById('__bench_frame')) {
      const s = document.createElement('style'); s.id = '__bench_frame';
      s.textContent = '#frame{width:988px !important;flex:none}'; document.head.appendChild(s);
    }
  });
  mo.observe(document, { childList: true, subtree: true });
  window.__watchRest = (ready) => new Promise((res) => {
    let quiet = 0;
    const tick = () => {
      const ok = window.__firstDraw != null && (!ready || ready());
      const anims = ok ? document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity) : [1];
      quiet = anims.length ? 0 : quiet + 1;
      if (quiet >= 2) { window.__restAt = performance.now(); res(window.__restAt); } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
})();`;

async function openPage(browser, { ccrFrame, boardSel }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  if (ccrFrame) await page.addInitScript('window.__ccrFrame = true;');
  await page.addInitScript(INIT(boardSel));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  page.__errors = [];
  page.on('pageerror', (e) => page.__errors.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') page.__errors.push('console: ' + m.text()); });
  return { ctx, page, cdp };
}

async function cdpMetrics(cdp) {
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const scriptMs = Math.round((m.ScriptDuration || 0) * 1000);
  const taskMs = Math.round((m.TaskDuration || 0) * 1000);
  const heapUsed = m.JSHeapUsedSize || null;
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  const m2 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  return { scriptMs, taskMs, heapUsed, heapAfterGc: m2.JSHeapUsedSize || null, layoutMs: Math.round((m.LayoutDuration || 0) * 1000) };
}

// ---------------------------------------------------------------- ccr
function bundle(key) {
  const out = path.join(APPLETS, key + '.html');
  const txt = execFileSync('node', [path.join(REPO, 'bin/ccr.mjs'), 'bundle', path.join(REPO, specPath(key) || `bench/rebuild/${key}.json`), '--out', out], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 });
  const r = JSON.parse(txt);
  const b = r.bytes || {};
  return { total: b.total, js: b.js, css: b.css, data: b.data, specs: b.specs, fileBytes: size(out), types: r.kept && r.kept.types, notes: r.notes };
}

async function ccrRun(browser, key, theme, shot) {
  const { ctx, page, cdp } = await openPage(browser, { ccrFrame: true, boardSel: '.ccr-board' });
  const url = fileUrl(path.join(APPLETS, key + '.html')) + (theme === 'dark' ? '?theme=dark' : '');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => window.ccr || document.getElementById('err')?.textContent, null, { timeout: 30000 });
  const restAt = await page.evaluate(() => window.__watchRest(() => !!window.board));
  const t = await page.evaluate(() => ({ firstDrawMs: window.__firstDraw, mountedMs: window.__mountedAt, restMs: window.__restAt }));
  const met = await cdpMetrics(cdp);
  const frame = await page.evaluate(() => { const r = document.getElementById('frame').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
  const restInfo = await page.evaluate(() => {
    const b = document.querySelector('.ccr-board');
    return { domNodes: document.getElementsByTagName('*').length, boardNodes: b ? b.getElementsByTagName('*').length : null };
  });
  // play to the end, answering each learner step right through the board's own autoAnswer
  const t0 = Date.now();
  const play = await page.evaluate(async () => {
    const b = window.ccr.board, steps = b.spec.steps || [], answered = [];
    const run = async () => {
      while (b.stepIndex < steps.length - 1) {
        const p = b.next();
        const st = steps[b.stepIndex];
        if (st && st.by === 'learner') { await b.verbs.autoAnswer('right'); answered.push(st.id); }
        await p;
      }
    };
    try {
      await Promise.race([run(), new Promise((_, rej) => setTimeout(() => rej(new Error('play timed out at step ' + (steps[b.stepIndex] || {}).id)), 120000))]);
      return { ok: true, steps: steps.length, at: b.stepIndex + 1, answered, line: document.getElementById('line').textContent };
    } catch (e) { return { ok: false, error: String(e.message || e), steps: steps.length, at: b.stepIndex + 1, answered }; }
  });
  play.ms = Date.now() - t0;
  await sleep(800);
  const end = await page.evaluate(() => ({ boardErrors: document.getElementById('err').textContent.split('\n').filter(Boolean) }));
  if (shot) await page.screenshot({ path: path.join(SHOTS, `${key}-end-${theme}.png`) });
  const errors = [...page.__errors, ...end.boardErrors];
  await ctx.close();
  return { theme, ...t, ...met, frame, ...restInfo, play, errors };
}

// ---------------------------------------------------------------- status quo (black box, rest measures only)
async function sqBoardRun(browser, key) {
  const { ctx, page, cdp } = await openPage(browser, { boardSel: '.cc-board' });
  const need = ROUTES[key] ? INTENTS[ROUTES[key] - 1].need : null;
  const qs = new URLSearchParams({ frame: '988' });
  if (!need) qs.set('board', key);
  await page.goto(CC_URL + '/Board-Player.html?' + qs.toString(), { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => window.__board && window.__board.player, null, { timeout: 30000 });
  if (need) {
    // routed: the page first shows its own board; the measure is the need built through the router to its rest
    await page.evaluate(() => window.__watchRest());
    const r = await page.evaluate(async (n) => { const t0 = performance.now(); const p = await window.__board.build(n); return { built: !!p, buildMs: Math.round(performance.now() - t0) }; }, need);
    await page.evaluate(() => { window.__restAt = null; return window.__watchRest(() => window.__board.player); });
    var routed = r;
  } else {
    await page.evaluate(() => window.__watchRest(() => window.__board.player));
  }
  const t = await page.evaluate(() => ({ firstDrawMs: window.__firstDraw, restMs: window.__restAt }));
  const met = await cdpMetrics(cdp);
  const info = await page.evaluate(() => {
    const b = document.querySelector('#stage .cc-board') || document.querySelector('.cc-board');
    return { domNodes: document.getElementsByTagName('*').length, boardNodes: b ? b.getElementsByTagName('*').length : null,
      boardErrors: (window.__board.errors || []).map((e) => (e.code ? e.code + ' ' + (e.message || '') : String(e))) };
  });
  const errors = [...page.__errors, ...info.boardErrors];
  await ctx.close();
  return { ...t, ...met, domNodes: info.domNodes, boardNodes: info.boardNodes, errors, routed: routed || null, page: 'Board-Player.html' };
}

async function sqKitRun(browser, key) {
  const k = KITS[key];
  const { ctx, page, cdp } = await openPage(browser, { boardSel: '.cc-board' });
  const qs = new URLSearchParams({ chapter: 'CBG06P1C01', component: k.kit });
  await page.goto(CC_URL + '/Chapter-Kits.html?' + qs.toString(), { waitUntil: 'load', timeout: 60000 });
  const sel = `section#component-${k.kit}`;
  await page.waitForFunction((s) => document.querySelector(s + ' .kits-preview')?.ccPreview, sel, { timeout: 30000 });
  await page.evaluate(() => window.__watchRest());
  const pageRestMs = await page.evaluate(() => window.__restAt);
  const firstDrawMs = await page.evaluate(() => window.__firstDraw);
  const t0 = await page.evaluate(() => performance.now());
  const clicked = await page.evaluate(({ sel, label }) => {
    const sec = document.querySelector(sel);
    let btn = [...sec.querySelectorAll('button.kp-preset')].find((b) => b.textContent.includes(label));
    if (!btn) for (const idea of sec.querySelectorAll('button.kp-idea')) { idea.click(); btn = [...sec.querySelectorAll('button.kp-preset')].find((b) => b.textContent.includes(label)); if (btn) break; }
    if (!btn) return false; btn.click(); return true;
  }, { sel, label: k.preset });
  if (!clicked) throw new Error('preset not found: ' + k.preset);
  await page.waitForFunction((s) => !document.querySelector(s + ' .kits-preview').ccPreview.state().loading && document.querySelector(s + ' .kp-stage .cc-board svg'), sel, { timeout: 30000 });
  await page.evaluate(() => { window.__restAt = null; return window.__watchRest(); });
  const presetRestMs = await page.evaluate((t0) => window.__restAt - t0, t0);
  const met = await cdpMetrics(cdp);
  const info = await page.evaluate((s) => {
    const b = document.querySelector(s + ' .kp-stage .cc-board');
    return { domNodes: document.getElementsByTagName('*').length, boardNodes: b ? b.getElementsByTagName('*').length : null, kitErrors: (window.__kits?.errors || []).map(String) };
  }, sel);
  const errors = [...page.__errors, ...info.kitErrors];
  await ctx.close();
  // rest = the chapter page at rest plus the preset's own time from click to rest (the click itself is not counted)
  return { firstDrawMs, pageRestMs, presetRestMs, restMs: pageRestMs + presetRestMs, ...met, domNodes: info.domNodes, boardNodes: info.boardNodes, errors, page: 'Chapter-Kits.html' };
}

function sqBytes(key) {
  const runs = (SQ_MEASURES[key] || {}).runs || {};
  const r = runs['rest-light'] || Object.values(runs)[0] || {};
  const b = r.bytes || {};
  const pageFile = path.join(CC, KITS[key] ? 'Chapter-Kits.html' : 'Board-Player.html');
  return { total: b.total, js: (b.inlineJs || 0) + (b.externalJs || 0), css: (b.inlineCss || 0) + (b.externalCss || 0), data: (b.inlineJsonData || 0) + (b.externalData || 0), pageFileNow: size(pageFile), source: 'status-quo/measures.json rest-light (page + every file it loaded)' };
}

function sqShot(key, theme) {
  const stage = path.join(BENCH, `status-quo/${key}-end-${theme}-stage.png`);
  if (fs.existsSync(stage)) return stage;
  const p = path.join(BENCH, `status-quo/${key}-end-${theme}.png`);
  return fs.existsSync(p) ? p : null;
}

// ---------------------------------------------------------------- discovery cost, library size, files per component
function shell(cmd) { return execFileSync('/bin/sh', ['-c', cmd], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 }); }
function discovery() {
  const f = (rel) => ({ file: rel, bytes: size(path.join(CC, rel)) });
  const index = JSON.parse(fs.readFileSync(path.join(CC, 'content-canvas.index.json'), 'utf8'));
  const concernIds = ['layout-library', 'interaction', 'interactive', 'content-components', 'data-maths-diagrams', 'model-library'];
  const concernFiles = [...new Set(index.concerns.filter((c) => concernIds.includes(c.id)).flatMap((c) => c.readFiles || []))].map((r) => f('source/' + r));
  const adg = { file: 'relay docs/APPLET-DESIGN-GUIDE.md (snapshot 2026-12-17)', bytes: size(path.join(RELAY_DOCS, 'APPLET-DESIGN-GUIDE.md')) };
  const widgetPath = [f('content-canvas.needs.json'), adg];
  const freePath = [f('content-canvas.needs.json'), f('content-canvas.plan.json'), f('content-canvas.index.json'), f('content-canvas.components.json'), f('source/components/limits.json'), ...concernFiles, adg];
  const sum = (xs) => xs.reduce((t, x) => t + x.bytes, 0);
  const onDemand = [f('content-canvas.vocabulary.json'), f('source/components/component-specs.json'), f('source/components/routes.json')];
  // ccr, live
  const live = (label, cmd) => { let b = null; try { b = Number(shell(cmd + ' | wc -c').trim()); } catch { /* recorded as null */ } return { what: label, cmd: cmd.replace(/ 2>&1$/, ''), bytes: b }; };
  const ccr = [
    live('pointer', 'node bin/ccr.mjs pointer'),
    live('route (T1 need)', `node bin/ccr.mjs route '{"widget":"question-and-answer","object":"fraction.bar","grade":4}'`),
    live('schema fraction.bar', 'node bin/ccr.mjs schema fraction.bar'),
    live('schema board', 'node bin/ccr.mjs schema board'),
    live('schema question-and-answer (whole widget)', 'node bin/ccr.mjs schema question-and-answer'),
  ];
  const typical = ccr[0].bytes + ccr[1].bytes + ccr[2].bytes;
  const trial = JSON.parse(fs.readFileSync(path.join(BENCH, 'seat-trial/log.json'), 'utf8'));
  const tasks = Object.fromEntries(Object.entries(trial.tasks).map(([k, t]) => [k, { need: t.need, bytesRead: t.bytesRead, bytesReturned: t.bytesReturned, iterations: t.iterations }]));
  const trialPerTask = Math.round((trial.totals.bytesRead + trial.orientation.bytesRead) / Object.keys(tasks).length);
  return {
    statusQuo: {
      widgetPath: { files: widgetPath, bytes: sum(widgetPath), note: 'BUILD-GUIDE stage 4 phase study step 2, when a widget takes the need: needs.json whole, then the widget reference board and example mini are played (not bytes), then APPLET-DESIGN-GUIDE sections 1 to 9.' },
      freePath: { files: freePath, bytes: sum(freePath), note: 'Step 2 when no widget fits, as instructed: plan, needs, index, components.json and limits.json, the read files of concerns layout-library, interaction, interactive, content-components, data-maths-diagrams, model-library, then APPLET-DESIGN-GUIDE. plan.json is told to be read by group, so this is the upper bound of what the guide sends a seat to.' },
      onDemand: { files: onDemand, bytes: sum(onDemand), note: 'named but read only on demand (vocabulary for an unknown name; component-specs as the source of components.json; routes.json behind the router). Not counted.' },
    },
    ccr: { answers: ccr, typicalBytes: typical, typicalNote: 'pointer + one route answer + one type.variant schema, measured live now', seatTrial: { tasks, orientationBytesRead: trial.orientation.bytesRead, totalBytesRead: trial.totals.bytesRead, perTaskWithOrientation: trialPerTask } },
  };
}

function library() {
  const js = (p) => /\.(m?js)$/.test(p), css = (p) => /\.css$/.test(p), json = (p) => /\.json$/.test(p);
  const sum = (files) => ({ files: files.length, bytes: files.reduce((t, p) => t + size(p), 0), lines: files.reduce((t, p) => t + lines(p), 0) });
  const sqCode = ['source/runtime/canvas.js', 'source/runtime/board.js', 'source/runtime/router.js', 'source/runtime/predicates.js'].map((r) => path.join(CC, r));
  const sqCss = [path.join(CC, 'source/assets/canvas.css')];
  const sqData = walk(path.join(CC, 'source/components'), json);
  const ccrCode = [...walk(path.join(REPO, 'runtime'), js), ...walk(path.join(REPO, 'components'), js)];
  const ccrData = [...walk(path.join(REPO, 'base'), json), ...walk(path.join(REPO, 'components'), json)];
  const ccrExtra = { router: sum(walk(path.join(REPO, 'router'), (p) => js(p) || json(p))), widgets: sum(walk(path.join(REPO, 'widgets'), (p) => js(p) || json(p))), packs: sum(walk(path.join(REPO, 'packs'), (p) => js(p) || json(p))), profiles: sum(walk(path.join(REPO, 'profiles'), json)) };
  const sq = { code: sum(sqCode), css: sum(sqCss), data: sum(sqData) };
  const ccr = { code: sum(ccrCode), css: { files: 0, bytes: 0, lines: 0, note: 'no stylesheet: built at run time from base data (runtime/style.js), each draw module carries its own css' }, data: sum(ccrData) };
  const tot = (o) => ({ bytes: o.code.bytes + o.css.bytes + o.data.bytes, lines: o.code.lines + o.css.lines + o.data.lines, files: o.code.files + o.css.files + o.data.files });
  return { statusQuo: { ...sq, total: tot(sq), what: 'source/runtime canvas.js board.js router.js predicates.js; source/assets/canvas.css; source/components/*.json' }, ccr: { ...ccr, total: tot(ccr), what: 'runtime/*.js, components/*/draw.js and card.json, base/*.json', notCounted: ccrExtra } };
}

function filesPerComponent() {
  // Count the files that name one component type in both systems, by grep (fixed string, whole repo but bench, study, .git).
  const name = 'dot-field';
  const grep = (root, excl) => { try { return shell(`grep -rlwF --exclude-dir=.git ${excl.map((e) => `--exclude-dir=${e}`).join(' ')} '${name}' ${JSON.stringify(root)} || true`).split('\n').filter(Boolean).map((p) => path.relative(root, p)); } catch { return []; } };
  const sqAll = grep(CC, []);
  const generated = (p) => /^content-canvas\.|^[^/]+\.html$/.test(p); // root files and pages are built by tools/build-*.mjs
  const sqAuthored = sqAll.filter((p) => !generated(p));
  const ccrAll = grep(REPO, ['bench', 'study', 'node_modules']);
  const ccrFolder = fs.existsSync(path.join(REPO, 'components', name)) ? fs.readdirSync(path.join(REPO, 'components', name)).map((f) => `components/${name}/${f}`) : [];
  return {
    component: name,
    method: `grep -rlwF '${name}' over each repo (ccr without bench/ and study/): every file that names the component's id`,
    statusQuo: { authored: sqAuthored, generated: sqAll.filter(generated), count: sqAll.length, authoredCount: sqAuthored.length, perStudy: 'study/intent-system-routing.md: a component is spread across plan, component-specs, limits, routes serves, parts, vocabulary; its code is in canvas.js and canvas.css; then 9 generators regenerate the root files and pages' },
    ccr: { folder: ccrFolder, all: ccrAll, count: ccrAll.length, folderCount: ccrFolder.length },
  };
}

// ---------------------------------------------------------------- sheets
async function sheets(browser, rows) {
  const per = 4, out = [];
  for (let i = 0; i < rows.length; i += per) {
    const chunk = rows.slice(i, i + per);
    const img = (p) => (p && fs.existsSync(p) ? `<img src="${fileUrl(p)}">` : '<div class="none">no shot</div>');
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:16px;font:14px/1.3 system-ui,sans-serif;background:#f4f4f4;width:1880px}
      .row{display:grid;grid-template-columns:150px repeat(4,420px);gap:10px;margin-bottom:14px;align-items:center}
      .row img{width:420px;height:auto;max-height:300px;object-fit:contain;background:#fff;border:1px solid #ccc}
      .none{width:420px;height:262px;display:grid;place-items:center;background:#ddd;color:#900}
      .h{font-weight:700}.k{font-weight:700;word-break:break-word}</style>
      <div class="row h"><div></div><div>status quo, end, light</div><div>ccr, end, light</div><div>status quo, end, dark</div><div>ccr, end, dark</div></div>
      ${chunk.map((r) => `<div class="row"><div class="k">${r.key}</div>${img(sqShot(r.key, 'light'))}${img(path.join(SHOTS, `${r.key}-end-light.png`))}${img(sqShot(r.key, 'dark'))}${img(path.join(SHOTS, `${r.key}-end-dark.png`))}</div>`).join('')}`;
    const f = path.join(OUT, `sheet-${i / per + 1}.html`);
    fs.writeFileSync(f, html);
    const ctx = await browser.newContext({ viewport: { width: 1912, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(fileUrl(f), { waitUntil: 'load' });
    const png = path.join(OUT, `sheet-${i / per + 1}.png`);
    await page.screenshot({ path: png, fullPage: true });
    await ctx.close();
    fs.unlinkSync(f);
    out.push(path.relative(OUT, png));
  }
  return out;
}

// ---------------------------------------------------------------- main
const browser = await chromium.launch();
const prev = fs.existsSync(path.join(OUT, 'results.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'results.json'), 'utf8')) : null;
const results = { about: '', measuredAt: new Date().toISOString(), runs: RUNS, targets: {} };
if (prev && ONLY.length) Object.assign(results.targets, prev.targets);
const METRICS = ['firstDrawMs', 'restMs', 'boardNodes', 'domNodes', 'heapAfterGc', 'heapUsed', 'scriptMs', 'taskMs'];
const med = (runs) => Object.fromEntries(METRICS.map((m) => [m, median(runs.map((r) => r[m]))]).map(([m, v]) => [m, v == null ? null : Math.round(v)]));

for (const t of TARGETS) {
  const key = t.key;
  const R = { tier: t.tier, statusQuoPage: KITS[key] ? 'Chapter-Kits.html' : 'Board-Player.html' + (ROUTES[key] ? ' (router build)' : '') };
  try { R.ccrBytes = bundle(key); } catch (e) { R.ccrBytes = { error: String(e.stderr || e.message || e).slice(0, 2000) }; }
  const ccrRuns = [];
  if (!R.ccrBytes.error) {
    for (let i = 0; i < RUNS; i++) {
      try { ccrRuns.push(await ccrRun(browser, key, 'light', i === RUNS - 1)); } catch (e) { ccrRuns.push({ error: String(e.message || e) }); }
    }
    try { R.ccrDark = await ccrRun(browser, key, 'dark', true); } catch (e) { R.ccrDark = { error: String(e.message || e) }; }
  }
  const okC = ccrRuns.filter((r) => !r.error);
  R.ccr = { ...med(okC), errors: [...new Set([...okC.flatMap((r) => r.errors), ...ccrRuns.filter((r) => r.error).map((r) => 'run: ' + r.error), ...((R.ccrDark && (R.ccrDark.errors || [R.ccrDark.error])) || []).map((e) => 'dark: ' + e)])], play: okC.length ? okC[okC.length - 1].play : null, playDark: R.ccrDark ? R.ccrDark.play : null, frame: okC[0] && okC[0].frame, mountedMs: median(okC.map((r) => r.mountedMs)), runs: ccrRuns };
  const sqRuns = [];
  for (let i = 0; i < RUNS; i++) {
    try { sqRuns.push(await (KITS[key] ? sqKitRun(browser, key) : sqBoardRun(browser, key))); } catch (e) { sqRuns.push({ error: String(e.message || e) }); }
  }
  const okS = sqRuns.filter((r) => !r.error);
  R.statusQuo = { ...med(okS), errors: [...new Set([...okS.flatMap((r) => r.errors), ...sqRuns.filter((r) => r.error).map((r) => 'run: ' + r.error)])], presetRestMs: median(okS.map((r) => r.presetRestMs)), runs: sqRuns };
  R.statusQuoBytes = sqBytes(key);
  results.targets[key] = R;
  console.log(key, 'ccr', R.ccr.firstDrawMs, R.ccr.restMs, 'ms;', 'sq', R.statusQuo.firstDrawMs, R.statusQuo.restMs, 'ms;', 'errors', R.ccr.errors.length, '/', R.statusQuo.errors.length, R.ccr.play && !R.ccr.play.ok ? 'PLAY ' + R.ccr.play.error : '');
}

const keys = Object.keys(results.targets);
const tot = (sys, m) => keys.reduce((t, k) => t + ((results.targets[k][sys] || {})[m] || 0), 0);
const totB = (sys, m) => keys.reduce((t, k) => t + ((results.targets[k][sys] || {})[m] || 0), 0);
results.totals = {
  ccr: { bytes: totB('ccrBytes', 'total'), js: totB('ccrBytes', 'js'), data: totB('ccrBytes', 'data'), firstDrawMs: tot('ccr', 'firstDrawMs'), restMs: tot('ccr', 'restMs'), boardNodes: tot('ccr', 'boardNodes'), heapAfterGc: tot('ccr', 'heapAfterGc'), scriptMs: tot('ccr', 'scriptMs'), errors: keys.reduce((t, k) => t + results.targets[k].ccr.errors.length, 0) },
  statusQuo: { bytes: totB('statusQuoBytes', 'total'), js: totB('statusQuoBytes', 'js'), data: totB('statusQuoBytes', 'data'), firstDrawMs: tot('statusQuo', 'firstDrawMs'), restMs: tot('statusQuo', 'restMs'), boardNodes: tot('statusQuo', 'boardNodes'), heapAfterGc: tot('statusQuo', 'heapAfterGc'), scriptMs: tot('statusQuo', 'scriptMs'), errors: keys.reduce((t, k) => t + results.targets[k].statusQuo.errors.length, 0) },
};
results.ratios = Object.fromEntries(['bytes', 'js', 'data', 'firstDrawMs', 'restMs', 'boardNodes', 'heapAfterGc', 'scriptMs'].map((m) => [m, ratio(results.totals.statusQuo[m], results.totals.ccr[m])]));
results.ratiosNote = 'status quo / ccr over the totals of the targets: above 1 means ccr is smaller or faster';
results.discovery = discovery();
results.library = library();
results.filesPerComponent = filesPerComponent();
results.sheets = await sheets(browser, keys.map((key) => ({ key })));
await browser.close();
results.about = 'ccr (content-canvas-redesigned) against the status quo Content Canvas (design-system/content_canvas, black box) for the bench targets. Both opened from file:// in Chromium (Playwright) at a 1280x800 viewport; ccr applet with its frame at 988 px wide, status quo Board-Player at frame=988 (kits: Chapter-Kits, which draws the chapter\'s six kits). Times are from navigation start: firstDrawMs = first svg shape drawn in the board root; restMs = board drawn and no finite animation for two frames (kits: chapter page at rest plus the preset\'s click-to-rest; routed intents: the router build to rest). scriptMs and taskMs: CDP Performance ScriptDuration and TaskDuration at rest; heapAfterGc: CDP JSHeapUsedSize after a forced GC at rest. Each measure is the median of ' + RUNS + ' runs (light). ccr is then played to the end, each learner step answered right through board.verbs.autoAnswer, and shot light and dark; the status quo end shots are the earlier captures in bench/status-quo.';
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, (k, v) => (k === 'runs' && Array.isArray(v) ? v.map((r) => { const { play, ...rest } = r; return rest; }) : v), 1));
writeReport(results);
console.log('wrote', path.join(OUT, 'results.json'), 'and REPORT.md');

// ---------------------------------------------------------------- report
function writeReport(R) {
  const T = R.targets, ks = Object.keys(T);
  const n = (v) => (v == null ? '-' : String(v));
  const L = [];
  L.push('# Bench: ccr against the status quo Content Canvas', '');
  L.push(`Measured ${R.measuredAt.slice(0, 16).replace('T', ' ')} UTC by \`bench/tools/compare.mjs\`, median of ${R.runs} runs. Raw numbers: \`results.json\`.`, '');
  L.push('How: ' + R.about, '');
  L.push('Read the bytes column with care: the status quo has no per-board applet, so its number is the whole page a seat or player opens (Board-Player.html holds every reference board and the full runtime; Chapter-Kits.html the whole chapter). ccr\'s is a self-contained applet for that one board, tree-shaken.', '');
  L.push('## Per target', '');
  L.push('| target | sys | bytes | JS | data | first draw ms | rest ms | board nodes | heap (after GC) | script ms | errors |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const k of ks) {
    const r = T[k], c = r.ccr || {}, s = r.statusQuo || {}, cb = r.ccrBytes || {}, sb = r.statusQuoBytes || {};
    L.push(`| ${k} | ccr | ${kb(cb.total)} | ${kb(cb.js)} | ${kb(cb.data)} | ${n(c.firstDrawMs)} | ${n(c.restMs)} | ${n(c.boardNodes)} | ${kb(c.heapAfterGc)} | ${n(c.scriptMs)} | ${(c.errors || []).length}${c.play && !c.play.ok ? ' (play: ' + c.play.error + ')' : ''} |`);
    L.push(`| | status quo | ${kb(sb.total)} | ${kb(sb.js)} | ${kb(sb.data)} | ${n(s.firstDrawMs)} | ${n(s.restMs)}${s.presetRestMs != null ? ` (preset ${Math.round(s.presetRestMs)})` : ''} | ${n(s.boardNodes)} | ${kb(s.heapAfterGc)} | ${n(s.scriptMs)} | ${(s.errors || []).length} |`);
  }
  const tc = R.totals.ccr, ts = R.totals.statusQuo, ra = R.ratios;
  L.push('', '## Totals and ratios', '');
  L.push('| | bytes | JS | data | first draw ms | rest ms | board nodes | heap | script ms | errors |', '|---|---|---|---|---|---|---|---|---|---|');
  L.push(`| ccr | ${kb(tc.bytes)} | ${kb(tc.js)} | ${kb(tc.data)} | ${tc.firstDrawMs} | ${tc.restMs} | ${tc.boardNodes} | ${kb(tc.heapAfterGc)} | ${tc.scriptMs} | ${tc.errors} |`);
  L.push(`| status quo | ${kb(ts.bytes)} | ${kb(ts.js)} | ${kb(ts.data)} | ${ts.firstDrawMs} | ${ts.restMs} | ${ts.boardNodes} | ${kb(ts.heapAfterGc)} | ${ts.scriptMs} | ${ts.errors} |`);
  L.push(`| status quo / ccr | ${fx(ra.bytes)} | ${fx(ra.js)} | ${fx(ra.data)} | ${fx(ra.firstDrawMs)} | ${fx(ra.restMs)} | ${fx(ra.boardNodes)} | ${fx(ra.heapAfterGc)} | ${fx(ra.scriptMs)} | |`);
  const errs = ks.flatMap((k) => [...(T[k].ccr.errors || []).map((e) => `- ccr ${k}: ${e}`), ...(T[k].statusQuo.errors || []).map((e) => `- status quo ${k}: ${e}`)]);
  const plays = ks.filter((k) => T[k].ccr.play && !T[k].ccr.play.ok).map((k) => `- ccr ${k}: did not play to the end (${T[k].ccr.play.error})`);
  if (errs.length || plays.length) L.push('', '### Errors seen', '', ...plays, ...errs.map((e) => e.slice(0, 300)));
  // discovery
  const D = R.discovery;
  L.push('', '## Discovery cost: bytes a seat reads to build a board', '');
  L.push('| path | what | bytes |', '|---|---|---|');
  for (const x of D.statusQuo.widgetPath.files) L.push(`| status quo, widget path | ${x.file} | ${kb(x.bytes)} |`);
  L.push(`| **status quo, widget path** | **total** | **${kb(D.statusQuo.widgetPath.bytes)}** |`);
  for (const x of D.statusQuo.freePath.files) L.push(`| status quo, no widget fits | ${x.file} | ${kb(x.bytes)} |`);
  L.push(`| **status quo, no widget fits** | **total** | **${kb(D.statusQuo.freePath.bytes)}** |`);
  for (const x of D.ccr.answers) L.push(`| ccr, live answer | ${x.what} (\`${x.cmd}\`) | ${kb(x.bytes)} |`);
  L.push(`| **ccr, typical** | **pointer + route + one type.variant schema** | **${kb(D.ccr.typicalBytes)}** |`);
  for (const [k, t] of Object.entries(D.ccr.seatTrial.tasks)) L.push(`| ccr, seat trial ${k} | ${t.need} (${t.iterations} check loops) | ${kb(t.bytesRead)} read (${kb(t.bytesReturned)} returned) |`);
  L.push(`| **ccr, seat trial** | **per task, orientation shared in** | **${kb(D.ccr.seatTrial.perTaskWithOrientation)}** |`);
  L.push('', `- ${D.statusQuo.widgetPath.note}`, `- ${D.statusQuo.freePath.note}`, `- On demand, not counted: ${D.statusQuo.onDemand.files.map((x) => `${x.file} ${kb(x.bytes)}`).join(', ')}.`);
  L.push(`- Ratio: status quo widget path / ccr seat trial per task = ${fx(ratio(D.statusQuo.widgetPath.bytes, D.ccr.seatTrial.perTaskWithOrientation))}; no-widget path / ccr seat trial per task = ${fx(ratio(D.statusQuo.freePath.bytes, D.ccr.seatTrial.perTaskWithOrientation))}; no-widget path / ccr typical = ${fx(ratio(D.statusQuo.freePath.bytes, D.ccr.typicalBytes))}.`);
  L.push(`- Caveat: \`schema question-and-answer\` returns ${kb(D.ccr.answers[4].bytes)} (it inlines every fitting model schema); a seat that reads it whole pays that. The seat trial filtered it.`);
  // library
  const Lb = R.library;
  L.push('', '## Library size', '');
  L.push('| | code bytes | code lines | css bytes | data bytes | data lines | files | total bytes | total lines |', '|---|---|---|---|---|---|---|---|---|');
  for (const [nm, o] of [['status quo', Lb.statusQuo], ['ccr', Lb.ccr]]) L.push(`| ${nm} | ${kb(o.code.bytes)} | ${o.code.lines} | ${kb(o.css.bytes)} | ${kb(o.data.bytes)} | ${o.data.lines} | ${o.total.files} | ${kb(o.total.bytes)} | ${o.total.lines} |`);
  L.push(`| status quo / ccr | ${fx(ratio(Lb.statusQuo.code.bytes, Lb.ccr.code.bytes))} | ${fx(ratio(Lb.statusQuo.code.lines, Lb.ccr.code.lines))} | | ${fx(ratio(Lb.statusQuo.data.bytes, Lb.ccr.data.bytes))} | | | ${fx(ratio(Lb.statusQuo.total.bytes, Lb.ccr.total.bytes))} | ${fx(ratio(Lb.statusQuo.total.lines, Lb.ccr.total.lines))} |`);
  L.push('', `- Status quo: ${Lb.statusQuo.what}. canvas.js is a built file (1.5 MB); its lines are long.`, `- ccr: ${Lb.ccr.what}. Not counted above: router ${kb(Lb.ccr.notCounted.router.bytes)}, widgets ${kb(Lb.ccr.notCounted.widgets.bytes)}, packs ${kb(Lb.ccr.notCounted.packs.bytes)}, profiles ${kb(Lb.ccr.notCounted.profiles.bytes)}.`);
  const F = R.filesPerComponent;
  L.push('', '## Files a contributor touches to add one component', '');
  L.push(`Measured on \`${F.component}\`, a component both systems have. ${F.method}.`, '');
  L.push(`- Status quo: ${F.statusQuo.count} files name it, ${F.statusQuo.authoredCount} of them authored: ${F.statusQuo.authored.map((x) => '`' + x + '`').join(', ')}; the rest generated: ${F.statusQuo.generated.map((x) => '`' + x + '`').join(', ')}. ${F.statusQuo.perStudy}.`);
  L.push(`- ccr: the component is one folder of ${F.ccr.folderCount} files (${F.ccr.folder.map((x) => '`' + x + '`').join(', ')}); ${F.ccr.count} files in the repo name it in all: ${F.ccr.all.map((x) => '`' + x + '`').join(', ')}.`);
  L.push('', '## Side by side, end state', '');
  L.push('Columns: status quo light, ccr light, status quo dark, ccr dark (kits: the status quo stage crop).', '');
  for (const s of R.sheets) L.push(`![${s}](${s})`, '');
  L.push('## Where ccr\'s teaching picture is worse', '', '<!-- verdicts -->', '');
  const file = path.join(OUT, 'REPORT.md');
  // keep hand-written verdicts across re-runs
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const kept = old.includes('<!-- verdicts -->') ? old.split('<!-- verdicts -->')[1] : '\n(to be written after looking at the sheets)\n';
  fs.writeFileSync(file, L.join('\n').replace('<!-- verdicts -->\n', '<!-- verdicts -->') + kept.replace(/^\n?/, '\n'));
}

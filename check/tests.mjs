// The test runner behind `ccr test`. Each group returns [{ name, ok, detail }].

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile, refs } from '../runtime/expr.js';
import { notate, notationErrors } from '../runtime/text.js';
import { validate } from '../runtime/validate.js';
import { expand, tryExpand } from '../runtime/expand.js';
import { loadLib, pointer, bare } from '../runtime/lib.js';
import { route } from '../router/route.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = REPO;
const FIX = path.join(REPO, 'check', 'fixtures');
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const t = (name, ok, detail = '') => ({ name, ok: !!ok, detail });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function exprTests() {
  const out = [];
  const cases = [
    ['1 + 2 * 3', {}, 7], ['(1 + 2) * 3', {}, 9], ['7 % 3', {}, 1], ['-2 * 3', {}, -6], ['10 / 4', {}, 2.5],
    ['n <= d * w', { n: 3, d: 4, w: 1 }, true], ['n <= d * w', { n: 5, d: 4, w: 1 }, false],
    ['a == b', { a: 'x', b: 'x' }, true], ['a != 2', { a: 2 }, false], ['!flag', { flag: false }, true],
    ['a > 1 && b < 1 || c', { a: 2, b: 0, c: false }, true], ['len(xs) == 3', { xs: [1, 2, 3] }, true],
    ['sum(xs)', { xs: [1, 2, 3] }, 6], ['min(a, b) + max(a, b)', { a: 2, b: 5 }, 7], ['int(7 / 2)', {}, 3],
    ["s == 'hi'", { s: 'hi' }, true], ['p.q + 1', { p: { q: 1 } }, 2], ['true && !false', {}, true],
    ['.5 + 1.5', {}, 2], ['len(s)', { s: 'abcd' }, 4],
  ];
  for (const [src, scope, want] of cases) {
    let got;
    try { got = compile(src)(scope); } catch (e) { got = `throws ${e.message}`; }
    out.push(t(`expr ${src}`, got === want, `got ${got}`));
  }
  for (const bad of ['1 +', 'foo(1)', 'a = 1', '(1', 'constructor.constructor("x")()', 'a[0]', '`x`', '1 ; 2', 'a => a']) {
    let threw = false;
    try { compile(bad); } catch { threw = true; }
    out.push(t(`expr refuses ${bad}`, threw));
  }
  out.push(t('expr refs', same(refs('len(a) + max(b, c.d) > 2 && !e && a'), ['a', 'b', 'c.d', 'e'])));
  out.push(t('expr scope prototype is not reachable', compile('toString')({}) === undefined && compile('constructor')({}) === undefined && compile('a.__proto__.constructor')({ a: {} }) === undefined));
  const src = fs.readFileSync(path.join(REPO, 'runtime', 'expr.js'), 'utf8');
  out.push(t('expr uses no eval or Function', !/\beval\s*\(|new\s+Function|\bFunction\s*\(/.test(src)));
  return out;
}

function notationTests() {
  const out = [];
  const M = '−', X = '×';
  const cases = [
    ['-3 + 5', true, `${M}3 + 5`], ['5 - 2 = 3', true, `5 ${M} 2 = 3`], ['(-4)', true, `(${M}4)`], ['= -1', true, `= ${M}1`],
    ['7-3', true, `7${M}3`], ['3 x 4', true, `3 ${X} 4`], ['3x4', true, `3${X}4`], ['2*3', true, `2${X}3`],
    ['.5', true, '0.5'], ['It is .25 of it', false, 'It is 0.25 of it'],
    ['three-quarters', false, 'three-quarters'], ['x-axis', false, 'x-axis'], ['pages 2-4', false, 'pages 2-4'],
    ['7-3=4', false, `7${M}3=4`], ['0.5', true, '0.5'], ['3x + 2', true, '3x + 2'], [`${M}3`, true, `${M}3`],
  ];
  for (const [s, maths, want] of cases) out.push(t(`notate ${JSON.stringify(s)}${maths ? ' (maths)' : ''}`, notate(s, { maths }) === want, `got ${notate(s, { maths })}`));
  out.push(t('notation clean prose', notationErrors('Shade three-quarters of the 4 parts.').length === 0));
  out.push(t('notation flags hyphen minus', notationErrors('5 - 2').map((e) => e.rule).includes('minus')));
  out.push(t('notation flags star in maths', notationErrors('a * b', { maths: true }).some((e) => e.rule === 'star')));
  out.push(t('notation leaves a prose range', notationErrors('pages 2-4').length === 0));
  out.push(t('notation flags a maths range', notationErrors('2-4', { maths: true }).length === 1));
  return out;
}

function expandTests() {
  const out = [];
  const w = {
    widget: 'w', holes: {
      m: { kind: 'component', fits: ['a.b'] }, items: { kind: 'list', of: 'string', min: 1, max: 3 },
      note: { kind: 'string', optional: true }, lines: { kind: 'object', keys: ['x'] },
    },
    template: { layout: 'stage', components: [{ $hole: 'm', id: 'm', slot: 'model' }],
      steps: [{ id: 'note', $if: 'note', line: { $hole: 'note' } }, { id: 'none', $if: '!note', line: { $hole: 'lines.x' } },
        { $each: 'items', id: 's', line: { $item: '.' }, n: { $index: true } }] },
  };
  const inst = { ccr: 1, widget: 'w', band: 'middle', holes: { m: { type: 'a', variant: 'b', slot: 'elsewhere' }, items: ['p', 'q'], lines: { x: 'hi' } } };
  const s = expand(w, inst);
  out.push(t('expand $hole merges, template keys win', s.components[0].slot === 'model' && s.components[0].type === 'a'));
  out.push(t('expand $if drops, !$if keeps', s.steps[0].id === 'none' && s.steps[0].line === 'hi'));
  out.push(t('expand $each, $item, $index', s.steps.length === 3 && s.steps[2].line === 'q' && s.steps[2].n === 1));
  out.push(t('expand stamps ccr, key, band', s.ccr === 1 && s.key === 'w' && s.band === 'middle'));
  const bad = tryExpand(w, { widget: 'w', holes: { m: { type: 'z', variant: 'b' }, items: [], extra: 1, lines: { y: 1 } } });
  const msgs = bad.errors.map((e) => e.path).sort().join(' ');
  out.push(t('expand hole errors', bad.errors.length >= 4 && bad.errors.every((e) => e.check === 'check:hole'), msgs));
  out.push(t('expand is pure', same(expand(w, inst), s) && inst.holes.m.slot === 'elsewhere'));
  return out;
}

async function fixtureTests() {
  const out = [];
  const lib = await loadLib(path.join(FIX, 'lib'));
  for (const f of fs.readdirSync(path.join(FIX, 'good')).sort()) {
    const errs = validate(readJSON(path.join(FIX, 'good', f)), lib).filter((e) => e.severity !== 'warn');
    out.push(t(`good ${f}`, errs.length === 0, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
  }
  for (const f of fs.readdirSync(path.join(FIX, 'bad')).sort()) {
    const want = `check:${f.split('.')[0]}`;
    const errs = validate(readJSON(path.join(FIX, 'bad', f)), lib);
    const shaped = errs.every((e) => e.check && e.path && e.message && e.fix && e.severity);
    out.push(t(`bad ${f} -> ${want}`, errs.some((e) => e.check === want) && shaped, errs.map((e) => e.check).join(', ') || 'no errors'));
  }
  out.push(t('pointer under 10 KB', JSON.stringify(pointer(lib)).length < 10240));
  return { out, lib };
}

function shuffleKeys(x, flip) {
  if (Array.isArray(x)) return x.map((v) => shuffleKeys(v, flip));
  if (!x || typeof x !== 'object') return x;
  const ks = Object.keys(x).sort();
  if (flip) ks.reverse();
  return Object.fromEntries(ks.map((k) => [k, shuffleKeys(x[k], flip)]));
}

function routerTests(lib) {
  const out = [];
  const rules = readJSON(path.join(REPO, 'router', 'rules.json'));
  lib = { ...lib, rules };
  // Every rule expression compiles; ids are unique.
  const all = [...rules.refuse, ...rules.gates, ...rules.defaults, ...rules.layouts];
  const ids = all.map((r) => r.id);
  out.push(t('rules ids unique', new Set(ids).size === ids.length));
  let compiles = true;
  for (const r of all) for (const k of ['when', 'test']) if (r[k]) { try { compile(r[k]); } catch { compiles = false; } }
  out.push(t('rules expressions compile', compiles));
  const cases = [
    [{ model: 'part-whole', numbers: { numerator: 3, denominator: 4 }, grade: 4, moment: 'try' }, 'fraction.bar', 'rule:bar-is-the-default-fraction'],
    [{ model: 'part-whole', whole: 'round', numbers: { denominator: 8 } }, 'fraction.circle', 'rule:circle-for-a-round-whole'],
    [{ model: 'part-whole', whole: 'round', numbers: { denominator: 7 } }, 'fraction.bar', 'rule:circle-friendly-parts'],
    [{ model: 'fraction', numbers: { denominator: 4 }, grade: 3 }, 'fraction.bar', 'rule:one-model-below-grade-5'],
    [{ model: 'part-whole', asks: 'compare', numbers: { denominator: 4 } }, 'fraction-chart.strips', 'rule:strip-stack-to-compare'],
    [{ model: 'part-whole', form: 'story' }, 'tape.bar', 'rule:tape-for-a-story'],
    [{ widget: 'question-and-answer', object: 'fraction.circle', numbers: { denominator: 4 } }, 'fraction.circle', 'rule:widget-first'],
  ];
  for (const [need, want, rule] of cases) {
    const r = route(need, lib);
    const got = r.choice ? `${r.choice.type}.${r.choice.variant}` : `refused: ${r.refused && r.refused.reason}`;
    out.push(t(`route ${JSON.stringify(need)} -> ${want}`, got === want && r.why.includes(rule), `${got} ${r.why || ''}`));
    const a = JSON.stringify(route(need, lib));
    out.push(t(`route deterministic ${want}`, a === JSON.stringify(route(shuffleKeys(need, true), lib)) && a === JSON.stringify(route(shuffleKeys(need, false), lib))));
  }
  const refusals = [
    [{ model: 'shape-cuts', given: 'picture' }, 'ask:shape-outline'],
    [{ widget: 'question-and-answer', object: 'tape.bar' }, 'ask:widget-fit-question-and-answer'],
    [{ model: 'nothing' }, 'ask:component-for-nothing'],
    [{ widget: 'question-and-answer', object: 'fraction.bar', numbers: { numerator: 9, denominator: 4 } }, 'ask:component-fraction'],
    [{ model: 'part-whole', colour: 'red' }, 'ask:need'],
  ];
  for (const [need, ask] of refusals) {
    const r = route(need, lib);
    out.push(t(`route refuses ${JSON.stringify(need)}`, r.refused && r.refused.ask === ask && r.refused.reason, JSON.stringify(r).slice(0, 160)));
  }
  // A skeleton validates except for the fill paths it lists.
  const sk = route(cases[0][0], lib);
  const left = validate(sk.skeleton, lib).filter((e) => e.severity !== 'warn');
  const allowed = ['check:claim', 'check:expect-present', 'check:ladder-ends'];
  out.push(t('board skeleton only lacks its fill paths', left.every((e) => allowed.includes(e.check)), left.map((e) => e.check).join(', ')));
  const wk = route(cases[6][0], lib);
  const filled = { ...wk.skeleton, holes: { ...wk.skeleton.holes, claim: 'One of four equal parts is a quarter.', options: ['1/4', '1/2'], right: 0,
    lines: { look: 'Look.', ask: 'Which?', right: 'Yes.', reply: 'Count the parts.' } } };
  const werr = validate(filled, lib).filter((e) => e.severity !== 'warn');
  out.push(t('widget skeleton, once filled, validates', werr.length === 0, werr.map((e) => `${e.check} ${e.path}`).join('; ')));
  return out;
}

// check:css-tokens-only over components/*/draw.js `css` exports.
const NAMED = 'white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|gold|silver|navy|teal|violet|brown|cyan|magenta|lime|maroon|olive|transparent';
export function cssProblems(css) {
  const probs = [];
  const blocks = [];
  let s = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let m;
  const re = /\{([^{}]*)\}/g;
  while (re.test(s)) { s = s.replace(re, (all, body) => { blocks.push(body); return ''; }); }
  for (const b of blocks) for (const decl of b.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim(), val = decl.slice(i + 1).trim();
    if (!val) continue;
    if (/#[0-9a-f]{3,8}\b/i.test(val) || /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(val) || new RegExp(`(^|[^-\\w])(${NAMED})\\b`, 'i').test(val.replace(/var\([^)]*\)/g, ''))) probs.push(`${prop}: colour literal "${val}"`);
    const nums = /(-?\d*\.?\d+)(px|rem)\b/g;
    while ((m = nums.exec(val))) if (Number(m[1]) !== 0) probs.push(`${prop}: length "${m[0]}"`);
    const vars = /var\(\s*(--[\w-]+)/g;
    while ((m = vars.exec(val))) if (!/^--(ccr|h|p)-/.test(m[1])) probs.push(`${prop}: variable "${m[1]}"`);
  }
  return probs;
}

function cssTests() {
  const out = [];
  const REPO = process.env.CCR_ROOT ? path.resolve(process.env.CCR_ROOT) : REPO_ROOT;
  out.push(t('css scan catches literals', cssProblems('.a { fill: #fff; width: 12px; color: var(--x); stroke: red }').length === 4));
  out.push(t('css scan passes tokens', cssProblems('.a:hover { fill: var(--p-fill); width: 0px; stroke: var(--ccr-ink); margin: 1em; opacity: 0.5; color: currentColor }').length === 0));
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(REPO, 'components')).sort(); } catch { /* none yet */ }
  for (const d of dirs) {
    const f = path.join(REPO, 'components', d, 'draw.js');
    if (!fs.existsSync(f)) continue;
    const src = fs.readFileSync(f, 'utf8');
    const m = /export\s+const\s+css\s*=\s*`([\s\S]*?)`/.exec(src);
    if (!m) { out.push(t(`css-tokens-only ${d}`, true)); continue; }
    const probs = cssProblems(m[1].replace(/\$\{[^}]*\}/g, ''));
    out.push(t(`css-tokens-only ${d}`, probs.length === 0, probs.join('; ')));
  }
  return out;
}

// Real library (or CCR_ROOT): card shape, card examples, widget reference boards, bench specs, aliases.
async function libraryTests() {
  const out = [];
  const REPO = process.env.CCR_ROOT ? path.resolve(process.env.CCR_ROOT) : REPO_ROOT;
  const lib = await loadLib(REPO);
  const layoutIds = lib.layouts ? Object.keys(lib.layouts) : [];
  const host = layoutIds.find((id) => Object.keys(lib.layouts[id].slots || {}).length) || 'stage';
  const slot = lib.layouts && lib.layouts[host] ? (lib.layouts[host].slots.model ? 'model' : Object.keys(lib.layouts[host].slots)[0]) : 'model';
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(REPO, 'components')).filter((d) => fs.existsSync(path.join(REPO, 'components', d, 'card.json'))).sort(); } catch { /* none */ }
  for (const d of dirs) {
    const raw = fs.readFileSync(path.join(REPO, 'components', d, 'card.json'), 'utf8');
    const c = JSON.parse(raw);
    const miss = ['type', 'tier', 'status', 'purpose', 'notFor', 'params', 'variants'].filter((k) => c[k] === undefined);
    for (const [vid, v] of Object.entries(c.variants || {})) for (const k of ['purpose', 'params', 'parts', 'verbs', 'states']) if (v[k] === undefined) miss.push(`${vid}.${k}`);
    const size = Buffer.byteLength(raw);
    out.push(t(`card-shape ${d}`, !miss.length && size < 5120 && bare(c.type) === d, `${miss.length ? 'missing ' + miss.join(', ') : ''} ${size} bytes`));
    (c.examples || []).forEach((ex, i) => {
      const comp = { id: 'x', slot, type: c.type, ...(ex.variant ? { variant: ex.variant } : {}), ...(ex.preset ? { preset: ex.preset } : {}), values: ex.values || {} };
      const spec = { ccr: 1, key: `${d}-example-${i}`, band: ex.band || 'middle', layout: host, components: [comp], steps: [] };
      const errs = validate(spec, lib).filter((e) => e.severity !== 'warn' && e.check !== 'check:slot-exists');
      out.push(t(`example ${d} #${i} ${ex.title || ''}`.trim(), !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
    });
  }
  let wdirs = [];
  try { wdirs = fs.readdirSync(path.join(REPO, 'widgets')).sort(); } catch { /* none */ }
  for (const w of wdirs) {
    const bdir = path.join(REPO, 'widgets', w, 'boards');
    if (!fs.existsSync(bdir)) continue;
    for (const f of fs.readdirSync(bdir).filter((f) => f.endsWith('.json')).sort()) {
      const errs = validate(readJSON(path.join(bdir, f)), lib).filter((e) => e.severity !== 'warn');
      out.push(t(`widget board ${w}/${f}`, !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
    }
  }
  const bench = path.join(REPO, 'bench', 'rebuild');
  if (fs.existsSync(bench)) {
    for (const f of fs.readdirSync(bench, { recursive: true }).filter((f) => String(f).endsWith('.json')).sort()) {
      const spec = readJSON(path.join(bench, f));
      if (!spec || (spec.ccr !== 1)) continue;
      const errs = validate(spec, lib).filter((e) => e.severity !== 'warn');
      out.push(t(`bench ${f}`, !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
    }
  }
  // check:alias-unique
  const seen = {};
  const dup = [];
  const note = (a, owner) => { if (seen[a] && seen[a] !== owner) dup.push(`${a}: ${seen[a]} and ${owner}`); seen[a] = owner; };
  for (const c of Object.values(lib.cards)) {
    for (const a of c.aliases || []) note(a, c.type);
    for (const [vid, v] of Object.entries(c.variants || {})) for (const a of v.aliases || []) note(a, `${c.type}.${vid}`);
  }
  for (const w of Object.values(lib.widgets)) for (const a of w.aliases || []) note(a, w.widget);
  out.push(t('alias-unique', !dup.length, dup.join('; ')));
  out.push(t('pointer under 10 KB (repo)', JSON.stringify(pointer(lib)).length < 10240));
  return out;
}

export async function runAll({ only } = {}) {
  const groups = [];
  const add = async (name, fn) => { if (!only || only === name) groups.push([name, await fn()]); };
  await add('expr', exprTests);
  await add('notation', notationTests);
  await add('expand', expandTests);
  let fixLib;
  await add('validate', async () => { const r = await fixtureTests(); fixLib = r.lib; return r.out; });
  await add('router', async () => routerTests(fixLib || (await loadLib(path.join(FIX, 'lib')))));
  await add('library', libraryTests);
  await add('css', cssTests);
  await add('mcp', async () => (await import('./mcp-test.mjs')).run());
  await add('bundle', async () => { // one applet page builds, self-contained, under a 256 KB budget
    const r = await (await import('../bundle/bundle.mjs')).bundle([readJSON(path.join(REPO, 'check/examples/ask-pick.json'))]);
    return [t('bundle builds', r.ok, r.error), t('bundle under 256 KB', r.ok && r.bytes.total < 262144, r.bytes && `${r.bytes.total} bytes`),
      t('bundle has no fetch outside itself', r.ok && !/\bimport\s*\(\s*['"]\.|from\s*['"]\./.test(r.html))];
  });
  return groups;
}

// The test runner behind `ccr test`. Each group returns [{ name, ok, detail }].

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { compile, refs } from '../runtime/expr.js';
import { notate, notationErrors } from '../runtime/text.js';
import { validate } from '../runtime/validate.js';
import { expand, tryExpand } from '../runtime/expand.js';
import { loadLib, pointer, bare } from '../runtime/lib.js';
import { route } from '../router/route.js';
import { answerEntry, matchAnswer } from '../runtime/resolve.js';
import { answerForms } from '../runtime/validate.js';
import { plan, solve } from '../runtime/layout.js';
import { widgetBoards, kitPresets } from '../tools/specs.mjs';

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
    template: { frame: 'stack', flow: 'one', components: [{ $hole: 'm', id: 'm', slot: 'v1' }],
      steps: [{ id: 'note', $if: 'note', line: { $hole: 'note' } }, { id: 'none', $if: '!note', line: { $hole: 'lines.x' } },
        { $each: 'items', id: 's', line: { $item: '.' }, n: { $index: true } }] },
  };
  const inst = { ccr: 1, widget: 'w', band: 'middle', holes: { m: { type: 'a', variant: 'b', slot: 'elsewhere' }, items: ['p', 'q'], lines: { x: 'hi' } } };
  const s = expand(w, inst);
  out.push(t('expand $hole merges, template keys win', s.components[0].slot === 'v1' && s.components[0].type === 'a'));
  out.push(t('expand $if drops, !$if keeps', s.steps[0].id === 'none' && s.steps[0].line === 'hi'));
  out.push(t('expand $each, $item, $index', s.steps.length === 3 && s.steps[2].line === 'q' && s.steps[2].n === 1));
  out.push(t('expand stamps ccr, key, band', s.ccr === 1 && s.key === 'w' && s.band === 'middle'));
  const bad = tryExpand(w, { widget: 'w', holes: { m: { type: 'z', variant: 'b' }, items: [], extra: 1, lines: { y: 1 } } });
  const msgs = bad.errors.map((e) => e.path).sort().join(' ');
  out.push(t('expand hole errors', bad.errors.length >= 4 && bad.errors.every((e) => e.check === 'check:hole'), msgs));
  out.push(t('expand is pure', same(expand(w, inst), s) && inst.holes.m.slot === 'elsewhere'));
  return out;
}

// the pure layout solver: every frame x flow x zone presence, mirror, the anchor column, header <= 104, vis >= 55%
function layoutTests() {
  const G = readJSON(path.join(REPO, 'base/layout.json'));
  const out = [];
  const W = G.board.width, H = G.board.height, P = G.pad, IH = H - 2 * P;
  const inside = (b, x0, x1) => b[0] >= x0 - 0.01 && b[0] + b[2] <= x1 + 0.01 && b[1] >= P - 0.01 && b[1] + b[3] <= H - P + 0.01;
  const overlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const measure = (k) => (k.startsWith('h') ? 40 : k.startsWith('f') ? 84 : k.startsWith('c') ? 60 : k.startsWith('e') ? 48 : G.row);
  const frames = [['stack', {}], ['stack', { mirror: true }], ['stack', { header: 'column' }], ['stack', { header: 'column', mirror: true }],
    ['beside', {}], ['beside', { mirror: true }], ['beside', { header: 'top' }], ['beside', { split: 'major' }]];
  const flows = [['one', {}, 1], ['one', { explain: 'beside' }, 1], ['across', {}, 2], ['across', {}, 3], ['across', {}, 4], ['across', { explain: 'beside' }, 2], ['down', {}, 3]];
  let n = 0; const bad = [];
  for (const [frame, fs] of frames) for (const [flow, ws, k] of flows) for (const zh of [0, 1]) for (const zf of [0, 1]) for (const vin of [0, 1]) {
    if (frame === 'beside' && flow === 'across') continue; // beside holds one or down
    const members = [];
    if (zh) members.push({ key: 'h1', slot: 'header' });
    for (let i = 1; i <= k; i++) { members.push({ key: `v${i}`, slot: `v${i}` }); if (!(flow !== 'down' && ws.explain === 'beside' && i > 1)) members.push({ key: `e${i}`, slot: `e${i}` }); }
    if (flow === 'across' && k === 2 && !ws.explain) members.push({ key: 'rel', slot: 'relation' });
    if (zf) members.push({ key: 'f1', slot: 'footer' });
    const L = plan({ frame, flow, frameSettings: fs, flowSettings: ws }, members, (key) => vin || !/^[ve]|^rel/.test(key));
    const r = solve(L, G, measure);
    n++;
    const tag = `${frame}${JSON.stringify(fs)}/${flow}${JSON.stringify(ws)}x${k} h${zh} f${zf} vis${vin}`;
    const x0 = frame === 'beside' || fs.header === 'column' ? G.side.beside : G.side.stack;
    const keys = Object.keys(r.boxes).filter((q) => vin || !/^[ve]|^rel/.test(q)); // out-of-view items keep a reserved box
    if (keys.some((q) => !inside(r.boxes[q], x0, W - x0))) bad.push(`${tag}: a box leaves the board`);
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) if (overlap(r.boxes[keys[i]], r.boxes[keys[j]]) > 1) bad.push(`${tag}: ${keys[i]} overlaps ${keys[j]}`);
    if (!!r.zones.header !== !!(zh && members.length)) bad.push(`${tag}: header zone ${!!r.zones.header}`);
    if (!!r.zones.footer !== !!zf) bad.push(`${tag}: footer zone ${!!r.zones.footer}`);
    if (r.zones.header && fs.header !== 'column' && frame === 'stack' && r.zones.header[3] > G.headerMax) bad.push(`${tag}: header over ${G.headerMax}`);
    if (vin && frame === 'stack' && fs.header !== 'column' && r.zones.vis[3] < G.visMin * IH) bad.push(`${tag}: vis under ${G.visMin}`);
    if (r.over > 0.5) bad.push(`${tag}: over ${r.over}`);
  }
  out.push(t(`solver: ${n} frame x flow x zone-presence cases stay on the board, apart, and without overflow`, !bad.length, bad.slice(0, 4).join('; ')));
  // mirror flips the stack frame left-right
  const two = [{ key: 'h1', slot: 'header' }, { key: 'v1', slot: 'v1' }, { key: 'e1', slot: 'e1' }];
  const a = solve(plan({ frame: 'beside', flow: 'one' }, two), G, measure), b = solve(plan({ frame: 'beside', flow: 'one', frameSettings: { mirror: true } }, two), G, measure);
  out.push(t('solver: beside puts the imagery left; mirror puts it right', a.boxes.v1[0] < a.boxes.e1[0] && b.boxes.v1[0] > b.boxes.e1[0]));
  const c = solve(plan({ frame: 'stack', flow: 'one', frameSettings: { header: 'column' } }, two), G, measure);
  out.push(t('solver: the anchor column holds the header full height at the side; vis beside it', c.zones.header[3] === IH && c.zones.header[0] === G.side.column && c.boxes.v1[0] >= c.zones.header[0] + G.column));
  const cm = solve(plan({ frame: 'stack', flow: 'one', frameSettings: { header: 'column', mirror: true } }, two), G, measure);
  out.push(t('solver: a mirrored anchor column sits on the right', cm.zones.header[0] + cm.zones.header[2] === W - G.side.column && cm.boxes.v1[0] < cm.zones.header[0]));
  const big = solve(plan({ frame: 'stack', flow: 'one' }, [{ key: 'h1', slot: 'header' }, { key: 'h2', slot: 'header' }, { key: 'v1', slot: 'v1' }]), G, () => 60);
  out.push(t('solver: a header past 104 units is visible to check:zone-share', big.zones.header[3] > G.headerMax));
  const one = solve(plan({ frame: 'stack', flow: 'one' }, [{ key: 'h1', slot: 'header' }, { key: 'v1', slot: 'v1' }, { key: 'f1', slot: 'footer' }]), G, measure);
  out.push(t('solver: header + vis + footer: vis keeps at least 55% and takes the rest', one.zones.vis[3] >= G.visMin * IH && Math.abs(one.zones.vis[3] - (IH - 40 - 84 - 2 * G.gap)) < 0.01));
  const alone = solve(plan({ frame: 'stack', flow: 'one' }, [{ key: 'h1', slot: 'header' }, { key: 'v1', slot: 'v1' }], (k) => k === 'h1'), G, measure);
  out.push(t('solver: a header alone sits centred (zones exist only when in view)', !alone.zones.vis && Math.abs(alone.zones.header[1] - (P + (IH - 40) / 2)) < 0.01));
  const hug = solve(plan({ frame: 'stack', flow: 'one', kind: 'intro' }, [{ key: 'h1', slot: 'header' }, { key: 'v1', slot: 'v1' }]), G, measure, () => 100);
  out.push(t('solver: a words board keeps its block together, centred', Math.abs(hug.boxes.v1[1] - hug.zones.header[1] - 40 - G.gap) < 0.01 && Math.abs(hug.zones.header[1] - (P + (IH - 160) / 2)) < 0.01));
  const fat = solve(plan({ frame: 'stack', flow: 'one' }, [{ key: 'v1', slot: 'v1' }, { key: 'f1', slot: 'footer' }]), G, () => 500);
  out.push(t('solver: content that will not fit reports over (check:fit)', fat.over > 0));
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
  // rulings 22 Dec 2026
  const base = readJSON(path.join(FIX, 'bad', 'footer-echo.json'));
  const withFooter = (cue) => ({ ...base, footer: { cue } });
  const pq = (sp) => validate(sp, lib).filter((e) => e.check === 'check:printed-question');
  out.push(t('L11: a short printed question phrase passes', pq(withFooter('Which part is shaded?')).length === 0));
  out.push(t('L11: a question expression passes', pq(withFooter('4 - 1 = ?')).length === 0));
  out.push(t('L11: a long printed question warns', pq(withFooter('Can you shade three of the four equal parts of this roti?')).some((e) => e.severity === 'warn')));
  out.push(t('L11: printing Max\'s question is an error', pq({ ...withFooter('x'), header: { title: 'Shade three quarters?' }, steps: base.steps.map((st) => st.id === 'shade' ? { ...st, line: 'Shade three quarters?' } : st) }).some((e) => e.severity === 'error')));
  // rulings N2 to N4, 26 Dec 2026
  const only = (id, sp) => validate(sp, lib).filter((e) => e.check === `check:${id}`);
  const say = (line) => ({ ...base, steps: base.steps.map((st) => st.id === 'look' ? { ...st, line } : st) });
  for (const bad of ['5 \u00f7 1/2', 'It is 0.5 of it.', 'Mix them 3:1.', 'So 4 \u2212 1 = 3.']) out.push(t(`N2: notation in a spoken line warns (${bad})`, only('spoken-words', say(bad)).some((e) => e.severity === 'warn')));
  for (const good of ['5 divided by one half', 'Two-thirds of 12 is 8. Yes: 8 parts.']) out.push(t(`N2: a line written as heard passes (${good})`, only('spoken-words', say(good)).length === 0));
  out.push(t('N3: a long dash warns, spoken or printed', only('hyphens-only', say('Look \u2013 four parts.')).length === 1 && only('hyphens-only', { ...base, header: { title: 'Four \u2014 equal' } }).length === 1));
  out.push(t('N3: a hyphen passes', only('hyphens-only', say('Look - four parts.')).length === 0));
  const ask = base.steps.find((st) => st.by === 'learner');
  const twice = (verb, rightDo) => ({ ...base, steps: [{ ...ask, id: 'a', do: undefined, expect: { ...ask.expect, verb }, right: { line: 'Yes.', do: rightDo } }, { ...ask, id: 'b', do: undefined }].map((x) => JSON.parse(JSON.stringify(x))) });
  out.push(t('N4: two choices in a row warn', only('ask-settled', twice('tap')).some((e) => e.severity === 'warn')));
  out.push(t('N4: an answer written in between passes', only('ask-settled', twice('tap', [{ state: 'correct', target: { id: 'roti' } }])).length === 0));
  out.push(t('N4: a sound alone does not settle the board', only('ask-settled', twice('tap', [{ sound: 'right' }])).length === 1));
  out.push(t('N4: an act that stays on the board passes', only('ask-settled', twice('shade')).length === 0));
  const ring = (target) => ({ ...base, footer: { cue: 'Shade.' }, steps: base.steps.map((st) => st.id === 'shade' ? { ...st, do: [{ move: 'ring', target }] } : st) });
  const go = (sp) => validate(sp, lib).filter((e) => e.check === 'check:gold-one');
  out.push(t('S3: the ring may sit on the whole asked component at the ask', go(ring({ id: 'roti' })).length === 0, go(ring({ id: 'roti' })).map((e) => e.message).join('; ')));
  out.push(t('S3: never on one part of the asked component', go(ring({ id: 'roti', part: 'piece', index: 0 })).length > 0));
  return { out, lib };
}

function shuffleKeys(x, flip) {
  if (Array.isArray(x)) return x.map((v) => shuffleKeys(v, flip));
  if (!x || typeof x !== 'object') return x;
  const ks = Object.keys(x).sort();
  if (flip) ks.reverse();
  return Object.fromEntries(ks.map((k) => [k, shuffleKeys(x[k], flip)]));
}

const ROUTER_CASES = [
    [{ model: 'part-whole', numbers: { numerator: 3, denominator: 4 }, grade: 4, moment: 'try' }, 'fraction.bar', 'rule:bar-is-the-default-fraction'],
    [{ model: 'part-whole', whole: 'round', numbers: { denominator: 8 } }, 'fraction.circle', 'rule:circle-for-a-round-whole'],
    [{ model: 'part-whole', whole: 'round', numbers: { denominator: 7 } }, 'fraction.bar', 'rule:circle-friendly-parts'],
    [{ model: 'fraction', numbers: { denominator: 4 }, grade: 3 }, 'fraction.bar', 'rule:one-model-below-grade-5'],
    [{ model: 'part-whole', asks: 'compare', numbers: { denominator: 4 } }, 'fraction-chart.strips', 'rule:strip-stack-to-compare'],
    [{ model: 'part-whole', form: 'story' }, 'tape.bar', 'rule:tape-for-a-story'],
    [{ widget: 'question-and-answer', object: 'fraction.circle', numbers: { denominator: 4 } }, 'fraction.circle', 'rule:widget-first'],
];

function routerTests(lib) {
  const out = [];
  const rules = readJSON(path.join(REPO, 'router', 'rules.json'));
  lib = { ...lib, rules };
  // Every rule expression compiles; ids are unique.
  const all = [...rules.refuse, ...rules.gates, ...rules.defaults, ...rules.presets];
  const ids = all.map((r) => r.id);
  out.push(t('rules ids unique', new Set(ids).size === ids.length));
  let compiles = true;
  for (const r of all) for (const k of ['when', 'test']) if (r[k]) { try { compile(r[k]); } catch { compiles = false; } }
  out.push(t('rules expressions compile', compiles));
  const cases = ROUTER_CASES;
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

// check:state-element: every component variant names a chapter 06 element (base/states.json elements),
// and every state it takes is one its element lists, or a divergence recorded in states.json.
function stateElementTests() {
  const out = [];
  const S = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'base', 'states.json'), 'utf8'));
  const E = S.elements || {}, D = (S.divergences || {}).list || {};
  const takes = (el) => new Set(['default', ...((E[el] || {}).functional || []), ...((E[el] || {}).learning || [])]);
  const seen = new Set();
  for (const d of fs.readdirSync(path.join(REPO_ROOT, 'components')).sort()) {
    const f = path.join(REPO_ROOT, 'components', d, 'card.json');
    if (!fs.existsSync(f)) continue;
    const card = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const [v, def] of Object.entries(card.variants || {})) {
      const id = `${d}.${v}`, el = def.element || card.element || (card.tier === 'domain' ? 'figure' : undefined);
      if (!E[el]) { out.push(t(`state-element ${id}`, false, `names no chapter 06 element (got "${el}")`)); continue; }
      const ok = takes(el);
      for (const e2 of Object.values(def.elementByLook || {})) for (const x of takes(e2)) ok.add(x);
      const extra = (def.states || card.states || []).filter((x) => !ok.has(x));
      const listed = (D[id] || {}).states || [];
      const unlisted = extra.filter((x) => !listed.includes(x));
      const stale = listed.filter((x) => !extra.includes(x));
      if (listed.length) seen.add(id);
      out.push(t(`state-element ${id} (${el})`, !unlisted.length && !stale.length,
        [unlisted.length && `takes ${unlisted.join(', ')}, which ${el} does not list: record it in divergences or drop it`, stale.length && `divergence lists ${stale.join(', ')} it no longer takes`].filter(Boolean).join('; ')));
    }
  }
  for (const id of Object.keys(D)) if (!seen.has(id)) out.push(t(`state-element divergence ${id} is live`, false, 'no such variant takes these states'));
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
  const slot = 'v1';
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(REPO, 'components')).filter((d) => fs.existsSync(path.join(REPO, 'components', d, 'card.json'))).sort(); } catch { /* none */ }
  for (const d of dirs) {
    const raw = fs.readFileSync(path.join(REPO, 'components', d, 'card.json'), 'utf8');
    const c = JSON.parse(raw);
    const miss = ['type', 'tier', 'status', 'purpose', 'notFor', 'params', 'variants'].filter((k) => c[k] === undefined);
    for (const [vid, v] of Object.entries(c.variants || {})) for (const k of ['purpose', 'params', 'parts', 'verbs', 'states']) if (v[k] === undefined && !(k === 'states' && Array.isArray(c.states))) miss.push(`${vid}.${k}`);
    const size = Buffer.byteLength(raw);
    out.push(t(`card-shape ${d}`, !miss.length && size < 5376 && bare(c.type) === d, `${miss.length ? 'missing ' + miss.join(', ') : ''} ${size} bytes`));
    (c.examples || []).forEach((ex, i) => {
      const comp = { id: 'x', slot, type: c.type, ...(ex.variant ? { variant: ex.variant } : {}), ...(ex.preset ? { preset: ex.preset } : {}), values: ex.values || {} };
      const words = ((lib.layout || {}).words || []).includes(bare(c.type));
      const spec = { ccr: 1, key: `${d}-example-${i}`, band: ex.band || 'middle', ...(words ? { kind: 'intro' } : {}), frame: 'stack', flow: 'one', components: [comp], steps: [] };
      const errs = validate(spec, lib).filter((e) => e.severity !== 'warn' && e.check !== 'check:slot-exists');
      out.push(t(`example ${d} #${i} ${ex.title || ''}`.trim(), !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
    });
  }
  let wdirs = [];
  try { wdirs = fs.readdirSync(path.join(REPO, 'widgets')).sort(); } catch { /* none */ }
  for (const w of wdirs) {
    // the widget's own boards and its chapter-kit presets (the one copy of each: tools/specs.mjs)
    for (const f of widgetBoards(w, REPO)) {
      const errs = validate(readJSON(path.join(REPO, f)), lib).filter((e) => e.severity !== 'warn');
      out.push(t(`widget board ${w}: ${f}`, !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
    }
  }
  // check:one-copy: a chapter-kit preset is the only copy of its board; no widget board or bench rebuild repeats its key
  {
    const keys = new Map(kitPresets(REPO).filter((p) => p.key).map((p) => [p.key, p.path]));
    const others = [...wdirs.flatMap((w) => widgetBoards(w, REPO).filter((f) => f.startsWith('widgets/'))),
      ...(fs.existsSync(path.join(REPO, 'bench', 'rebuild')) ? fs.readdirSync(path.join(REPO, 'bench', 'rebuild')).filter((f) => f.endsWith('.json')).map((f) => `bench/rebuild/${f}`) : [])];
    const dup = others.filter((f) => { const k = (readJSON(path.join(REPO, f)) || {}).key; return k && keys.has(k); }).map((f) => `${f} repeats ${keys.get(readJSON(path.join(REPO, f)).key)}`);
    out.push(t('one-copy: kit presets are not copied', !dup.length, dup.join('; ')));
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
  // the creator's guide lists the whole library, grouped (guide/catalogue.json); rebuild with `ccr guide`
  {
    const gcat = JSON.parse(fs.readFileSync(path.join(REPO, 'guide/catalogue.json'), 'utf8'));
    // components live on guide/components.html, widgets on guide/index.html: the guide lists each on one of them
    const page = ['guide/index.html', 'guide/components.html'].map((f) => (fs.existsSync(path.join(REPO, f)) ? fs.readFileSync(path.join(REPO, f), 'utf8') : '')).join('\n');
    const tags = new Set(gcat.strands.flatMap((s) => s.tags));
    const grouped = new Set(gcat.basicGroups.flatMap((g) => g.components));
    const cardsAll = Object.values(lib.cards).filter((c) => !c.kit); // chapter kit pictures have their own checks (kits group)
    const noStrand = cardsAll.filter((c) => c.tier === 'domain' && !c.bridge && !((c.serves || {})['maths-model'] || []).some((x) => tags.has(x))).map((c) => bare(c.type));
    const noGroup = cardsAll.filter((c) => c.tier === 'basic' && !grouped.has(bare(c.type))).map((c) => bare(c.type));
    const ids = [...cardsAll.map((c) => bare(c.type)), ...Object.values(lib.widgets).filter((w) => w.tier !== 'kit').map((w) => bare(w.widget))]; // kits: the guide's Chapter Kits page
    const missing = ids.filter((id) => !page.includes(`<span class="nametag" data-id="${id}">`));
    out.push(t('guide: every maths model has a strand', !noStrand.length, `no strand tag (guide/catalogue.json): ${noStrand.join(', ')}`));
    out.push(t('guide: every basic component has a group', !noGroup.length, `no group (guide/catalogue.json): ${noGroup.join(', ')}`));
    out.push(t('guide: lists every component and widget', !missing.length, `not on guide/index.html or guide/components.html, run node bin/ccr.mjs guide: ${missing.join(', ')}`));
    // the chapter kits page lists every kit widget (guide/kits.html, made from kits/registry.json)
    const kitIds = Object.values(lib.widgets).filter((w) => w.tier === 'kit').map((w) => bare(w.widget));
    let kitsPage = '';
    try { kitsPage = fs.readFileSync(path.join(REPO, 'guide', 'kits.html'), 'utf8'); } catch { /* not built */ }
    const kitMissing = kitIds.filter((id) => !kitsPage.includes(`<span class="nametag" data-id="${id}">`));
    out.push(t('guide: the chapter kits page lists every kit widget', !kitMissing.length, `not on guide/kits.html, run node bin/ccr.mjs guide: ${kitMissing.join(', ')}`));
  }
  return out;
}


// Seat-trial fixes (bench/seat-trial): typed answers, the answer leak, routing without a widget,
// compact schemas, widget error paths, judge-then-explain, the claim card's rest colour.
async function seatTests() {
  const out = [];
  const lib = await loadLib(REPO_ROOT);
  const T = (n) => readJSON(path.join(REPO_ROOT, 'bench', 'seat-trial', `${n}.json`));
  const errs = (spec) => validate(spec, lib).filter((e) => e.severity !== 'warn');
  const has = (spec, check, at) => errs(spec).some((e) => e.check === check && (!at || e.path === at));
  const withAnswer = (spec, i, answer) => { const s = structuredClone(spec); s.steps[i].expect.answer = answer; return s; };

  // 1. typed answers: the T3 shapes that passed check but were judged wrong are refused; the runtime and check read one table
  const t3 = T('T3');
  const groupValue = { whole: true, group: 1, count: 4, indices: [1, 4, 7, 10] }; // what counting.groups pick returns for a whole group
  const entry = answerEntry(lib.base.verbs, 'counting', 'groups', 'pick');
  for (const a of [{ index: [0, 1, 2] }, { any: true }, { index: 1 }, { value: 4 }]) {
    out.push(t(`answer-shape refuses T3 ${JSON.stringify(a)}`, has(withAnswer(t3, 1, a), 'check:answer-shape', '$.steps[1].expect.answer') && !matchAnswer(entry, a, groupValue)));
  }
  for (const a of [{ count: 4 }, { whole: true }, { group: 1 }]) {
    out.push(t(`answer-shape passes T3 ${JSON.stringify(a)} and the runtime judges it right`, !errs(withAnswer(t3, 1, a)).length && matchAnswer(entry, a, groupValue)));
  }
  out.push(t('answer-shape fix names the exact shape', (errs(withAnswer(t3, 1, { index: 1 }))[0] || {}).fix.includes('{ "count": whole number, "group": index of group, "whole": true }')));
  out.push(t('answer-shape reach: count must be the group size', has(withAnswer(t3, 1, { count: 3 }), 'check:answer-shape')));
  out.push(t('answer-shape reach: group index in range', has(withAnswer(t3, 1, { group: 3 }), 'check:answer-shape')));
  const t2 = T('T2');
  out.push(t('answer-shape T2 place {value:"3/4"} ok', !errs(t2).length));
  out.push(t('answer-shape place off the line', has(withAnswer(t2, 1, { value: '5/4' }), 'check:answer-shape')));
  out.push(t('answer-shape place off the ticks', has(withAnswer(t2, 1, { value: '1/3' }), 'check:answer-shape')));
  out.push(t('answer-shape place needs tap: place', (() => { const s = structuredClone(t2); s.components[0].values.tap = 'none'; return has(s, 'check:answer-shape'); })()));
  const nl = answerEntry(lib.base.verbs, 'number-line', 'parts', 'place');
  out.push(t('runtime judges a place by value ("3/4" = "6/8" = 0.75)', matchAnswer(nl, { value: '3/4' }, { index: 3, value: '3/4', at: 0.75 }) && matchAnswer(nl, { value: '6/8' }, { index: 3, value: '3/4' }) && !matchAnswer(nl, { value: '2/4' }, { index: 3, value: '3/4' })));
  out.push(t('bare answers stand for the bare key (pad key 24)', matchAnswer(answerEntry(lib.base.verbs, 'pad', 'keys', 'key'), 24, { value: 24, label: '24' })));
  const src = (f) => fs.readFileSync(path.join(REPO_ROOT, 'runtime', f), 'utf8');
  out.push(t('runtime and check read one table', /answerEntry\(/.test(src('verbs.js')) && /matchAnswer/.test(src('verbs.js')) && /answerEntry\(/.test(src('validate.js')) && /'verbs'/.test(src('index.js'))));
  out.push(t('every verb a card accepts has an answer entry', Object.values(lib.cards).every((c) => Object.values(c.variants || {}).every((v) => (v.verbs || []).every((vb) => lib.verbs[bare(vb)] && lib.verbs[bare(vb)].answer)))));

  // 2. the answer leak (T1's first working line)
  const t1 = T('T1');
  out.push(t('answer-hidden: T1 as built passes', !errs(t1).length));
  const leak = structuredClone(t1); leak.holes.working = ['shaded / all parts', '2 of 5 equal parts = ?'];
  out.push(t('answer-hidden catches "2 of 5 equal parts = ?" at its hole', has(leak, 'check:answer-hidden', '$.holes.working[1]')));
  const lineLeak = structuredClone(t1); lineLeak.holes.lines.look = 'Two fifths of the strip is shaded.';
  out.push(t('answer-hidden catches "two fifths" in a line before the ask', has(lineLeak, 'check:answer-hidden', '$.holes.lines.look')));
  const all = structuredClone(t1); all.holes.lines.ask = 'Is it 2/5, 3/5 or 2/3?';
  out.push(t('answer-hidden: naming every option is no leak', !has(all, 'check:answer-hidden')));
  const hint = structuredClone(t1); hint.holes.hints = ['It is 2 of 5 parts.'];
  out.push(t('answer-hidden: hints and right lines may say it', !has(hint, 'check:answer-hidden')));
  const forms = (a, x) => answerForms(a).some((f) => f.test(x));
  out.push(t('answerForms', forms('2/5', 'two-fifths') && forms('2/5', '2 out of 5') && forms('1/4', 'a quarter') && forms(24, '4 x 6 = 24') && !forms(4, 'There are 14') && !forms('2/5', '12/5')));

  // 3. route with no widget: a learner step with a typed answer; the variant from the numbers
  const n2 = { model: 'number-line', asks: 'place', numbers: ['3/4'], grade: 6 };
  const n3 = { model: 'counting', asks: 'pick', numbers: ['12', '3'], grade: 5 };
  const r2 = route(n2, lib), r3 = route(n3, lib);
  const learner = (r) => r.skeleton && r.skeleton.steps.find((x) => x.by === 'learner');
  out.push(t('route T2 3/4 on 0-1 -> number-line.parts in quarters', r2.choice && r2.choice.variant === 'parts' && same(r2.choice.values, { min: 0, max: 1, denominator: 4 }) && r2.why.includes('rule:read-fraction-on-a-line'), JSON.stringify(r2.choice)));
  out.push(t('route T2 learner step: place, {value:"3/4"}, tap: place', learner(r2) && learner(r2).expect.verb === 'place' && same(learner(r2).expect.answer, { value: '3/4' }) && r2.skeleton.components[0].values.tap === 'place' && 'reply' in learner(r2).ladder && Array.isArray(learner(r2).ladder.hints)));
  out.push(t('route T3 12 into 3 -> counting.groups 3 x 4', r3.choice && r3.choice.variant === 'groups' && same(r3.choice.values, { groups: 3, perGroup: 4, left: 0 }) && r3.why.includes('rule:read-n-into-g'), JSON.stringify(r3.choice)));
  out.push(t('route T3 learner step: pick on group, {count:4}', learner(r3) && learner(r3).expect.verb === 'pick' && same(learner(r3).expect.on, { id: 'counting', part: 'group' }) && same(learner(r3).expect.answer, { count: 4 }) && /count/.test(r3.answer || '')));
  for (const [name, r] of [['T2', r2], ['T3', r3]]) {
    const left = errs(r.skeleton);
    out.push(t(`route ${name} skeleton only lacks its fill paths`, left.every((e) => ['check:claim', 'check:ladder-ends', 'check:expect-present'].includes(e.check)), left.map((e) => `${e.check} ${e.path}`).join('; ')));
    const s = structuredClone(r.skeleton);
    s.claim = 'One sentence.'; s.footer.cue = 'Tap where it goes.'; s.steps[0].line = 'Look.'; const l = learner({ skeleton: s });
    l.line = 'Tap it.'; l.ladder.reply = 'Count again.'; l.ladder.hints = ['Start at the left.']; l.right.line = 'Yes.';
    out.push(t(`route ${name} skeleton, once filled, checks ok`, !errs(s).length, errs(s).map((e) => `${e.check} ${e.path}`).join('; ')));
    out.push(t(`route ${name} deterministic`, JSON.stringify(route(name === 'T2' ? n2 : n3, lib)) === JSON.stringify(route(shuffleKeys(name === 'T2' ? n2 : n3, true), lib))));
  }
  const empty = structuredClone(r2.skeleton); empty.steps[1].ladder.hints = [''];
  out.push(t('an empty hint is refused', has(empty, 'check:ladder-ends', '$.steps[1].ladder.hints[0]')));

  // 4. compact schemas and hole paths
  const tools = await import('../mcp/tools.mjs');
  const size = async (id, o) => JSON.stringify(await tools.schema(id, o), null, 2).length;
  for (const w of Object.keys(lib.widgets)) out.push(t(`schema ${w} under 7 KB`, (await size(w)) < 7168, `${await size(w)} bytes`));
  for (const id of ['fraction.bar', 'number-line.parts', 'counting.groups', 'fraction-chart.rows']) out.push(t(`schema ${id} under 4.25 KB`, (await size(id)) < 4352, `${await size(id)} bytes`));
  out.push(t('schema <type> with a variant argument', JSON.stringify(await tools.schema('fraction', { variant: 'bar' })) === JSON.stringify(await tools.schema('fraction.bar'))));
  out.push(t('schema <type> lists shared params once', (await tools.schema('fraction')).schema.$defs.params.denominator && (await size('fraction')) < 15802));
  const qa = (await tools.schema('question-and-answer')).schema.properties.holes.properties.model;
  out.push(t('schema <widget> refers model holes to schema <type>', !JSON.stringify(qa).includes('"numerator"') && /schema <type>\.<variant>/.test(qa.$comment)));
  const long = structuredClone(t1); long.holes.working = ['shaded parts over all the parts', '= ?'];
  const le = validate(long, lib).find((e) => e.check === 'check:past-tested') || {};
  out.push(t('widget findings map back to $.holes.* and name the field and limit', le.path === '$.holes.working[0]' && /holes\.working\[0\].* 31 characters, at most 24/.test(le.message) && le.board === '$.components[1].values.items[0]', JSON.stringify(le)));
  const f1 = await tools.find({ q: 'number line' }), f2 = await tools.find({ q: 'place a point on a number line' });
  out.push(t('find q: several words, hyphen and space the same', f1.results.some((r) => r.id === 'number-line') && f2.results.some((r) => r.id === 'number-line')));

  // 5. judge first, then show why (T4)
  const t4 = T('T4');
  out.push(t('claim-and-judge: evidence [] with later checks ok (T4)', !errs(t4).length && t4.holes.evidence.length === 0));
  const none = structuredClone(t4); delete none.holes.later;
  out.push(t('claim-and-judge: no evidence at all is refused', has(none, 'check:hole', '$.holes.evidence')));

  // 6. the claim card rests in role:support (orange, V1); gold is only the look-now signal
  const tokens = lib.base.tokens || {};
  const role = Object.values(tokens.roles || tokens.role || {}).find((r) => r && r.id === 'role:support') || (tokens.roles || {}).support;
  const callout = fs.readFileSync(path.join(REPO_ROOT, 'components', 'callout', 'draw.js'), 'utf8');
  const claimLook = JSON.stringify((((lib.base.states || {}).matrix || {}).surface || {}).claim || {}); // its rest border is the hue base (orange)
  out.push(t('claim card rests orange (role:support), not gold', role && role.hue === 'orange' && /data-kind': 'claim', 'data-hue': 'orange'/.test(callout) && !/gold|attention/.test(claimLook) && /"border":\[2,"base"\]/.test(claimLook), JSON.stringify(role)));
  return out;
}


// Seat trial 2 defects (bench/seat-trial-2/README.md): each test would have caught its defect.
async function hardeningTests() {
  const out = [];
  const lib = await loadLib(REPO_ROOT);
  const errs = (spec) => validate(spec, lib).filter((e) => e.severity !== 'warn');
  const warns = (spec) => validate(spec, lib).filter((e) => e.severity === 'warn');
  const S2 = (n) => readJSON(path.join(REPO_ROOT, 'bench', 'seat-trial-2', n));
  const src = (f) => fs.readFileSync(path.join(REPO_ROOT, f), 'utf8');

  // 1. a domain model fits its slot: counting.groups lays groups in rows and shrinks its pitch; the runtime fits the rest
  const { plan } = await import('../components/counting/draw.js');
  const inside = (P, W, H) => [...P.things.map((q) => ({ x: q.x - P.r, y: q.y - P.r, w: 2 * P.r, h: 2 * P.r })), ...P.rings, ...(P.rest ? [P.rest] : [])]
    .every((b) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5) && P.counts.every((c) => c.x >= 0 && c.x <= W && c.y <= H + 0.5);
  const u3 = plan('groups', { groups: 5, perGroup: 3, left: 0 }, 760, 176, 52, false);
  out.push(t('U3: 5 groups of 3 fit a 760 x 176 slot', inside(u3, 760, 176), `pitch ${u3.p}`));
  let bad = [];
  for (const [W, H] of [[760, 176], [760, 232], [240, 316], [408, 420], [760, 420], [320, 420]]) {
    for (let G = 1; G <= 6; G++) for (let k = 1; k <= 8; k++) for (let L = 0; L < G && L <= 5; L++) {
      if (G * k + L > 24) continue;
      const P = plan('groups', { groups: G, perGroup: k, left: L }, W, H, 52, false);
      if (!inside(P, W, H)) bad.push(`${G}x${k}+${L} in ${W}x${H}`);
    }
  }
  out.push(t('counting.groups: every in-bounds collection fits the common slots when nothing taps it', !bad.length, bad.slice(0, 6).join('; ')));
  out.push(t('runtime fits a domain model into its slot at draw time (check/fit-test.mjs draws every domain card)', /fitComp\(rec\)/.test(src('runtime/board.js')) && /tier !== 'domain'/.test(src('runtime/board.js')) && fs.existsSync(path.join(REPO_ROOT, 'check', 'fit-test.mjs'))));
  out.push(t('an svg box is not ink (inside-slot and focus-fills measure the shapes)', /el\.tagName === 'svg' && el\.firstElementChild/.test(src('check/measure.js'))));

  // 2. check --render runs the drawn checks and fails when they fail
  const R = await import('./render.mjs');
  out.push(t('check/render.mjs exports render()', typeof R.render === 'function'));
  out.push(t('tools.check calls render() and never reports a skipped render as ok', /m\.render\(/.test(src('mcp/tools.mjs')) && !/exports no render\(\)/.test(src('mcp/tools.mjs'))));
  const tools = await import('../mcp/tools.mjs');
  const badHit = readJSON(path.join(REPO_ROOT, 'check', 'fixtures', 'render', 'bad-hit.json'));
  const quick = { frames: ['988'], themes: ['light'], wrong: false, motion: false };
  let hasPw = true;
  try { createRequire(import.meta.url)('playwright'); } catch { hasPw = false; }
  const rb = await tools.check(badHit, { render: true, ...quick });
  if (hasPw) {
    out.push(t('check --render fails a board whose drawn checks fail (hit targets)', rb.ok === false && rb.render.errors.some((e) => e.check === 'check:hit-target'), JSON.stringify(rb.render && rb.render.counts)));
    // the surface tap trap: a plain surface takes no tap; the spec check refuses it and the drawn check fails it
    const trap = readJSON(path.join(REPO_ROOT, 'check', 'fixtures', 'render', 'surface-tap-trap.json'));
    const ts = await tools.check(trap);
    out.push(t('a tap on a plain surface is refused (actsWhen)', ts.ok === false && ts.errors.some((e) => e.check === 'check:verb-not-accepted' && /actsWhen|only when/.test(e.message)), JSON.stringify(ts.errors).slice(0, 300)));
    const tr = await R.render(trap, { key: 'surface-tap-trap', ...quick }); // drawn alone: the spec check would stop it first
    out.push(t('the drawn check fails a tap step whose target draws no hit area', tr.errors.some((e) => e.check === 'check:hit-reachable' && /no hit area/.test(e.message)), JSON.stringify(tr.errors).slice(0, 300)));
    const da = validate(readJSON(path.join(REPO_ROOT, 'check', 'examples', 'ask-pick.json')), await loadLib(REPO_ROOT)).filter((e) => e.check === 'check:dead-affordance');
    out.push(t('dead-affordance: an unasked button warns; the asked options and a pad\'s blank do not', da.length === 1 && da[0].severity === 'warn' && /"again"/.test(da[0].message), JSON.stringify(da)));
    const pad = validate(readJSON(path.join(REPO_ROOT, 'check', 'examples', 'pad.json')), await loadLib(REPO_ROOT)).filter((e) => e.check === 'check:dead-affordance');
    out.push(t('dead-affordance: a blank filled by an asked pad is not dead', pad.length === 0, JSON.stringify(pad)));
    // fix 6: holds, expression tap and blanks, per-verb actsWhen
    {
      const L6 = await loadLib(REPO_ROOT);
      const ex = (k) => readJSON(path.join(REPO_ROOT, 'check', 'examples', `${k}.json`));
      const H = ex('surface-holds');
      out.push(t('holds: a group behind a bar and its words checks clean, the holder takes no slot', validate(H, L6).filter((e) => e.severity === 'error').length === 0));
      const bad = (f) => validate(f(JSON.parse(JSON.stringify(H))), L6).filter((e) => e.check === 'check:holds');
      out.push(t('holds: a missing id is refused', bad((s) => { s.components[4].values.holds = ['left', 'nope']; return s; }).length === 1));
      out.push(t('holds: one component on two holders is refused', bad((s) => { s.components[5].values.holds = ['left']; return s; }).length === 1));
      out.push(t('holds: a plain surface cannot hold', bad((s) => { s.components[4].values.kind = 'plain'; return s; }).length === 1));
      out.push(t('holds: one level deep', bad((s) => { s.components[5].values.holds = ['cardA']; return s; }).some((e) => /holds others/.test(e.message))));
      const T = ex('expression-tap-term');
      out.push(t('expression: tappable terms take tap', validate(T, L6).filter((e) => e.severity === 'error').length === 0));
      const T0 = JSON.parse(JSON.stringify(T)); T0.components[0].values.tappable = false;
      out.push(t('expression: tap is refused when not tappable (per-verb actsWhen)', validate(T0, L6).some((e) => e.check === 'check:verb-not-accepted')));
      const B = ex('expression-two-blanks');
      out.push(t('expression: two blanks keyed from one pad check clean, no dead affordance', validate(B, L6).filter((e) => e.severity === 'error' || e.check === 'check:dead-affordance').length === 0));
    }
    const tapOk = { ...trap, components: trap.components.map((c) => c.id === 'strip' ? { ...c, values: { ...c.values, kind: 'tappable' } } : c) };
    out.push(t('a tappable surface takes the tap', (await tools.check(tapOk)).ok === true));
    const ru3 = await tools.check(S2('U3.json'), { render: true, ...quick });
    out.push(t('check --render: U3 passes now that counting fits', ru3.ok === true && ru3.render.counts.errors === 0 && Array.isArray(ru3.render.warnings), JSON.stringify(ru3.render)));
  } else {
    out.push(t('check --render without Playwright is an error, not a pass', rb.ok === false && rb.errors.some((e) => e.check === 'check:render')));
  }
  out.push(t('focus-fills is measured by the drawn checks', /add\('focus-fills'/.test(src('check/measure.js'))));

  // 3. moves with args: the card lists them, the validator checks them, answer-hidden reads the acts
  for (const c of Object.values(lib.cards)) for (const [vid, v] of Object.entries(c.variants || {})) for (const m of v.moves || []) {
    out.push(t(`card lists the args of ${c.type}.${vid} move ${m}`, c.moves && c.moves[m] && typeof c.moves[m].args === 'object'));
  }
  const probe = readJSON(path.join(REPO_ROOT, 'bench', 'seat-trial-2', 'work', 'U2-probe.json'));
  const pe = validate(probe, lib);
  out.push(t('U2 round 1: a hop parked on the answer before the ask is check:answer-hidden', pe.some((e) => e.check === 'check:answer-hidden' && e.path === '$.holes.acts[0].do[0].args.to' && e.severity === 'error')));
  out.push(t('U2 round 1: one leap over two parts warns (give by)', pe.some((e) => e.check === 'check:move-args' && e.severity === 'warn')));
  const hop = (args, model = { min: 0, max: 1, denominator: 8, points: ['5/8'] }) => ({ ccr: 1, key: 'hop', band: 'upper', frame: 'stack', flow: 'one', moment: 'model', claim: 'Hops on a line.',
    components: [{ id: 'line', slot: 'v1', type: 'number-line', variant: 'wide', values: model }], steps: [{ id: 'a', by: 'app', line: 'Hop.', do: [{ move: 'hop', target: { id: 'line' }, args }] }] });
  const moveErr = (args) => errs(hop(args)).filter((e) => e.check === 'check:move-args' || e.check === 'check:notation');
  out.push(t('hop by 1/8 from 5/8 to 3/8 passes', !moveErr({ from: '5/8', to: '3/8', by: '1/8' }).length && !warns(hop({ from: '5/8', to: '3/8', by: '1/8' })).length));
  out.push(t('hop to a point that is not a tick is refused', moveErr({ to: '1/3' }).some((e) => e.path.endsWith('.args.to'))));
  out.push(t('hop off the line is refused', moveErr({ to: '9/8' }).length > 0));
  out.push(t('hop by that does not divide the way is refused', moveErr({ from: '5/8', to: '2/8', by: '2/8' }).length > 0));
  out.push(t('hop with an unknown arg is refused and the fix lists the args', moveErr({ to: '3/8', steps: 2 }).some((e) => /"steps" is not an arg/.test(e.message) && /to \(required\)/.test(e.fix))));
  out.push(t('hop needs to', moveErr({ from: '5/8' }).some((e) => e.path.endsWith('.args.to'))));
  out.push(t('a hop label with a hyphen minus is a notation error', moveErr({ to: '3/8', by: '1/8', label: '-1/8' }).some((e) => e.check === 'check:notation')));
  // interaction hints (base/hints.json): move:point's from/to must be drawn; its forms are act, sweep, reveal
  const hintEx = readJSON(path.join(REPO_ROOT, 'check', 'examples', 'hint-drag.json'));
  out.push(t('hint: a drag hint from a drawn pill passes', !errs(hintEx).length, JSON.stringify(errs(hintEx).slice(0, 2))));
  const hintBad = structuredClone(hintEx); hintBad.steps[0].do[0].args.from = { id: 'nope' };
  out.push(t('hint: from must name a drawn component', errs(hintBad).some((e) => e.check === 'check:id-defined' && e.path.endsWith('.args.from.id'))));
  const hintForm = structuredClone(hintEx); hintForm.steps[0].do[0].args.form = 'press';
  out.push(t('hint: the old press form is gone (act, sweep, reveal)', errs(hintForm).some((e) => e.check === 'check:move-args' && /act, sweep, reveal/.test(e.fix))));
  // the system's gestures (args.gesture), then and with
  for (const k of ['fold', 'slide-open', 'button-open', 'line', 'dot-grid', 'area', 'turn', 'arm', 'shade', 'cut', 'lay', 'stretch']) {
    const ex = readJSON(path.join(REPO_ROOT, 'check', 'examples', `hint-${k}.json`));
    out.push(t(`hint: the ${k} act passes`, !errs(ex).length, JSON.stringify(errs(ex).slice(0, 2))));
  }
  const cutEx = readJSON(path.join(REPO_ROOT, 'check', 'examples', 'hint-cut.json'));
  const gBad = structuredClone(cutEx); gBad.steps[0].do[0].args.gesture = 'spin';
  out.push(t('hint: an unknown gesture is refused', errs(gBad).some((e) => e.check === 'check:move-args' && e.path.endsWith('.args.gesture'))));
  const wBad = structuredClone(cutEx); delete wBad.steps[0].do[0].args.with[0].gesture;
  out.push(t('hint: a follower needs a gesture', errs(wBad).some((e) => e.check === 'check:move-args' && e.path.endsWith('.with[0].gesture'))));
  const tBad = structuredClone(cutEx); tBad.steps[0].do[0].args.then = [{ id: 'nope' }];
  out.push(t('hint: then must name a drawn component', errs(tBad).some((e) => e.check === 'check:id-defined' && e.path.includes('.args.then[0]'))));
  out.push(t('hint: base/hints.json is a base file the library reads', !!(lib.base && lib.base.hints && lib.base.hints.system && lib.base.hints.system.hand.path)));
  out.push(t('hop labels keep the line\'s parts (2 eighths is 2/8)', /\$\{sign\}\$\{n\}\/\$\{d\}/.test(src('components/number-line/draw.js'))));
  const chart = { ccr: 1, key: 'lay', band: 'upper', frame: 'stack', flow: 'one', moment: 'model', claim: 'Lay one row on another.',
    components: [{ id: 'c', slot: 'v1', type: 'fraction-chart', variant: 'rows', values: { rows: [{ parts: 3, shaded: 1 }, { parts: 6, shaded: 2 }] } }],
    steps: [{ id: 'a', by: 'app', line: 'Lay.', do: [{ move: 'lay', target: { id: 'c' }, args: { from: 1, onto: 1 } }] }] };
  out.push(t('fraction-chart lay onto itself is refused', errs(chart).some((e) => e.check === 'check:move-args')));
  const sch = (await tools.schema('number-line.parts')).schema;
  out.push(t('schema <type>.<variant> lists its own moves and their args', sch['x-moves'] && /required/.test(sch['x-moves'].hop.args.to)));
  const marked = structuredClone(readJSON(path.join(REPO_ROOT, 'bench', 'rebuild', 'target-option-states.json')));
  marked.steps[1].do[0].target.index = 1;
  out.push(t('answer-hidden: a state on the answer option before the ask is flagged', errs(marked).some((e) => e.check === 'check:answer-hidden' && e.path === '$.steps[1].do[0].target')));

  // 4. route and check agree: every routed need, its skeleton's typed answer passes check:answer-shape
  const NEEDS = [...ROUTER_CASES.map((c) => c[0]),
    { model: 'number-line', asks: 'place', numbers: ['3/4'], grade: 6 }, { model: 'counting', asks: 'pick', numbers: ['12', '3'], grade: 5 },
    { model: 'equal-groups', idea: 'sharing', numbers: [15, 5], grade: 4, asks: 'count' }, { model: 'counting', numbers: [7], asks: 'pick', moment: 'try' },
    { model: 'counting', numbers: [7], asks: 'count' }, { model: 'part-whole', numbers: ['3/4'], asks: 'shade', grade: 5 },
    { model: 'sequence', numbers: [3, 7, 11, 15], asks: 'fill' }, { model: 'number-line', numbers: ['2/5'], asks: 'pick', grade: 6 },
    { text: 'Grade 4: Fifteen counters dealt into 5 equal groups; learner counts one group.' }, { text: 'Grade 7: A sequence 3, 7, 11, 15, ...; learner fills the next term.' }];
  for (const need of NEEDS) {
    const r = route(need, lib);
    if (!r.skeleton || r.skeleton.widget) continue;
    const st = r.skeleton.steps.find((x) => x.by === 'learner');
    if (!st) continue;
    const sk = structuredClone(r.skeleton);
    const l = sk.steps.find((x) => x.by === 'learner');
    const entry = answerEntry(lib.base.verbs, r.choice.type, r.choice.variant, l.expect.verb);
    if (Object.values(l.expect.answer || {}).some((x) => x === null)) l.expect.answer = entry.example; // filled from the shape
    const shape = errs(sk).filter((e) => e.check === 'check:answer-shape');
    out.push(t(`route ${JSON.stringify(need)} -> ${r.choice.type}.${r.choice.variant} ${l.expect.verb} ${JSON.stringify(l.expect.answer)} passes check:answer-shape`, !shape.length, shape.map((e) => `${e.message} | ${e.fix}`).join('; ')));
  }
  const fixMsg = (errs({ ...route(NEEDS[ROUTER_CASES.length + 2], lib).skeleton, steps: [{ id: 'look', by: 'app', line: 'Look.' }, { id: 'count', by: 'learner', line: 'Count.', expect: { verb: 'count', on: 'counting', answer: { count: 3 } }, ladder: { reply: 'Again.', show: 'auto' }, right: { line: 'Yes.' } }] })
    .find((e) => e.check === 'check:answer-shape') || {}).fix || '';
  out.push(t('a refused count names the value judged right here ({ "count": 15 })', /"count": 15/.test(fixMsg), fixMsg));
  out.push(t('sequence-strip asks hole is usable (the widget sets moment try)', !errs(S2('work/U4-widget.json')).length, errs(S2('work/U4-widget.json')).map((e) => `${e.check} ${e.path}`).join('; ')));
  const noAsk = structuredClone(S2('work/U4-widget.json')); delete noAsk.holes.asks;
  out.push(t('sequence-strip without asks stays a model board', tryExpand(lib.widgets['sequence-strip'], noAsk).spec.moment === 'model' && !errs(noAsk).length));

  // 5. notation inside widget holes: the worked line (a set act) maps back to $.holes.worked[i]
  out.push(t('a hyphen minus in holes.worked is check:notation at $.holes.worked[1]', pe.some((e) => e.check === 'check:notation' && e.path === '$.holes.worked[1]' && /−/.test(e.fix))));
  const carry = structuredClone(readJSON(path.join(REPO_ROOT, 'bench', 'seat-trial-2', 'U2.json'))); carry.holes.found = '5 - 2';
  out.push(t('a hyphen minus in holes.found (carry value) is check:notation', errs(carry).some((e) => e.check === 'check:notation' && e.path === '$.holes.found')));

  // 7. sizes: dot-field stage labels and a bar's label use the numeral step (22 to 24 board units)
  const ty = lib.base.type;
  out.push(t('type.json numeral is 22 to 24 board units', ty.ladder.numeral && ty.ladder.numeral.size >= 22 && ty.ladder.numeral.size <= 24 && ty.numeralText === 'numeral'));
  out.push(t('dot-field stage words and the bar label use ctx.numeralText()', /ctx\.numeralText/.test(src('components/dot-field/draw.js')) && /variant === 'bar' && ctx\.numeralText/.test(src('components/fraction/draw.js')) && /numeralText:/.test(src('runtime/board.js'))));

  // 8. route takes free text: keywords fill what the need leaves out (deterministic, documented)
  const tr = (text) => route({ text }, lib);
  const T1 = tr('Grade 5: A hundred grid shows 0.45 shaded; learner types the fraction in hundredths.');
  out.push(t('text: hundred grid 0.45 -> fraction.grid 45/100', T1.choice && T1.choice.variant === 'grid' && T1.choice.values.numerator === 45 && T1.choice.values.denominator === 100 && T1.fromText.read.grade === 5, JSON.stringify(T1.choice || T1.refused)));
  const T2 = tr('Grade 6: Subtract 5/8 - 2/8 on a number line in eighths with hops; learner picks the answer from options.');
  out.push(t('text: 5/8 - 2/8 on a number line -> number-line in eighths, try', T2.choice && T2.choice.type === 'number-line' && T2.choice.values.denominator === 8 && T2.choice.preset === 'stage' && T2.choice.frame === 'stack', JSON.stringify(T2.choice)));
  out.push(t('layout: an answer on the model takes stage (voice-led), with the rule named', T2.why.includes('rule:layout-stage-when-answer-on-model')));
  const off = route({ model: 'part-whole', visual: 'fraction.bar', asks: 'enter', moment: 'try', numbers: ['3/4'] }, lib);
  out.push(t('layout: an answer off the model takes ask', off.choice && off.choice.preset === 'ask' && off.why.includes('rule:layout-ask-when-answer-off-model'), JSON.stringify(off.choice || off.refused)));
  const T3 = tr('Grade 4: Fifteen counters dealt into 5 equal groups; learner counts one group.');
  const l3 = T3.skeleton && T3.skeleton.steps.find((x) => x.by === 'learner');
  out.push(t('text: fifteen into 5 groups, count one group -> counting.groups pick {count: 3}', T3.choice && T3.choice.variant === 'groups' && l3 && l3.expect.verb === 'pick' && same(l3.expect.answer, { count: 3 })));
  const T4 = tr('Grade 7: A sequence 3, 7, 11, 15, ...; learner fills the next term.');
  const l4 = T4.skeleton && T4.skeleton.steps.find((x) => x.by === 'learner');
  out.push(t('text: 3, 7, 11, 15 fill the next -> sequence.strip, fill {value: 19}', T4.choice && T4.choice.type === 'sequence' && same(T4.choice.values.terms, [3, 7, 11, 15, 19]) && l4 && same(l4.expect.answer, { value: 19 })));
  out.push(t('text route is deterministic', JSON.stringify(tr('Grade 4: Fifteen counters dealt into 5 equal groups; learner counts one group.')) === JSON.stringify(T3)));
  const both = route({ text: 'a number line', model: 'counting', numbers: [7] }, lib);
  out.push(t('text never overrides a structured facet', both.choice && both.choice.type === 'counting'));
  const unk = route({ need: 'x' }, lib);
  out.push(t('an unknown need field lists the fields with their meanings', unk.refused && unk.refused.means && unk.refused.means.text));
  out.push(t('router/README documents text', /need\.text|`text`/.test(src('router/README.md'))));
  return out;
}

// The open slot (compose): its grammar, parts, box and count (static), the router's way on, the seat prompt,
// check:compose-apart's judgement, and the two proof boards drawn with zero errors (with Playwright).
// type (base/type.json; rulings T1, T2; spec/typography.md)
export function rankProblem(a, b, R) {
  // a, b: { size, weight, ink }. Two texts that sit together must read as different levels.
  const [big, small] = a.size >= b.size ? [a, b] : [b, a];
  const ratio = big.size / small.size, dw = big.weight - small.weight, colour = big.ink !== small.ink;
  if (big.size === small.size) {
    const d = Math.abs(a.weight - b.weight);
    return d >= R.sameSize ? null : `same size ${big.size}: weights ${a.weight} and ${b.weight} are ${d} apart; needs ${R.sameSize}`;
  }
  if (ratio >= R.far) return null;
  if (dw >= R.nearHeavier || (dw >= R.nearHeavierWithColour && colour)) return null;
  return `${big.size}/${big.weight} over ${small.size}/${small.weight} (${ratio.toFixed(2)}x apart): the bigger must be heavier by ${R.nearHeavier}, or ${R.nearHeavierWithColour} with a colour step`;
}
async function typeTests() {
  const ty = readJSON(path.join(REPO, 'base', 'type.json')), L = ty.ladder, R = ty.rank, out = [];
  const allowed = new Set(ty.weightsAllowed);
  out.push(t('type: the font ships in base/fonts (T1)', fs.existsSync(path.join(REPO, 'base', ty.font.file)) && fs.statSync(path.join(REPO, 'base', ty.font.file)).size === 37520));
  out.push(t('type: every role is 500, 600, 700 or 800', Object.values(L).every((r) => allowed.has(r.weight)) && Object.values(ty.weights).every((w) => allowed.has(w))));
  const of = (r) => (typeof r === 'string' ? L[r] : r && r.of ? { ...L[r.of], ...r } : r);
  out.push(t('type: components and aliases point at ladder roles', [...Object.values(ty.components), ...Object.values(ty.aliases)].every((r) => of(r) && of(r).size)));
  // the rank rule on every pair of prose roles that may sit on one board (maths roles live in models; action and option are boxed)
  const prose = Object.keys(L).filter((k) => !L[k].maths && k !== 'action');
  const never = new Set((ty.never || []).map(([a, b]) => [a, b].sort().join('+')));
  const bad = [];
  for (let i = 0; i < prose.length; i++) for (let j = i + 1; j < prose.length; j++) {
    const [a, b] = [prose[i], prose[j]];
    if (never.has([a, b].sort().join('+'))) continue;
    const p = rankProblem(L[a], L[b], R);
    if (p) bad.push(`${a}/${b}: ${p}`);
  }
  out.push(t('type: every pair of prose roles reads as two levels (size and weight go together)', !bad.length, bad.join('; ')));
  out.push(t('type: an action (option, button label) is two levels from body at the same size', !rankProblem(L.action, L.body, R)));
  out.push(t('type: the rank rule refuses 32/600 beside 28/800', !!rankProblem({ size: 32, weight: 600, ink: 'ink' }, { size: 28, weight: 800, ink: 'ink' }, R)));
  out.push(t('type: the rank rule refuses a 100 step alone (32/800 over 30/700)', !!rankProblem({ size: 32, weight: 800, ink: 'ink' }, { size: 30, weight: 700, ink: 'ink' }, R)));
  out.push(t('type: options and buttons are at body size (T2)', of(ty.components.option).size === L.body.size && of(ty.components.button).size === L.body.size && of(ty.components.option).weight === 800));
  out.push(t('type: early band sentences are 36/1.2/500', ty.early.sentence.size === 36 && ty.early.sentence.weight === 500));
  // no weight of its own and no font from the network, anywhere in the code
  const files = [...fs.readdirSync(path.join(REPO, 'components')).map((c) => path.join(REPO, 'components', c, 'draw.js')), ...fs.readdirSync(path.join(REPO, 'runtime')).map((f) => path.join(REPO, 'runtime', f))].filter((f) => f.endsWith('.js') && fs.existsSync(f));
  const raw = files.filter((f) => /font-weight:\s*\d/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(REPO, f));
  out.push(t('type: no bare font-weight in components or runtime (tokens only)', !raw.length, raw.join(', ')));
  const cdn = [...files, path.join(REPO, 'bundle/applet-template.html'), path.join(REPO, 'player.html'), path.join(REPO, 'catalogue.html')].filter((f) => fs.existsSync(f) && /fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(REPO, f));
  out.push(t('type: no font from a CDN (check:font-local)', !cdn.length, cdn.join(', ')));
  return out;
}

async function composeTests() {
  const out = [];
  const lib = await loadLib(REPO_ROOT);
  const C = path.join(FIX, 'compose');
  for (const f of fs.readdirSync(path.join(C, 'good')).sort()) {
    const errs = validate(readJSON(path.join(C, 'good', f)), lib).filter((e) => e.severity !== 'warn');
    out.push(t(`compose good ${f}`, errs.length === 0, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
  }
  for (const f of fs.readdirSync(path.join(C, 'bad')).sort()) {
    const want = `check:${f.split('.')[0]}`;
    const errs = validate(readJSON(path.join(C, 'bad', f)), lib);
    const shaped = errs.every((e) => e.check && e.path && e.message && e.fix && e.severity);
    out.push(t(`compose bad ${f} -> ${want}`, errs.some((e) => e.check === want) && shaped, errs.map((e) => e.check).join(', ') || 'no errors'));
  }
  const { namedParts, composeProblems, expandShapes, place } = await import('../runtime/compose.js');
  const clock = readJSON(path.join(C, 'good', 'clock-tap.json')).components[0].values;
  out.push(t('compose counts a part over repeat copies and groups', same(namedParts(clock), { hand: 2, numeral: 12 })));
  const at = []; expandShapes([{ shape: 'repeat', count: 4, ring: [100, 100, 50], of: { shape: 'point', x: 0, y: 0 } }], (e) => at.push(place([0, 0], e.tf).map(Math.round)));
  out.push(t('compose ring copies start at 12 o\'clock and go clockwise', same(at, [[100, 50], [150, 100], [100, 150], [50, 100]]), JSON.stringify(at)));
  const turned = []; expandShapes([{ shape: 'group', x: 10, y: 10, turn: 90, children: [{ shape: 'point', x: 0, y: -5 }] }], (e) => e.sh.shape === 'point' && turned.push(place([0, -5], e.tf).map((n) => Math.round(n))));
  out.push(t('compose group turn is clockwise about its own x, y', same(turned, [[15, 10]]), JSON.stringify(turned)));
  out.push(t('compose refuses a free colour, stroke or size', composeProblems({ parts: [], shapes: [{ shape: 'rect', x: 0, y: 0, w: 10, h: 10, stroke: 3, 'font-size': 9 }] }).filter((e) => e.check === 'check:compose-shape').length === 2));
  out.push(t('compose takes any SVG path and refuses what is not one', composeProblems({ parts: [], shapes: [{ shape: 'path', d: 'M0 0 A5 5 0 0 1 10 10 s 4 4 8 0 t2 2z' }] }).length === 0 && ['url(#a)', 'L0 0', 'M0 0 X5'].every((d) => composeProblems({ parts: [], shapes: [{ shape: 'path', d }] }).some((e) => e.check === 'check:compose-shape'))));
  out.push(t('compose box check follows a turned group', composeProblems({ box: [0, 0, 100, 100], parts: [], shapes: [{ shape: 'group', x: 95, y: 50, turn: 90, children: [{ shape: 'line', x1: 0, y1: 0, x2: 0, y2: -20 }] }] }).some((e) => e.check === 'check:compose-box')));
  const card = readJSON(path.join(REPO_ROOT, 'components', 'compose', 'card.json'));
  out.push(t('compose card is the open tier and serves no facet (router never picks it unasked)', card.tier === 'open' && Object.values(card.serves).every((x) => !x.length)));
  // the router's way on: a refusal names compose
  const none = route({ visual: 'balance-scale' }, lib);
  out.push(t('router: no model fits -> the refusal points to compose', none.refused && none.refused.compose && none.refused.compose.type === 'compose' && none.refused.compose.variant === 'model', JSON.stringify(none.refused)));
  const asked = route({ visual: 'compose' }, lib);
  out.push(t('router: asked by name, compose routes', asked.choice && asked.choice.type === 'compose'));
  // the seat prompt says when to compose and that composed boards need a look review
  const { handle } = await import('../mcp/server.mjs');
  const pr = await handle({ jsonrpc: '2.0', id: 1, method: 'prompts/get', params: { name: 'build-board', arguments: {} } });
  const txt = JSON.stringify(pr);
  out.push(t('the guide: the prompt sends to start; compose when nothing in the menu shows it; look at the pictures in both themes', /Call start/.test(txt) && /when nothing in the menu shows what the storyboard asks for/.test(await (await import('../mcp/tools.mjs')).start({ root: REPO })) && /both themes/.test(await (await import('../mcp/tools.mjs')).start({ root: REPO }))));
  // check:compose-apart's judgement
  const { apartProblem } = await import('./measure.js');
  const W = [255, 255, 255, 1], faint = [240, 240, 245, 1], ink = [40, 30, 90, 1], mid = [150, 150, 200, 1];
  out.push(t('compose-apart: a faint part on its backdrop fails', !!apartProblem({ fill: faint, edge: faint, bg: W, many: false })));
  out.push(t('compose-apart: copies sharing a fill need an edge of 3:1 on it', !!apartProblem({ fill: ink, edge: [70, 60, 120, 1], bg: W, many: true }) && !apartProblem({ fill: ink, edge: [70, 60, 120, 1], bg: W, many: false })));
  out.push(t('compose-apart: a hued edge on a light face passes', !apartProblem({ fill: W, edge: ink, bg: faint, many: true }) && !apartProblem({ fill: null, edge: mid, bg: [20, 20, 30, 1], many: true })));
  // A: timelines; B: the raw hatch behind a signed review
  const { motionProblems, rawProblems, scopeCss, rawSvgProblems } = await import('../runtime/compose.js');
  const tipV = readJSON(path.join(C, 'good', 'balance-tip.json')).components[0].values;
  out.push(t('compose timelines: the tip board has none to fix', motionProblems(tipV, { hues: lib.hues }).length === 0));
  out.push(t('compose timelines: timing is a pace, never ms', motionProblems({ ...tipV, timelines: { a: [{ part: 'beam', do: 'turn', to: 5, ms: 300 }] } }).some((e) => /not a beat field/.test(e.message))));
  const noRev = rawProblems({ svg: '<rect width="1" height="1"/>' });
  const rev = rawProblems({ svg: '<rect width="1" height="1"/>', review: { by: 'A Reviewer', on: '2026-12-21' } });
  out.push(t('compose raw is allowed, and always asks for a look in both themes', noRev.length === 1 && noRev[0].check === 'check:compose-review' && noRev[0].severity === 'warn' && rev.length === 1 && rev[0].severity === 'warn'));
  out.push(t('compose raw refuses scripts, handlers, foreign content and outside links', rawSvgProblems('<script/><foreignObject/><rect onload="x"/><use href="http://a/b"/><image href="#ok"/>').length === 5, JSON.stringify(rawSvgProblems('<script/><foreignObject/><rect onload="x"/><use href="http://a/b"/><image href="#ok"/>'))));
  out.push(t('compose raw css is scoped to its layer', scopeCss('.a,.b{x:1}@keyframes k{to{y:2}}', '[s]') === '[s] .a,[s] .b{x:1}@keyframes k{to{y:2}}'));
  // type (T2): compose words take ladder roles from base/type.json, like every component
  const ty = readJSON(path.join(REPO_ROOT, 'base', 'type.json'));
  out.push(t('compose text roles are ladder roles in base/type.json', ty.components.composeLabel === 'label' && ty.components.composeNumeral === 'numeral' && ty.components.composeFigure === 'figure'));
  const cmpSrc = fs.readFileSync(path.join(REPO_ROOT, 'components', 'compose', 'draw.js'), 'utf8');
  out.push(t('compose text takes size, weight and ink from its role tokens', /ctx\.typeSize\(/.test(cmpSrc) && ['label', 'numeral', 'figure'].every((r) => cmpSrc.includes(`--ccr-weight-c-compose-${r}`) && cmpSrc.includes(`--ccr-ink-c-compose-${r}`))));
  out.push(t('type-role measures composed SVG text', /\.ccr-cmp-t'\)/.test(fs.readFileSync(path.join(REPO_ROOT, 'check', 'measure.js'), 'utf8'))));
  const acc = fs.readFileSync(path.join(REPO_ROOT, 'spec', 'acceptance.md'), 'utf8');
  out.push(t('acceptance lists the compose ids', ['compose-shape', 'compose-parts', 'compose-box', 'compose-count', 'compose-apart', 'compose-motion', 'compose-raw', 'compose-review'].every((id) => acc.includes(`check:${id} |`))));
  // drawn: both proof boards, both themes, zero drawn errors
  let hasPw = true;
  try { createRequire(import.meta.url)('playwright'); } catch { hasPw = false; }
  if (hasPw) {
    const tools = await import('../mcp/tools.mjs');
    for (const k of ['compose-balance', 'compose-area', 'compose-balance-tip']) {
      const r = await tools.check(readJSON(path.join(REPO_ROOT, 'check', 'examples', `${k}.json`)), { render: true, frames: ['988'], themes: ['light', 'dark'], wrong: true, motion: k.endsWith('tip') });
      out.push(t(`compose ${k} draws with zero drawn errors in both themes (reduced motion lands the same)`, r.ok === true && r.render.counts.errors === 0, JSON.stringify(r.render && r.render.counts) + JSON.stringify((r.errors || []).slice(0, 2))));
    }
  }
  return out;
}

// Design guidance (ruling D1): base/design.json and base/rules.json name only real ids, checks and rules.
// the author's two reads: complete, light, and true to the runtime
async function authorTests() {
  const out = [];
  const T = await import('../mcp/tools.mjs');
  const L = await T.lib(REPO), A = L.design.author, D = L.design.design.decisions;
  const guide = await T.start({ root: REPO });
  const { handle } = await import('../mcp/server.mjs');
  const viaServer = await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'start', arguments: {} } });
  out.push(t('start: the server sends it as plain text, not as a JSON string', viaServer.result.content[0].text === guide));
  out.push(t('start: the whole guide is under 26 KB', Buffer.byteLength(guide) < 26 * 1024, `${Buffer.byteLength(guide)}`));
  const ids = new Set(D.map((d) => d.id.slice(7))), named = new Set(A.rules.flatMap((r) => r.from || []));
  const missing = [...ids].filter((x) => !x.startsWith('tutor.') && !named.has(x)), extra = [...named].filter((x) => !ids.has(x));
  out.push(t('start: every design decision a board can obey is behind some rule', !missing.length, missing.join(', ')));
  out.push(t('start: every rule names real decisions', !extra.length, extra.join(', ')));
  const long = A.rules.filter((r) => r.say && r.say.length > 260).map((r) => r.say.slice(0, 40));
  out.push(t('start: a rule is one short instruction', !long.length, long.join('; ')));
  const comps = Object.values(L.cards).filter((c) => !c.kit && c.status !== 'lab');
  const off = comps.flatMap((c) => Object.keys(c.variants || {}).filter((v) => !new RegExp(`^- ${bare(c.type)}: .*\\b${v} \\(`, 'm').test(guide)).map((v) => `${c.type}.${v}`));
  out.push(t('start: the menu names every component variant', !off.length, off.join(', ')));
  out.push(t('start: the menu names every widget', Object.values(L.widgets).filter((w) => w.tier !== 'kit').every((w) => guide.includes(`- ${bare(w.widget)}: `))));
  const unknownMove = A.moves.filter((m) => !L.base.moves.moves.some((x) => bare(x.id) === m));
  out.push(t('start: every move it lists exists', !unknownMove.length, unknownMove.join(', ')));
  // open: every variant and widget opens, small, and its example is a real one
  const big = [], bad = [];
  for (const c of comps) for (const v of Object.keys(c.variants || {})) {
    const id = `${bare(c.type)}.${v}`, x = await T.open([id], { root: REPO });
    if (!x.startsWith(`## ${id}\n`)) bad.push(`${id} does not open`);
    if (Buffer.byteLength(x) > 5000 && c.tier !== 'open') big.push(`${id} ${Buffer.byteLength(x)}`);
    const m = /^example: (.*)$/m.exec(x);
    if (m) {
      const e = JSON.parse(m[1]);
      const errs = validate({ ccr: 1, key: 'x', band: 'upper', components: [{ id: 'x', slot: 'v1', ...e }], steps: [] }, L).filter((q) => q.severity !== 'warn' && /\.values/.test(q.path));
      if (errs.length) bad.push(`${id}: ${errs[0].message}`);
    }
  }
  out.push(t('open: every variant opens under 5 KB', !big.length, big.join(', ')));
  out.push(t('open: every example it gives has valid values', !bad.length, bad.slice(0, 5).join('; ')));
  const noEx = [];
  for (const w of Object.values(L.widgets).filter((x) => x.tier !== 'kit')) {
    const m = /^example: (.*)$/m.exec(await T.open([bare(w.widget)], { root: REPO }));
    if (!m) noEx.push(bare(w.widget)); else if (validate(JSON.parse(m[1]), L).some((e) => e.severity !== 'warn')) noEx.push(`${bare(w.widget)} fails`);
  }
  out.push(t('open: every widget comes with an example that passes', !noEx.length, noEx.join(', ')));
  out.push(t('open: an unknown id names what is near it', /No "fraction\.strip"\. Near it: .*fraction\.bar/.test(await T.open(['fraction.strip'], { root: REPO }))));
  return out;
}

// the ladder with a reply per wrong answer, and what a reply may do
const bareId = (c) => `${String(c.type || c.widget).replace(/^.*:/, '')}.${c.variant || ''}`;
async function ladderTests() {
  const out = [];
  const { createLadder } = await import('../runtime/ladder.js');
  const step = { expect: { answer: { index: 0 } }, ladder: { reply: 'any', replies: [{ answer: { index: 1 }, line: 'one', do: [{ sound: 'tick' }] }, { answer: { index: 3 }, line: 'three' }], hints: ['h1'], show: 'auto' } };
  const L1 = createLadder(step);
  const a = L1.judge({ index: 1 }), b = L1.judge({ index: 2 }), c = L1.judge({ index: 3 }), d = L1.judge({ index: 4 });
  out.push(t('ladder: a named wrong answer gets its own reply and acts', a.rung === 'reply' && a.text === 'one' && a.do.length === 1, JSON.stringify(a)));
  out.push(t('ladder: another wrong answer takes the rung of its try', b.rung === 'hint' && b.text === 'h1', JSON.stringify(b)));
  out.push(t('ladder: a named one speaks at any try before show-it', c.text === 'three', JSON.stringify(c)));
  out.push(t('ladder: the fourth wrong try shows the answer', d.rung === 'show' && L1.done));
  const lib = await loadLib(REPO), spec = readJSON(path.join(REPO, 'check/examples/replies-and-waiting.json'));
  const ask = (f) => { const s = JSON.parse(JSON.stringify(spec)); f(s.steps[1]); return validate(s, lib).filter((e) => e.severity !== 'warn').map((e) => e.check); };
  out.push(t('replies: the example passes', !ask(() => {}).length, ask(() => {}).join(', ')));
  const whole = (s) => { delete s.ladder.reply; const n = spec.components.find((c) => c.id === s.expect.on.id).values.options.length; s.ladder.replies = [...Array(n).keys()].filter((i) => i !== s.expect.answer.index).map((index) => ({ answer: { index }, line: `Look at line ${index + 1} again.` })); };
  out.push(t('replies: no general reply is needed when every wrong option has its own', !ask(whole).length, ask(whole).join(', ')));
  for (const [name, f, want] of [
    ['no general reply while a wrong option has no words of its own', (s) => { delete s.ladder.reply; s.ladder.replies = s.ladder.replies.slice(0, 1); }, 'check:ladder-ends'],
    ['a reply for the right answer is refused', (s) => { s.ladder.replies[0].answer = { index: 0 }; }, 'check:spec-shape'],
    ['a reply for an option that is not there is refused', (s) => { s.ladder.replies[0].answer = { index: 7 }; }, 'check:answer-shape'],
    ['a reply that changes the board is refused', (s) => { s.ladder.replies[0].do = [{ move: 'exit', target: { id: 'work' } }]; }, 'check:reply-points'],
    ['a reply that gives a verdict is refused', (s) => { s.ladder.replies[0].do = [{ state: 'correct', target: { id: 'answers', part: 'choice', index: 0 } }]; }, 'check:reply-points'],
    ['two replies for one answer are refused', (s) => { s.ladder.replies[1].answer = { index: 1 }; }, 'check:spec-shape'],
    ['wait takes no unknown field', (s) => { s.wait.idle = 3; }, 'check:spec-shape'],
    ['a pace under 8 seconds is refused', (s) => { s.wait.every = 2; }, 'check:spec-shape'],
    ['an empty wait is refused', (s) => { s.wait = {}; }, 'check:spec-shape'],
  ]) out.push(t(`replies: ${name}`, ask(f).includes(want), ask(f).join(', ')));
  const { stacks } = await import('../runtime/text.js');
  for (const [s, want] of [['1/4 × 1/3', 3], ['(1 × 1)/(4 × 3) = 1/12', 3], ['?/12', 1], ['(2 × 6)/3', 1], ['1.5/2', 1], ['and/or 3', 1]]) out.push(t(`stacks ${s}`, stacks(s).length === want, JSON.stringify(stacks(s))));
  out.push(t('stacks: the brackets are not drawn', JSON.stringify(stacks('(1 × 1)/(4 × 3)')) === '[{"top":"1 × 1","bottom":"4 × 3"}]'));
  return out;
}

async function designTests() {
  const out = [];
  const design = readJSON(path.join(REPO, 'base', 'design.json'));
  const rules = readJSON(path.join(REPO, 'base', 'rules.json'));
  const layout = readJSON(path.join(REPO, 'base', 'layout.json'));
  const cards = {};
  for (const d of fs.readdirSync(path.join(REPO, 'components'))) {
    const f = path.join(REPO, 'components', d, 'card.json');
    if (fs.existsSync(f)) { const c = readJSON(f); cards[c.type || d] = c; }
  }
  const src = [fs.readFileSync(path.join(REPO, 'spec', 'acceptance.md'), 'utf8')];
  for (const dir of ['check', 'runtime']) for (const f of fs.readdirSync(path.join(REPO, dir))) if (/\.(m?js)$/.test(f)) src.push(fs.readFileSync(path.join(REPO, dir, f), 'utf8'));
  const known = new Set(src.join('\n').match(/check:[a-z0-9-]+/g));
  const resolves = (id) => {
    const [kind, rest] = id.includes(':') ? id.split(/:(.*)/) : ['type', id];
    if (kind === 'preset') return !!layout.presets[rest];
    if (kind === 'frame') return !!layout.frames[rest];
    if (kind === 'flow') return !!layout.flows[rest];
    const [type, variant] = rest.split('.');
    const card = cards[type.split(/[.:]/)[0]];
    if (!card) return false;
    if (!variant) return true;
    const v = variant.split(':')[0];
    return !!(card.variants || {})[v] || v === 'kind';
  };
  const stages = new Set(design.stages.map((s) => s.id));
  const ids = design.decisions.map((d) => d.id);
  out.push(t('design: decision ids are unique', new Set(ids).size === ids.length));
  out.push(t('design: every decision sits in a defined stage', design.decisions.every((d) => stages.has(d.stage))));
  out.push(t('design: every decision has ask, rule, why and a source (a CC chapter or a relay rule)', design.decisions.every((d) => d.ask && d.rule && d.why && /^(CC 2\.5\.0 |Relay [a-z]+-[a-z]+-\d\d$)/.test(d.source))));
  const relay = new Set(design.decisions.map((d) => (/^Relay (.+)$/.exec(d.source) || [])[1]).filter(Boolean));
  out.push(t('design: the 25 relay rules of ruling N1 and the 5 learning rules of N6 are all here', relay.size === 30, `${relay.size}`));
  out.push(t('design: the MCP server lists every stage', [...stages].every((s) => fs.readFileSync(path.join(REPO, 'mcp', 'server.mjs'), 'utf8').split(`'${s}'`).length > 2)));
  const badIds = design.decisions.flatMap((d) => d.ids.filter((i) => !resolves(i)).map((i) => `${d.id}: ${i}`));
  out.push(t('design: every ccr id it points to exists', badIds.length === 0, badIds.join('; ')));
  const ruleIds = new Set(rules.rules.map((r) => r.id));
  const named = (s) => [...(s.match(/check:[a-z0-9-]+/g) || [])].filter((c) => !known.has(c));
  const badChecks = design.decisions.flatMap((d) => named(d.check).map((c) => `${d.id}: ${c}`))
    .concat(rules.rules.flatMap((r) => r.checks.filter((c) => !known.has(c)).map((c) => `${r.id}: ${c}`)));
  out.push(t('design and rules: every check named is a real check', badChecks.length === 0, badChecks.join('; ')));
  const badRules = design.decisions.flatMap((d) => [...d.check.matchAll(/rules? (\d+)/g)].map((m) => `rule:${m[1]}`).filter((r) => !ruleIds.has(r)).map((r) => `${d.id}: ${r}`));
  out.push(t('design: every rule number it cites exists', badRules.length === 0, badRules.join('; ')));
  out.push(t('rules: 38 rules, each with a status', rules.rules.length === 38 && rules.rules.every((r) => /^(construction|checked|partly|by-eye|pending:[a-z-]+)$/.test(r.status))));
  out.push(t('rules: a checked rule names its checks', rules.rules.filter((r) => r.status === 'checked').every((r) => r.checks.length > 0)));
  const use = readJSON(path.join(REPO, 'base', 'use.json'));
  const pats = readJSON(path.join(REPO, 'base', 'patterns.json'));
  const allVariants = Object.values(cards).flatMap((c) => Object.keys(c.variants || {}).map((v) => `${bare(c.type)}.${v}`));
  const missingUse = allVariants.filter((v) => !(use.variants[v] && use.variants[v].useWhen));
  out.push(t('use: every variant has a useWhen', missingUse.length === 0, missingUse.join(', ')));
  const extraUse = Object.keys(use.variants).filter((v) => !allVariants.includes(v));
  out.push(t('use: no useWhen for a variant that does not exist', extraUse.length === 0, extraUse.join(', ')));
  const badLook = Object.entries(use.variants).flatMap(([k, u]) => (u.lookAlikes || []).filter((i) => !resolves(i)).map((i) => `${k}: ${i}`));
  out.push(t('use: every look-alike exists', badLook.length === 0, badLook.join('; ')));
  out.push(t('use: every preset has useWhen and readingOrder', Object.keys(layout.presets).every((k) => use.presets[k] && use.presets[k].useWhen && use.presets[k].readingOrder)));
  const badPat = pats.patterns.filter((p) => !layout.presets[p.preset] || !/^(alias|settings|nearest)$/.test(p.fit) || (p.fit !== 'alias' && !p.note)).map((p) => p.id);
  out.push(t('patterns: 96 CC patterns, each with a real preset and a note when not an alias', pats.patterns.length === 96 && badPat.length === 0, badPat.join(', ')));
  const tok = readJSON(path.join(REPO, 'base', 'tokens.json'));
  out.push(t('V13: context is neutral ink (no context hue)', !(tok.infoHues || {}).context));
  // colour checks (CC chapter 5; ruling G1)
  const RL = await loadLib(REPO);
  const LP = path.join(REPO, 'check', 'fixtures', 'ledger-phase');
  const led = readJSON(path.join(LP, 'ledger.json'));
  const roti = readJSON(path.join(LP, 'roti-eaten.json'));
  const withC = (patch, ledger = led) => validate({ ...roti, components: [{ ...roti.components[0], ...patch }] }, RL, { ledger });
  const has = (errs, check, sev) => errs.some((e) => e.check === check && (!sev || e.severity === sev));
  out.push(t('ledger: a group in its ledger hue passes', withC({}).length === 0, JSON.stringify(withC({}))));
  out.push(t('ledger: a group in another hue fails', has(withC({ hue: 'pink' }), 'check:ledger', 'error')));
  out.push(t('ledger: a group missing from the ledger fails', has(withC({ group: 'whole' }), 'check:ledger', 'error')));
  out.push(t('ledger: a group\'s hue used without naming the group warns', has(withC({ group: undefined, hue: 'teal' }), 'check:ledger', 'warn')));
  out.push(t('ledger: two groups sharing a hue fail', has(withC({}, { groups: { ...led.groups, more: { hue: 'orange', means: 'x' } } }), 'check:ledger', 'error')));
  out.push(t('ledger: gold as a group hue fails', has(withC({}, { groups: { eaten: { hue: 'gold', means: 'x' } } }), 'check:ledger', 'error')));
  out.push(t('hue: an unknown top-level hue is refused', has(withC({ hue: 'green' }, null), 'check:id-defined')));
  out.push(t('hue: a role name is a hue', !has(withC({ hue: 'concept', group: undefined }, null), 'check:id-defined')));
  out.push(t('gold: gold nested in values fails', has(withC({ values: { ...roti.components[0].values, parts: [{ hue: 'gold' }] } }, null), 'check:hue-reserved')));
  const two = (h1, h2) => validate({ ...roti, components: [{ ...roti.components[0], hue: h1, group: undefined }, { ...roti.components[0], id: 'b', slot: 'v2', hue: h2, group: undefined, focus: false }], flow: 'row' }, RL).filter((e) => e.check === 'check:hue-budget');
  out.push(t('family: violet with grape warns', two('violet', 'grape').length > 0));
  out.push(t('family: orange with teal passes', two('orange', 'teal').length === 0, JSON.stringify(two('orange', 'teal'))));
  const T = await import('../mcp/tools.mjs');
  const lf = T.ledgerFor(path.join(LP, 'roti-eaten.json'));
  out.push(t('ledgerFor finds the phase ledger beside a spec', lf && lf.ledger.groups.eaten.hue === 'orange'));
  const el = (await T.design('elements', { root: REPO, all: true })).variants;
  out.push(t('design elements: tap pill tappable, text pill read-only, surface by look, a model by its parts', el['pill.tap'].affordance === 'tappable' && el['pill.text'].affordance === 'read-only' && /^by-look/.test(el['surface.block'].affordance) && /^model-verb/.test(el['fraction.bar'].affordance) && !!el['option.set'].useWhen));
  out.push(...await shortlistTests(T, RL), ...await offerTests(T, RL));
  const badNotFor = Object.values(cards).flatMap((c) => (c.notFor || []).flatMap((n) => [...n.matchAll(/\(use ([a-z][a-z-]*(?:\.[a-z-]+)?)\)/g)].map((m) => m[1]).filter((x) => !resolves(x)).map((x) => `${bare(c.type)}: use ${x}`)));
  out.push(t('cards: every "use x" in notFor names a real component', badNotFor.length === 0, badNotFor.join('; ')));
  return out;
}

// The offer: when nothing fits exactly, the route tool names the nearest components, each with a need that works.
async function offerTests(T, L) {
  const out = [];
  const R = (need) => T.route(need, { root: REPO });
  const ids = (r) => (r.offer ? r.offer.nearest.map((x) => x.id) : []);
  const fd = await R({ idea: 'fraction-division' });
  out.push(t('offer: fraction-division names a division and a fraction, and is not a choice', !fd.choice && !fd.refused && ids(fd).includes('working.division') && ids(fd).some((x) => /^fraction/.test(x)) && !!fd.offer.compose && fd.offer.ask === 'ask:component-for-fraction-division', JSON.stringify(ids(fd))));
  out.push(t('offer: words nothing in the library uses are named', ((await R({ idea: 'percentage-discount' })).offer || {}).unknownWords.join() === 'discount'));
  const seven = await R({ model: 'part-whole', visual: 'fraction.circle', numbers: ['3/7'], grade: 4 });
  out.push(t('offer: a circle in sevenths offers the bar, never the circle, and says why', ids(seven).includes('fraction.bar') && !ids(seven).includes('fraction.circle') && seven.offer.struck.some((s) => s.rule === 'rule:circle-friendly-parts'), JSON.stringify(ids(seven))));
  const g3 = await R({ model: 'part-whole', visual: 'number-line', grade: 3 });
  out.push(t('offer: no number line for a fraction below grade 5', !!g3.offer && !ids(g3).some((x) => /^number-line\./.test(x)), JSON.stringify(ids(g3))));
  const act = await R({ idea: 'fraction-division', asks: 'shade' });
  out.push(t('offer: an act the component does not take is said and left out of its need', act.offer.nearest.every((x) => ('act' in x) !== ('asks' in x.need))));
  for (const need of [{ foo: 1 }, {}, { model: 'nothing-here' }, { text: 'hello there' }, { model: 'shape-cuts', given: 'picture' }, { widget: 'question-and-answer', object: 'venn.overlap' }]) {
    const r = await R(need);
    out.push(t(`offer: still a refusal for ${JSON.stringify(need)}`, !!r.refused && !r.offer, JSON.stringify(r).slice(0, 160)));
  }
  // written working: the numbers sit inside its lines, so they never strike it when it is named
  const L1 = '$.components[0].values.lines';
  for (const need of [{ visual: 'working.lines', numbers: ['1/3', 2], grade: 7 }, { visual: 'working.lines', grade: 7 },
    { text: 'divide a fraction by a whole number, keep change flip, one step on each row', numbers: ['1/3', 2], grade: 7, moment: 'model' },
    { text: 'pick the second step of a fraction division from three options', numbers: ['1/4', 3], grade: 7, moment: 'check' }]) {
    const r = await R(need);
    out.push(t(`route: lines of working, its lines left to write, for ${JSON.stringify(need)}`, !!r.choice && r.choice.type === 'working' && r.choice.variant === 'lines' && r.fill[0] === L1 && r.skeleton.components[0].values.lines.length === 0, JSON.stringify(r).slice(0, 200)));
  }
  const empty = (await R({ visual: 'working.lines', numbers: ['1/3', 2] })).skeleton;
  out.push(t('route: unwritten lines are refused by check, never drawn as the sample', validate(empty, L).some((e) => e.path === L1 && e.severity === 'error')));
  const pic = await R({ text: 'shade a fraction of a bar', numbers: ['3/4'], grade: 4 });
  out.push(t('route: a fraction to picture is still a picture', JSON.stringify(pic.choice || {}).includes('fraction') , JSON.stringify(pic.choice)));
  out.push(t('offer: an idea written as a phrase leads with what the phrase names', ids(await R({ idea: 'keep change flip', numbers: ['1/3', 2] }))[0] === 'working.lines' && ids(await R({ idea: 'reciprocal' }))[0] === 'working.lines'));
  const col = await R({ visual: 'working.column', numbers: ['347', '185'] });
  out.push(t('offer: a named variant struck only for its numbers is offered back, with others', ids(col)[0] === 'working.column' && !!col.offer.nearest[0].numbers && ids(col).length > 1, JSON.stringify(ids(col))));
  // ideas no card names, in the words of real boards: an offer's needs always route to the component it names
  let boards = 0, there = 0;
  const bad = [];
  for (const f of fs.readdirSync(path.join(REPO, 'check', 'examples')).filter((x) => x.endsWith('.json'))) {
    const s = readJSON(path.join(REPO, 'check', 'examples', f));
    const main = (s.components || []).find((c) => (L.cards[bare(c.type)] || {}).tier === 'domain' && c.type !== 'classic');
    if (!main || !s.claim || s.claim === 'A layout check.') continue;
    const r = await R({ idea: s.claim.toLowerCase().replace(/[^a-z]+/g, '-'), band: s.band });
    boards++;
    if (ids(r).includes(`${bare(main.type)}.${bare(main.variant || Object.keys(L.cards[bare(main.type)].variants)[0])}`)) there++;
    for (const x of (r.offer || { nearest: [] }).nearest) { const q = await R(x.need); if (!q.choice || `${q.choice.type}.${q.choice.variant}` !== x.id) bad.push(`${f}: ${x.id}`); }
  }
  out.push(t('offer: every need it gives chooses the component it names', !bad.length, bad.join('; ')));
  out.push(t('offer: the model a board uses is among the four for at least 7 in 10', there / boards >= 0.7, `${there} of ${boards}`));
  return out;
}

// The element short list (mcp/shortlist.mjs): small whatever the library's size, and the element each board uses is on it.
const DESIGN_LIMIT = 15 * 1024;
async function shortlistTests(T, L) {
  const out = [];
  const size = (x) => Buffer.byteLength(JSON.stringify(x));
  const D = (stage, o) => T.design(stage, { root: REPO, ...o });
  const plain = await D('elements'), lay = await D('layout');
  const every = Object.keys((await D('elements', { all: true })).variants);
  out.push(t('design size: every stage stays under 15 KB', (await Promise.all(['plan', 'teach', 'words', 'layout', 'elements', 'states', 'colour', 'tutor'].map((s) => D(s)))).every((x) => size(x) < DESIGN_LIMIT), `layout ${size(lay)}, elements ${size(plain)}`));
  out.push(t('design elements: with no need, names only, and every variant is named', !plain.variants && Object.entries(plain.names).flatMap(([k, v]) => v.map((x) => `${k}.${x}`)).sort().join() === [...every].sort().join()));
  const pw = await D('elements', { need: { model: 'part-whole', asks: 'shade', grade: 4 } });
  out.push(t('short list: the bar leads for part of a whole', Object.keys(pw.variants)[0] === 'fraction.bar' && !pw.nearest && !pw.none));
  const again = await D('elements', { need: { grade: 4, asks: 'shade', model: 'part-whole' } });
  out.push(t('short list: the same need gives the same list in any key order', JSON.stringify(pw) === JSON.stringify(again)));
  const near = await D('elements', { need: { idea: 'fraction-division' } });
  out.push(t('short list: an unknown idea gives the nearest and says so', !!near.nearest && Object.keys(near.variants).some((x) => x.startsWith('fraction'))));
  const none = await D('elements', { need: { idea: 'zzz' } });
  out.push(t('short list: no match says so and lists the maths models', !!none.none && none.models.includes('part-whole')));
  const key = await D('elements', { need: { model: 'part-whole', asks: 'key' } });
  out.push(t('short list: the act brings its basic parts', !!key.variants['pad.keys'] && !!key.variants['blank.slot']));
  const ids = await D('elements', { ids: ['tape', 'fraction.bar', 'nope'] });
  out.push(t('design ids: a component opens all its variants, an unknown one is named', !!ids.variants['tape.part-whole'] && !!ids.variants['fraction.bar'] && !ids.variants['fraction.circle'] && ids.unknown.join() === 'nope' && !ids.decisions));
  // the need is read from what a real board says (claim, lines, act), never from the component it chose
  let models = 0, full = 0, listed = 0, largest = 0;
  const lost = [], hidden = [];
  for (const f of fs.readdirSync(path.join(REPO, 'check', 'examples')).filter((x) => x.endsWith('.json'))) {
    const s = readJSON(path.join(REPO, 'check', 'examples', f));
    if (!s.components || !s.steps || s.claim === 'A layout check.') continue;
    const asks = ((s.steps.find((x) => x.expect) || {}).expect || {}).verb;
    const r = await D('elements', { need: { text: [s.claim, ...s.steps.map((x) => x.line)].filter(Boolean).join(' '), band: s.band, ...(asks ? { asks } : {}) } });
    largest = Math.max(largest, size(r));
    for (const c of s.components) {
      const card = L.cards[bare(c.type)];
      if (!card || card.tier !== 'domain' || card.kit || c.type === 'classic') continue;
      const id = `${bare(c.type)}.${bare(c.variant || Object.keys(card.variants)[0])}`;
      models++;
      if (r.variants[id]) full++;
      if (r.variants[id] || (r.also || {})[id]) listed++; else lost.push(`${f}: ${id}`);
      if (![...Object.keys(r.variants), ...Object.keys(r.also || {})].some((x) => x.startsWith(`${bare(c.type)}.`)) && !r.others.includes(bare(c.type))) hidden.push(id);
    }
  }
  out.push(t('short list: at least 9 in 10 of the models the example boards use are on it, 8 in 10 in full', listed / models >= 0.9 && full / models >= 0.8, `${full} full, ${listed} listed of ${models}; ${lost.join('; ')}`));
  out.push(t('short list: a component left off is still named', !hidden.length, hidden.join('; ')));
  out.push(t('design size: elements stays under 15 KB for every example board', largest < DESIGN_LIMIT, `${largest}`));
  return out;
}

// Chapter kits: the real kit folders keep their rules and play their presets; then a scratch root with the
// fixture kit (check/fixtures/kits/CBTEST01) shows a kit going through load, pointer, find, schema, route, check and bundle.
async function kitTests() {
  const out = [];
  const K = await import('../tools/kits.mjs');
  const T = await import('../mcp/tools.mjs');
  const { bundle } = await import('../bundle/bundle.mjs');
  const { home, isKit } = await import('../runtime/resolve.js');
  out.push(t('kit id: home of a kit widget and a core one', home('widget', 'kit:CBG06P1C01/virahanka-spiral') === 'kits/CBG06P1C01/virahanka-spiral' && home('widget', 'question-and-answer') === 'widgets/question-and-answer' && home('component', 'fraction') === 'components/fraction'));
  out.push(t('kit id: only CHAPTER/name is a kit id', isKit('CBG06P1C01/virahanka-spiral') && !isKit('fraction') && !isKit('cbg06/x') && !isKit('CBG06P1C01/Bad_Name')));
  // the real kits
  const bad = K.checkKits(REPO);
  out.push(t('kits: every kit folder keeps its rules and kits/registry.json is current', !bad.length, bad.join('; ')));
  const lib = await loadLib(REPO);
  for (const kp of kitPresets(REPO)) {
    const errs = validate(readJSON(path.join(REPO, kp.path)), lib).filter((e) => e.severity !== 'warn');
    out.push(t(`kit preset ${kp.path}`, !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
  }
  let chs = [];
  try { chs = fs.readdirSync(path.join(REPO, 'kits'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { /* none */ }
  for (const ch of chs) for (const name of fs.readdirSync(path.join(REPO, 'kits', ch))) {
    const f = path.join(REPO, 'kits', ch, name, 'draw.js');
    if (!fs.existsSync(f)) continue;
    const m = /export\s+const\s+css\s*=\s*`([\s\S]*?)`/.exec(fs.readFileSync(f, 'utf8'));
    const probs = m ? cssProblems(m[1].replace(/\$\{[^}]*\}/g, '')) : [];
    out.push(t(`css-tokens-only kit ${ch}/${name}`, !probs.length, probs.join('; ')));
  }
  // the fixture kit in a scratch root: the repo's folders linked, kits/ holding only the fixture
  const R = path.join(REPO, 'check', 'out', 'kit-root');
  fs.rmSync(R, { recursive: true, force: true });
  fs.mkdirSync(R, { recursive: true });
  for (const e of fs.readdirSync(REPO)) if (!['kits', 'check', '.git', 'node_modules'].includes(e)) fs.symlinkSync(path.join(REPO, e), path.join(R, e));
  fs.cpSync(path.join(FIX, 'kits'), path.join(R, 'kits'), { recursive: true });
  K.write(R);
  out.push(t('fixture kit: keeps the kit rules once the registry is written', !K.checkKits(R).length, K.checkKits(R).join('; ')));
  const reg = K.registry(R).chapters.CBTEST01;
  out.push(t('registry: chapter, widget id, version, holes, presets, own picture', reg && reg.widgets['ring-row'].id === 'kit:CBTEST01/ring-row' && reg.widgets['ring-row'].version === 1
    && reg.widgets['ring-row'].holes.join() === 'claim,n,line' && reg.widgets['ring-row'].presets.join() === 'four' && reg.widgets['ring-row'].picture === true, JSON.stringify(reg)));
  const FL = await loadLib(R);
  out.push(t('lib: the kit widget and its own picture load', !!FL.widgets['CBTEST01/ring-row'] && !!FL.cards['CBTEST01/ring-row'] && !!FL.kits.CBTEST01));
  const pt = pointer(FL);
  out.push(t('pointer: kits by chapter, not among the components or core widgets', pt.kits && pt.kits.chapters.CBTEST01.includes('CBTEST01/ring-row')
    && !Object.values(pt.components).flat().some((c) => c.id.includes('/')) && !pt.widgets.some((w) => w.id.includes('/'))));
  const preset = readJSON(path.join(R, 'kits/CBTEST01/ring-row/presets/four.json'));
  const errs = validate(preset, FL).filter((e) => e.severity !== 'warn');
  out.push(t('check: a kit preset (kit: prefix) expands and validates', !errs.length, errs.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ')));
  const wrong = validate({ ...preset, holes: { ...preset.holes, n: 9 } }, FL).filter((e) => e.severity !== 'warn');
  out.push(t('check: a kit hole out of bounds is refused', wrong.length > 0));
  const fd = await T.find({ chapter: 'CBTEST01' }, { root: R });
  out.push(t('find { chapter }: the kit widget with its version and holes', fd.count === 1 && fd.results[0].id === 'CBTEST01/ring-row' && fd.results[0].tier === 'kit' && fd.results[0].version === 1, JSON.stringify(fd)));
  const fa = await T.find({ q: 'rings' }, { root: R });
  out.push(t('find: a kit picture is not listed as a component', !fa.results.some((x) => x.kind === 'component' && x.id.includes('/'))));
  const sw = await T.schema('kit:CBTEST01/ring-row', { root: R }), sb = await T.schema('CBTEST01/ring-row', { root: R }), sc = await T.schema('type:CBTEST01/ring-row', { root: R });
  out.push(t('schema: kit id (prefixed or bare) is the widget; type: is its picture', !!(sw.schema && sw.schema.properties && sw.schema.properties.holes) && JSON.stringify(sb) === JSON.stringify(sw) && !!(sc.schema && !(sc.schema.properties || {}).holes), JSON.stringify(sc).slice(0, 200)));
  const rt = route({ visual: 'CBTEST01/ring-row' }, FL);
  out.push(t('route: a kit is found by what it serves when no component serves (ruling K2)', rt.choice && rt.choice.widget === 'CBTEST01/ring-row' && rt.why[0] === 'rule:kit-other-chapter' && /from chapter CBTEST01/.test(rt.kit.why), JSON.stringify(rt).slice(0, 200)));
  const rc = route({ model: 'counting', chapter: 'CBTEST01' }, FL);
  out.push(t('route: with the need\'s chapter, its own serving kit comes first', rc.choice && rc.choice.widget === 'CBTEST01/ring-row' && rc.why[0] === 'rule:kit-chapter-first' && (rc.others || []).length > 0, JSON.stringify(rc).slice(0, 200)));
  const ro = route({ model: 'counting' }, FL);
  out.push(t('route: without the chapter a component is the choice and the kit is offered after it, labelled', ro.choice && !ro.choice.widget && (ro.kits || []).some((k) => k.widget === 'kit:CBTEST01/ring-row' && /from chapter CBTEST01/.test(k.why)), JSON.stringify(ro).slice(0, 200)));
  const rn = route({ widget: 'kit:CBTEST01/ring-row', model: 'counting' }, FL);
  out.push(t('route: naming a kit wins, no routing', rn.choice && rn.choice.widget === 'CBTEST01/ring-row' && rn.why[0] === 'rule:widget-first'));
  const fq = await T.find({ q: 'ring count' }, { root: R });
  out.push(t('find { q }: a kit is found by its tags and holes, with its chapter', fq.results.some((x) => x.id === 'CBTEST01/ring-row' && x.chapter === 'CBTEST01'), JSON.stringify(fq).slice(0, 200)));
  const b = await bundle([preset], { root: R });
  const stamp = b.ok && /<meta name="ccr-build" content="([^"]*)">/.exec(b.html);
  const meta = stamp ? JSON.parse(stamp[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))) : null;
  out.push(t('bundle: a kit preset builds offline with the kit picture inside', b.ok && b.kept.types.includes('CBTEST01/ring-row') && b.kept.modules.includes('kits/CBTEST01/ring-row/draw.js') && !/\bimport\s*\(\s*['"]\.|from\s*['"]\./.test(b.html), b.error));
  out.push(t('bundle: the applet carries the icon set (base/icons.json), so badges and pad keys draw their tick and cross', b.ok && b.html.includes(JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'base', 'icons.json'), 'utf8')).icons.tick.d)));
  out.push(t('bundle: the applet records the ccr version and each kit widget version', meta && meta.kits['CBTEST01/ring-row'] === 1 && !!meta.ccr && b.kept.kits['CBTEST01/ring-row'] === 1, JSON.stringify(meta)));
  fs.rmSync(R, { recursive: true, force: true });
  return out;
}

export async function runAll({ only } = {}) {
  const groups = [];
  const add = async (name, fn) => { if (!only || only === name) groups.push([name, await fn()]); };
  await add('expr', exprTests);
  await add('notation', notationTests);
  await add('expand', expandTests);
  await add('layout', layoutTests);
  let fixLib;
  await add('validate', async () => { const r = await fixtureTests(); fixLib = r.lib; return r.out; });
  await add('router', async () => routerTests(fixLib || (await loadLib(path.join(FIX, 'lib')))));
  await add('library', libraryTests);
  await add('css', cssTests);
  await add('state-element', stateElementTests);
  await add('seat', seatTests);
  await add('mcp', async () => (await import('./mcp-test.mjs')).run());
  await add('hardening', hardeningTests);
  await add('compose', composeTests);
  await add('freedom', async () => (await import('./freedom-test.mjs')).run());
  await add('type', typeTests);
  await add('design', designTests);
  await add('author', authorTests);
  await add('ladder', ladderTests);
  await add('router', async () => { // plain sentences across the grades reach a component that can draw them
    const { route } = await import('../mcp/tools.mjs'), miss = [], late = [], list = readJSON(path.join(REPO, 'check/topics.json')).topics;
    for (const { text, grade, models } of list) {
      const r = await route({ text, grade }), ids = r.choice ? [bareId(r.choice)] : r.offer ? r.offer.nearest.map((x) => x.id) : [];
      const fits = (id) => models.some((m) => id.split('.')[0] === m || id.split('.')[0].startsWith(`${m}-`));
      if (!ids.some(fits)) miss.push(text); else if (!fits(ids[0])) late.push(text);
    }
    return [t(`topics: ${list.length} plain sentences, at most 1 in 15 misses its model`, miss.length <= list.length / 15, miss.join(' | ')),
      t('topics: the model comes first for 9 in 10', miss.length + late.length <= list.length / 10, [...miss, ...late].join(' | '))];
  });
  await add('kits', kitTests);
  await add('kits-preview', async () => { // a chapter kit's board fills its preview on guide/kits.html (all boards, both themes: check/kits-preview-test.mjs)
    const K = await import('./kits-preview-test.mjs'), box = (x, y, w, h) => ({ x, y, w, h });
    const page = (board) => [{ step: 1, panel: box(0, 0, 924, 520), caption: box(400, 24, 124, 20), ink: board, piece: { slot: box(82, 60, 760, 436), board, cut: 0, frame: {} } }];
    const out = [t('a board drawn at a third of its preview is caught', K.judge('x', page(box(308, 195, 304, 171))).some((b) => /fills 40%/.test(b))),
      t('a board part hidden by its teacher page is caught', K.judge('x', page(box(82, 64, 760, 428)).map((r) => ({ ...r, piece: { ...r.piece, leak: 'line say' } }))).some((b) => /hide or mark "line say"/.test(b))),
      t('a board that fills its slot passes', K.judge('x', page(box(82, 64, 760, 428))).length === 0, K.judge('x', page(box(82, 64, 760, 428))).join(' | '))];
    let hasPw = true;
    try { createRequire(import.meta.url)('playwright'); } catch { hasPw = false; }
    if (hasPw) { const r = await K.run({ one: true }); out.push(t(`one board of each kit widget (${r.boards}) fills its preview at every step, and the step buttons work`, r.bad.length === 0, r.bad.slice(0, 5).join(' | '))); }
    return out;
  });
  await add('bundle', async () => { // one applet page builds, self-contained, under a 256 KB budget
    const r = await (await import('../bundle/bundle.mjs')).bundle([readJSON(path.join(REPO, 'check/examples/ask-pick.json'))]);
    const rd = await (await import('../bundle/bundle.mjs')).bundle([readJSON(path.join(REPO, 'check/examples/chart-plot-pictogram.json'))]);
    return [t('bundle builds', r.ok, r.error), t('bundle code under 256 KB (the font apart, T1)', r.ok && r.bytes.code < 262144, r.bytes && `${r.bytes.code} bytes`),
      t('bundle inlines the font, under 64 KB', r.ok && r.bytes.font > 30000 && r.bytes.font < 65536 && /data-ccr-font/.test(r.html) && !/fonts\.(googleapis|gstatic)/.test(r.html), r.bytes && `${r.bytes.font} bytes`),
      t('bundle keeps the moves the runtime plays itself (show-it highlight, frame)', r.ok && /"id":"move:highlight"/.test(r.html) && /"id":"move:frame"/.test(r.html)),
      t('bundle keeps card.tier (the runtime fits and sizes a domain component by it)', rd.ok && /"tier":"domain"/.test(rd.html)),
      t('bundle has no fetch outside itself', r.ok && !/\bimport\s*\(\s*['"]\.|from\s*['"]\./.test(r.html))];
  });
  return groups;
}

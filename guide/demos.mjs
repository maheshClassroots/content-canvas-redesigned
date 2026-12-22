// The guide's live demonstrations, drawn by the runtime itself (never mocked by hand):
//   guide/layouts.json  every layout preset and frame x flow, solved by runtime/layout.js (boxes in board units)
//   guide/demos.json    every demo below: its set, caption and picture name
//   guide/img/d-*.png   each demo cropped to what it draws, light and dark
// A demo is a tiny board: components, optional app steps (moves such as highlight), then states set on parts.
// Run: node guide/demos.mjs (ALL=1 redraws every picture), then python3.12 guide/build.py.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { plan, solve, slotsFor } from '../runtime/layout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'guide/img'); fs.mkdirSync(OUT, { recursive: true });
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const G = J('base/layout.json'), S = J('base/states.json');

// ---------- layouts: solved, not drawn by hand ----------
const ORDER = (slot) => (slot === 'header' ? 0 : slot === 'footer' ? 99 : slot === 'relation' ? 10 * 1.5 + 0.5 : (() => { const m = /^([vec])(\d)$/.exec(slot); return m ? Number(m[2]) * 10 + 'vec'.indexOf(m[1]) : 50; })());
function solveLayout({ frame, flow, frameSettings = {}, flowSettings = {} }, slots) {
  const cur = { frame, flow, frameSettings, flowSettings };
  const members = [...new Set(slots)].map((s) => ({ key: s, slot: s }));
  const res = solve(plan(cur, members), G, (k) => (/^[vh]/.test(k) && k !== 'header' ? G.row * 2 : G.row));
  const boxes = Object.entries(res.boxes).map(([slot, b]) => ({ slot, box: b.map((x) => Math.round(x)) }));
  // reading order (CC ch 3): header context, then each visual with its explanation and control, the relation between, the footer
  boxes.sort((a, b) => ORDER(a.slot) - ORDER(b.slot));
  boxes.forEach((b, i) => { b.n = i + 1; });
  return { frame, flow, frameSettings, flowSettings, boxes, board: [G.board.width, G.board.height] };
}
const layouts = { presets: [], skeletons: [] };
for (const [id, p] of Object.entries(G.presets)) {
  const slots = Object.values(p.slots || {});
  layouts.presets.push({ id, intent: p.intent, ...solveLayout(p, slots), aliases: (p.aliases || []).length });
}
const sk = [
  ['stack', 'one', {}, {}, ['header', 'v1', 'e1', 'footer'], 'Stack, one: the default'],
  ['stack', 'one', {}, { explain: 'beside' }, ['header', 'v1', 'e1', 'footer'], 'Stack, one, explanation beside'],
  ['stack', 'one', {}, {}, ['v1', 'e1', 'footer'], 'No header: the visual takes its room'],
  ['stack', 'one', {}, {}, ['header', 'v1', 'c1'], 'No footer: a control under the model'],
  ['stack', 'across', {}, {}, ['header', 'v1', 'relation', 'v2', 'footer'], 'Across: two compared, the relation between'],
  ['stack', 'across', {}, {}, ['v1', 'v2', 'v3', 'c1', 'c2', 'c3', 'footer'], 'Across: a row of three, a control under each'],
  ['stack', 'down', {}, {}, ['header', 'v1', 'e1', 'v2', 'e2', 'v3', 'e3'], 'Down: cases from one start line'],
  ['beside', 'one', { split: 'major' }, {}, ['header', 'v1', 'e1', 'footer'], 'Beside, major: the model full height'],
  ['beside', 'one', { split: 'half' }, {}, ['header', 'v1', 'e1', 'footer'], 'Beside, half'],
  ['beside', 'one', { split: 'major', mirror: true }, {}, ['header', 'v1', 'e1', 'footer'], 'Beside, mirrored: the model on the right'],
  ['stack', 'one', { header: 'column' }, {}, ['header', 'v1', 'e1', 'footer'], 'Anchor column: the header holds the left column'],
  ['stack', 'one', { mirror: true }, { explain: 'beside' }, ['header', 'v1', 'e1', 'footer'], 'Explanation beside, mirrored'],
];
for (const [frame, flow, fs_, fl, slots, caption] of sk) layouts.skeletons.push({ caption, ...solveLayout({ frame, flow, frameSettings: fs_, flowSettings: fl }, slots) });
fs.writeFileSync(path.join(ROOT, 'guide/layouts.json'), JSON.stringify(layouts, null, 1));

// ---------- demos ----------
const C = (type, variant, values = {}, extra = {}) => ({ id: extra.id || 'c', slot: extra.slot || 'v1', type, variant, values, ...extra });
const demos = [];
const add = (set, id, caption, comps, { states = [], steps = [], note } = {}) => demos.push({ set, id, caption, comps: Array.isArray(comps) ? comps : [comps], states, steps, note });
const hl = (target) => [{ id: 'hl', by: 'app', do: [{ move: 'highlight', target }] }];

// 1. States by element: one representative per chapter 06 element, every state its element and variant take
const REP = {
  group: [C('surface', 'block', { kind: 'group', label: '1  4  2  8' }), null, 'Holds related things as one block'],
  surface: [C('surface', 'block', { label: 'Equal parts' }), null, 'A tint under content: highlight, structure'],
  card: [C('surface', 'block', { kind: 'card', label: 'Equal parts' }), null, 'A self-contained subject, acted on whole'],
  figure: [C('fraction', 'bar', { numerator: 3, denominator: 4 }), null, 'A model or picture on the stage'],
  'tap-pill': [C('pill', 'tap', { label: '3/8' }), null, 'A term or choice the learner taps'],
  option: [C('option', 'set', { options: ['1/2', '1/3', '1/4'] }), { part: 'choice', index: 1 }, 'One choice in a set (state on the middle one)'],
  field: [C('blank', 'slot', { lead: '3 × 8 =' }), null, 'A box the learner fills'],
  pad: [C('pad', 'keys', { mode: 'whole', digits: 2, point: 'none' }), null, 'The keys that fill a box'],
  button: [C('button', 'action', { label: 'Next' }), null, 'A learning action'],
  slider: [C('slider', 'plain', { value: 3 }), null, 'A value set by dragging'],
  counter: [C('counter', 'step', { value: 4 }), null, 'A value stepped up and down'],
  text: [C('text', 'line', { role: 'statement', text: 'Equal parts' }), null, 'Words on the board'],
};
const cardOf = (t) => J(`components/${t}/card.json`);
const statesOf = (c) => { const card = cardOf(c.type), v = card.variants[c.variant] || {}; return v.states || card.states || null; };
const stateMeta = {};
for (const [el, [comp, part, about]] of Object.entries(REP)) {
  const E = S.elements[el], take = statesOf(comp);
  const want = [...new Set(['default', ...E.functional, ...E.learning])];
  const ok = want.filter((s) => s === 'default' || !take || take.includes(s));
  const missing = want.filter((s) => !ok.includes(s));
  stateMeta[el] = { about, functional: E.functional.filter((s) => ok.includes(s)), learning: E.learning.filter((s) => ok.includes(s)), conditions: E.conditions, judged: E.judged, missing, comp: `${comp.type}.${comp.variant}` };
  for (const s of ok) add(`state-${el}`, `s-${el}-${s}`, s, comp, { states: s === 'default' ? [] : [[{ id: 'c', ...(part || {}) }, s]] });
  // highlight is a move in ccr (gold, for a moment), not a state: drawn by playing it
  add(`state-${el}`, `s-${el}-highlight`, 'highlight (move)', comp, { steps: hl({ id: 'c', ...(part || {}) }) });
  if (el === 'surface' || el === 'group') add(`state-${el}`, `s-${el}-tappable`, 'tappable (condition)', { ...comp, values: { ...comp.values, kind: 'tappable' } });
}

// 2. Building blocks: the approach, each block's looks and states (CC ch 7 "The vocabulary, already built")
const surf = (kind, label, extra = {}) => C('surface', 'block', { kind, label, ...extra });
add('b-surfaces', 'b-surf-plain', 'Surface: tint only, read-only', surf('plain', 'Equal parts'));
add('b-surfaces', 'b-surf-tap', 'Tappable: border and edge', surf('tappable', 'Tap to open', { size: 'body' }));
add('b-surfaces', 'b-surf-emph', 'Emphasis: brighter', surf('tappable', 'Tap to open', { size: 'body' }), { states: [[{ id: 'c' }, 'emphasis']] });
add('b-surfaces', 'b-surf-att', 'Attention: the gold ring', surf('tappable', 'Tap to open', { size: 'body' }), { states: [[{ id: 'c' }, 'attention']] });
add('b-surfaces', 'b-surf-hl', 'Highlight: gold, one element, now', surf('plain', 'Look at this part'), { steps: hl({ id: 'c' }) });
add('b-surfaces', 'b-surf-group', 'Group: a lighter tint holding a set', [
  C('counter', 'step', { value: 4 }, { id: 'k' }), C('surface', 'block', { kind: 'group', holds: ['k'] }, { id: 'g', slot: 'e1' })]);
add('b-surfaces', 'b-surf-holds', 'Group holding a model and its words (holds)', [
  C('fraction', 'bar', { numerator: 3, denominator: 4 }, { id: 'm' }), C('text', 'line', { role: 'body', text: '{{Three}} of four parts' }, { id: 't', slot: 'e1' }),
  C('surface', 'block', { kind: 'group', holds: ['m', 't'] }, { id: 'g', slot: 'c1' })]);
add('b-surfaces', 'b-focus-tint', 'Focus: a violet surface behind the work', C('focus-frame', 'frame', { label: '3 + 4 × 2' }));
add('b-surfaces', 'b-focus-gold', 'Focus among groups: gold', C('focus-frame', 'frame', { look: 'gold', label: '3 + 4 × 2' }));
add('b-surfaces', 'b-focus-ring', 'Focus that asks for an action now: the ring', C('focus-frame', 'frame', { look: 'ring', label: '3 + 4 × 2' }), { states: [[{ id: 'c' }, 'attention']] });

add('b-pills', 'b-pill-text', 'Text pill: read-only', C('pill', 'text', { label: 'denominator' }));
add('b-pills', 'b-pill-eyebrow', 'Eyebrow: a pill that names the topic', C('pill', 'text', { label: 'Fractions', eyebrow: true }));
add('b-pills', 'b-pill-hl', 'One term highlighted: gold', C('pill', 'text', { label: 'denominator' }), { steps: hl({ id: 'c' }) });
add('b-pills', 'b-pill-tap', 'Tap pill: border and edge', C('pill', 'tap', { label: '3/8' }));
add('b-pills', 'b-pill-expr', 'Tap pills in an expression', C('maths-text', 'expression', { items: ['2', '+', '3/4'], tappable: true, context: true }));
for (const s of ['selected', 'correct', 'wrong', 'disabled', 'emphasis', 'attention'])
  add('b-pills', `b-pill-${s}`, `Tap pill, ${s}`, C('pill', 'tap', { label: '3/8' }), { states: [[{ id: 'c' }, s]] });

const MC = (st) => C('option', 'set', { options: ['Sum of all data points', 'Number of data points', 'The largest data point'], surface: 'raised' });
add('b-options', 'b-opt-default', '1 · Default: nothing chosen', MC());
add('b-options', 'b-opt-selected', '2 · Selected: the blue border, edge spent', MC(), { states: [[{ id: 'c', part: 'choice', index: 1 }, 'selected']] });
add('b-options', 'b-opt-wrong', '3 · Wrong: red tint and cross, kept until solved', MC(), { states: [[{ id: 'c', part: 'choice', index: 1 }, 'wrong']] });
add('b-options', 'b-opt-correct', '4 · Correct on the retry; the wrong one stays', MC(), { states: [[{ id: 'c', part: 'choice', index: 1 }, 'wrong'], [{ id: 'c', part: 'choice', index: 0 }, 'correct']] });
add('b-options', 'b-opt-revealed', '5 · Revealed: the answer shown after tries', MC(), { states: [[{ id: 'c', part: 'choice', index: 1 }, 'wrong'], [{ id: 'c', part: 'choice', index: 0 }, 'revealed']] });
add('b-options', 'b-opt-box', 'Box options', C('option', 'set', { options: ['1/2', '1/3', '1/4'] }));
add('b-options', 'b-opt-letter', 'Lettered options', C('option', 'set', { options: ['Picture A', 'Picture B'], badge: 'letter' }));
add('b-options', 'b-opt-pictures', 'Picture options', C('option', 'set', J('check/examples/option-pictures.json').components.find((c) => c.type === 'option').values));

add('b-cards', 'b-card-default', 'Card: active', surf('card', 'Equal parts'));
for (const s of ['selected', 'emphasis', 'attention', 'disabled', 'complete', 'correct', 'wrong'])
  add('b-cards', `b-card-${s}`, `Card, ${s}`, surf('card', 'Equal parts'), { states: [[{ id: 'c' }, s]] });
add('b-cards', 'b-card-claim', 'Claim card: someone says', C('callout', 'claim', { who: 'Meena says', text: '1/3 is bigger than 1/2.' }));
add('b-cards', 'b-card-fact', 'Fact callout', C('callout', 'fact', { text: '4 quarters make 1 whole' }));
add('b-cards', 'b-card-flip', 'Flip card', C('card-turn', 'flip', { front: '3/4', back: '3 of 4 equal parts' }));
add('b-cards', 'b-card-reveal', 'Covered answer', C('card-turn', 'reveal', { answer: '2/4', detail: 'the same as 1/2' }));

const BTN = (label, extra = {}) => C('button', 'action', { label, ...extra });
add('b-buttons', 'b-btn-primary', 'Primary: the action now', BTN('Next'));
add('b-buttons', 'b-btn-secondary', 'Secondary: a lighter tone', BTN('Retry', { primary: false }));
add('b-buttons', 'b-btn-square', 'Square: a single symbol', BTN('+', { shape: 'square' }));
for (const h of ['orange', 'teal', 'pink']) add('b-buttons', `b-btn-${h}`, `Anchored to a quantity in ${h}`, { ...BTN('Next'), hue: h });
for (const s of ['emphasis', 'attention', 'muted', 'disabled', 'complete'])
  add('b-buttons', `b-btn-${s}`, `Primary, ${s}`, BTN('Next'), { states: [[{ id: 'c' }, s]] });
for (const s of ['attention', 'muted', 'disabled'])
  add('b-buttons', `b-btn2-${s}`, `Secondary, ${s}`, BTN('Retry', { primary: false }), { states: [[{ id: 'c' }, s]] });

const T = (role, text, extra = {}) => C('text', 'line', { role, text, ...extra });
add('b-textforms', 'b-tf-1', '1 · Plain text', T('statement', 'Equal parts'));
add('b-textforms', 'b-tf-2', '2 · Anchored: heavier, in the hue', { ...T('statement', '{{Equal parts}}'), hue: 'orange' });
add('b-textforms', 'b-tf-3', '3 · Highlighted: gold, now', T('statement', '[[Equal parts]]'));
add('b-textforms', 'b-tf-4', '4 · Text pill: a tint', C('pill', 'text', { label: 'Equal parts' }));
add('b-textforms', 'b-tf-5', '5 · Tap pill: border and edge', C('pill', 'tap', { label: 'Equal parts' }));
add('b-textforms', 'b-tf-6', '6 · Definition', T('aside', 'One whole cut into parts of the same size.', { aside: 'definition', term: 'Equal parts' }));
add('b-textforms', 'b-tf-7', 'Any form + attention', C('pill', 'tap', { label: 'Equal parts' }), { states: [[{ id: 'c' }, 'attention']] });
add('b-textforms', 'b-tf-heading', 'Heading with an eyebrow', T('heading', 'Equal parts', { term: 'Fractions' }));
add('b-textforms', 'b-tf-key', 'Key idea', T('aside', 'Equal parts share one whole.', { aside: 'key-idea' }));
add('b-textforms', 'b-tf-cue', 'Footer cue', T('cue', 'Tap the picture that shows one third.'));

add('b-blanks', 'b-blank-context', '1 · Context: an expression with its blank, at figure size', C('maths-text', 'expression', { items: ['0.4', '×', '0.03', '=', '?'], context: true }));
add('b-blanks', 'b-blank-whole', '2 · A blank waiting in a line', C('blank', 'slot', { lead: '3 × 8 =' }));
add('b-blanks', 'b-blank-filled', '3 · Filled', C('blank', 'slot', { lead: '3 × 8 =', value: '24' }));
add('b-blanks', 'b-blank-right', '4 · Judged right', C('blank', 'slot', { lead: '3 × 8 =', value: '24' }), { states: [[{ id: 'c' }, 'correct']] });
add('b-blanks', 'b-blank-wrong', '5 · Not yet', C('blank', 'slot', { lead: '3 × 8 =', value: '32' }), { states: [[{ id: 'c' }, 'wrong']] });
add('b-blanks', 'b-blank-frac', 'Fraction blank', C('blank', 'slot', { lead: '1/4 + 2/4 =', form: 'fraction', size: 'statement' }));
add('b-blanks', 'b-blank-mixed', 'Mixed-number blank', C('blank', 'slot', { lead: '11/4 =', form: 'mixed', size: 'statement' }));
add('b-blanks', 'b-blank-two', 'Two blanks in one line', C('maths-text', 'expression', { items: ['2 × 6', '=', '?', '=', '?', '×', '4'], context: true, filled: ['12'] }));
add('b-blanks', 'b-input', 'Typed box with a unit', C('input', 'box', { value: '12', unit: 'cm' }));

for (const m of ['whole', 'decimal', 'fraction', 'mixed']) add('b-pads', `b-pad-${m}`, `Pad, ${m}`, C('pad', 'keys', { mode: m, digits: m === 'whole' ? 3 : 2, point: 'none' }));
for (const v of ['plain', 'markers', 'labels', 'counter', 'markers-counter', 'track']) add('b-sliders', `b-slider-${v}`, `Slider, ${v}`, C('slider', v, { value: 3 }));
add('b-sliders', 'b-counter', 'Counter', C('counter', 'step', { value: 4 }));
add('b-sliders', 'b-counter-min', 'Counter at its least: only that key rests', C('counter', 'step', { min: 0, max: 5, value: 0 }));
add('b-sliders', 'b-toggle-off', 'Switch, off', C('toggle', 'switch', { label: 'Show the parts' }));
add('b-sliders', 'b-toggle-on', 'Switch, on', C('toggle', 'switch', { label: 'Show the labels', checked: true }));

add('b-lists', 'b-list-bullets', 'Bullets', C('list', 'rows', { items: ['Equal parts', 'One whole', 'Name the part'] }));
add('b-lists', 'b-list-steps', 'Steps', C('list', 'rows', { kind: 'stepped', items: ['Count the equal parts.', 'Count the shaded parts.', 'Write shaded over all.'] }));
add('b-lists', 'b-list-check', 'Checklist', C('list', 'rows', { kind: 'checklist', items: ['Find 1/4', 'Find 2/4', 'Find 3/4'], done: [0, 1] }));
add('b-lists', 'b-table', 'Table with a missing value', C('table', 'grid', { columns: ['Bags', 'Apples'], rows: [['1', '6'], ['2', '12'], ['3', '?']] }));
add('b-lists', 'b-table-kv', 'Key and value', C('table', 'grid', { kind: 'key-value', rows: [['Parts', '4'], ['Shaded', '3'], ['Fraction', '3/4']] }));

fs.writeFileSync(path.join(ROOT, 'guide/demos.json'), JSON.stringify({ stateMeta, demos: demos.map(({ set, id, caption, note, comps, states, steps }) => ({ set, id, caption, note, spec: comps.length === 1 ? comps[0] : comps, states, moves: steps.flatMap((s) => s.do) })) }, null, 1));

// ---------- draw ----------
const key = (d) => crypto.createHash('sha1').update(JSON.stringify([d.comps, d.states, d.steps])).digest('hex').slice(0, 10);
const srcs = ['runtime', 'components', 'base'].flatMap((d) => fs.readdirSync(path.join(ROOT, d), { recursive: true }).map((f) => path.join(ROOT, d, f))).filter((f) => /\.(js|json)$/.test(f));
const newest = Math.max(...srcs.map((f) => fs.statSync(f).mtimeMs));
const stampF = path.join(OUT, 'd-stamp.json');
const stamp = fs.existsSync(stampF) ? JSON.parse(fs.readFileSync(stampF, 'utf8')) : {};
const jobs = [];
for (const d of demos) for (const th of ['light', 'dark']) {
  const f = path.join(OUT, `d-${d.id}-${th}.png`);
  if (process.env.ALL || !fs.existsSync(f) || stamp[d.id] !== key(d) || fs.statSync(f).mtimeMs < newest) jobs.push({ d, th });
}
if (!jobs.length) { console.log(`demos: ${demos.length} current; layouts: ${layouts.presets.length} presets, ${layouts.skeletons.length} skeletons`); process.exit(0); }
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 988, height: 555 }, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${srv.address().port}/check/harness.html`); await page.waitForFunction(() => window.ccrReady === true);
let ok = 0; const failed = [];
for (const { d, th } of jobs) {
  const spec = { ccr: 1, key: d.id, band: 'middle', kind: 'intro', frame: 'stack', flow: 'one', components: d.comps, steps: d.steps };
  try {
    const r = await page.evaluate(([s, t]) => window.ccr.mount(s, { frame: '988', theme: t }), [spec, th]);
    if ((r.errors || []).length) throw new Error(r.errors.map((x) => x.message).join('; '));
    const errs = await page.evaluate(async ([states]) => {
      const n = (window.__board.spec.steps || []).length; for (let i = 0; i < n; i++) { const q = await window.ccr.begin(); if (q.waiting) break; }
      await window.ccr.rest();
      const out = []; for (const [ref, st] of states) out.push(...window.__board.setState(ref, st)); await window.ccr.rest(); return out;
    }, [d.states]);
    if (errs.length) throw new Error(errs.map((x) => x.message).join('; '));
    await page.waitForTimeout(80);
    // crop to what the components draw (badges and rings included), on the board's own ground
    const clip = await page.evaluate(() => {
      const b = document.querySelector('.ccr-board').getBoundingClientRect();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const n of document.querySelectorAll('.ccr-board .ccr-c *, .ccr-board .ccr-overlay *')) {
        const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
        if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.opacity === '0' || n.closest('[data-ccr-out]')) continue;
        // only what paints: a shape, an image, words, a filled, bordered, shadowed or outlined box (never a bare container)
        const svgLeaf = n instanceof SVGElement && n.tagName.toLowerCase() !== 'svg' && n.tagName.toLowerCase() !== 'g';
        const words = [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
        const bg = cs.backgroundColor && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(cs.backgroundColor);
        const edge = parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none' || cs.outlineStyle !== 'none';
        if (!(svgLeaf || words || bg || edge || n.tagName === 'IMG')) continue;
        x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
      }
      const p = 18;
      x0 = Math.max(b.left, x0 - p); y0 = Math.max(b.top, y0 - p); x1 = Math.min(b.right, x1 + p); y1 = Math.min(b.bottom, y1 + p);
      return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    });
    await page.screenshot({ path: path.join(OUT, `d-${d.id}-${th}.png`), clip });
    stamp[d.id] = key(d); ok++;
  } catch (e) { failed.push(`${d.id}-${th}: ${String(e.message).slice(0, 160)}`); }
}
fs.writeFileSync(stampF, JSON.stringify(stamp));
await browser.close(); srv.close();
console.log(`demos: ${ok} drawn, ${failed.length} failed; layouts: ${layouts.presets.length} presets, ${layouts.skeletons.length} skeletons`); failed.forEach((f) => console.log('  FAIL', f));

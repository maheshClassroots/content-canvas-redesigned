// route(need, lib) -> { choice, why, skeleton, fill } or { refused: { reason, ask, ... } }.
// Pure and deterministic: no clock, no randomness, no I/O; key order in the need never matters.
// Widget first; else candidates from the cards' serves, struck by gates, ordered by defaults
// (rules order), then card order, then variant order. No numeric scores (D2).
// Chapter kits (ruling K2): a kit widget that serves the need is the choice when it is the need's own chapter's;
// otherwise kits are offered after the components (kits), or as the choice when no component serves.

import { compile, refs } from '../runtime/expr.js';
import { checkValue, paramDefs } from '../runtime/validate.js';
import { bare } from '../runtime/lib.js';
import { answerEntry, answerShape, numOf, checkAnswer } from '../runtime/resolve.js';

const NEED = ['widget', 'object', 'model', 'visual', 'idea', 'asks', 'form', 'whole', 'given', 'numbers', 'grade', 'band', 'moment', 'key', 'text', 'chapter'];
const NEED_MEANS = {
  widget: 'a widget id (question-and-answer, ...): widget first', object: 'with widget: the model, "type.variant" or { type, variant, values }',
  model: 'a maths model the card serves (part-whole, number-line, equal-groups, ...)', visual: 'a visual model, or a component id (fraction.grid)',
  idea: 'an idea the card serves (sharing, hop, ...)', asks: 'the learner verb (shade, place, pick, count, fill, ...)', form: 'story, ...',
  whole: 'round, ...', given: 'picture, ...', numbers: 'a list (["3/4"], [12, 3]) or an object by param name', grade: '1 to 10',
  band: 'early | middle | upper | senior', moment: 'introduce | model | try | check', key: 'the board key',
  text: 'a sentence about the need: fills the fields left out by keywords (router/rules.json text)',
  chapter: "the chapter code (CBG07P1C03): that chapter's own kit widget comes first when one serves the need",
};
const FACETS = [['model', 'maths-model'], ['visual', 'visual-model'], ['idea', 'idea']];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const refuse = (reason, ask, extra = {}) => ({ refused: { reason, ask, ...extra } });
// When no model fits, the open slot is the way on: a seat writes the model as shapes (components/compose).
const COMPOSE = { type: 'compose', variant: 'model', how: 'No model in the library draws this. Compose one: schema(compose.model) for the shapes, name the parts the steps use, check until ok, then render and look at the PNGs in both themes.' };

function bandOf(need, rules) {
  if (need.band) return need.band;
  if (need.grade == null) return undefined;
  for (const [b, [lo, hi]] of Object.entries(rules.gradeBands || {})) if (need.grade >= lo && need.grade <= hi) return b;
  return undefined;
}

// A list of numbers (["3/4"], [12, 3], "12") read as named facts: fractions and wholes (how many),
// num and den (the first fraction), first and second (the first two whole numbers), largest.
export function readNumbers(list) {
  const out = { fractions: 0, wholes: 0, items: [] };
  for (const x of Array.isArray(list) ? list : []) {
    const t = String(x).trim().replace(/\u2212/g, '-');
    const f = /^(-?\d+)\s*\/\s*(\d+)$/.exec(t);
    if (f && Number(f[2]) > 0) {
      if (!out.fractions) { out.num = Number(f[1]); out.den = Number(f[2]); }
      out.fractions++; out.items.push(Number(f[1]) / Number(f[2]));
    } else if (Number.isFinite(numOf(t))) {
      const n = numOf(t);
      if (Number.isInteger(n)) { if (out.wholes === 0) out.first = n; else if (out.wholes === 1) out.second = n; out.wholes++; }
      out.items.push(n);
    }
  }
  if (out.items.length) out.largest = Math.max(...out.items);
  delete out.items;
  return out;
}

// need.text -> the fields the need leaves out, from rules.json text (keywords, asks, numbers, grade). Deterministic:
// rules in file order, the first phrase found wins per field; numbers in the order they are written.
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export function textNeed(need, T = {}) {
  const raw = String(need.text || '');
  const t = ` ${raw.toLowerCase().replace(/\u2212/g, '-').replace(/(\p{L})-(\p{L})/gu, '$1 $2').replace(/[^\p{L}\p{N}./ ]+/gu, ' ').replace(/\s+/g, ' ')} `;
  const num = `(?:\\d+|${WORDS.slice(1).join('|')}|two digits?)`;
  const has = (ph) => String(ph).includes('#') ? new RegExp(` ${String(ph).toLowerCase().replace(/#/g, num)}[ .]`).test(t) : t.includes(` ${String(ph).toLowerCase()} `) || t.includes(` ${String(ph).toLowerCase()}.`);
  const out = {}, why = [];
  let sure = null; // the words that chose a model: true once one of them names a picture, not only the topic
  const structured = ['widget', 'model', 'visual', 'idea'].some((k) => need[k] !== undefined);
  if (!structured) {
    for (const r of T.facets || []) {
      if (!(r.phrases || []).some(has)) continue;
      let used = false;
      for (const [k, v] of Object.entries(r.need || {})) if (need[k] === undefined && out[k] === undefined) { out[k] = v; used = true; }
      if (used) { why.push(r.id); sure = (sure === true) || r.phrases.filter(has).some((ph) => !(T.generic || []).includes(ph)); }
      if (out.model || /\./.test(String(out.visual || ''))) break; // a model, or one variant by name: the rest would only narrow it wrongly
    }
  }
  if (need.asks === undefined) {
    const r = (T.asks || []).find((x) => (x.phrases || []).some(has));
    if (r) { out.asks = r.asks; why.push(r.id); }
  }
  if (need.moment === undefined && out.asks && (T.learner || []).some(has)) out.moment = 'try';
  const g = /\bgrade\s+(\d{1,2})\b/i.exec(raw);
  if (need.grade === undefined && need.band === undefined && g) out.grade = Number(g[1]);
  if (need.numbers === undefined) {
    const nums = [];
    const re = /(?<![\w./])(\d+\s*\/\s*\d+|\d*\.\d+|\d+|[A-Za-z]+)(?![\w/])/g;
    let m;
    while ((m = re.exec(raw.replace(/\bgrade\s+\d{1,2}\b/gi, ' ')))) {
      const s = m[1];
      if (/^\d+\s*\/\s*\d+$/.test(s)) nums.push(s.replace(/\s+/g, ''));
      else if (/^\d*\.\d+$/.test(s)) { const d = s.split('.')[1].length; nums.push(`${Math.round(Number(s) * 10 ** d)}/${10 ** d}`); }
      else if (/^\d+$/.test(s)) nums.push(Number(s));
      else if (WORDS.includes(s.toLowerCase()) && WORDS.indexOf(s.toLowerCase()) > 1) nums.push(WORDS.indexOf(s.toLowerCase()));
    }
    if (nums.length) { out.numbers = nums; why.push('rule:text-numbers'); }
  }
  // only topic words, and no act that a model itself takes: a guess, not a choice
  const guess = sure === false && [undefined, 'pick', 'choose', 'enter', 'fill', 'key'].includes(need.asks ?? out.asks);
  return { need: { ...need, ...out }, read: out, why, guess };
}

function scopeOf(need, band) {
  const nums = isObj(need.numbers) ? need.numbers : {};
  const vals = Object.values(nums).filter((v) => typeof v === 'number');
  const s = { ...nums, ...(Array.isArray(need.numbers) ? readNumbers(need.numbers) : {}) };
  for (const k of NEED) if (k !== 'numbers' && need[k] !== undefined) s[k] = need[k];
  s.band = band;
  if (vals.length) s.largest = Math.max(...vals);
  return s;
}

// Values a candidate takes from a list of numbers: the first read rule on it whose when holds.
function readValues(c, need, rules) {
  if (!Array.isArray(need.numbers)) return null;
  const scope = readNumbers(need.numbers);
  for (const r of rules.reads || []) {
    if (!matches(c, r.on || [])) continue;
    if (!passesWhen(r.when, scope)) continue;
    const values = {};
    // $terms: the whole numbers, and the next one when the step between them is the same; $next: 1 when it was added
    const ws = need.numbers.map((x) => numOf(x)).filter((x) => Number.isInteger(x));
    const d = ws.length >= 2 ? ws[1] - ws[0] : null;
    const same = d !== null && ws.every((x, i) => i === 0 || x - ws[i - 1] === d);
    const special = { $terms: same ? [...ws, ws[ws.length - 1] + d] : ws, $next: same ? 1 : 0 };
    for (const [k, e] of Object.entries(r.values || {})) values[k] = String(e) in special ? special[String(e)] : compile(String(e))(scope);
    return { values, rule: r.id };
  }
  return { values: {}, rule: null };
}

// A rule's "when": missing names make it not apply.
const holds = (expr, scope) => (expr ? !!compile(expr)(scope) : true);
const passesWhen = (expr, scope) => (!expr ? true : refs(expr).some((n) => scope[n.split('.')[0]] === undefined) ? false : !!compile(expr)(scope));
// A gate's "test": missing names mean not enough is known to strike.
const passes = (expr, scope) => (refs(expr).some((n) => scope[n.split('.')[0]] === undefined) ? true : !!compile(expr)(scope));

const matches = (cand, ids) => ids.some((x) => { const s = bare(x); return s === cand.type || s === `${cand.type}.${cand.variant}`; });

/** The first named gate (a circle in sevenths, a number line for a fraction below grade 5) that rules a variant out for a need, or null. */
export function ruledOut(type, variant, need, values, rules = {}) {
  const scope = scopeOf(need, bandOf(need, rules));
  const local = { ...scope, ...values };
  return (rules.gates || []).find((g) => !g.builtin && matches({ type, variant }, g.on || []) && holds(g.when, scope)
    && ((g.test && !passes(g.test, local)) || Object.entries(g.oneOf || {}).some(([k, ok]) => local[k] !== undefined && !ok.includes(local[k])))) || null;
}

function serves(card, variant, facet, value) {
  const inList = (s) => s && Array.isArray(s[facet]) && s[facet].map(bare).includes(value);
  return inList(card.serves) || inList(variant.serves);
}

// Values a candidate takes from the need: need.numbers keys that are its params, in param order.
function bind(card, variantId, numbers) {
  const defs = paramDefs(card, variantId);
  const values = {};
  for (const n of Object.keys(defs)) if (isObj(numbers) && numbers[n] !== undefined) values[n] = numbers[n];
  return { defs, values };
}

function valueProblems(card, variantId, defs, values, lib) {
  for (const [n, v] of Object.entries(values)) {
    const bad = checkValue(defs[n], v, lib);
    if (bad) return `${n}: ${bad[0]}`;
  }
  const scope = { variant: variantId };
  for (const [n, d] of Object.entries(defs)) if (d.default !== undefined) scope[n] = d.default;
  Object.assign(scope, values);
  for (const r of card.rules || []) {
    if (r.variants && !r.variants.includes(variantId)) continue;
    try {
      if (refs(r.test).some((n) => scope[n.split('.')[0]] === undefined)) continue;
      if (!compile(r.test)(scope)) return r.message || `${r.id} does not hold`;
    } catch { /* a broken card rule is validate's to report */ }
  }
  return null;
}

// The layout by intent: a preset (base/layout.json) -> its frame, flow, settings and kind.
// actsOnModel: the learner's act lands on the chosen model itself (its parts or the whole), so Max asks and the
// model is the answer surface (CC ch 3 voice-led S03); a stem layout is only for an answer given off the model.
function pickPreset(need, rules, lib, top) {
  const scope = scopeOf(need, undefined);
  const v = top && top.card && (top.card.variants || {})[top.variant];
  const verbs = ((v && v.verbs) || []).map((x) => bare(typeof x === 'string' ? x : x.id));
  scope.actsOnModel = !!verbs.length && (!need.asks || verbs.includes(bare(need.asks)));
  const r = (rules.presets || []).find((x) => holds(x.when, scope));
  const preset = r && (!lib.presets || lib.presets[r.preset]) ? r.preset : 'stage';
  return { preset, rule: r ? r.id : null };
}

/** The board fields a preset stands for: frame, flow, settings, kind (spec/layout.md §9). */
export function presetFields(lib, preset) {
  const p = (lib.presets || {})[preset] || {};
  const out = { frame: p.frame || 'stack', flow: p.flow || 'one' };
  if (p.frameSettings) out.frameSettings = { ...p.frameSettings };
  if (p.kind) out.kind = p.kind;
  return out;
}

// The answer a learner step starts with: its verb's typed shape (base/verbs.json), filled where the need says it.
// Every candidate is put through checkAnswer (the table check:answer-shape reads), so route never proposes an
// answer check refuses: a reach test "ans.k == expr" gives its own candidate (count on counting is every thing).
function answerSkeleton(entry, verb, choice, need, card, onPart) {
  if (!entry) return null;
  const keys = Object.keys(entry.answer || {});
  const nums = Array.isArray(need.numbers) ? readNumbers(need.numbers) : {};
  const defs = paramDefs(card, choice.variant);
  const v = { ...Object.fromEntries(Object.entries(defs).filter(([, d]) => d.default !== undefined).map(([n, d]) => [n, d.default])), ...(choice.values || {}) };
  const vdef = (card.variants || {})[choice.variant] || {};
  const partCount = (part) => {
    const ex = (vdef.counts || {})[part];
    if (ex === undefined) return Infinity;
    try { const n = Number(compile(String(ex))(v)); return Number.isFinite(n) ? n : Infinity; } catch { return Infinity; }
  };
  const cands = [];
  if (keys.includes('value') && nums.fractions && ['place', 'pick'].includes(verb)) cands.push({ value: `${nums.num}/${nums.den}` });
  if (keys.includes('count') && verb === 'shade' && v.numerator !== undefined) cands.push({ count: v.numerator });
  if (keys.includes('value') && verb === 'fill' && Array.isArray(v.terms) && Number.isInteger(v.shown) && v.shown < v.terms.length) cands.push({ value: v.terms[v.shown] });
  for (const r of entry.reach || []) {
    const m = /^\s*ans\.([A-Za-z_]+)\s*==\s*(.+?)\s*$/.exec(r.test);
    if (!m || /\bans\./.test(m[2]) || !keys.includes(m[1])) continue;
    const nparts = {};
    for (const q of m[2].matchAll(/nparts\.([A-Za-z_]+)/g)) nparts[q[1]] = partCount(q[1].replace(/_/g, '-'));
    try { const x = compile(m[2])({ ...v, variant: choice.variant, nparts }); if (Number.isFinite(x)) cands.push({ [m[1]]: x }); } catch { /* not this one */ }
  }
  const ctx = { values: v, variantId: choice.variant, onPart, compile, partCount };
  for (const c of cands) if (!checkAnswer(entry, c, ctx).length) return c;
  return { [keys[0]]: null };
}

// Values a component needs so its verb can be acted on at all: a reach test with no answer in it,
// "name == 'x'" (tap == 'place') or a bare flag (pickable), is made true.
function verbValues(entry, defs) {
  const out = {};
  for (const r of (entry && entry.reach) || []) {
    if (r.needs) continue;
    const eq = /^\s*([A-Za-z_]+)\s*==\s*'([^']*)'\s*$/.exec(r.test);
    const flag = /^\s*([A-Za-z_]+)\s*$/.exec(r.test);
    if (eq && defs[eq[1]]) out[eq[1]] = eq[2];
    else if (flag && defs[flag[1]]) out[flag[1]] = true;
  }
  return out;
}

function boardSkeleton(need, band, choice, card, lib) {
  const variant = card.variants[choice.variant];
  const id = choice.type.replace(/[^a-z0-9]+/g, '-');
  const verbs = (variant.verbs || []).map((v) => bare(typeof v === 'string' ? v : v.id));
  const asks = need.asks && verbs.includes(bare(need.asks)) ? bare(need.asks) : null;
  const verb = asks || ((need.moment === 'try' || need.moment === 'check') && verbs.length ? verbs[0] : null);
  const entry = verb ? answerEntry(lib.verbs, choice.type, choice.variant, verb) : null;
  const values = { ...choice.values, ...verbValues(entry, paramDefs(card, choice.variant)) };
  const comp = { id, slot: choice.slot, type: choice.type, variant: choice.variant, values, role: 'explanation', focus: true };
  const steps = [{ id: 'look', by: 'app', line: '', do: [{ move: 'enter', target: { id } }] }];
  const fill = ['$.claim', '$.steps[0].line'];
  let shape;
  const spec = { ccr: 1, key: need.key || `${id}-${choice.variant}`, band: band || 'middle', profile: 'learn', ...presetFields(lib, choice.preset) };
  if (need.moment) spec.moment = need.moment;
  spec.claim = '';
  if (verb) {
    // a learner step: the question as the footer cue (L3; it never repeats the step's line), the verb,
    // its typed answer, and the ladder (reply, hints) and right line to write
    spec.footer = { cue: '' };
    const on = entry && entry.part ? { id, part: entry.part } : id;
    steps.push({ id: verb, by: 'learner', line: '', expect: { verb, on, answer: answerSkeleton(entry, verb, { ...choice, values }, need, card, entry && entry.part) },
      ladder: { reply: '', hints: [''], show: 'auto' }, right: { line: '' } });
    fill.push('$.footer.cue', '$.steps[1].line', '$.steps[1].expect.answer', '$.steps[1].ladder.reply', '$.steps[1].ladder.hints', '$.steps[1].right.line');
    if (entry) {
      shape = answerShape(entry, verb, `${choice.type}.${choice.variant}`);
      const says = (entry.reach || []).filter((r) => r.needs).map((r) => r.says);
      if (says.length) shape += `; ${says.join('; ')}`;
    }
  }
  Object.assign(spec, { components: [comp], steps });
  return { spec, fill, answer: shape };
}

function holeSkeleton(def, value) {
  if (value !== undefined) return value;
  switch (def.kind) {
    case 'component': return null;
    case 'list': return [];
    case 'object': return Object.fromEntries((def.keys || []).map((k) => [k, '']));
    case 'string': return '';
    default: return null;
  }
}

// The slot a hole lands in: find { $hole: name, slot } in the template.
function holeSlot(node, name) {
  if (Array.isArray(node)) { for (const x of node) { const r = holeSlot(x, name); if (r) return r; } return null; }
  if (!isObj(node)) return null;
  if (node.$hole === name && node.slot) return node.slot;
  for (const v of Object.values(node)) { const r = holeSlot(v, name); if (r) return r; }
  return null;
}

function routeWidget(need, lib, band) {
  const wid = bare(need.widget);
  const w = lib.widgets[wid];
  if (!w) return refuse(`widget "${need.widget}" is not defined`, `ask:widget-${wid}`, { widgets: Object.keys(lib.widgets) });
  const holes = w.holes || {};
  const compHole = Object.keys(holes).find((k) => holes[k].kind === 'component');
  const why = ['rule:widget-first'];
  const filled = {};
  const tpl = w.template || {};
  let choice = { widget: wid, frame: tpl.frame || 'stack', flow: tpl.flow || 'one' };
  if (compHole) {
    const def = holes[compHole];
    const fits = def.fits || [];
    if (need.object !== undefined) {
      const o = typeof need.object === 'string'
        ? { type: need.object.split('.')[0], variant: need.object.split('.').slice(1).join('.') || undefined }
        : { ...need.object };
      const card = lib.cards[bare(o.type || '')];
      if (!o.variant && card && Object.keys(card.variants || {}).length === 1) o.variant = Object.keys(card.variants)[0];
      if (!matches({ type: o.type, variant: o.variant }, fits)) {
        return refuse(`${o.type}${o.variant ? '.' + o.variant : ''} does not fit the ${wid} ${compHole} hole`, `ask:widget-fit-${wid}`, { rule: 'rule:widget-fits', fits });
      }
      if (!card || !(card.variants || {})[o.variant]) return refuse(`${o.type}.${o.variant} is not defined`, `ask:component-${o.type}`, { fits });
      const { defs, values } = bind(card, o.variant, need.numbers);
      Object.assign(values, o.values || {});
      const bad = valueProblems(card, o.variant, defs, values, lib);
      if (bad) return refuse(`${o.type}.${o.variant}: ${bad}`, `ask:component-${o.type}`, { rule: 'rule:values-valid', fits });
      const ordered = {};
      for (const n of Object.keys(defs)) if (values[n] !== undefined) ordered[n] = values[n];
      filled[compHole] = { type: o.type, variant: o.variant, values: ordered };
      choice = { ...choice, type: o.type, variant: o.variant, values: ordered, slot: holeSlot(w.template, compHole) };
      why.push('rule:widget-fits');
    } else {
      choice.fits = fits;
    }
  }
  const skeleton = { ccr: 1, widget: wid, band: band || 'middle', holes: {} };
  if (need.key) skeleton.key = need.key;
  const required = Object.keys(holes).filter((k) => holes[k].optional !== true);
  for (const k of required) skeleton.holes[k] = holeSkeleton(holes[k], filled[k]);
  const fill = required.filter((k) => filled[k] === undefined).map((k) => `$.holes.${k}`);
  const optional = Object.keys(holes).filter((k) => holes[k].optional === true);
  return { choice, why, skeleton, fill, optional, holes: Object.fromEntries(Object.entries(holes).map(([k, d]) => [k, d.means || d.kind])) };
}

// Kit widgets that serve every facet the need gives (their widget.json serves; a visual may also be the kit id).
// Rebuilt kits before classic ones (ruling K7: the old look, larger applets), then id order.
function kitCandidates(need, lib, facets) {
  const out = [];
  for (const w of Object.values(lib.widgets || {})) {
    if (w.tier !== 'kit') continue;
    const id = bare(w.widget), sv = w.serves || {};
    const ok = facets.every(([k, facet]) => {
      const want = bare(need[k]);
      if (k === 'visual' && want === id) return true;
      return Array.isArray(sv[facet]) && sv[facet].map(bare).includes(want);
    });
    if (!ok) continue;
    const cl = ((w.template || {}).components || []).find((c) => bare(c.type || '') === 'classic');
    out.push({ widget: `kit:${id}`, chapter: id.split('/')[0], classic: cl ? (cl.variant === 'page' ? 'page' : 'piece') : null, line: w.purpose });
  }
  return out.sort((a, b) => (!!a.classic - !!b.classic) || (a.widget < b.widget ? -1 : 1));
}
const CLASSIC_SAYS = {
  piece: 'a classic kit: the old Content Canvas 2.5.0 look, and its applet carries the old runtime (about 2 MB more)',
  page: 'a classic page kit: a content-kit teacher page, light only, not yet in an offline bundle',
};
function kitEntry(k, own) {
  const why = [own ? `chapter ${k.chapter}'s own kit` : `from chapter ${k.chapter}`];
  if (k.classic) why.push(CLASSIC_SAYS[k.classic]);
  return { widget: k.widget, chapter: k.chapter, ...(k.classic ? { classic: k.classic } : {}), why: why.join('; '), line: k.line };
}

/** route(need, lib) -> choice or refusal. lib.rules is router/rules.json. */
export function route(need, lib) {
  const rules = lib.rules || {};
  if (!isObj(need)) return refuse('a need is an object of ids', 'ask:need', { fields: NEED });
  const unknown = Object.keys(need).filter((k) => !NEED.includes(k)).sort();
  if (unknown.length) return refuse(`unknown need field(s): ${unknown.join(', ')}`, 'ask:need', { fields: NEED, means: NEED_MEANS });
  if (need.text !== undefined) {
    if (typeof need.text !== 'string') return refuse('text is a sentence about the need', 'ask:need', { fields: NEED, means: NEED_MEANS });
    const tx = textNeed(need, rules.text);
    const r = route(Object.fromEntries(Object.entries(tx.need).filter(([k]) => k !== 'text')), lib);
    const fromText = { read: tx.read, rules: tx.why };
    if (tx.guess && !r.refused) return refuse('the text names a topic, not a picture: choose one of the nearest', 'ask:need', { guess: r.choice ? `${r.choice.type || r.choice.widget}.${r.choice.variant || ''}` : undefined, fields: ['visual', 'widget'], fromText });
    if (r.refused) return { refused: { ...r.refused, fromText } };
    return { ...r, why: [...tx.why, ...(r.why || [])], fromText };
  }
  const band = bandOf(need, rules);
  const scope = scopeOf(need, band);

  for (const r of rules.refuse || []) {
    if (holds(r.when, scope)) return refuse(r.reason, r.ask, { rule: r.id, fix: r.fix });
  }
  if (need.widget) return routeWidget(need, lib, band);

  const facets = FACETS.filter(([k]) => need[k] !== undefined);
  if (!facets.length) return refuse('the need names no model, visual or idea (or widget)', 'ask:need', { fields: ['widget', 'model', 'visual', 'idea'] });

  const comp = routeComponents(need, lib, rules, band, scope, facets);
  const kits = kitCandidates(need, lib, facets);
  const ch = need.chapter ? String(need.chapter).toUpperCase() : null;
  const own = ch ? kits.filter((k) => k.chapter === ch) : [];
  const take = (k, rule, isOwn) => {
    const r = routeWidget({ ...need, widget: k.widget }, lib, band);
    if (r.refused) return null;
    const rest = kits.filter((x) => x !== k).map((x) => kitEntry(x, x.chapter === ch));
    const others = comp.refused ? [] : [`${comp.choice.type}.${comp.choice.variant}`, ...(comp.others || [])];
    return { ...r, why: [rule, ...r.why.filter((x) => x !== 'rule:widget-first')], kit: kitEntry(k, isOwn), others, ...(rest.length ? { kits: rest } : {}) };
  };
  if (own.length) { const r = take(own[0], 'rule:kit-chapter-first', true); if (r) return r; }
  if (comp.refused) {
    for (const k of kits) { const r = take(k, 'rule:kit-other-chapter', false); if (r) return { ...r, ...(comp.refused.struck ? { struck: comp.refused.struck } : {}) }; }
    return comp;
  }
  return kits.length ? { ...comp, kits: kits.map((k) => kitEntry(k, false)) } : comp;
}

// Components that serve the need: candidates from the cards' serves, struck by gates, ordered by defaults.
function routeComponents(need, lib, rules, band, scope, facets) {
  // Candidates: every (type, variant) the given facets all match.
  const cands = [];
  for (const card of Object.values(lib.cards)) {
    if (card.kit) continue; // a kit's own picture is reached through its kit widget (kitCandidates), never alone
    for (const [vid, variant] of Object.entries(card.variants || {})) {
      const ok = facets.every(([k, facet]) => {
        const want = bare(need[k]);
        if (k === 'visual' && (want === card.type || want === `${card.type}.${vid}`)) return true;
        return serves(card, variant, facet, want);
      });
      if (ok) cands.push({ type: bare(card.type), variant: vid, card, vdef: variant });
    }
  }
  if (!cands.length) {
    const f = facets.map(([k]) => `${k} "${need[k]}"`).join(' and ');
    return refuse(`no component serves ${f}`, `ask:component-for-${bare(need[facets[0][0]])}`, { compose: COMPOSE });
  }

  // Gates strike candidates.
  const struck = [];
  const alive = cands.filter((c) => {
    const { defs, values } = bind(c.card, c.variant, need.numbers);
    const read = readValues(c, need, rules);
    if (read) { Object.assign(values, read.values); c.read = read.rule; }
    c.defs = defs; c.values = values;
    for (const g of rules.gates || []) {
      let bad = false;
      if (g.builtin === 'bands') {
        const bands = c.vdef.bands || c.card.bands;
        bad = !!(band && Array.isArray(bands) && !bands.includes(band));
      } else if (g.builtin === 'numbers-bind') {
        bad = ((isObj(need.numbers) && Object.keys(need.numbers).length > 0) || (Array.isArray(need.numbers) && need.numbers.length > 0)) && Object.keys(values).length === 0;
        // numbers written inside its own lines have no value to bind to: named outright, it stays and the lines are the seat's to write
        const id = `${c.type}.${c.variant}`, hole = (g.writes || {})[id];
        if (bad && hole && bare(need.visual || '') === id) bad = false;
      } else if (g.builtin === 'values') {
        bad = !!valueProblems(c.card, c.variant, defs, values, lib);
      } else {
        if (g.on && !matches(c, g.on)) continue;
        if (!holds(g.when, scope)) continue;
        const local = { ...scope, ...values };
        if (g.oneOf) for (const [n, allowed] of Object.entries(g.oneOf)) if (local[n] !== undefined && !allowed.includes(local[n])) bad = true;
        if (g.test && !passes(g.test, local)) bad = true;
      }
      if (bad) { struck.push({ candidate: `${c.type}.${c.variant}`, rule: g.id, why: g.why }); return false; }
    }
    return true;
  });
  if (!alive.length) {
    return refuse('every candidate was struck by a gate', `ask:component-for-${bare(need[facets[0][0]])}`, { struck, compose: COMPOSE });
  }

  // Defaults order the rest; ties fall to card order, then variant order (already the list order).
  const firstDefault = (c) => {
    const rs = rules.defaults || [];
    for (let i = 0; i < rs.length; i++) if (holds(rs[i].when, scope) && matches(c, rs[i].prefer || [])) return i;
    return Infinity;
  };
  alive.forEach((c, i) => { c.rank = firstDefault(c); c.order = i; });
  alive.sort((a, b) => a.rank - b.rank || a.order - b.order);
  const top = alive[0];

  const { preset, rule: layoutRule } = pickPreset(need, rules, lib, top);
  const choice = { type: top.type, variant: top.variant, values: top.values, preset, ...presetFields(lib, preset), slot: 'v1' };
  const why = [`rule:serves-${facets.map(([k]) => k).join('-')}`];
  if (top.rank !== Infinity) why.push(rules.defaults[top.rank].id);
  else why.push('rule:card-order');
  if (top.read) why.push(top.read);
  for (const s of struck) if (!why.includes(s.rule)) why.push(s.rule);
  if (layoutRule) why.push(layoutRule);
  const { spec, fill, answer } = boardSkeleton(need, band, choice, top.card, lib);
  // left empty, never the card's sample lines: check refuses the board until they are written
  const hole = ((rules.gates || []).find((g) => g.writes) || { writes: {} }).writes[`${top.type}.${top.variant}`];
  if (hole && top.values[hole] === undefined) { spec.components[0].values[hole] = []; fill.unshift(`$.components[0].values.${hole}`); }
  const others = alive.slice(1, 4).map((c) => `${c.type}.${c.variant}`);
  return { choice, why, skeleton: spec, fill, ...(answer ? { answer } : {}), others, struck };
}

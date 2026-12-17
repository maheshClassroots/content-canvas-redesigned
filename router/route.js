// route(need, lib) -> { choice, why, skeleton, fill } or { refused: { reason, ask, ... } }.
// Pure and deterministic: no clock, no randomness, no I/O; key order in the need never matters.
// Widget first; else candidates from the cards' serves, struck by gates, ordered by defaults
// (rules order), then card order, then variant order. No numeric scores (D2).

import { compile, refs } from '../runtime/expr.js';
import { checkValue, paramDefs } from '../runtime/validate.js';
import { bare } from '../runtime/lib.js';
import { answerEntry, answerShape, numOf } from '../runtime/resolve.js';

const NEED = ['widget', 'object', 'model', 'visual', 'idea', 'asks', 'form', 'whole', 'given', 'numbers', 'grade', 'band', 'moment', 'key'];
const FACETS = [['model', 'maths-model'], ['visual', 'visual-model'], ['idea', 'idea']];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const refuse = (reason, ask, extra = {}) => ({ refused: { reason, ask, ...extra } });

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
    for (const [k, e] of Object.entries(r.values || {})) values[k] = compile(String(e))(scope);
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

function pickLayout(need, rules, lib) {
  const scope = scopeOf(need, undefined);
  for (const r of rules.layouts || []) {
    if (!holds(r.when, scope)) continue;
    let layout = r.layout;
    if (lib.layouts && !lib.layouts[layout]) {
      layout = Object.keys(lib.layouts).find((id) => (lib.layouts[id].slots || {}).model) || layout;
    }
    return { layout, rule: r.id };
  }
  return { layout: 'stage', rule: null };
}

// The answer a learner step starts with: its verb's typed shape (base/verbs.json), filled where the need says it.
function answerSkeleton(entry, verb, choice, need) {
  if (!entry) return null;
  const keys = Object.keys(entry.answer || {});
  const nums = Array.isArray(need.numbers) ? readNumbers(need.numbers) : {};
  const v = choice.values || {};
  if (keys.includes('value') && nums.fractions && ['place', 'pick'].includes(verb)) return { value: `${nums.num}/${nums.den}` };
  if (keys.includes('count') && v.perGroup !== undefined && choice.type === 'counting') return { count: v.perGroup };
  if (keys.includes('count') && verb === 'shade' && v.numerator !== undefined) return { count: v.numerator };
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
  const spec = { ccr: 1, key: need.key || `${id}-${choice.variant}`, band: band || 'middle', profile: 'learn', layout: choice.layout };
  if (need.moment) spec.moment = need.moment;
  spec.claim = '';
  if (verb) {
    // a learner step: the question shown in the header (a stage board does not draw the claim), the verb,
    // its typed answer, and the ladder (reply, hints) and right line to write
    spec.header = { caption: '' };
    const on = entry && entry.part ? { id, part: entry.part } : id;
    steps.push({ id: verb, by: 'learner', line: '', expect: { verb, on, answer: answerSkeleton(entry, verb, { ...choice, values }, need) },
      ladder: { reply: '', hints: [''], show: 'auto' }, right: { line: '' } });
    fill.push('$.header.caption', '$.steps[1].line', '$.steps[1].expect.answer', '$.steps[1].ladder.reply', '$.steps[1].ladder.hints', '$.steps[1].right.line');
    if (entry) shape = answerShape(entry, verb, `${choice.type}.${choice.variant}`);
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
  let choice = { widget: wid, layout: (w.template || {}).layout };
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

/** route(need, lib) -> choice or refusal. lib.rules is router/rules.json. */
export function route(need, lib) {
  const rules = lib.rules || {};
  if (!isObj(need)) return refuse('a need is an object of ids', 'ask:need', { fields: NEED });
  const unknown = Object.keys(need).filter((k) => !NEED.includes(k)).sort();
  if (unknown.length) return refuse(`unknown need field(s): ${unknown.join(', ')}`, 'ask:need', { fields: NEED });
  const band = bandOf(need, rules);
  const scope = scopeOf(need, band);

  for (const r of rules.refuse || []) {
    if (holds(r.when, scope)) return refuse(r.reason, r.ask, { rule: r.id, fix: r.fix });
  }
  if (need.widget) return routeWidget(need, lib, band);

  const facets = FACETS.filter(([k]) => need[k] !== undefined);
  if (!facets.length) return refuse('the need names no model, visual or idea (or widget)', 'ask:need', { fields: ['widget', 'model', 'visual', 'idea'] });

  // Candidates: every (type, variant) the given facets all match.
  const cands = [];
  for (const card of Object.values(lib.cards)) {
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
    return refuse(`no component serves ${f}`, `ask:component-for-${bare(need[facets[0][0]])}`);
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
    return refuse('every candidate was struck by a gate', `ask:component-for-${bare(need[facets[0][0]])}`, { struck });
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

  const { layout, rule: layoutRule } = pickLayout(need, rules, lib);
  const choice = { type: top.type, variant: top.variant, values: top.values, layout, slot: 'model' };
  const why = [`rule:serves-${facets.map(([k]) => k).join('-')}`];
  if (top.rank !== Infinity) why.push(rules.defaults[top.rank].id);
  else why.push('rule:card-order');
  if (top.read) why.push(top.read);
  for (const s of struck) if (!why.includes(s.rule)) why.push(s.rule);
  if (layoutRule) why.push(layoutRule);
  const { spec, fill, answer } = boardSkeleton(need, band, choice, top.card, lib);
  const others = alive.slice(1, 4).map((c) => `${c.type}.${c.variant}`);
  return { choice, why, skeleton: spec, fill, ...(answer ? { answer } : {}), others, struck };
}

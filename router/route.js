// route(need, lib) -> { choice, why, skeleton, fill } or { refused: { reason, ask, ... } }.
// Pure and deterministic: no clock, no randomness, no I/O; key order in the need never matters.
// Widget first; else candidates from the cards' serves, struck by gates, ordered by defaults
// (rules order), then card order, then variant order. No numeric scores (D2).

import { compile, refs } from '../runtime/expr.js';
import { checkValue, paramDefs } from '../runtime/validate.js';
import { bare } from '../runtime/lib.js';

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

function scopeOf(need, band) {
  const nums = isObj(need.numbers) ? need.numbers : {};
  const vals = Object.values(nums).filter((v) => typeof v === 'number');
  const s = { ...nums };
  for (const k of NEED) if (k !== 'numbers' && need[k] !== undefined) s[k] = need[k];
  s.band = band;
  if (vals.length) s.largest = Math.max(...vals);
  return s;
}

// A rule's "when": missing names make it not apply.
const holds = (expr, scope) => (expr ? !!compile(expr)(scope) : true);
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

function boardSkeleton(need, band, choice, card) {
  const variant = card.variants[choice.variant];
  const id = choice.type.replace(/[^a-z0-9]+/g, '-');
  const comp = { id, slot: choice.slot, type: choice.type, variant: choice.variant, values: choice.values, role: 'explanation', focus: true };
  const steps = [{ id: 'look', by: 'app', line: '', do: [{ move: 'enter', target: { id } }] }];
  const fill = ['$.claim', '$.steps[0].line'];
  const verbs = (variant.verbs || []).map((v) => bare(typeof v === 'string' ? v : v.id));
  if ((need.moment === 'try' || need.moment === 'check') && verbs.length) {
    steps.push({ id: 'ask', by: 'learner', line: '', expect: { verb: verbs[0], on: id, answer: null },
      ladder: { reply: '', show: 'auto' }, right: { line: '' } });
    fill.push('$.steps[1].line', '$.steps[1].expect.answer', '$.steps[1].ladder.reply', '$.steps[1].right.line');
  }
  const spec = { ccr: 1, key: need.key || `${id}-${choice.variant}`, band: band || 'middle', profile: 'learn', layout: choice.layout };
  if (need.moment) spec.moment = need.moment;
  Object.assign(spec, { claim: '', components: [comp], steps });
  return { spec, fill };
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
    c.defs = defs; c.values = values;
    for (const g of rules.gates || []) {
      let bad = false;
      if (g.builtin === 'bands') {
        const bands = c.vdef.bands || c.card.bands;
        bad = !!(band && Array.isArray(bands) && !bands.includes(band));
      } else if (g.builtin === 'numbers-bind') {
        bad = isObj(need.numbers) && Object.keys(need.numbers).length > 0 && Object.keys(values).length === 0;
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
  for (const s of struck) if (!why.includes(s.rule)) why.push(s.rule);
  if (layoutRule) why.push(layoutRule);
  const { spec, fill } = boardSkeleton(need, band, choice, top.card);
  const others = alive.slice(1, 4).map((c) => `${c.type}.${c.variant}`);
  return { choice, why, skeleton: spec, fill, others, struck };
}

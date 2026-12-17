// Static validation (architecture §10, acceptance A). No DOM.
// validate(spec, lib) -> [{ check, severity, path, message, fix }].
// A collection missing from lib (undefined) skips the checks that need it.

import { compile, refs } from './expr.js';
import { notationErrors } from './text.js';
import { tryExpand, holePath } from './expand.js';
import { bare, isObj, paramDefs, resolveComponent, answerEntry, answerShape, checkAnswer, numOf } from './resolve.js';

export { paramDefs, resolveComponent };

const TOP = ['ccr', 'key', 'band', 'profile', 'layout', 'layoutSettings', 'moment', 'claim', 'header', 'footer', 'components', 'steps'];
const REQUIRED = ['ccr', 'key', 'band', 'layout', 'components', 'steps'];
const COMP = ['id', 'slot', 'type', 'variant', 'values', 'preset', 'role', 'focus', 'hue', 'compare'];
const STEP = ['id', 'by', 'line', 'do', 'expect', 'ladder', 'right'];
const LADDER = ['reply', 'hints', 'show'];
const SETTINGS = ['mirror', 'zones', 'arrangement'];
const ACTS = { move: ['target', 'args', 'stressed'], state: ['target', 'flag'], set: [], text: [], sound: [], together: [] };
const MOMENTS = ['introduce', 'model', 'try', 'check'];
const BY = ['app', 'learner', 'tutor'];
const INFO = ['context', 'explanation', 'instruction'];
const D4_STATES = ['default', 'selected', 'correct', 'wrong', 'muted', 'disabled', 'emphasis', 'attention', 'revealed', 'complete'];
const FLAGS = ['revealed', 'complete'];
const GOLD_MOVES = ['highlight', 'ring', 'flash']; // D13, used when moves.json flags none
// Band reading ceilings (words per text slot / items / steps; steps unused here), used when bands.json has none.
const CEILINGS = { early: [8, 5, 1], middle: [20, 8, 3], upper: [28, 12, 5], senior: [38, 16, 7] };
const HEADER_WORDS = 12;
const TABLE_ROWS = 5; // D15

const list = (x) => (Array.isArray(x) ? x.map((e) => (typeof e === 'string' ? bare(e) : bare(e.id || e.name))) : Object.keys(x || {}));
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/** Check one value against its param definition. Returns [message, fix] or null. */
export function checkValue(def, v, lib) {
  const range = (n) => {
    if (def.min != null && n < def.min) return [`${n} is below the least, ${def.min}`, `Use ${def.min} or more.`];
    if (def.max != null && n > def.max) return [`${n} is above the most, ${def.max}`, `Use ${def.max} or less.`];
    return null;
  };
  switch (def.type) {
    case 'integer': return Number.isInteger(v) ? range(v) : [`${JSON.stringify(v)} is not a whole number`, 'Give an integer.'];
    case 'number': return typeof v === 'number' && Number.isFinite(v) ? range(v) : [`${JSON.stringify(v)} is not a number`, 'Give a number.'];
    case 'boolean': return typeof v === 'boolean' ? null : [`${JSON.stringify(v)} is not true or false`, 'Give true or false.'];
    case 'string':
      if (typeof v !== 'string') return [`${JSON.stringify(v)} is not text`, 'Give a string.'];
      if (def.maxLength && v.length > def.maxLength) return [`"${v}" is ${v.length} characters, at most ${def.maxLength}`, `Cut it to ${def.maxLength} characters or fewer.`];
      return null;
    case 'enum': return (def.values || []).includes(v) ? null : [`${JSON.stringify(v)} is not on the menu`, `Pick one of: ${(def.values || []).join(', ')}.`];
    case 'fraction': {
      const m = /^(\d+)\/(\d+)$/.exec(String(v));
      if (!m || Number(m[2]) === 0) return [`${JSON.stringify(v)} is not a fraction like "3/4"`, 'Write it as "a/b" with b above 0.'];
      return null;
    }
    case 'hue':
      if (typeof v !== 'string') return [`${JSON.stringify(v)} is not a hue name`, 'Give a hue name.'];
      if (lib.hues && !lib.hues.includes(v)) return [`"${v}" is not a base hue`, `Use one of: ${lib.hues.join(', ')}.`];
      return null;
    case 'list': {
      if (!Array.isArray(v)) return [`${JSON.stringify(v)} is not a list`, 'Give a list.'];
      if (def.maxItems != null && v.length > def.maxItems) return [`${v.length} items, the most is ${def.maxItems}`, `Keep ${def.maxItems} or fewer.`];
      if (def.minItems != null && v.length < def.minItems) return [`${v.length} items, the least is ${def.minItems}`, `Give ${def.minItems} or more.`];
      const of = typeof def.of === 'string' ? { type: def.of } : def.of;
      if (of) for (let i = 0; i < v.length; i++) {
        const r = checkValue(of, v[i], lib);
        if (r) return [`item ${i}: ${r[0]}`, r[1], i];
      }
      return null;
    }
    default: return null;
  }
}

function layoutOf(lib, id) {
  if (!lib.layouts) return undefined;
  if (lib.layouts[id]) return lib.layouts[id];
  return Object.values(lib.layouts).find((l) => (l.aliases || []).some((a) => bare(a) === id || a === id)) || null;
}

/** validate(spec, lib) -> errors. A widget instance ({ widget, holes }) is expanded first. */
export function validate(spec, lib = {}) {
  lib = { cards: {}, widgets: {}, ...lib };
  if (isObj(spec) && spec.widget) {
    const w = lib.widgets[bare(spec.widget)];
    if (!w) return [{ check: 'check:id-defined', severity: 'error', path: '$.widget', message: `widget "${spec.widget}" is not defined`, fix: `Use one of: ${Object.keys(lib.widgets).join(', ') || '(none yet)'}.` }];
    const { spec: board, errors, map } = tryExpand(w, spec);
    if (errors.length) return errors;
    // errors found on the expanded board are reported at the hole the seat wrote ($.holes.working[1]); board: where it landed
    return validate(board, lib).map((e) => {
      const at = holePath(map, e.path);
      if (at === e.path) return e;
      const message = e.check === 'check:param-bounds' ? e.message.replace(/^[\w-]+(\[\d+\])?:/, `${at.slice(2)}:`) : e.message;
      return { ...e, path: at, message, board: e.path };
    });
  }
  const E = [];
  const add = (check, path, message, fix, severity = 'error', extra) => E.push({ check: `check:${check}`, severity, path, message, fix, ...extra });

  // --- check:spec-shape
  if (!isObj(spec)) { add('spec-shape', '$', 'A board spec is a JSON object', 'Start from route or schema("board").'); return E; }
  const layout = layoutOf(lib, spec.layout);
  const slots = layout ? layout.slots || {} : {};
  for (const k of REQUIRED) if (spec[k] === undefined) add('spec-shape', `$.${k}`, `"${k}" is missing`, `Add "${k}".`);
  for (const k of Object.keys(spec)) {
    if (!TOP.includes(k) && !(k in slots)) add('spec-shape', `$.${k}`, `"${k}" is not a board field`, `Remove it. Fields: ${TOP.join(', ')}.`);
  }
  if (spec.ccr !== undefined && spec.ccr !== 1) add('spec-shape', '$.ccr', 'ccr must be 1', 'Set "ccr": 1.');
  if (spec.key !== undefined && (typeof spec.key !== 'string' || !spec.key)) add('spec-shape', '$.key', 'key must be a non-empty string', 'Give a short kebab-case key.');
  if (spec.moment !== undefined && !MOMENTS.includes(spec.moment)) add('id-defined', '$.moment', `moment "${spec.moment}" is not defined`, `Use one of: ${MOMENTS.join(', ')}.`);
  if (spec.layoutSettings !== undefined) {
    if (!isObj(spec.layoutSettings)) add('spec-shape', '$.layoutSettings', 'layoutSettings must be an object', 'Give { mirror, zones, arrangement }.');
    else for (const k of Object.keys(spec.layoutSettings)) if (!SETTINGS.includes(k)) add('spec-shape', `$.layoutSettings.${k}`, `"${k}" is not a layout setting`, `Use: ${SETTINGS.join(', ')}.`);
  }
  const comps = Array.isArray(spec.components) ? spec.components : [];
  const steps = Array.isArray(spec.steps) ? spec.steps : [];
  if (spec.components !== undefined && !Array.isArray(spec.components)) add('spec-shape', '$.components', 'components must be a list', 'Give a list.');
  if (spec.steps !== undefined && !Array.isArray(spec.steps)) add('spec-shape', '$.steps', 'steps must be a list', 'Give a list.');

  // --- board-level ids
  if (spec.band !== undefined && lib.bands && !lib.bands[spec.band]) add('id-defined', '$.band', `band "${spec.band}" is not defined`, `Use one of: ${Object.keys(lib.bands).join(', ')}.`);
  if (spec.profile !== undefined) {
    const known = lib.profiles ? Object.keys(lib.profiles) : ['learn', 'practice'];
    if (!known.includes(spec.profile)) add('id-defined', '$.profile', `profile "${spec.profile}" is not defined`, `Use one of: ${known.join(', ')}.`);
  }
  if (layout && lib.layouts && !lib.layouts[spec.layout]) {
    const now = Object.keys(lib.layouts).find((k) => lib.layouts[k] === layout);
    add('alias', '$.layout', `layout "${spec.layout}" is an old id; it is now "${now}"`, `Write "layout": "${now}".`, 'warn');
  }
  if (spec.layout !== undefined && layout === null) add('id-defined', '$.layout', `layout "${spec.layout}" is not defined`, `Use one of: ${Object.keys(lib.layouts).join(', ')}.`);

  // --- components
  const byId = {};
  const slotUse = {};
  // check:alias: an old type or variant id (a card's or variant's aliases) is read as its new id, with a warn
  const aliases = { type: {}, variant: {} };
  for (const card of Object.values(lib.cards || {})) {
    for (const a of card.aliases || []) if (bare(a) !== card.type) aliases.type[bare(a)] = card.type;
    for (const [vid, v] of Object.entries(card.variants || {})) for (const a of v.aliases || []) aliases.variant[bare(a)] = [card.type, vid];
  }
  function unalias(c, p) {
    const t = bare(c.type), v = c.variant === undefined ? undefined : bare(c.variant).replace(`${t}.`, '');
    const card = (lib.cards || {})[t];
    const hit = v !== undefined && !(card && (card.variants || {})[v]) && aliases.variant[`${t}.${v}`];
    if (hit) {
      add('alias', `${p}.variant`, `"${t}.${v}" is an old id; it is now type "${hit[0]}", variant "${hit[1]}"`, `Write "type": "${hit[0]}", "variant": "${hit[1]}".`, 'warn');
      return { ...c, type: hit[0], variant: hit[1] };
    }
    if (!card && aliases.type[t]) {
      add('alias', `${p}.type`, `type "${t}" is an old id; it is now "${aliases.type[t]}"`, `Write "type": "${aliases.type[t]}".`, 'warn');
      return unalias({ ...c, type: aliases.type[t] }, p);
    }
    return c;
  }
  comps.forEach((c, i) => {
    const p = `$.components[${i}]`;
    if (!isObj(c)) { add('spec-shape', p, 'a component is an object', 'Give { id, slot, type, variant, values }.'); return; }
    for (const k of Object.keys(c)) if (!COMP.includes(k)) add('spec-shape', `${p}.${k}`, `"${k}" is not a component field`, `Use: ${COMP.join(', ')}.`);
    for (const k of ['id', 'slot', 'type']) if (!c[k]) add('spec-shape', `${p}.${k}`, `component "${k}" is missing`, `Add "${k}".`);
    if (c.id && byId[c.id]) add('spec-shape', `${p}.id`, `id "${c.id}" is used twice`, 'Give each component its own id.');
    if (c.role !== undefined && !INFO.includes(c.role)) add('id-defined', `${p}.role`, `role "${c.role}" is not an info role`, `Use one of: ${INFO.join(', ')}.`);
    if (c.focus !== undefined && typeof c.focus !== 'boolean') add('spec-shape', `${p}.focus`, 'focus must be true or false', 'Set focus: true on one component.');
    if (c.hue === 'gold' || (isObj(c.values) && c.values.hue === 'gold')) add('gold-one', `${p}.hue`, 'gold is the "look now" signal, never a thing\'s hue', 'Pick another hue; use the attention state to point at it.');
    // slot
    if (c.slot && layout) {
      const s = slots[c.slot];
      if (!s) add('slot-exists', `${p}.slot`, `layout "${spec.layout}" has no slot "${c.slot}"`, `Use one of: ${Object.keys(slots).join(', ')}.`);
      else {
        slotUse[c.slot] = (slotUse[c.slot] || 0) + 1;
        const cap = s.layer === true ? Infinity : s.layers || 1;
        if (slotUse[c.slot] > cap) add('slot-exists', `${p}.slot`, `slot "${c.slot}" already holds a component`, 'Put it in another slot, or use a layout with more slots.');
      }
    }
    if (c.type) c = unalias(c, p);
    const entry = { i, c, p };
    if (c.id) byId[c.id] = entry;
    if (!c.type) return;
    const card = lib.cards[bare(c.type)];
    if (!card) { add('id-defined', `${p}.type`, `type "${c.type}" is not defined`, `Use one of: ${Object.keys(lib.cards).join(', ') || '(none yet)'}.`); return; }
    if (c.preset !== undefined && !(card.presets || {})[bare(c.preset)]) add('id-defined', `${p}.preset`, `preset "${c.preset}" is not defined for ${card.type}`, `Use one of: ${Object.keys(card.presets || {}).join(', ') || '(none)'}.`);
    const r = resolveComponent(c, card);
    if (!r.variantId) { add('spec-shape', `${p}.variant`, `${card.type} needs a variant`, `Use one of: ${Object.keys(card.variants || {}).join(', ')}.`); return; }
    const variant = (card.variants || {})[r.variantId];
    if (!variant) { add('id-defined', `${p}.variant`, `variant "${r.variantId}" is not defined for ${card.type}`, `Use one of: ${Object.keys(card.variants || {}).join(', ')}.`); return; }
    Object.assign(entry, { card, variant, variantId: r.variantId, defs: r.defs, values: r.values });
    // check:param-bounds
    if (c.values !== undefined && !isObj(c.values)) add('param-bounds', `${p}.values`, 'values must be an object', 'Give { param: value }.');
    checkValues(entry, c.values || {}, `${p}.values`);
    for (const [n, d] of Object.entries(r.defs)) {
      if (d.required && r.values[n] === undefined) add('param-bounds', `${p}.values.${n}`, `${n} is required`, `Give ${n}${d.means ? ` (${d.means})` : ''}.`);
    }
    // check:rule
    for (const rule of card.rules || []) {
      if (rule.variants && !rule.variants.includes(r.variantId)) continue;
      const scope = { ...r.values, variant: r.variantId };
      let ok;
      try {
        if (refs(rule.test).some((n) => scope[n.split('.')[0]] === undefined)) continue;
        ok = compile(rule.test)(scope);
      } catch (e) {
        add('rule', `${p}`, `rule ${rule.id} cannot be read: ${e.message}`, 'Fix the card rule.', 'error', { rule: rule.id });
        continue;
      }
      if (!ok) add('rule', `${p}.values`, rule.message || `${rule.id} does not hold: ${rule.test}`, rule.fix || `Change the values so ${rule.test}.`, 'error', { rule: rule.id });
    }
    // notation in string values: checkValues above
  });

  function checkValues(entry, values, path) {
    for (const [n, v] of Object.entries(values)) {
      const d = entry.defs[n];
      if (!d) { add('param-bounds', `${path}.${n}`, `"${n}" is not on the menu of ${entry.card.type}.${entry.variantId}`, `Use: ${Object.keys(entry.defs).join(', ') || '(no params)'}.`); continue; }
      const bad = checkValue(d, v, lib);
      if (bad && bad[2] !== undefined) add('param-bounds', `${path}.${n}[${bad[2]}]`, `${n}[${bad[2]}]: ${bad[0].replace(/^item \d+: /, '')}`, bad[1]);
      else if (bad) add('param-bounds', `${path}.${n}`, `${n}: ${bad[0]}`, bad[1]);
      // notation in a set's strings too (a widget's worked line lands here): real minus and times
      const maths = d.maths === true || d.notation === 'maths' || bare(entry.card.type) === 'maths-text';
      for (const [s, sp] of Array.isArray(v) ? v.map((x, j) => [x, `${path}.${n}[${j}]`]) : [[v, `${path}.${n}`]]) {
        if (typeof s === 'string') notation(s, sp, maths);
      }
    }
  }

  function notation(s, path, maths = false) {
    const errs = notationErrors(s, { maths });
    if (errs.length) add('notation', path, `${errs[0].message}: "${s}"`, `Write: "${errs[0].fixed}".`);
  }

  // --- text, claim, focus
  const texts = [];
  const textOf = (v, path) => {
    if (typeof v === 'string') { texts.push([v, path]); return; }
    if (isObj(v)) for (const [k, x] of Object.entries(v)) textOf(x, `${path}.${k}`);
  };
  textOf(spec.header, '$.header');
  textOf(spec.footer, '$.footer');
  for (const k of Object.keys(spec)) if (!TOP.includes(k) && k in slots) textOf(spec[k], `$.${k}`);
  for (const [s, path] of texts) notation(s, path);

  if (spec.claim !== undefined) notation(spec.claim, '$.claim');
  if (spec.moment || comps.some((c) => isObj(c) && c.role)) {
    if (typeof spec.claim !== 'string' || !spec.claim.trim()) add('claim', '$.claim', 'a board with a moment or roles carries one claim', 'Write the one sentence the board shows.');
    else if (spec.claim.trim().split(/[.!?](?:\s+|$)/).filter((x) => x.trim()).length > 1) add('claim', '$.claim', 'the claim is more than one sentence', 'Keep one sentence.');
  }
  const focus = comps.filter((c) => isObj(c) && c.focus === true);
  if (focus.length > 1) add('focus-one', '$.components', `${focus.length} components are the focus`, 'Set focus: true on one component only.');
  else if (focus.length === 0 && comps.length > 1) add('focus-one', '$.components', 'no component is the focus', 'Set focus: true on the one the board is about.');

  // --- steps
  const learnerSteps = [];
  const stepIds = new Set();
  const gold = (act) => {
    if (act.state === 'attention') return true;
    if (!act.move) return false;
    const m = bare(act.move);
    const ar = isObj(act.args) ? act.args : {};
    if (ar.release || ar.form === 'release' || ar.form === 'off') return false; // releasing gold is not a gold thing
    const flagged = lib.moves && Object.values(lib.moves).some((r) => isObj(r) && (r.gold || r.attention));
    if (flagged) return !!(lib.moves[m] && (lib.moves[m].gold || lib.moves[m].attention));
    return GOLD_MOVES.includes(m);
  };

  function partCount(e, part) {
    const countExpr = ((e.variant || {}).counts || {})[part];
    if (countExpr === undefined) return Infinity;
    try { const n = Number(compile(String(countExpr))(e.values)); return Number.isFinite(n) ? n : Infinity; } catch { return Infinity; }
  }

  function target(ref, path) {
    if (typeof ref === 'string') ref = { id: ref };
    if (!isObj(ref) || !ref.id) { add('spec-shape', path, 'a target is { id, part, index }', 'Name the component id.'); return null; }
    for (const k of Object.keys(ref)) if (!['id', 'part', 'index', 'where'].includes(k)) add('spec-shape', `${path}.${k}`, `"${k}" is not a target field`, 'Use id, part, index, where.');
    const e = byId[ref.id];
    if (!e) { add('id-defined', `${path}.id`, `no component has id "${ref.id}"`, `Use one of: ${Object.keys(byId).join(', ')}.`); return null; }
    if (!e.variant) return { e, ref };
    if (ref.part !== undefined) {
      const parts = list(e.variant.parts);
      const part = bare(ref.part);
      if (!parts.includes(part)) add('part-exists', `${path}.part`, `${e.card.type}.${e.variantId} draws no part "${ref.part}"`, `Use one of: ${parts.join(', ')}.`);
      else {
        const idx = ref.index === undefined ? [] : Array.isArray(ref.index) ? ref.index : isObj(ref.index) ? null : [ref.index];
        if (idx === null) {
          if (!isObj(ref.index.where) || !Object.keys(ref.index.where).length) add('part-exists', `${path}.index`, 'index { where } needs at least one field', 'Give { "where": { "value": 3 } }.');
        } else {
          const countExpr = (e.variant.counts || {})[part];
          let count = Infinity;
          if (countExpr !== undefined) { try { count = Number(compile(String(countExpr))(e.values)); } catch { count = Infinity; } }
          for (const n of idx) {
            if (!Number.isInteger(n) || n < 0) add('part-exists', `${path}.index`, `index ${JSON.stringify(n)} is not a count from 0`, 'Use 0, 1, 2, ...');
            else if (n >= count) add('part-exists', `${path}.index`, `index ${n} is past the last ${part} (there are ${count})`, `Use 0 to ${count - 1}.`);
          }
        }
      }
      if (ref.where !== undefined && (!isObj(ref.where) || !Object.keys(ref.where).length)) add('part-exists', `${path}.where`, 'where needs at least one field', 'Give { "value": 3 }.');
    }
    return { e, ref };
  }

  // check:move-args: a component's own move (variant moves) takes only the args its card lists (card.moves.<id>.args),
  // each typed and in bounds; num args are numbers or "a/b"; maths strings pass the notation check; reach tests
  // (runtime/expr.js over the component's values, variant and args.<k>) say where the move can land.
  function moveArgs(e, m, args, path) {
    const def = (e.card.moves || {})[m];
    const who = `${e.card.type} move "${m}"`;
    if (!isObj(def)) { add('move-args', path, `${who} is listed by ${e.card.type}.${e.variantId} but its card gives no args`, 'The card must list the move in card.moves.'); return; }
    const defs = def.args || {};
    const menu = Object.entries(defs).map(([k, d]) => `${k}${d.required ? ' (required)' : ''}: ${d.means || d.type}`).join('; ') || 'none';
    if (args !== undefined && !isObj(args)) { add('move-args', path, 'args is an object', `Args of ${who}: ${menu}.`); return; }
    const given = args || {};
    const scope = {};
    for (const k of Object.keys(given)) if (!(k in defs)) add('move-args', `${path}.${k}`, `"${k}" is not an arg of ${who}`, `Args of ${who}: ${menu}.`);
    for (const [k, d] of Object.entries(defs)) {
      const v = given[k];
      if (v === undefined) { if (d.required) add('move-args', `${path}.${k}`, `${who} needs ${k} (${d.means || d.type})`, `Args of ${who}: ${menu}.`); continue; }
      if (d.type === 'num') {
        const x = numOf(v);
        if (!Number.isFinite(x)) { add('move-args', `${path}.${k}`, `${k}: ${JSON.stringify(v)} is not a number or "a/b"`, `Write ${k} as a number or "a/b" (${d.means || ''}).`); continue; }
        scope[k] = x;
        continue;
      }
      const bad = checkValue(d, v, lib);
      if (bad) { add('move-args', `${path}.${k}`, `${k}: ${bad[0]}`, bad[1]); continue; }
      if (typeof v === 'string') notation(v, `${path}.${k}`, !!d.maths);
      scope[k] = v;
    }
    const sc = { ...(e.values || {}), variant: e.variantId, args: scope };
    for (const r of def.reach || []) {
      const needs = [].concat(r.needs || []), without = [].concat(r.without || []);
      if (needs.some((k) => !(k in scope)) || without.some((k) => given[k] !== undefined)) continue;
      let ok = true;
      try { const got = compile(r.test)(sc); ok = got === undefined || Number.isNaN(got) ? true : !!got; } catch { ok = true; }
      if (!ok) add('move-args', `${path}${needs[0] && !without.length ? `.${needs[0]}` : ''}`, `${who}: ${r.says}`, r.fix || `Args of ${who}: ${menu}.`, r.warn ? 'warn' : 'error');
    }
  }

  function acts(list_, path, phase) {
    if (!Array.isArray(list_)) { add('spec-shape', path, 'do must be a list of acts', 'Give [ { "move": ..., "target": ... } ].'); return; }
    list_.forEach((a, j) => {
      const ap = `${path}[${j}]`;
      if (!isObj(a)) { add('spec-shape', ap, 'an act is an object', 'See the acts table.'); return; }
      const kinds = Object.keys(a).filter((k) => k in ACTS);
      if (kinds.length !== 1) { add('spec-shape', ap, 'an act has exactly one of move, state, set, text, sound, together', 'Split it into separate acts.'); return; }
      const kind = kinds[0];
      for (const k of Object.keys(a)) if (k !== kind && !ACTS[kind].includes(k)) add('spec-shape', `${ap}.${k}`, `"${k}" is not a field of a ${kind} act`, `Use: ${[kind, ...ACTS[kind]].join(', ')}.`);
      if (kind === 'together') return acts(a.together, `${ap}.together`, phase);
      if (kind === 'sound') {
        if (lib.sounds && !lib.sounds[bare(a.sound)]) add('id-defined', `${ap}.sound`, `sound "${a.sound}" is not defined`, `Use one of: ${Object.keys(lib.sounds).join(', ')}.`);
        return;
      }
      if (kind === 'text') {
        if (!isObj(a.text)) { add('spec-shape', `${ap}.text`, 'text is { slot, ...lines }', 'Give { "slot": "footer", "cue": "..." }.'); return; }
        if (layout && a.text.slot && !slots[a.text.slot] && !['header', 'footer'].includes(a.text.slot)) add('slot-exists', `${ap}.text.slot`, `layout has no text slot "${a.text.slot}"`, `Use one of: header, footer, ${Object.keys(slots).join(', ')}.`);
        for (const [k, v] of Object.entries(a.text)) if (k !== 'slot' && typeof v === 'string') notation(v, `${ap}.text.${k}`);
        return;
      }
      if (kind === 'set') {
        if (!isObj(a.set) || !a.set.id) { add('spec-shape', `${ap}.set`, 'set is { id, values }', 'Name the component id.'); return; }
        const e = byId[a.set.id];
        if (!e) add('id-defined', `${ap}.set.id`, `no component has id "${a.set.id}"`, `Use one of: ${Object.keys(byId).join(', ')}.`);
        else if (e.variant) checkValues(e, a.set.values || {}, `${ap}.set.values`);
        return;
      }
      const t = a.target !== undefined ? target(a.target, `${ap}.target`) : null;
      if (kind === 'move') {
        const own = !!(t && t.e.variant && t.e.variant.moves && list(t.e.variant.moves).includes(bare(a.move)));
        if (lib.moves && !lib.moves[bare(a.move)] && !own) {
          add('id-defined', `${ap}.move`, `move "${a.move}" is not defined`, `Use one of: ${Object.keys(lib.moves).join(', ')}.`);
        }
        if (own) moveArgs(t.e, bare(a.move), a.args, `${ap}.args`);
        else if (isObj(a.args)) { // shown words a base move carries (carry value, a note's text, a label): notation too
          for (const [k, maths] of [['value', true], ['text', false], ['label', false]]) if (typeof a.args[k] === 'string') notation(a.args[k], `${ap}.args.${k}`, maths);
        }
        if (own) { /* checked above */ } else if (lib.moves && isObj(lib.moves[bare(a.move)]) && isObj(a.args) && a.args.form !== undefined) {
          const forms = Object.keys(lib.moves[bare(a.move)].forms || {});
          if (forms.length && !forms.includes(a.args.form)) add('move-args', `${ap}.args.form`, `move "${bare(a.move)}" has no form "${a.args.form}"`, `Use one of: ${forms.join(', ')}.`);
        }
      }
      if (kind === 'state') {
        const known = lib.states ? Object.keys(lib.states) : D4_STATES;
        const st = bare(a.state);
        if (!known.includes(st)) add('id-defined', `${ap}.state`, `state "${a.state}" is not defined`, `Use one of: ${known.join(', ')}.`);
        else if (t && t.e.variant && t.e.variant.states) {
          const allowed = list(t.e.variant.states);
          const ok = allowed.includes(st) || (FLAGS.includes(st) && allowed.includes('correct'));
          if (!ok) add('state-not-allowed', `${ap}.state`, `${t.e.card.type}.${t.e.variantId} does not take state "${st}"`, `Allowed: ${allowed.join(', ')}.`);
        }
        if (a.flag !== undefined && !FLAGS.includes(a.flag)) add('id-defined', `${ap}.flag`, `flag "${a.flag}" is not defined`, `Use one of: ${FLAGS.join(', ')}.`);
      }
      if (gold(a)) phase.gold.push({ ap, id: t && t.ref.id });
    });
  }

  function goldPhase(phase, judgedId) {
    if (phase.gold.length > 1) add('gold-one', phase.gold[1].ap, `${phase.gold.length} attention (gold) things in one step`, 'Keep one "look here" per step; use emphasis for the rest.');
    for (const g of phase.gold) if (judgedId && g.id === judgedId) add('gold-one', g.ap, `attention on "${judgedId}", the thing being judged`, 'Point gold at something else, or drop it; the verdict marks the judged thing.');
  }

  steps.forEach((s, i) => {
    const p = `$.steps[${i}]`;
    if (!isObj(s)) { add('spec-shape', p, 'a step is an object', 'Give { id, by, line, do }.'); return; }
    for (const k of Object.keys(s)) if (!STEP.includes(k)) add('spec-shape', `${p}.${k}`, `"${k}" is not a step field`, `Use: ${STEP.join(', ')}.`);
    if (!s.id) add('spec-shape', `${p}.id`, 'step id is missing', 'Give the step a short id.');
    else if (stepIds.has(s.id)) add('spec-shape', `${p}.id`, `step id "${s.id}" is used twice`, 'Give each step its own id.');
    stepIds.add(s.id);
    if (!BY.includes(s.by)) add('id-defined', `${p}.by`, `by "${s.by}" is not defined`, `Use one of: ${BY.join(', ')}.`);
    if (s.line !== undefined) notation(s.line, `${p}.line`);
    const phase = { gold: [] };
    if (s.do !== undefined) acts(s.do, `${p}.do`, phase);
    let judgedId = null;

    if (s.by === 'learner') {
      learnerSteps.push(i);
      const x = s.expect;
      if (!isObj(x) || !x.verb || !x.on || x.answer === undefined || x.answer === null) {
        add('expect-present', `${p}.expect`, 'a learner step needs expect { verb, on, answer }', 'Say which verb, on which component, and the answer.');
      }
      if (isObj(x) && x.on) {
        const t = target(x.on, `${p}.expect.on`);
        if (t) {
          judgedId = t.ref.id;
          if (t.e.variant && x.verb) {
            const verbs = list(t.e.variant.verbs);
            if (lib.verbs && !lib.verbs[bare(x.verb)]) add('id-defined', `${p}.expect.verb`, `verb "${x.verb}" is not defined`, `Use one of: ${Object.keys(lib.verbs).join(', ')}.`);
            else if (!verbs.includes(bare(x.verb))) add('verb-not-accepted', `${p}.expect.verb`, `${t.e.card.type}.${t.e.variantId} does not accept "${x.verb}"`, `It accepts: ${verbs.join(', ') || '(no verbs)'}.`);
            else if (lib.verbs && x.answer !== undefined && x.answer !== null) {
              // check:answer-shape: the answer must have the shape this verb is judged on (base/verbs.json), and be reachable
              const entry = answerEntry(lib.verbs, t.e.card.type, t.e.variantId, x.verb);
              const onPart = isObj(x.on) && x.on.part ? bare(x.on.part) : undefined;
              if (entry) {
                const shape = answerShape(entry, bare(x.verb), `${t.e.card.type}.${t.e.variantId}`);
                for (const b of checkAnswer(entry, x.answer, { values: t.e.values, variantId: t.e.variantId, onPart, shape, compile, partCount: (part) => partCount(t.e, part) })) {
                  add('answer-shape', `${p}.expect.answer`, b.message, b.fix);
                }
              }
            }
          }
        }
      }
      // check:ladder-ends
      const l = s.ladder;
      if (!isObj(l)) add('ladder-ends', `${p}.ladder`, 'a learner step needs a ladder so it can end', 'Add { "reply": "...", "show": "auto" }.');
      else {
        for (const k of Object.keys(l)) if (!LADDER.includes(k)) add('spec-shape', `${p}.ladder.${k}`, `"${k}" is not a ladder field`, `Use: ${LADDER.join(', ')}.`);
        if (typeof l.reply !== 'string' || !l.reply.trim()) add('ladder-ends', `${p}.ladder.reply`, 'the ladder needs a reply for the first not-yet', 'Write one short reply.');
        else notation(l.reply, `${p}.ladder.reply`);
        if (l.hints !== undefined) {
          if (!Array.isArray(l.hints)) add('ladder-ends', `${p}.ladder.hints`, 'hints must be a list', 'Give up to two hints.');
          else {
            if (l.hints.length > 2) add('ladder-ends', `${p}.ladder.hints`, `${l.hints.length} hints; the ladder takes up to two`, 'Keep two hints; the next rung shows the answer.');
            l.hints.forEach((h, j) => (typeof h === 'string' && h.trim()) ? notation(h, `${p}.ladder.hints[${j}]`) : add('ladder-ends', `${p}.ladder.hints[${j}]`, typeof h === 'string' ? 'a hint is empty' : 'a hint is text', typeof h === 'string' ? 'Write the hint, or remove it (hints are optional).' : 'Write it as a string.'));
          }
        }
        const show = l.show === undefined ? 'auto' : l.show;
        if (show === 'auto') {
          if (!isObj(x) || x.answer === undefined || x.answer === null) add('ladder-ends', `${p}.ladder.show`, 'show "auto" needs expect.answer to derive the demonstration', 'Give expect.answer, or list the show acts.');
        } else if (Array.isArray(show)) acts(show, `${p}.ladder.show`, { gold: [] });
        else add('ladder-ends', `${p}.ladder.show`, 'show is "auto" or a list of acts', 'Use "auto".');
      }
      if (s.right !== undefined) {
        if (!isObj(s.right)) add('spec-shape', `${p}.right`, 'right is { line, do }', 'Give { "line": "..." }.');
        else {
          for (const k of Object.keys(s.right)) if (!['line', 'do'].includes(k)) add('spec-shape', `${p}.right.${k}`, `"${k}" is not a field of right`, 'Use line, do.');
          if (s.right.line !== undefined) notation(s.right.line, `${p}.right.line`);
          if (s.right.do !== undefined) { const rp = { gold: [] }; acts(s.right.do, `${p}.right.do`, rp); goldPhase(rp, null); }
        }
      }
    } else {
      for (const k of ['expect', 'ladder', 'right']) if (s[k] !== undefined) add('spec-shape', `${p}.${k}`, `"${k}" is only for learner steps`, 'Remove it, or set by: "learner".');
    }
    goldPhase(phase, judgedId);

    // check:moment-acts
    if (['introduce', 'model'].includes(spec.moment) && s.by === 'learner') add('moment-acts', `${p}.by`, `a ${spec.moment} board asks nothing of the learner`, 'Make it an app step, or set moment to "try".');
  });
  if (['try', 'check'].includes(spec.moment) && !learnerSteps.length) add('moment-acts', '$.steps', `a ${spec.moment} board needs a learner step`, 'Add a learner step with expect, or set moment to "model".');

  // --- check:answer-hidden (heuristic, see answerForms): a learner step whose verb is marked leak in base/verbs.json
  // (the learner works the answer out: choose, key, fill, count) must not have its answer stated by any text shown
  // before or during the step: header, footer and slot texts, other components' text values, and the lines, text acts
  // and set values of the steps up to and including it. The ladder (reply, hints) and right are after; the claim is the
  // board's one sentence of learning (it states the answer by design) and is not read here.
  if (lib.verbs) steps.forEach((s, i) => {
    if (!isObj(s) || s.by !== 'learner' || !isObj(s.expect) || s.expect.answer == null) return;
    const x = s.expect;
    const onId = typeof x.on === 'string' ? x.on : isObj(x.on) ? x.on.id : null;
    const e = byId[onId];
    if (!e || !e.variant) return;
    const entry = answerEntry(lib.verbs, e.card.type, e.variantId, x.verb);
    if (!entry || !entry.leak) return;
    let right = null, wrong = [];
    const a = isObj(x.answer) ? x.answer : { [entry.bare || 'value']: x.answer };
    const opts = e.values && Array.isArray(e.values.options) ? e.values.options : null;
    if (Number.isInteger(a.index) && opts) { right = opts[a.index]; wrong = opts.filter((_, j) => j !== a.index); }
    else right = a.value ?? a.label ?? a.count;
    if (right === undefined || right === null || right === '') return;
    const forms = answerForms(right);
    const wrongForms = wrong.map(answerForms);
    const says = (t) => forms.some((f) => f.test(t)) && !wrongForms.some((fs) => fs.some((f) => f.test(t)));
    const shown = [];
    const walkText = (v, path) => {
      if (typeof v === 'string') shown.push([v, path]);
      else if (Array.isArray(v)) v.forEach((y, j) => walkText(y, `${path}[${j}]`));
      else if (isObj(v)) for (const [k, y] of Object.entries(v)) walkText(y, `${path}.${k}`);
    };
    walkText(spec.header, '$.header'); walkText(spec.footer, '$.footer');
    for (const k of Object.keys(spec)) if (!TOP.includes(k) && k in slots) walkText(spec[k], `$.${k}`);
    for (const c of Object.values(byId)) if (c.c.id !== onId && c.c.values) walkText(c.c.values, `${c.p}.values`);
    const actTexts = (list_, path) => (Array.isArray(list_) ? list_ : []).forEach((act, j) => {
      if (!isObj(act)) return;
      if (act.together) actTexts(act.together, `${path}[${j}].together`);
      if (isObj(act.text)) walkText(act.text, `${path}[${j}].text`);
      if (isObj(act.set) && act.set.id !== onId) walkText(act.set.values, `${path}[${j}].set.values`);
    });
    for (let j = 0; j <= i; j++) {
      const t = steps[j];
      if (!isObj(t)) continue;
      if (typeof t.line === 'string') shown.push([t.line, `$.steps[${j}].line`]);
      actTexts(t.do, `$.steps[${j}].do`);
    }
    const hit = shown.find(([t]) => says(t));
    if (hit) add('answer-hidden', hit[1], `"${hit[0]}" states the answer of step "${s.id}" (${right}) before the learner gives it`,
      'Say how to find it, not what it is; keep the answer for right.line (and the hints).');
    // acts before the ask that land on the answer or mark it: a move whose to/value is the answer (a hop parked on
    // it), a set that puts it on as a point, a state or a gold move on the answer's own part
    const rv = numOf(right);
    const isRight = (x) => x !== undefined && x !== null && (Number.isFinite(rv) && Number.isFinite(numOf(x)) ? Math.abs(numOf(x) - rv) < 1e-9 : String(x).trim() === String(right).trim());
    const marks = ['selected', 'correct', 'emphasis', 'attention', 'revealed', 'complete'];
    const onPart = isObj(x.on) ? x.on.part : undefined;
    const ansIndex = Number.isInteger(a.index) ? a.index : null;
    const refHits = (ref) => {
      const r = typeof ref === 'string' ? { id: ref } : ref;
      if (!isObj(r) || r.id !== onId) return false;
      if (ansIndex !== null && (r.part === undefined || !onPart || bare(r.part) === bare(onPart)) && (Array.isArray(r.index) ? r.index.includes(ansIndex) : r.index === ansIndex)) return true;
      return isObj(r.index) && isObj(r.index.where) && Object.values(r.index.where).some(isRight);
    };
    const said = (path, what) => add('answer-hidden', path, `${what} the answer of step "${s.id}" (${right}) before the learner gives it`,
      'Stop short of the answer before the ask (land the move elsewhere, or move it into right.do).');
    const actLeaks = (list_, path) => (Array.isArray(list_) ? list_ : []).forEach((act, j) => {
      if (!isObj(act)) return;
      const ap = `${path}[${j}]`;
      if (act.together) return actLeaks(act.together, `${ap}.together`);
      if (act.move && isObj(act.args)) {
        for (const k of ['to', 'value']) if (!isObj(act.args[k]) && isRight(act.args[k])) return said(`${ap}.args.${k}`, `move "${bare(act.move)}" lands on`);
      }
      if ((act.state && marks.includes(bare(act.state)) || (act.move && gold(act))) && refHits(act.target)) return said(`${ap}.target`, `${act.state ? `state "${bare(act.state)}"` : `move "${bare(act.move)}"`} marks`);
      if (isObj(act.set) && isObj(act.set.values)) {
        const v = act.set.values;
        if (Array.isArray(v.points) && v.points.some((q) => (act.set.id === onId || typeof q === 'number') && isRight(q))) return said(`${ap}.set.values.points`, 'a set puts on');
      }
    });
    for (let j = 0; j < i; j++) {
      const t = steps[j];
      if (!isObj(t)) continue;
      actLeaks(t.do, `$.steps[${j}].do`);
      if (isObj(t.right)) actLeaks(t.right.do, `$.steps[${j}].right.do`);
    }
  });

  // --- check:one-scale
  const groups = {};
  for (const e of Object.values(byId)) if (e.c.compare) (groups[e.c.compare] ||= []).push(e);
  for (const [g, es] of Object.entries(groups)) {
    const withUnit = es.filter((e) => e.values && e.values.unit !== undefined);
    const u0 = withUnit[0] && JSON.stringify(withUnit[0].values.unit);
    for (const e of withUnit.slice(1)) if (JSON.stringify(e.values.unit) !== u0) add('one-scale', `${e.p}.values.unit`, `"${e.c.id}" is compared in group "${g}" but its unit differs from "${withUnit[0].c.id}"`, `Give every component in "${g}" the same unit (${u0}).`);
  }

  // --- check:density (warn)
  const band = lib.bands && lib.bands[spec.band];
  const dens = (band && (band.density || band.ceilings)) || {};
  const fb = CEILINGS[spec.band] || CEILINGS.middle;
  const maxWords = dens.words ?? dens.wordsPerSlot ?? fb[0];
  const maxItems = dens.items ?? dens.elements ?? fb[1];
  for (const [s, path] of texts) {
    const cap = /^\$\.(header|footer)/.test(path) ? Math.min(maxWords, HEADER_WORDS) : maxWords;
    if (words(s) > cap) add('density', path, `${words(s)} words; the ceiling here is ${cap}`, 'Say less; move detail to the tutor line.', 'warn');
  }
  for (const e of Object.values(byId)) {
    if (!e.values) continue;
    for (const [n, v] of Object.entries(e.values)) {
      if (!Array.isArray(v)) continue;
      const cap = bare(e.c.type) === 'table' && n === 'rows' ? TABLE_ROWS : maxItems;
      if (v.length > cap) add('density', `${e.p}.values.${n}`, `${v.length} items; the ceiling is ${cap}`, 'Show fewer, or split the board.', 'warn');
    }
  }
  return E;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const PARTS = [null, null, ['half', 'halves'], ['third', 'thirds'], ['quarter', 'quarters', 'fourth', 'fourths'], ['fifth', 'fifths'], ['sixth', 'sixths'], ['seventh', 'sevenths'], ['eighth', 'eighths'], ['ninth', 'ninths'], ['tenth', 'tenths'], ['eleventh', 'elevenths'], ['twelfth', 'twelfths']];
const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = (t) => String(t).toLowerCase().replace(/\u2212/g, '-').replace(/(\p{L})-(\p{L})/gu, '$1 $2').replace(/\s+/g, ' ');

/**
 * answerForms(answer) -> tests over a text (check:answer-hidden). The heuristic, kept simple on purpose:
 *   a/b      -> "a/b", "a over b", "a of b", "a out of b", "a of the b", and in words for b up to 12 ("two fifths", "two-fifths", "a fifth")
 *   n        -> n as its own number (not inside a/b, 1.5 or 12) and, up to twenty, its word ("four")
 *   decimal  -> as written
 *   text     -> the words themselves (3 letters or more), case and hyphens ignored
 * A text "states" the answer when a form matches; for options it must also match no wrong option.
 */
export function answerForms(answer) {
  const s = norm(answer).trim();
  const re = (src) => { const r = new RegExp(src, 'u'); return { test: (t) => r.test(norm(t)) }; };
  const num = (n) => `(?<![\\d./])${esc(n)}(?![\\d/]|\\.\\d)`;
  const f = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (f) {
    const [, a, b] = f;
    const out = [re(`${num(a)}\\s*/\\s*${num(b)}`), re(`${num(a)} (?:out )?(?:of|over) (?:the )?${num(b)}(?![\\d])`)];
    const w = PARTS[Number(b)];
    const an = WORDS[Number(a)];
    if (w && an) out.push(re(`\\b(?:${an}|${esc(a)})(?: |-)(?:${w.join('|')})\\b`));
    if (w && a === '1') out.push(re(`\\b(?:a|one) (?:${w.join('|')})\\b`));
    return out;
  }
  if (/^-?\d+$/.test(s)) {
    const out = [re(num(s))];
    const wd = WORDS[Number(s)];
    if (wd && Number(s) > 0) out.push(re(`\\b${wd}\\b`));
    return out;
  }
  if (/^-?\d*\.\d+$/.test(s)) return [re(num(s))];
  if (s.replace(/[^\p{L}]/gu, '').length >= 3) return [re(`(?<![\\p{L}])${esc(s)}(?![\\p{L}])`)];
  return [];
}

/** errorsOnly(list) -> just the blocking ones. */
export const errorsOnly = (errs) => errs.filter((e) => e.severity !== 'warn');

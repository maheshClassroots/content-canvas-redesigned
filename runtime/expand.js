// Widget expansion (architecture §7.1): (widget, instance) -> board spec.
// Placeholders in the template:
//   { "$hole": "a.b", ...rest }  -> the hole value at a.b; an object value is merged under rest
//                                   (the template's own keys win, so a seat cannot move a fixed slot)
//   "$if": "hole" (or "!hole")   -> keep this object only when the hole is given (or not given)
//   "$each": "hole"              -> on an array item: repeat it per entry of that list hole
//   "$group": [items]            -> with $each: emit these items (in order) per entry instead of the item itself
//   { "$item": "field" }         -> inside $each: the entry's field ("." for the entry itself)
//   { "$index": true }           -> inside $each: the entry's index
//   { "$if": "h", "$value": a, "$else": b } -> a scalar: a when hole h is given (and not an empty list), else b

import { isObj } from './resolve.js';
const INSTANCE_KEYS = ['ccr', 'widget', 'key', 'band', 'profile', 'holes', 'change'];
const err = (path, message, fix) => ({ check: 'check:hole', severity: 'error', path, message, fix });

function get(obj, dotted) {
  let v = obj;
  for (const k of String(dotted).split('.')) {
    if (v == null || typeof v !== 'object' || !(k in v)) return undefined;
    v = v[k];
  }
  return v;
}

function fits(value, list) {
  const t = value.type, v = value.variant;
  return list.some((f) => {
    const s = String(f).replace(/^(type|variant):/, '');
    return s === t || s === `${t}.${v}`;
  });
}

function checkOne(name, def, v, path) {
  const out = [];
  const bounds = (n, what) => {
    if (def.min != null && n < def.min) out.push(err(path, `${name}: ${what} ${n} is below ${def.min}`, `Give at least ${def.min}.`));
    if (def.max != null && n > def.max) out.push(err(path, `${name}: ${what} ${n} is above ${def.max}`, `Give at most ${def.max}.`));
  };
  switch (def.kind) {
    case 'component':
      if (!isObj(v) || !v.type) return [err(path, `${name} must be a component { type, variant, values }`, 'Give an object with type and variant.')];
      if (def.fits && !fits(v, def.fits)) out.push(err(path, `${name}: ${v.type}.${v.variant} does not fit this widget`, `Use one of: ${def.fits.join(', ')}.`));
      break;
    case 'list':
      if (!Array.isArray(v)) return [err(path, `${name} must be a list`, `Give a list of ${def.of || 'items'}.`)];
      bounds(v.length, 'count');
      if (def.of && ['string', 'number', 'integer', 'boolean'].includes(def.of)) {
        v.forEach((x, i) => {
          const ok = def.of === 'integer' ? Number.isInteger(x) : typeof x === def.of;
          if (!ok) out.push(err(`${path}[${i}]`, `${name}[${i}] must be ${def.of}`, `Give a ${def.of}.`));
        });
      }
      break;
    case 'integer':
    case 'number':
      if (typeof v !== 'number' || (def.kind === 'integer' && !Number.isInteger(v))) return [err(path, `${name} must be ${def.kind === 'integer' ? 'an integer' : 'a number'}`, 'Give a number.')];
      bounds(v, 'value');
      break;
    case 'string':
      if (typeof v !== 'string' || !v.trim()) return [err(path, `${name} must be text`, 'Write it.')];
      if (def.maxLength && v.length > def.maxLength) out.push(err(path, `${name} is ${v.length} characters, at most ${def.maxLength}`, `Cut ${name} to ${def.maxLength} characters or fewer.`));
      break;
    case 'boolean':
      if (typeof v !== 'boolean') out.push(err(path, `${name} must be true or false`, 'Give true or false.'));
      break;
    case 'enum':
      if (!(def.values || []).includes(v)) out.push(err(path, `${name} must be one of ${(def.values || []).join(', ')}`, 'Pick from the list.'));
      break;
    case 'object': {
      if (!isObj(v)) return [err(path, `${name} must be an object`, `Give keys: ${(def.keys || []).join(', ')}.`)];
      const optional = def.optional === true ? [] : def.optional || [];
      for (const k of def.keys || []) if (!(k in v) && !optional.includes(k)) out.push(err(`${path}.${k}`, `${name}.${k} is missing`, `Write ${name}.${k}.`));
      if (def.keys) for (const k of Object.keys(v)) if (!def.keys.includes(k)) out.push(err(`${path}.${k}`, `${name}.${k} is not a key of this hole`, `Use only: ${def.keys.join(', ')}.`));
      break;
    }
  }
  return out;
}

/** checkHoles(widget, holes) -> check:hole errors. */
export function checkHoles(widget, holes) {
  const out = [];
  const defs = widget.holes || {};
  if (!isObj(holes)) return [err('$.holes', 'holes must be an object', `Give: ${Object.keys(defs).join(', ')}.`)];
  for (const k of Object.keys(holes)) {
    if (!defs[k]) out.push(err(`$.holes.${k}`, `"${k}" is not a hole of ${widget.widget}`, `Holes are: ${Object.keys(defs).join(', ')}.`));
  }
  for (const [k, def] of Object.entries(defs)) {
    const v = holes[k];
    if (v === undefined || v === null) {
      if (def.optional !== true) out.push(err(`$.holes.${k}`, `hole "${k}" is empty (${def.means || def.kind})`, `Fill holes.${k}.`));
      continue;
    }
    out.push(...checkOne(k, def, v, `$.holes.${k}`));
  }
  // atLeastOne: [{ holes: [a, b], means }]: one of these holes must be given and not empty
  for (const g of widget.atLeastOne || []) {
    const some = (g.holes || []).some((k) => holes[k] !== undefined && holes[k] !== null && !(Array.isArray(holes[k]) && !holes[k].length));
    if (!some) out.push(err(`$.holes.${g.holes[0]}`, `${g.holes.join(' and ')} are all empty (${g.means || 'give one'})`, `Fill holes.${g.holes[0]} or holes.${g.holes[1]}.`));
  }
  return out;
}

// fill(node, holes, item, index, at, map, each): at is the output path ($.steps[2].line); map collects
// output path -> the hole path it came from ($.holes.lines.ask, $.holes.evidence[0].do), so errors found on the
// expanded board can be reported where the seat wrote them.
function fill(node, holes, item, index, at = '$', map = {}, each = null) {
  if (Array.isArray(node)) {
    const out = [];
    for (const x of node) {
      if (isObj(x) && x.$each) {
        const list = get(holes, x.$each);
        const { $each, $group, ...rest } = x;
        // $group: a list of items emitted per entry, in order (a sequence template's run of steps per term)
        const many = Array.isArray($group) ? $group : [rest];
        if (Array.isArray(list)) list.forEach((entry, i) => {
          for (const one of many) {
            const here = `${at}[${out.length}]`;
            const r = fill(one, holes, entry, i, here, map, `$.holes.${$each}[${i}]`);
            if (r !== undefined) { if (!(here in map)) map[here] = `$.holes.${$each}[${i}]`; out.push(r); }
          }
        });
        continue;
      }
      const r = fill(x, holes, item, index, `${at}[${out.length}]`, map, each);
      if (r !== undefined) out.push(r);
    }
    return out;
  }
  if (!isObj(node)) return node;
  if ('$value' in node) { // a scalar chosen by a hole: { "$if": "asks", "$value": "try", "$else": "model" } (an empty list is not given)
    const neg = String(node.$if).startsWith('!');
    const v = get(holes, String(node.$if).replace(/^!/, ''));
    const given = v !== undefined && v !== null && !(Array.isArray(v) && !v.length);
    return given !== neg ? node.$value : node.$else;
  }
  if ('$if' in node) {
    const neg = String(node.$if).startsWith('!');
    const given = get(holes, String(node.$if).replace(/^!/, '')) !== undefined;
    if (given === neg) return undefined;
  }
  if ('$item' in node) {
    if (each) map[at] = node.$item === '.' ? each : `${each}.${node.$item}`;
    return node.$item === '.' ? item : get(item, node.$item);
  }
  if ('$index' in node) return index;
  const rest = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '$if' || k === '$hole') continue;
    const r = fill(v, holes, item, index, `${at}.${k}`, map, each);
    if (r !== undefined) rest[k] = r;
  }
  if ('$hole' in node) {
    const v = get(holes, node.$hole);
    if (v !== undefined) map[at] = `$.holes.${node.$hole}`;
    if (isObj(v)) return { ...structuredClone(v), ...rest };
    return v === undefined ? undefined : structuredClone(v);
  }
  return rest;
}

/** holePath(map, path) -> the hole path a board path came from (longest mapped prefix), or the path itself. */
export function holePath(map, path) {
  let best = null;
  for (const k of Object.keys(map || {})) {
    if ((path === k || path.startsWith(k + '.') || path.startsWith(k + '[')) && (!best || k.length > best.length)) best = k;
  }
  return best ? map[best] + path.slice(best.length) : path;
}

/** expand(widget, instance) -> board spec. Throws an Error with .errors (check:hole) when holes fail. */
export function expand(widget, instance) {
  const errors = [];
  for (const k of Object.keys(instance || {})) {
    if (!INSTANCE_KEYS.includes(k)) errors.push(err(`$.${k}`, `"${k}" is not a field of a widget instance`, `Use only: ${INSTANCE_KEYS.join(', ')}.`));
  }
  errors.push(...checkHoles(widget, (instance || {}).holes));
  if (errors.length) {
    const e = new Error(`widget ${widget.widget}: ${errors.length} hole error(s)`);
    e.errors = errors;
    throw e;
  }
  const map = {};
  const spec = fill(structuredClone(widget.template || {}), instance.holes, undefined, undefined, '$', map);
  Object.defineProperty(spec, '$holes', { value: map, enumerable: false }); // where each part came from (not serialised)
  spec.ccr = 1;
  spec.key = instance.key || spec.key || widget.widget;
  if (instance.band) spec.band = instance.band;
  if (instance.profile) spec.profile = instance.profile;
  if (instance.change !== undefined) {
    const bad = applyChange(spec, instance.change);
    if (bad.length) { const e = new Error(`widget ${widget.widget}: ${bad.length} change error(s)`); e.errors = bad; throw e; }
  }
  return spec;
}

/**
 * applyChange(spec, change) -> the errors; spec is changed in place. A widget's board is a start, not a cage:
 *   change: { components: { <id>: { at, scale, hue, values: {...} } | null }, add: [component], steps: { <id>: {...} },
 *             header, footer, frame, flow, frameSettings, flowSettings, claim, allow }
 * Objects are merged field by field, lists and plain values replaced; null takes a component or field away.
 */
export function applyChange(spec, change) {
  const out = [];
  if (!isObj(change)) return [err('$.change', 'change is an object', 'Give { "components": { "<id>": { "scale": "fit" } } }.')];
  const merge = (a, b) => {
    const o = { ...(isObj(a) ? a : {}) };
    for (const [k, v] of Object.entries(b)) { if (v === null) delete o[k]; else o[k] = isObj(v) ? merge(o[k], v) : structuredClone(v); }
    return o;
  };
  const byId = (list, name) => {
    const want = change[name];
    if (want === undefined) return;
    if (!isObj(want)) { out.push(err(`$.change.${name}`, `change.${name} is { <id>: what changes }`, 'Name each one by its id.')); return; }
    for (const [id, c] of Object.entries(want)) {
      const i = list.findIndex((x) => isObj(x) && x.id === id);
      if (i < 0) { out.push(err(`$.change.${name}.${id}`, `this widget's board has no ${name.slice(0, -1)} "${id}"`, `Use one of: ${list.map((x) => x.id).join(', ')}.`)); continue; }
      if (c === null) list.splice(i, 1); else if (isObj(c)) list[i] = merge(list[i], c);
    }
  };
  const KEYS = ['components', 'add', 'steps', 'header', 'footer', 'frame', 'flow', 'frameSettings', 'flowSettings', 'claim', 'allow', 'kind', 'moment'];
  for (const k of Object.keys(change)) if (!KEYS.includes(k)) out.push(err(`$.change.${k}`, `"${k}" is not something change can change`, `Use: ${KEYS.join(', ')}.`));
  byId(spec.components || [], 'components');
  byId(spec.steps || [], 'steps');
  if (change.add !== undefined) { if (Array.isArray(change.add)) spec.components = [...(spec.components || []), ...structuredClone(change.add)]; else out.push(err('$.change.add', 'add is a list of components', 'Give [{ id, type, variant, at | slot, values }].')); }
  for (const k of KEYS.slice(3)) if (change[k] !== undefined) { if (change[k] === null) delete spec[k]; else spec[k] = isObj(change[k]) ? merge(spec[k], change[k]) : structuredClone(change[k]); }
  return out;
}

/** tryExpand -> { spec, errors, map } and never throws for hole errors. map: board path -> hole path. */
export function tryExpand(widget, instance) {
  try { const spec = expand(widget, instance); return { spec, errors: [], map: spec.$holes }; } catch (e) {
    if (e.errors) return { spec: null, errors: e.errors };
    throw e;
  }
}

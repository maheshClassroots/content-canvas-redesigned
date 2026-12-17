// Widget expansion (architecture §7.1): (widget, instance) -> board spec.
// Placeholders in the template:
//   { "$hole": "a.b", ...rest }  -> the hole value at a.b; an object value is merged under rest
//                                   (the template's own keys win, so a seat cannot move a fixed slot)
//   "$if": "hole" (or "!hole")   -> keep this object only when the hole is given (or not given)
//   "$each": "hole"              -> on an array item: repeat it per entry of that list hole
//   "$group": [items]            -> with $each: emit these items (in order) per entry instead of the item itself
//   { "$item": "field" }         -> inside $each: the entry's field ("." for the entry itself)
//   { "$index": true }           -> inside $each: the entry's index

const INSTANCE_KEYS = ['ccr', 'widget', 'key', 'band', 'profile', 'holes'];
const err = (path, message, fix) => ({ check: 'check:hole', severity: 'error', path, message, fix });
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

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
      if (def.maxLength && v.length > def.maxLength) out.push(err(path, `${name} is longer than ${def.maxLength}`, 'Shorten it.'));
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
  return out;
}

function fill(node, holes, item, index) {
  if (Array.isArray(node)) {
    const out = [];
    for (const x of node) {
      if (isObj(x) && x.$each) {
        const list = get(holes, x.$each);
        const { $each, $group, ...rest } = x;
        // $group: a list of items emitted per entry, in order (a sequence template's run of steps per term)
        const each = Array.isArray($group) ? $group : [rest];
        if (Array.isArray(list)) list.forEach((entry, i) => {
          for (const one of each) {
            const r = fill(one, holes, entry, i);
            if (r !== undefined) out.push(r);
          }
        });
        continue;
      }
      const r = fill(x, holes, item, index);
      if (r !== undefined) out.push(r);
    }
    return out;
  }
  if (!isObj(node)) return node;
  if ('$if' in node) {
    const neg = String(node.$if).startsWith('!');
    const given = get(holes, String(node.$if).replace(/^!/, '')) !== undefined;
    if (given === neg) return undefined;
  }
  if ('$item' in node) return node.$item === '.' ? item : get(item, node.$item);
  if ('$index' in node) return index;
  const rest = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '$if' || k === '$hole') continue;
    const r = fill(v, holes, item, index);
    if (r !== undefined) rest[k] = r;
  }
  if ('$hole' in node) {
    const v = get(holes, node.$hole);
    if (isObj(v)) return { ...structuredClone(v), ...rest };
    return v === undefined ? undefined : structuredClone(v);
  }
  return rest;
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
  const spec = fill(structuredClone(widget.template || {}), instance.holes);
  spec.ccr = 1;
  spec.key = instance.key || spec.key || widget.widget;
  if (instance.band) spec.band = instance.band;
  if (instance.profile) spec.profile = instance.profile;
  return spec;
}

/** tryExpand -> { spec, errors } and never throws for hole errors. */
export function tryExpand(widget, instance) {
  try { return { spec: expand(widget, instance), errors: [] }; } catch (e) {
    if (e.errors) return { spec: null, errors: e.errors };
    throw e;
  }
}

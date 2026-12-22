// The small part of the card reading the board needs at run time (no validator, no expr).

/** The id of the Check button a Practice board adds (M6). */
export const CHECK = '$check';

export const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Strip a kind prefix: "move:enter" -> "enter". */
export const bare = (id) => (typeof id === 'string' ? id.replace(/^[a-z-]+:/, '') : id);

// Chapter kits (kits/<CHAPTER>/<name>/): a kit widget, and the kit's own picture when it has one, share the id
// "<CHAPTER>/<name>" (written "kit:CBG06P1C01/virahanka-spiral" or bare). Core ids have no slash.
export const KIT_ID = /^([A-Z][A-Z0-9]{1,23})\/([a-z][a-z0-9-]{0,39})$/;
/** isKit(id) -> true for a chapter kit id. */
export const isKit = (id) => KIT_ID.test(bare(id) || '');
/** home(kind, id) -> the folder (relative to the repo root) that holds a component ('component') or widget ('widget'). */
export function home(kind, id) {
  const b = bare(id);
  const m = KIT_ID.exec(b || '');
  if (m) return `kits/${m[1]}/${m[2]}`;
  return kind === 'widget' ? `widgets/${b}` : `components/${b}`;
}

/** Param definition for a variant: the card's param, with the variant's override on top. */
export function paramDefs(card, variantId) {
  const v = (card.variants || {})[variantId] || {};
  const out = {};
  const names = Array.isArray(v.params) ? v.params : Object.keys(v.params || {});
  for (const n of names) out[n] = { ...(card.params || {})[n], ...(Array.isArray(v.params) ? {} : v.params[n] || {}) };
  return out;
}

/** The values a component draws with: param defaults, then preset values, then its own values. */
export function resolveComponent(c, card) {
  const preset = c.preset ? (card.presets || {})[bare(c.preset)] : null;
  const variants = Object.keys(card.variants || {});
  let variantId = c.variant ? bare(c.variant).replace(`${card.type}.`, '') : (preset && preset.variant) || (variants.length === 1 ? variants[0] : null);
  // an old variant id (in a variant's aliases) draws as its new one; the validator warns check:alias
  if (variantId && !(card.variants || {})[variantId]) variantId = variants.find((k) => (card.variants[k].aliases || []).some((a) => bare(a) === `${card.type}.${variantId}`)) || variantId;
  const defs = variantId ? paramDefs(card, variantId) : {};
  const defaults = {};
  for (const [n, d] of Object.entries(defs)) if (d.default !== undefined) defaults[n] = d.default;
  return { variantId, defs, values: { ...defaults, ...((preset && preset.values) || {}), ...(c.values || {}) } };
}

// ---------- typed answers (base/verbs.json). The validator (check:answer-shape) and the runtime judge
// (runtime/verbs.js) both read the table through these functions, so what check lets through is
// exactly what the board can judge right.

/** answerEntry(table, type, variantId, verb) -> the verb's answer entry for this component, or null. */
export function answerEntry(table, type, variantId, verb) {
  const verbs = table && (table.verbs || table);
  const v = verbs && verbs[bare(verb)];
  if (!isObj(v)) return null;
  const by = v.by || {};
  const o = by[`${bare(type)}.${variantId}`] || by[bare(type)] || {};
  // an override that names its own answer keys also names its own bare key and example
  const e = { ...v, ...(o.answer ? { bare: undefined } : {}), ...o, reach: [...(o.answer ? [] : v.reach || []), ...(o.reach || [])] };
  delete e.by;
  if (e.bare === undefined) delete e.bare;
  return e;
}

const kindOf = (spec) => { const [k, a] = String(spec).split(':'); return { kind: k, arg: a }; };

/** A number from 3, "3", "0.75" or "3/4"; NaN when it is none of them. */
export function numOf(x) {
  if (typeof x === 'number') return x;
  const s = String(x ?? '').trim().replace(/−/g, '-');
  const m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : NaN;
  return s !== '' && /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

/** The answer as an object of keys: a bare answer stands for the entry's bare key. Null when it cannot. */
export function answerObject(entry, answer) {
  if (isObj(answer)) return answer;
  if (answer === undefined || answer === null || Array.isArray(answer)) return null;
  return entry && entry.bare ? { [entry.bare]: answer } : null;
}

/** The exact shape, for a fix: { "count": int, "group": index of group } e.g. { "count": 4 }. */
export function answerShape(entry, verb, on) {
  const say = { index: (a) => `index of ${a === '@' ? entry.part || 'the part' : a}`, int: () => 'whole number', num: () => 'number or "a/b"',
    text: () => 'text', true: () => 'true', bool: () => 'true or false', indices: (a) => `[indexes of ${a === '@' ? entry.part || 'the part' : a}]`,
    ints: () => '[whole numbers]', one: (a) => (a || '').split('|').map((x) => `"${x}"`).join(' or ') };
  const keys = Object.entries(entry.answer || {}).map(([k, s]) => { const { kind, arg } = kindOf(s); return `"${k}": ${(say[kind] || (() => kind))(arg)}`; });
  const bareNote = entry.bare ? `, or a bare ${entry.bare}` : '';
  return `${verb}${on ? ` on ${on}` : ''} is judged on { ${keys.join(', ')} } (one or more keys${bareNote}), e.g. ${JSON.stringify(entry.example)}`;
}

/**
 * checkAnswer(entry, answer, { values, variantId, partCount(name) -> n | Infinity, compile }) -> [{ message, fix }]
 * Type and reach: every key known and typed, every index in range, every reach test true.
 */
export function checkAnswer(entry, answer, ctx = {}) {
  const out = [];
  const shape = ctx.shape || '';
  const a = answerObject(entry, answer);
  if (!a) return [{ message: `answer ${JSON.stringify(answer)} has no shape this verb is judged on`, fix: `Write ${shape}.` }];
  const keys = Object.keys(a);
  const allowed = entry.answer || {};
  if (!keys.length) return [{ message: 'answer {} names nothing to judge', fix: `Write ${shape}.` }];
  const scopeAns = {};
  for (const k of keys) {
    if (!(k in allowed)) { out.push({ message: `answer key "${k}" is never in this verb's value, so the right act is judged wrong`, fix: `Write ${shape}.` }); continue; }
    const { kind, arg } = kindOf(allowed[k]);
    const v = a[k];
    const part = arg === '@' ? ctx.onPart || entry.part : arg;
    const n = part && ctx.partCount ? ctx.partCount(part) : Infinity;
    const bad = (m) => out.push({ message: `answer.${k}: ${m}`, fix: `Write ${shape}.` });
    if (kind === 'index') {
      if (!Number.isInteger(v) || v < 0) bad(`${JSON.stringify(v)} is not an index (0, 1, 2 ...)`);
      else if (v >= n) bad(`${v} is past the last ${part} (there are ${n}, so 0 to ${n - 1})`);
      else scopeAns[k] = v;
    } else if (kind === 'int') {
      if (!Number.isInteger(v)) bad(`${JSON.stringify(v)} is not a whole number`); else scopeAns[k] = v;
    } else if (kind === 'num') {
      const x = numOf(v);
      if (!Number.isFinite(x)) bad(`${JSON.stringify(v)} is not a number or "a/b"`); else scopeAns[k] = x;
    } else if (kind === 'text') {
      if (typeof v !== 'string' && typeof v !== 'number') bad(`${JSON.stringify(v)} is not text or a number`); else scopeAns[k] = v;
    } else if (kind === 'true') {
      if (v !== true) bad(`${JSON.stringify(v)} must be true`); else scopeAns[k] = v;
    } else if (kind === 'bool') {
      if (typeof v !== 'boolean') bad(`${JSON.stringify(v)} must be true or false`); else scopeAns[k] = v;
    } else if (kind === 'one') {
      const ok = (arg || '').split('|');
      if (!ok.includes(v)) bad(`${JSON.stringify(v)} must be one of ${ok.join(', ')}`); else scopeAns[k] = v;
    } else if (kind === 'indices') {
      if (!Array.isArray(v) || !v.length || v.some((i) => !Number.isInteger(i) || i < 0)) bad(`${JSON.stringify(v)} is not a list of indexes`);
      else if (new Set(v).size !== v.length) bad('an index is given twice');
      else if (v.some((i) => i >= n)) bad(`an index is past the last ${part} (there are ${n})`);
      else scopeAns[k] = v;
    } else if (kind === 'ints') {
      if (!Array.isArray(v) || v.some((i) => !Number.isInteger(i))) bad(`${JSON.stringify(v)} is not a list of whole numbers`); else scopeAns[k] = v;
    }
  }
  if (out.length || !ctx.compile) return out;
  const nparts = {};
  for (const r of entry.reach || []) for (const m of String(r.test).matchAll(/nparts\.([A-Za-z_]+)/g)) {
    const n = ctx.partCount ? ctx.partCount(m[1].replace(/_/g, '-')) : Infinity;
    if (Number.isFinite(n)) nparts[m[1]] = n;
  }
  const scope = { ...(ctx.values || {}), variant: ctx.variantId, nparts, ans: scopeAns };
  for (const r of entry.reach || []) {
    if (r.needs && !(r.needs in scopeAns)) continue;
    let ok = true;
    try {
      const got = ctx.compile(r.test)(scope);
      ok = got === undefined || Number.isNaN(got) ? true : !!got;
    } catch { ok = true; }
    if (!ok) {
      // an equality reach test names the one value that is judged right here: say it
      const eq = /^\s*ans\.([A-Za-z_]+)\s*==\s*(.+?)\s*$/.exec(r.test);
      let want;
      if (eq && !/\bans\./.test(eq[2])) { try { want = ctx.compile(eq[2])(scope); } catch { want = undefined; } }
      const fix = want !== undefined && Number.isFinite(want) ? `Write { "${eq[1]}": ${want} } here (${r.says}).` : r.needs ? `Write ${shape}.` : `Set the component so ${r.test}.`;
      out.push({ message: r.says, fix });
    }
  }
  return out;
}

const sameText = (a, b) => String(a).trim() === String(b).trim();

/** matchAnswer(entry, answer, value) -> the runtime's judgement: every key the answer gives matches the value's, by its kind. */
export function matchAnswer(entry, answer, value) {
  const a = answerObject(entry, answer);
  if (!a || !isObj(value)) return false;
  const allowed = entry.answer || {};
  return Object.entries(a).every(([k, want]) => {
    if (!(k in value)) return false;
    const got = value[k];
    const { kind } = kindOf(allowed[k] || 'text');
    if (kind === 'num') { const x = numOf(want), y = numOf(got); return Number.isFinite(x) && Number.isFinite(y) ? Math.abs(x - y) < 1e-9 : sameText(want, got); }
    if (kind === 'text') return sameText(want, got);
    if (kind === 'indices') return Array.isArray(got) && Array.isArray(want) && got.length === want.length && want.every((i) => got.includes(i));
    if (kind === 'ints') return Array.isArray(got) && Array.isArray(want) && got.length === want.length && want.every((x, i) => x === got[i]);
    return want === got;
  });
}

// ---------- old layouts (spec/layout.md §9): "layout": "<preset or alias>" -> frame, flow, slots ----------

const BOARD_FIELDS = ['ccr', 'key', 'band', 'profile', 'kind', 'moment', 'claim', 'header', 'footer', 'components', 'steps'];
const OLD_ROLE = { label: 'caption', callout: 'body', title: 'heading', sub: 'body', nudge: 'cue', stem: 'statement', givens: 'body', badge: 'caption' };

/** presetOf(G, id) -> [name, preset] for a preset name or an old alias ("P05", "layout:P05"); null when none. */
export function presetOf(G, id) {
  const all = (G && G.presets) || {};
  const b = bare(id);
  if (all[b]) return [b, all[b]];
  for (const [n, p] of Object.entries(all)) if ((p.aliases || []).some((a) => a === id || bare(a) === b)) return [n, p];
  return null;
}

/**
 * fromLayout(spec, G) -> the spec in the new form (frame, flow, kind, new slot names), or the spec itself when it
 * names no old layout. Old top-level text slots become text components (a title in the header shorthand); text acts
 * move with their slot. A second component for a one-component slot falls to the next home (v -> e -> footer).
 */
export function fromLayout(spec, G) {
  if (!isObj(spec) || spec.layout === undefined) return spec;
  const hit = presetOf(G, spec.layout);
  if (!hit) return spec;
  const [, p] = hit;
  const ls = isObj(spec.layoutSettings) ? spec.layoutSettings : {};
  const arr = (p.arrangements || {})[ls.arrangement] || {};
  const out = {};
  const fset = { ...(p.frameSettings || {}), ...(arr.frameSettings || {}) };
  if (ls.mirror) fset.mirror = true;
  for (const [k, v] of Object.entries(spec)) {
    if (k === 'layout') {
      if (spec.kind || p.kind) out.kind = spec.kind || p.kind;
      out.frame = arr.frame || p.frame;
      out.flow = arr.flow || p.flow;
      if (Object.keys(fset).length) out.frameSettings = fset;
    } else if (k !== 'layoutSettings' && (BOARD_FIELDS.includes(k) || !(k in p.slots))) out[k] = v;
  }
  const map = p.slots;
  const taken = new Set();
  const home = (slot) => {
    let s = map[slot] || slot;
    while (/^[vec][1-4]$|^relation$/.test(s) && taken.has(s)) s = s[0] === 'v' ? `e${s.slice(1)}` : 'footer';
    if (s !== 'header' && s !== 'footer') taken.add(s);
    return s;
  };
  const comps = (Array.isArray(spec.components) ? spec.components : []).map((c) => (isObj(c) ? { ...c, slot: home(c.slot) } : c));
  for (const k of Object.keys(p.slots)) {
    const v = spec[k];
    if (v === undefined || BOARD_FIELDS.includes(k)) continue;
    const to = home(k);
    if (to === 'header' && k === 'title' && out.header === undefined && typeof v === 'string') { out.header = { title: v }; continue; }
    const text = typeof v === 'string' ? v : isObj(v) ? (v.title ?? v.caption ?? v.cue ?? v.statement ?? v.text ?? v.line ?? v.body) : undefined;
    if (text === undefined) continue;
    const role = isObj(v) && v.title !== undefined ? 'heading' : isObj(v) && v.cue !== undefined ? 'cue' : isObj(v) && v.statement !== undefined ? 'statement' : OLD_ROLE[k.split('-')[0]] || 'body';
    const c = { id: k, slot: to, type: 'text', variant: 'line', values: { role, text } };
    if (to === 'header') comps.unshift(c); else comps.push(c);
  }
  out.components = comps;
  const acts = (list) => (Array.isArray(list) ? list.map((a) => {
    if (!isObj(a)) return a;
    if (Array.isArray(a.together)) return { ...a, together: acts(a.together) };
    if (isObj(a.text) && map[a.text.slot]) return { ...a, text: { ...a.text, slot: map[a.text.slot] } };
    return a;
  }) : list);
  if (Array.isArray(spec.steps)) {
    out.steps = spec.steps.map((st) => {
      if (!isObj(st)) return st;
      const s = { ...st };
      if (s.do) s.do = acts(s.do);
      if (isObj(s.right) && s.right.do) s.right = { ...s.right, do: acts(s.right.do) };
      if (isObj(s.ladder) && Array.isArray(s.ladder.show)) s.ladder = { ...s.ladder, show: acts(s.ladder.show) };
      return s;
    });
  }
  return out;
}

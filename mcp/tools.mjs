// The five tools (find, route, schema, check, bundle), shared by mcp/server.mjs and bin/ccr.mjs.
// Every answer carries `version` from package.json. The library is re-read on each call,
// so cards edited while a server runs are seen at once.

import fs from 'node:fs';
import path from 'node:path';
import { fixedWhy } from '../runtime/allow.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadLib, pointer as makePointer, bare } from '../runtime/lib.js';
import { validate, paramDefs } from '../runtime/validate.js';
import { tryExpand } from '../runtime/expand.js';
import { isKit, home } from '../runtime/resolve.js';
import { route as routeNeed } from '../router/route.js';
import { shortlist, nearest } from './shortlist.mjs';
import { start as startText, open as openText } from './author.mjs';

// REPO holds package.json and spec/. ROOT is the library read (CCR_ROOT may point elsewhere, e.g. test fixtures).
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = process.env.CCR_ROOT ? path.resolve(process.env.CCR_ROOT) : REPO;
const S = 'https://json-schema.org/draft/2020-12/schema';
const MOMENTS = ['introduce', 'model', 'try', 'check'];
const INFO = ['context', 'explanation', 'instruction'];

export function version() {
  try { return JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version; } catch { return '0.0.0'; }
}

// The library, stamped with the repo's version.
// Router rules come from the repo when the library root has none.
async function load(root) {
  const L = await loadLib(root);
  L.version = version();
  if (!L.rules) { try { L.rules = JSON.parse(fs.readFileSync(path.join(REPO, 'router', 'rules.json'), 'utf8')); } catch { L.rules = {}; } }
  if (!L.design || !L.design.design || !L.design.author) L.design = (await loadLib(REPO)).design || {};
  return L;
}
export async function lib(root = ROOT) { return load(root); }

/** The acceptance checks, parsed from spec/acceptance.md: { id: { rule, severity, where } }. */
export function checks(root = REPO) {
  const out = {};
  let where = '';
  let text = '';
  try { text = fs.readFileSync(path.join(root, 'spec', 'acceptance.md'), 'utf8'); } catch { return out; }
  for (const ln of text.split('\n')) {
    if (ln.startsWith('## ')) where = ln.slice(3).trim();
    const m = /^\|\s*(check:[a-z0-9-]+)\s*\|\s*([^|]+)\|\s*(error|warn)\s*\|/.exec(ln);
    if (m) out[m[1]] = { id: m[1], rule: m[2].trim(), severity: m[3], section: where };
  }
  return out;
}

// ---------- start, open: the author's two reads, as text (mcp/author.mjs)

export async function start({ root = ROOT } = {}) { return startText(await load(root), root); }
export async function open(ids, { root = ROOT } = {}) { return openText(await load(root), root, ids || []); }

// ---------- find

const FIND_FACETS = ['model', 'visual', 'idea', 'info', 'tier', 'status', 'kind', 'band', 'chapter', 'q'];
const TIER_ORDER = ['widget', 'domain', 'basic', 'open', 'kit'];
const STOP = new Set(['a', 'an', 'the', 'on', 'of', 'in', 'to', 'for']);

// A classic kit (ruling K7) says so: the old look and a larger applet, or a teacher page not yet bundled offline.
function kitLook(w) {
  const c = ((w.template || {}).components || []).find((x) => bare(x.type || '') === 'classic');
  if (!c) return {};
  return { classic: c.variant === 'page' ? 'page' : 'piece', note: c.variant === 'page' ? 'classic page kit: a content-kit teacher page, light only, not yet in an offline bundle' : 'classic kit: the old Content Canvas 2.5.0 look; its applet carries the old runtime (about 2 MB more)' };
}

export async function find(facets = {}, { root = ROOT } = {}) {
  const L = await load(root);
  const v = L.version;
  const unknown = Object.keys(facets).filter((k) => !FIND_FACETS.includes(k));
  if (unknown.length) return { version: v, error: `unknown facet(s): ${unknown.join(', ')}`, facets: FIND_FACETS };
  const has = (list, x) => Array.isArray(list) && list.map(bare).includes(bare(x));
  const items = [
    ...Object.values(L.widgets).map((w) => ({ kind: 'widget', id: bare(w.widget), tier: w.tier || 'widget', status: w.status, line: w.purpose, src: w })),
    // a kit's own picture is reached through its kit widget, so find lists the widget only
    ...Object.values(L.cards).filter((c) => !c.kit).map((c) => ({ kind: 'component', id: bare(c.type), tier: c.tier, status: c.status, line: c.purpose, src: c })),
  ];
  const ok = (it) => {
    const s = it.src, sv = s.serves || {};
    const variants = Object.values(s.variants || {});
    const servesAny = (facet, x) => has(sv[facet], x) || variants.some((vv) => has((vv.serves || {})[facet], x));
    if (facets.kind && it.kind !== facets.kind) return false;
    if (facets.chapter && !(isKit(it.id) && it.id.split('/')[0] === String(facets.chapter).toUpperCase())) return false;
    if (facets.tier && it.tier !== facets.tier) return false;
    if (facets.status && it.status !== facets.status) return false;
    if (facets.model && !servesAny('maths-model', facets.model)) return false;
    if (facets.idea && !servesAny('idea', facets.idea)) return false;
    if (facets.visual && !(servesAny('visual-model', facets.visual) || String(facets.visual).split('.')[0] === it.id)) return false;
    if (facets.info && !has(s.info, facets.info)) return false;
    if (facets.band && Array.isArray(s.bands) && !s.bands.includes(facets.band)) return false;
    if (facets.q) {
      // every word of q (hyphen and space the same; a, an, the, on, of, in, to, for skipped) is in the id, line or aliases
      const flat = (x) => String(x).toLowerCase().replace(/[-_:.]/g, ' ');
      // a kit is also found by its holes and what it serves, so an agent can look one up by idea without the chapter code
      const kitHay = it.tier === 'kit' ? ` ${Object.entries(s.holes || {}).map(([k, d]) => `${k} ${d.means || ''}`).join(' ')} ${Object.values(s.serves || {}).flat().join(' ')} ${s.from || ''}` : '';
      const hay = flat(`${it.id} ${it.line || ''} ${(s.aliases || []).join(' ')} ${Object.keys(s.variants || {}).join(' ')}${kitHay}`);
      const words = flat(facets.q).split(/\s+/).filter((w) => w && !STOP.has(w));
      if (!words.length || !words.every((w) => hay.includes(w))) return false;
    }
    return true;
  };
  const rank = (it) => [TIER_ORDER.indexOf(it.tier) < 0 ? 9 : TIER_ORDER.indexOf(it.tier), it.status === 'core' ? 0 : 1];
  const results = items.filter(ok)
    .sort((a, b) => { const ra = rank(a), rb = rank(b); return ra[0] - rb[0] || ra[1] - rb[1] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); })
    .map((it) => ({ id: it.id, kind: it.kind, tier: it.tier, status: it.status, line: it.line,
      uri: `canvas://${it.kind === 'widget' ? 'widget' : 'card'}/${it.id}`,
      ...(it.kind === 'component' ? { variants: Object.keys(it.src.variants || {}) } : {}),
      ...(it.tier === 'kit' ? { version: it.src.version, holes: Object.keys(it.src.holes || {}), chapter: it.id.split('/')[0], ...kitLook(it.src) } : {}) }));
  return { version: v, count: results.length, results };
}

// ---------- route

export async function route(need, { root = ROOT } = {}) {
  const L = await load(root);
  const r = routeNeed(need, L);
  const near = r.refused && nearest(need, r.refused, L);
  if (!near) return { version: L.version, ...r };
  // nothing fits exactly: offer the nearest, never choose one for the seat
  const { reason, ask, struck, fromText, compose } = r.refused;
  const use = ((L.design || {}).use || {}).variants || {};
  const list = near.list.map(({ id, ...x }) => {
    const c = L.cards[id.slice(0, id.lastIndexOf('.'))];
    return { id, purpose: c.variants[id.slice(id.lastIndexOf('.') + 1)].purpose, ...((use[id] || {}).useWhen ? { useWhen: use[id].useWhen } : {}), notFor: c.notFor, ...x };
  });
  return { version: L.version, offer: { reason, ask, nearest: list, ...(near.missed.length ? { unknownWords: near.missed } : {}),
    how: 'Nothing fits exactly; these are the nearest by what they serve and say, best first. Read useWhen and notFor. If one can carry the claim, call route with its need. If none can, compose or raise the ask; never force a poor fit.',
    ...(struck ? { struck } : {}), ...(fromText ? { fromText } : {}), ...(compose ? { compose } : {}) } };
}

// ---------- schema

export function paramSchema(d = {}, L = {}) {
  const base = d.means ? { description: d.means } : {};
  if (d.default !== undefined) base.default = d.default;
  switch (d.type) {
    case 'integer': case 'number': {
      const s = { type: d.type, ...base };
      if (d.min != null) s.minimum = d.min;
      if (d.max != null) s.maximum = d.max;
      return s;
    }
    case 'string': return { type: 'string', ...base, ...(d.maxLength ? { maxLength: d.maxLength } : {}) };
    case 'boolean': return { type: 'boolean', ...base };
    case 'enum': return { enum: d.values || [], ...base };
    case 'fraction': return { type: 'string', pattern: '^\\d+/\\d+$', ...base };
    case 'hue': return L.hues ? { enum: L.hues.filter((h) => h !== 'gold'), ...base } : { type: 'string', ...base };
    case 'list': {
      const of = typeof d.of === 'string' ? { type: d.of } : d.of || {};
      const s = { type: 'array', items: paramSchema(of, L), ...base };
      if (d.maxItems != null) s.maxItems = d.maxItems;
      if (d.minItems != null) s.minItems = d.minItems;
      return s;
    }
    default: return { ...base };
  }
}

function valuesSchema(card, vid, L) {
  const defs = paramDefs(card, vid);
  const props = {};
  for (const [n, d] of Object.entries(defs)) props[n] = paramSchema(d, L);
  const required = Object.entries(defs).filter(([, d]) => d.required).map(([n]) => n);
  return { type: 'object', properties: props, ...(required.length ? { required } : {}), additionalProperties: false };
}

// A param's schema inside a variant: a $ref to the shared param when the variant takes it as it is,
// the param inlined (with the variant's override) when it changes it.
function componentSchema(card, only, L) {
  const variants = only ? [only] : Object.keys(card.variants || {});
  const shared = !only && variants.length > 1;
  const params = {};
  const one = (vid) => {
    const v = card.variants[vid] || {};
    let values = valuesSchema(card, vid, L);
    if (shared) {
      const over = Array.isArray(v.params) ? {} : v.params || {};
      const props = {};
      for (const n of Object.keys(values.properties)) {
        if (over[n] && Object.keys(over[n]).length) props[n] = values.properties[n];
        else { params[n] = paramSchema((card.params || {})[n], L); props[n] = { $ref: `#/$defs/params/${n}` }; }
      }
      values = { ...values, properties: props };
    }
    return {
      type: 'object',
      ...(shared && v.purpose ? { description: v.purpose } : {}),
      properties: {
        ...(shared ? { variant: { const: vid } } : { id: { type: 'string' }, slot: { type: 'string' }, type: { const: card.type }, variant: { const: vid } }),
        values,
        ...(!shared && card.presets ? { preset: { enum: Object.keys(card.presets) } } : {}),
        ...(!shared ? { role: { enum: INFO }, focus: { type: 'boolean' }, compare: { type: 'string' } } : {}),
      },
      ...(shared ? {} : { required: ['id', 'type', 'variant'], additionalProperties: false, patternProperties: { '^(at|scale|text|turn|layer)$': {} } }),
    };
  };
  const id = `${card.type}${only ? '.' + only : ''}`;
  // the component's own moves (a move act's args): each arg typed and bounded; num is a number or "a/b"
  const own = [...new Set(variants.flatMap((vid) => ((card.variants[vid] || {}).moves || []).map((m) => bare(String(m)))))];
  const moves = {};
  for (const m of own) {
    const d = (card.moves || {})[m] || {};
    const args = {};
    for (const [k, a] of Object.entries(d.args || {})) {
      const t = a.type === 'enum' ? (a.values || []).join(' | ') : a.type === 'num' ? 'number or "a/b"' : a.type;
      const lim = a.min !== undefined || a.max !== undefined ? ` ${a.min ?? ''}..${a.max ?? ''}` : a.maxLength ? ` <= ${a.maxLength} chars` : '';
      args[k] = `${t}${lim}${a.required ? ', required' : ''}: ${a.means || ''}`;
    }
    moves[m] = { does: d.means || '', args };
  }
  const head = { $schema: S, $id: `canvas://schema/${id}`, title: id, description: card.purpose,
    ...(own.length ? { 'x-moves': moves, $comment: 'x-moves: this component\'s own moves; a move act is { "move": id, "target": { "id": ... }, "args": { ... } }.' } : {}) };
  if (!shared) return { ...head, ...one(variants[0]) };
  // several variants: the component fields once, the shared params once ($defs.params), each variant's values
  const oneOf = variants.map(one);
  return {
    ...head, type: 'object',
    properties: { id: { type: 'string' }, slot: { type: 'string', description: 'or at, scale, text, turn, layer: schema board' }, type: { const: card.type }, variant: { enum: variants },
      ...(card.presets ? { preset: { enum: Object.keys(card.presets) } } : {}), role: { enum: INFO }, focus: { type: 'boolean' }, compare: { type: 'string' } },
    required: ['id', 'type', 'variant'],
    oneOf, $defs: { params },
    $comment: `One variant only: schema ${card.type}.<variant>.`,
  };
}

function holeSchema(def, L) {
  const d = def.means ? { description: def.means } : {};
  switch (def.kind) {
    case 'component': {
      // compact: each fitting model by reference; its values come from `schema <type>.<variant>`
      const fits = (def.fits || []).map((f) => bare(f));
      return { ...d, type: 'object', properties: { type: { enum: [...new Set(fits.map((f) => f.split('.')[0]))] }, variant: { type: 'string' }, values: { type: 'object' } },
        required: ['type', 'variant'], $comment: `fits: ${fits.join(', ')}. Its values: schema <type>.<variant> (canvas://schema/<type>.<variant>).` };
    }
    case 'list': {
      const s = { type: 'array', ...d, items: def.of && typeof def.of === 'string' ? { type: def.of } : {} };
      if (def.min != null) s.minItems = def.min;
      if (def.max != null) s.maxItems = def.max;
      return s;
    }
    case 'integer': case 'number': return { type: def.kind, ...d, ...(def.min != null ? { minimum: def.min } : {}), ...(def.max != null ? { maximum: def.max } : {}) };
    case 'object': {
      const opt = def.optional === true ? def.keys || [] : def.optional || [];
      return { type: 'object', ...d, propertyNames: { enum: def.keys || [] }, required: (def.keys || []).filter((k) => !opt.includes(k)) };
    }
    case 'enum': return { enum: def.values || [], ...d };
    case 'boolean': return { type: 'boolean', ...d };
    default: return { type: 'string', ...d, ...(def.maxLength ? { maxLength: def.maxLength } : {}) };
  }
}

function widgetSchema(w, L) {
  const holes = w.holes || {};
  return {
    $schema: S, $id: `canvas://schema/widget/${w.widget}`, title: w.widget, description: w.purpose, type: 'object',
    properties: {
      ccr: { const: 1 }, widget: { const: w.widget }, key: { type: 'string' },
      band: L.bands ? { enum: Object.keys(L.bands) } : { type: 'string' },
      profile: { type: 'string' },
      holes: { type: 'object', properties: Object.fromEntries(Object.entries(holes).map(([k, d]) => [k, holeSchema(d, L)])),
        required: Object.keys(holes).filter((k) => holes[k].optional !== true), additionalProperties: false },
      change: { type: 'object', description: 'change the board it makes: { components: { <id>: fields | null }, add: [component], steps, header, footer, frame, flow, allow }. expand shows the ids.' },
    },
    required: ['ccr', 'widget', 'band', 'holes'], additionalProperties: false,
  };
}

// where and how big the author wants a component, beside its slot (runtime/board.js takePlace)
const PLACE_SCHEMA = {
  at: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4, description: 'in place of slot: [x, y, w, h] on the 924 x 520 board' },
  scale: { anyOf: [{ const: 'fit' }, { type: 'number', minimum: 0.2, maximum: 5 }] }, text: { type: 'number', minimum: 0.5, maximum: 4 },
  turn: { type: 'number' }, layer: { type: 'integer' },
};
const PLACE_REF = Object.fromEntries(Object.keys(PLACE_SCHEMA).map((k) => [k, { $ref: `#/$defs/${k}` }]));

function boardSchema(L) {
  const str = { type: 'string' };
  const ref = { anyOf: [str, { type: 'object', properties: { id: str, part: str, index: { anyOf: [{ type: 'integer', minimum: 0 }, { type: 'array', items: { type: 'integer', minimum: 0 } }, { type: 'object', properties: { where: { type: 'object' } }, required: ['where'] }] }, where: { type: 'object' } }, required: ['id'], additionalProperties: false }] };
  const ids = (m) => (m ? { enum: Object.keys(m) } : str);
  const slot = { $ref: '#/$defs/slot' }, fset = { $ref: '#/$defs/fs' }, wset = { $ref: '#/$defs/ws' };
  const defs = { ...PLACE_SCHEMA, slot: { type: 'string', pattern: '^(header|footer|relation|[vec][1-4])$' },
    fs: { type: 'object', properties: { mirror: { type: 'boolean' }, header: { enum: ['top', 'column', 'side'] }, split: { anyOf: [{ enum: ['half', 'major'] }, { type: 'number', minimum: 0.2, maximum: 0.8 }] } }, additionalProperties: false },
    ws: { type: 'object', properties: { explain: { enum: ['under', 'beside'] }, share: { type: 'number', minimum: 0.2, maximum: 0.85 } }, additionalProperties: false } };
  const say = { anyOf: [str, { type: 'object', properties: { line: str, do: { $ref: '#/$defs/acts' } }, required: ['line'], additionalProperties: false }] };
  const act = { oneOf: [
    { type: 'object', properties: { move: ids(L.moves), target: ref, args: { type: 'object' }, stressed: { type: 'boolean' } }, required: ['move'], additionalProperties: false },
    { type: 'object', properties: { state: ids(L.states), target: ref, flag: { enum: ['revealed', 'complete'] } }, required: ['state', 'target'], additionalProperties: false },
    { type: 'object', properties: { set: { type: 'object', properties: { id: str, values: { type: 'object' } }, required: ['id', 'values'] } }, required: ['set'], additionalProperties: false },
    { type: 'object', properties: { text: { type: 'object', properties: { slot: str }, required: ['slot'] } }, required: ['text'], additionalProperties: false },
    { type: 'object', properties: { sound: ids(L.sounds) }, required: ['sound'], additionalProperties: false },
    { type: 'object', properties: { relayout: { type: 'object', properties: { id: str, to: slot, ...PLACE_REF, frame: str, flow: str, frameSettings: fset, flowSettings: wset } } }, required: ['relayout'], additionalProperties: false },
    { type: 'object', properties: { together: { type: 'array', items: { $ref: '#/$defs/act' } } }, required: ['together'], additionalProperties: false },
  ] };
  return {
    $schema: S, $id: 'canvas://schema/board', title: 'board spec', type: 'object',
    $defs: { act, acts: { type: 'array', items: { $ref: '#/$defs/act' } }, ref, ...defs },
    properties: {
      ccr: { const: 1 }, key: str, band: ids(L.bands), profile: L.profiles ? { enum: Object.keys(L.profiles) } : str,
      kind: { enum: Object.keys((L.layout || {}).kinds || { content: 1 }) }, frame: { enum: ['stack', 'beside'] }, flow: { enum: ['one', 'across', 'down'] },
      frameSettings: fset, flowSettings: wset,
      moment: { enum: MOMENTS }, claim: { type: 'string', description: 'one sentence' },
      header: { type: 'object', properties: { title: str, statement: str, eyebrow: str, caption: str }, additionalProperties: false },
      footer: { type: 'object', properties: { cue: str, caption: str }, additionalProperties: false },
      components: { type: 'array', items: { type: 'object', properties: { id: str, slot, anchor: { type: 'boolean' }, type: { enum: Object.keys(L.cards) }, variant: str, values: { type: 'object' }, preset: str, role: { enum: INFO }, focus: { type: 'boolean' }, compare: str, ...PLACE_REF, hue: hueField(L), group: { type: 'string', description: 'its learning group in the phase ledger.json; give the hue the ledger binds' } }, required: ['id', 'type'], additionalProperties: false }, description: 'slot or at. values: see schema(<type>)' },
      allow: { type: 'array', description: 'release a judgement check on this board, with a reason', items: { type: 'object', properties: { check: str, on: str, why: str }, required: ['check', 'why'], additionalProperties: false } },
      steps: { type: 'array', items: { type: 'object', properties: {
        id: str, by: { enum: ['app', 'learner', 'tutor'] }, line: str, do: { $ref: '#/$defs/acts' },
        expect: { type: 'object', properties: { verb: str, on: ref, answer: {} }, required: ['verb', 'on', 'answer'] },
        ladder: { type: 'object', properties: { reply: say, replies: { type: 'array', description: 'one per wrong answer that has its own words; reply is for any other', items: { type: 'object', properties: { answer: { description: 'as expect.answer' }, line: str, do: { $ref: '#/$defs/acts' } }, required: ['answer', 'line'] } }, hints: { type: 'array', items: say, maxItems: 2 }, show: { anyOf: [{ const: 'auto' }, { $ref: '#/$defs/acts' }] } }, additionalProperties: false },
        wait: { type: 'object', description: 'what Max says while nobody answers; the host keeps the time', properties: { every: { type: 'number', minimum: 8, maximum: 60, description: 'seconds between turns' }, pulse: { type: 'boolean', description: 'the first turn only points' }, reminders: { type: 'array', items: say, maxItems: 3 }, takeover: { type: 'string', description: 'said as the answer is shown' } }, additionalProperties: false },
        right: { type: 'object', properties: { line: str, do: { $ref: '#/$defs/acts' } }, additionalProperties: false },
      }, required: ['id', 'by'], additionalProperties: false } },
    },
    required: ['ccr', 'key', 'band', 'components', 'steps'],
    description: 'canvas://base/layout: header, footer hold several; v1-v4, e1-e4, c1-c4, relation one.',
  };
}

export async function schema(id, { root = ROOT, variant } = {}) {
  const L = await load(root);
  const v = L.version;
  let raw = String(id || '');
  if (variant && !raw.includes('.')) raw = `${raw}.${bare(String(variant)).replace(/^.*\./, '')}`;
  if (raw === 'board') return { version: v, schema: boardSchema(L) };
  const s = raw.replace(/^(type|variant|widget|card|kit):/, '');
  // a kit id ("kit:CBG06P1C01/name" or bare) is its widget; its own picture is "type:CBG06P1C01/name"
  if (raw.startsWith('widget:') || raw.startsWith('kit:') || (L.widgets[s] && (!L.cards[s] || (isKit(s) && !raw.startsWith('type:'))))) {
    const w = L.widgets[s];
    if (w) return { version: v, schema: widgetSchema(w, L) };
  }
  const [t, vid] = s.split('.');
  const card = L.cards[t];
  if (card && (!vid || (card.variants || {})[vid])) return { version: v, schema: componentSchema(card, vid, L) };
  return { version: v, error: `no component, widget or "board" is called "${id}"`,
    ids: ['board', ...Object.keys(L.widgets).map((w) => `widget:${w}`), ...Object.keys(L.cards)] };
}

// ---------- check

export async function check(spec, { render = false, root = ROOT, ledger, ...opts } = {}) {
  const L = await load(root);
  const all = validate(spec, L, { ledger });
  const out = { version: L.version, ok: !all.some((e) => e.severity !== 'warn'),
    errors: all.filter((e) => e.severity !== 'warn'), warnings: all.filter((e) => e.severity === 'warn'), ...(all.allowed.length ? { allowed: all.allowed } : {}) };
  if (spec && spec.widget && L.widgets[bare(spec.widget)]) {
    const { spec: board } = tryExpand(L.widgets[bare(spec.widget)], spec);
    if (board) out.board = board;
  }
  if (render) {
    // the drawn checks run for real: a render error fails the check, and a missing browser is an error, never a silent pass
    const file = path.join(REPO, 'check', 'render.mjs');
    if (!out.ok) out.render = { skipped: 'fix the static errors first' };
    else {
      const m = await import(pathToFileURL(file).href);
      try {
        // PNGs and report.json go under check/out/render/<key>-<hash of the spec> unless opts.out names a folder
        const { createHash } = await import('node:crypto');
        const key = `${(spec && (spec.key || spec.widget)) || 'board'}-${createHash('sha1').update(JSON.stringify(spec)).digest('hex').slice(0, 8)}`;
        const r = await m.render(out.board || spec, { key, ...opts });
        const brief = (e) => ({ check: e.check, path: e.path, message: e.message, fix: e.fix, at: (e.at || []).slice(0, 4) });
        out.render = { out: r.out, counts: r.counts, errors: r.errors.map(brief), warnings: r.warnings.map(brief) };
        if (r.allowed.length) out.allowed = [...(out.allowed || []), ...r.allowed];
        // a release that matched nothing is stale: say so, or it hides the next real finding
        const board = out.board || spec;
        for (const [i, a] of (Array.isArray(board.allow) ? board.allow : []).entries()) if (!(out.allowed || []).some((x) => bare(x.check) === bare(a.check) && x.why === a.why)) out.warnings.push({ check: 'check:allow', severity: 'warn', path: `$.allow[${i}]`, message: `nothing on this board needs "${a.check}" released`, fix: 'Remove the entry.' });
        if (r.errors.length) out.ok = false;
      } catch (e) {
        out.ok = false;
        out.render = { error: e.message };
        out.errors.push({ check: 'check:render', path: '$', message: `the drawn checks could not run: ${e.message}`,
          fix: e.code === 'no-playwright' ? 'Set NODE_PATH to a node_modules that has playwright, then check --render again.' : 'Fix the error and check --render again.' });
      }
    }
  }
  const mine = [...out.errors, ...((out.render || {}).errors || [])].filter((e) => !fixedWhy(e.check));
  if (mine.length) out.release = `Better as it is? ${[...new Set(mine.map((e) => bare(e.check)))].join(', ')} can be released: "allow": [{ "check": "${bare(mine[0].check)}", "on": "<component id>", "why": "..." }]. The others cannot.`;
  return out;
}

// ---------- bundle

export async function bundle(specs, { root = ROOT, ...opts } = {}) {
  const v = version();
  const file = path.join(REPO, 'bundle', 'bundle.mjs');
  if (!fs.existsSync(file)) return { version: v, error: 'bundle/bundle.mjs is not built yet' };
  const m = await import(pathToFileURL(file).href);
  const fn = m.bundle || m.default;
  if (!fn) return { version: v, error: 'bundle/bundle.mjs exports no bundle()' };
  try {
    const r = await fn(specs, opts);
    // The page is ~200 KB: an MCP answer carries it only when asked ({ html: true }); otherwise give out.
    if (r.html && !opts.html) r.html = `${r.html.length} chars; give out to write the page`;
    return { version: v, ...r };
  } catch (e) {
    return { version: v, error: e.message };
  }
}

// ---------- helpers for the server and CLI

export async function pointer({ root = ROOT } = {}) { return makePointer(await load(root)); }

export async function expand(instance, { root = ROOT } = {}) {
  const L = await load(root);
  const w = L.widgets[bare((instance || {}).widget || '')];
  if (!w) return { version: L.version, error: `widget "${(instance || {}).widget}" is not defined`, widgets: Object.keys(L.widgets) };
  const { spec, errors } = tryExpand(w, instance);
  return { version: L.version, ...(errors.length ? { errors } : { board: spec }) };
}

// A component's hue: a role (what the thing is to the idea) or a base hue, each with what it means (CC chapter 5).
function hueField(L) {
  const t = L.base.tokens || {};
  const roles = Object.entries(t.roles || {}).map(([k, r]) => `${k}=${bare(r.hue)}`).join(', ');
  const hues = Object.keys(t.hues || {}).filter((k) => k !== 'gold').join(', ');
  return { type: 'string', description: `Omit: violet (context: neutral ink). Role: ${roles}. Hue: ${hues} (meanings: design colour). No gold, green, red. Max 4 hues, apart across families; a group takes its ledger hue.` };
}

// ---------- design guidance (ruling D1): base/design.json, rules.json, patterns.json, use.json

/** How a variant takes the learner's act: read-only, tappable, by-look (surface) or model-verb (a model's own parts). */
export function affordance(card, variantId) {
  const v = (card.variants || {})[variantId] || {};
  if (!(v.verbs || []).length) return 'read-only';
  if (typeof v.actsWhen === 'string') return `by-look: tappable only when ${v.actsWhen}; otherwise read-only, no hit area`;
  if (v.actsWhen) return `by-look: ${Object.entries(v.actsWhen).map(([vb, w]) => `${vb} only when ${w}`).join('; ')}; ${(v.verbs || []).filter((vb) => !(vb in v.actsWhen)).join(', ') || 'nothing else'} without a hit area of its own`;
  return card.tier === 'basic' ? 'tappable' : 'model-verb: its parts take the act when a learner step asks';
}

/**
 * design(stage?) -> the stages, or one stage's decisions with what it needs to choose.
 * layout: the presets, the voice-led patterns in full and the rest by name. elements: with a need, the few variants that
 * could draw it; without one, the names. ids opens the ones named (variants or types; pattern ids or presets); all gives everything.
 */
export async function design(stage, { root = ROOT, need, ids, all = false } = {}) {
  const L = await load(root);
  const D = L.design || {};
  const d = D.design;
  if (!d) return { version: L.version, error: 'no base/design.json' };
  const stages = d.stages.map((s) => ({ ...s, decisions: d.decisions.filter((x) => x.stage === s.id).length, read: `canvas://design/${s.id}` }));
  if (!stage) return { version: L.version, about: d.about, order: stages.map((s) => s.id), stages, byEye: 'canvas://rules/by-eye' };
  const st = stages.find((s) => s.id === stage);
  if (!st) return { version: L.version, error: `no stage "${stage}"`, stages: stages.map((s) => s.id) };
  const open = Array.isArray(ids) && ids.length ? ids.map(bare) : null;
  // ids is a second look: the decisions were read with the first
  const out = { version: L.version, stage: st, ...(open ? {} : { decisions: d.decisions.filter((x) => x.stage === stage).map(decision) }) };
  if (stage === 'layout') return { ...out, ...layoutChoices(L, { open, all }) };
  if (stage === 'elements') return { ...out, ...elementChoices(L, { need, open, all }) };
  return out;
}

// What a seat needs of a decision: the stage is the answer's own, and the source stays in canvas://base/design.
const decision = ({ stage, source, ids, ...x }) => ({ ...x, ...(ids && ids.length ? { ids } : {}) });

function layoutChoices(L, { open, all }) {
  const D = L.design || {};
  const use = D.use || {};
  const full = (p) => ({ id: p.id, name: p.name, readingOrder: p.readingOrder, preset: p.preset, fit: p.fit, ...(p.note ? { note: p.note } : {}) });
  const list = (D.patterns || {}).patterns || [];
  const first = (D.patterns || {}).voiceLedFirst || [];
  if (open) {
    const unknown = open.filter((x) => !list.some((p) => p.id === x || p.preset === x));
    return { patterns: { list: list.filter((p) => open.includes(p.id) || open.includes(p.preset)).map(full) }, ...(unknown.length ? { unknown } : {}) };
  }
  const presets = Object.fromEntries(Object.entries(L.presets || {}).map(([k, p]) => [k, { intent: p.intent, frame: p.frame, flow: p.flow, ...((use.presets || {})[k] || {}) }]));
  if (!list.length) return { presets };
  if (all) return { presets, patterns: { voiceLedFirst: first, list: list.map(full) } };
  const others = {};
  for (const p of list) if (!first.includes(p.id)) (others[p.preset] = others[p.preset] || []).push(`${p.id} ${p.name}`);
  return { presets, patterns: { voiceLedFirst: first, list: list.filter((p) => first.includes(p.id)).map(full), others,
    how: `The ${first.length} voice-led patterns in full, the other ${list.length - first.length} by name under their preset. Open one with ids: ["D18"], or a preset's with ids: ["pair"].` } };
}

function elementChoices(L, { need, open, all }) {
  const use = ((L.design || {}).use || {}).variants || {};
  const entry = (id) => {
    const at = id.lastIndexOf('.');
    const c = L.cards[id.slice(0, at)], vid = id.slice(at + 1);
    const u = use[id] || {};
    return { tier: c.tier, jobs: c.info, affordance: affordance(c, vid), purpose: c.variants[vid].purpose, ...(u.useWhen ? { useWhen: u.useWhen } : {}), ...(u.lookAlikes && u.lookAlikes.length ? { lookAlikes: u.lookAlikes } : {}), notFor: c.notFor };
  };
  const every = Object.values(L.cards).flatMap((c) => Object.keys(c.variants || {}).map((vid) => `${bare(c.type)}.${vid}`));
  const give = (list) => Object.fromEntries(list.map((id) => [id, entry(id)]));
  if (open) {
    const unknown = open.filter((x) => !every.some((id) => id === x || id.slice(0, id.lastIndexOf('.')) === x));
    return { variants: give(every.filter((id) => open.includes(id) || open.includes(id.slice(0, id.lastIndexOf('.'))))), ...(unknown.length ? { unknown } : {}) };
  }
  if (all) return { variants: give(every) };
  if (need && typeof need === 'object' && Object.keys(need).length) {
    const s = shortlist(need, L);
    const models = [...new Set(Object.values(L.cards).flatMap((c) => ((c.serves || {})['maths-model'] || []).map(bare)))].sort();
    return { variants: give([...s.fits, ...s.basics]), also: Object.fromEntries(s.also.map((id) => [id, entry(id).purpose])),
      others: Object.values(L.cards).filter((c) => !c.kit).map((c) => bare(c.type)).filter((x) => ![...s.fits, ...s.basics, ...s.also].some((id) => id.slice(0, id.lastIndexOf('.')) === x)),
      ...(Object.keys(s.read).length ? { read: s.read } : {}),
      ...(!s.fits.length ? { none: 'No model in the library matches this need. Say it in other words (text), use one of these maths models, or let route offer compose.', models }
        : s.nearest ? { nearest: 'Nothing serves exactly what the need names: these are the nearest by their words. Read useWhen and notFor before taking one; route may refuse.' } : {}),
      how: 'Variants that could fit, in full, with the basic parts the act needs; also: the next nearest; others: every other component by name. Open any of them, or a look-alike, with ids: ["tape"] or ["fraction.bar"].' };
  }
  const names = {};
  for (const id of every) { const at = id.lastIndexOf('.'); (names[id.slice(0, at)] = names[id.slice(0, at)] || []).push(id.slice(at + 1)); }
  return { names, how: 'Names only. Give the need (the same object route takes, or { text: "a sentence" }) for the variants that could fit, or ids: ["fraction.bar"] to open some. all: true gives every variant.' };
}

/** rules({ byEye }) -> the 38 visual rules; byEye keeps those no check fully covers (partly, by-eye, pending). */
export async function rules({ byEye = false, root = ROOT } = {}) {
  const L = await load(root);
  const r = (L.design || {}).rules;
  if (!r) return { version: L.version, error: 'no base/rules.json' };
  const list = byEye ? r.rules.filter((x) => !/^(construction|checked)$/.test(x.status)) : r.rules;
  return { version: L.version, about: r.about, count: list.length, rules: list };
}

/** The phase colour ledger for a spec file: ledger.json in its folder, else in the folder above (one phase per folder). */
export function ledgerFor(file) {
  let dir = path.dirname(path.resolve(file));
  for (let i = 0; i < 2; i++) {
    const f = path.join(dir, 'ledger.json');
    if (fs.existsSync(f)) return { file: f, ledger: JSON.parse(fs.readFileSync(f, 'utf8')) };
    dir = path.dirname(dir);
  }
  return null;
}

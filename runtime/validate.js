// Static validation (architecture §10, acceptance A). No DOM.
// validate(spec, lib) -> [{ check, severity, path, message, fix }].
// A collection missing from lib (undefined) skips the checks that need it.

import { compile, loosen, refs } from './expr.js';
import { notationErrors } from './text.js';
import { tryExpand, holePath } from './expand.js';
import { bare, isObj, paramDefs, resolveComponent, answerEntry, answerShape, checkAnswer, numOf, fromLayout, presetOf } from './resolve.js';
import { plan, solve, slotsFor, slotPart, estimate, shorthandValues, textHeight, freeBox } from './layout.js';
import { allowProblems, applyAllow } from './allow.js';
import { composeProblems, namedParts, textsOf, motionProblems, rawProblems } from './compose.js';

export { paramDefs, resolveComponent };

const TOP = ['ccr', 'key', 'band', 'profile', 'kind', 'frame', 'flow', 'frameSettings', 'flowSettings', 'moment', 'claim', 'header', 'footer', 'components', 'steps', 'allow'];
const REQUIRED = ['ccr', 'key', 'band', 'components', 'steps'];
const COMP = ['id', 'slot', 'type', 'variant', 'values', 'preset', 'role', 'focus', 'hue', 'group', 'compare', 'anchor', 'at', 'scale', 'text', 'turn', 'layer'];
const STEP = ['id', 'by', 'line', 'do', 'expect', 'ladder', 'wait', 'right'];
const LADDER = ['reply', 'replies', 'hints', 'show'];
const WAIT = ['every', 'pulse', 'reminders', 'takeover'];
// what a reply, a hint or a reminder may do: point at what is there. It never changes the maths on the board.
const POINTS = ['highlight', 'point', 'flash', 'ring', 'annotate', 'shake', 'bounce'];
const saidOf = (x) => (isObj(x) ? x.line : x);
const FRAMES = { stack: { mirror: [true, false], header: ['top', 'column'] }, beside: { mirror: [true, false], header: ['side', 'top'], split: ['half', 'major'] } };
const FLOWS = { one: { explain: ['under', 'beside'], share: [] }, across: { explain: ['under', 'beside'], share: [] }, down: {} };
// a share of the width may also be a number: the first part of split (beside), the visual's part of share (across, one)
const SHARES = { split: [0.2, 0.8], share: [0.2, 0.85] };
// where and how big the author wants a thing (on a component, and in a relayout act)
const PLACE = {
  at: [(v) => !!freeBox({ at: v }) && v[2] >= 8 && v[3] >= 8, '[x, y, w, h] in board units (the board is 924 x 519.75)', 'Give [x, y, w, h], for example [480, 120, 400, 300].'],
  scale: [(v) => v === 'fit' || (typeof v === 'number' && v >= 0.2 && v <= 5), '"fit" or a number from 0.2 to 5', '"fit" draws it as big as its box allows; 1.5 draws it half as big again.'],
  text: [(v) => typeof v === 'number' && v >= 0.5 && v <= 4, 'a number from 0.5 to 4', '1.4 draws its words 1.4 times as big while its picture keeps its room.'],
  turn: [(v) => typeof v === 'number' && Math.abs(v) <= 360, 'degrees from -360 to 360', 'Give degrees, clockwise.'],
  layer: [(v) => Number.isInteger(v) && v >= -5 && v <= 19, 'a whole number from -5 to 19', 'Higher is in front; the hints and rings stay above 19.'],
};
const KINDS = ['content', 'intro', 'section', 'divider', 'feedback'];
const ACTS = { move: ['target', 'args', 'stressed'], state: ['target', 'flag'], set: [], text: [], sound: [], relayout: [], together: [] };
const MOMENTS = ['introduce', 'model', 'try', 'check'];
const BY = ['app', 'learner', 'tutor'];
const INFO = ['context', 'explanation', 'instruction'];
const D4_STATES = ['default', 'selected', 'correct', 'wrong', 'muted', 'disabled', 'emphasis', 'attention', 'revealed', 'complete'];
const FLAGS = ['revealed', 'complete'];
const GOLD_MOVES = ['highlight', 'ring', 'flash']; // D13, used when moves.json flags none
// Reading load by band (spec/layout.md §6): re-read words, elements, visible steps, passage cap; used when bands.json has none.
const CEILINGS = { early: [8, 5, 1, 0], middle: [20, 8, 3, 30], upper: [28, 12, 5, 30], senior: [38, 16, 7, 30] };
const TABLE_ROWS = 5; // D15

const list = (x) => (Array.isArray(x) ? x.map((e) => (typeof e === 'string' ? bare(e) : bare(e.id || e.name))) : Object.keys(x || {}));
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/** How far past its tested size a thing may still be drawn: a param's max, and a soft rule's limits, times this. */
export const PAST = 3;
/** A soft rule past even that: too much to read, and enough to stall the board (100,000 ticks on a line). */
const tooFar = (rule, scope) => { try { return !loosen(rule.test, PAST)(scope); } catch { return true; } };

/** Past a limit that only says how far the look was tested: a warning up to PAST times it, unless the param is "hard". */
const past = (def, n, most, message, fix) => {
  const r = [message, fix];
  if (!def.hard && n <= PAST * Math.abs(most)) { r.soft = true; r[1] = `This is past what was tried, not refused: look at the picture. ${fix}`; }
  return r;
};

/** Check one value against its param definition. Returns [message, fix, index?] or null; .soft: a warning, not an error. */
export function checkValue(def, v, lib) {
  const range = (n) => {
    if (def.min != null && n < def.min) return [`${n} is below the least, ${def.min}`, `Use ${def.min} or more.`];
    if (def.max != null && n > def.max) return past(def, n, def.max, `${n} is above the most, ${def.max}`, `Use ${def.max} or less.`);
    return null;
  };
  switch (def.type) {
    case 'integer': return Number.isInteger(v) ? range(v) : [`${JSON.stringify(v)} is not a whole number`, 'Give an integer.'];
    case 'number': return typeof v === 'number' && Number.isFinite(v) ? range(v) : [`${JSON.stringify(v)} is not a number`, 'Give a number.'];
    case 'boolean': return typeof v === 'boolean' ? null : [`${JSON.stringify(v)} is not true or false`, 'Give true or false.'];
    case 'string':
      if (typeof v !== 'string') return [`${JSON.stringify(v)} is not text`, 'Give a string.'];
      if (def.maxLength && v.length > def.maxLength) return past(def, v.length, def.maxLength, `"${v}" is ${v.length} characters, at most ${def.maxLength}`, `Cut it to ${def.maxLength} characters or fewer.`);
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
      const long = def.maxItems != null && v.length > def.maxItems ? past(def, v.length, def.maxItems, `${v.length} items, the most is ${def.maxItems}`, `Keep ${def.maxItems} or fewer.`) : null;
      if (long && !long.soft) return long;
      if (def.minItems != null && v.length < def.minItems) return [`${v.length} items, the least is ${def.minItems}`, `Give ${def.minItems} or more.`];
      const of = typeof def.of === 'string' ? { type: def.of } : def.of;
      if (of) for (let i = 0; i < v.length; i++) {
        const r = checkValue(def.hard ? { ...of, hard: true } : of, v[i], lib);
        if (r && !(r.soft && long)) return Object.assign([`item ${i}: ${r[0]}`, r[1], i], r.soft ? { soft: true } : {});
      }
      return long;
    }
    default: return null;
  }
}

/**
 * validate(spec, lib) -> errors. A widget instance ({ widget, holes }) is expanded first. A finding the spec releases
 * (allow, runtime/allow.js) is left out of the list and kept on it as errors.allowed, with the author's reason.
 */
export function validate(spec, lib = {}, opts = {}) {
  const all = findings(spec, lib, opts);
  const { kept, allowed } = applyAllow(all, spec);
  return Object.assign(kept, { allowed: [...(all.allowed || []), ...allowed] });
}

function findings(spec, lib, opts) {
  lib = { cards: {}, widgets: {}, ...lib };
  if (isObj(spec) && spec.widget) {
    const w = lib.widgets[bare(spec.widget)];
    if (!w) return [{ check: 'check:id-defined', severity: 'error', path: '$.widget', message: `widget "${spec.widget}" is not defined`, fix: `Use one of: ${Object.keys(lib.widgets).join(', ') || '(none yet)'}.` }];
    const { spec: board, errors, map } = tryExpand(w, spec);
    if (errors.length) return errors;
    // errors found on the expanded board are reported at the hole the seat wrote ($.holes.working[1]); board: where it landed
    const found = validate(board, lib, opts);
    return Object.assign(found.map((e) => {
      const at = holePath(map, e.path);
      if (at === e.path) return e;
      const message = ['check:param-bounds', 'check:past-tested'].includes(e.check) ? e.message.replace(/^[\w-]+(\[\d+\])?:/, `${at.slice(2)}:`) : e.message;
      return { ...e, path: at, message, board: e.path };
    }), { allowed: found.allowed });
  }
  const E = [];
  const add = (check, path, message, fix, severity = 'error', extra) => E.push({ check: `check:${check}`, severity, path, message, fix, ...extra });

  // --- check:spec-shape
  if (!isObj(spec)) { add('spec-shape', '$', 'A board spec is a JSON object', 'Start from route or schema("board").'); return E; }
  // check:alias: an old "layout" (a preset or an old id) is read as its frame, flow and slots, with a warn
  const G = lib.layout;
  if (spec.layout !== undefined) {
    const hit = G ? presetOf(G, spec.layout) : null;
    if (G && !hit) { add('id-defined', '$.layout', `layout "${spec.layout}" is not defined`, `Write frame and flow (spec/layout.md), or a preset: ${Object.keys(G.presets || {}).join(', ')}.`); return E; }
    if (hit) {
      const now = fromLayout(spec, G);
      add('alias', '$.layout', `"layout": "${spec.layout}" is the old form; it reads as preset ${hit[0]}: frame "${now.frame}", flow "${now.flow}"`, `Write "frame": "${now.frame}", "flow": "${now.flow}"${now.kind ? `, "kind": "${now.kind}"` : ''} and the new slot names (node tools/migrate-layout.mjs does it).`, 'warn');
      return [...E, ...findings(now, lib, opts)];
    }
  }
  const flow = spec.flow || 'one', frame = spec.frame || 'stack';
  const slots = Object.fromEntries(slotsFor(flow, spec.flowSettings || {}).map((k) => [k, {}]));
  const layout = G || null;
  for (const k of REQUIRED) if (spec[k] === undefined) add('spec-shape', `$.${k}`, `"${k}" is missing`, `Add "${k}".`);
  for (const k of Object.keys(spec)) {
    if (!TOP.includes(k)) add('spec-shape', `$.${k}`, `"${k}" is not a board field`, `Remove it. Fields: ${TOP.join(', ')}.`);
  }
  if (!FRAMES[frame]) add('id-defined', '$.frame', `frame "${frame}" is not defined`, 'Use stack or beside.');
  if (!FLOWS[flow]) add('id-defined', '$.flow', `flow "${flow}" is not defined`, 'Use one, across or down.');
  if (spec.kind !== undefined && !KINDS.includes(spec.kind)) add('id-defined', '$.kind', `kind "${spec.kind}" is not defined`, `Use one of: ${KINDS.join(', ')}.`);
  for (const [k, menu] of [['frameSettings', FRAMES[frame]], ['flowSettings', FLOWS[flow]]]) {
    if (spec[k] === undefined || !menu) continue;
    if (!isObj(spec[k])) { add('spec-shape', `$.${k}`, `${k} must be an object`, `Give { ${Object.keys(menu).join(', ')} }.`); continue; }
    for (const [n, v] of Object.entries(spec[k])) {
      if (!(n in menu)) add('spec-shape', `$.${k}.${n}`, `"${n}" is not a setting of ${k === 'frameSettings' ? `frame ${frame}` : `flow ${flow}`}`, `Use: ${Object.keys(menu).join(', ') || '(none)'}.`);
      else if (SHARES[n] && typeof v === 'number' && v >= SHARES[n][0] && v <= SHARES[n][1]) { /* a share of the author's own */ }
      else if (!menu[n].includes(v)) add('spec-shape', `$.${k}.${n}`, `${n}: ${JSON.stringify(v)} is not on the menu`, `Use ${[...menu[n].map((x) => JSON.stringify(x)), ...(SHARES[n] ? [`a number from ${SHARES[n][0]} to ${SHARES[n][1]}`] : [])].join(', ')}.`);
    }
  }
  for (const z of ['header', 'footer']) {
    const v = spec[z];
    if (v === undefined) continue;
    const ok = [...(z === 'header' ? ['title', 'statement', 'eyebrow', 'caption'] : ['cue', 'caption']), 'hold']; // hold: the room kept from the start
    if (typeof v !== 'string' && !isObj(v)) add('spec-shape', `$.${z}`, `${z} is text: { ${ok.join(', ')} }`, `Give { "${ok[0]}": "..." }.`);
    else if (isObj(v)) for (const k of Object.keys(v)) if (!ok.includes(k) && !k.startsWith('$')) add('spec-shape', `$.${z}.${k}`, `"${k}" is not a ${z} text`, `Use: ${ok.join(', ')}; anything else is a component with "slot": "${z}".`);
  }
  if (spec.ccr !== undefined && spec.ccr !== 1) add('spec-shape', '$.ccr', 'ccr must be 1', 'Set "ccr": 1.');
  if (spec.key !== undefined && (typeof spec.key !== 'string' || !spec.key)) add('spec-shape', '$.key', 'key must be a non-empty string', 'Give a short kebab-case key.');
  if (spec.moment !== undefined && !MOMENTS.includes(spec.moment)) add('id-defined', '$.moment', `moment "${spec.moment}" is not defined`, `Use one of: ${MOMENTS.join(', ')}.`);
  E.push(...allowProblems(spec.allow));
  const place = (o, p) => { for (const [k, [ok, what, fix]] of Object.entries(PLACE)) if (o[k] !== undefined && !ok(o[k])) add('spec-shape', `${p}.${k}`, `${k} is ${what}, not ${JSON.stringify(o[k])}`, fix); };
  const onBoard = (o, p) => {
    const b = freeBox(o), B = (G && G.board) || { width: 924, height: 519.75 };
    if (b && (b[0] < -0.5 || b[1] < -0.5 || b[0] + b[2] > B.width + 0.5 || b[1] + b[3] > B.height + 0.5)) add('off-board', `${p}.at`, `the box [${b.join(', ')}] reaches past the board (${B.width} x ${B.height}), so part of it may be cut off`, 'Keep it inside, or keep it here if it slides in from outside.', 'warn');
  };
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
    for (const k of ['id', 'slot', 'type']) if (!c[k] && !(k === 'slot' && c.at !== undefined)) add('spec-shape', `${p}.${k}`, `component "${k}" is missing`, k === 'slot' ? 'Add "slot" (the board lays it out), or "at": [x, y, w, h] to place it yourself.' : `Add "${k}".`);
    place(c, p); onBoard(c, p);
    if (c.slot && c.at !== undefined) add('two-places', `${p}.at`, `"${c.id}" has a slot and a place of its own; at is used, and slot "${c.slot}" stays free`, 'Drop one of them.', 'warn');
    if (c.id && byId[c.id]) add('spec-shape', `${p}.id`, `id "${c.id}" is used twice`, 'Give each component its own id.');
    if (c.role !== undefined && !INFO.includes(c.role)) add('id-defined', `${p}.role`, `role "${c.role}" is not an info role`, `Use one of: ${INFO.join(', ')}.`);
    if (c.focus !== undefined && typeof c.focus !== 'boolean') add('spec-shape', `${p}.focus`, 'focus must be true or false', 'Set focus: true on one component.');
    if (c.hue === 'gold') add('hue-reserved', `${p}.hue`, 'gold is the "look now" signal, never a thing\'s hue', 'Pick another hue; use the attention state to point at it.');
    // gold anywhere in the values (a series, a part, a nested colour) is a thing's hue too
    const goldIn = (v, at) => { if (v === 'gold') add('hue-reserved', at, 'gold is the "look now" signal, never a thing\'s hue', 'Pick another hue; use the attention state to point at it.'); else if (Array.isArray(v)) v.forEach((x, j) => goldIn(x, `${at}[${j}]`)); else if (isObj(v)) for (const [k, x] of Object.entries(v)) if (/hue|colou?r|tint/i.test(k) || isObj(x) || Array.isArray(x)) goldIn(x, `${at}.${k}`); };
    if (isObj(c.values)) for (const [k, x] of Object.entries(c.values)) if (/hue|colou?r|tint/i.test(k) || isObj(x) || Array.isArray(x)) goldIn(x, `${p}.values.${k}`);
    // a top-level hue is a base hue or a role (concept, action, support)
    if (c.hue !== undefined && c.hue !== 'gold') {
      const roles = ((lib.base || {}).tokens || {}).roles || {};
      const h = typeof c.hue === 'string' ? bare(c.hue) : null;
      if (!h || (lib.hues && !lib.hues.includes(h) && !roles[h])) add('id-defined', `${p}.hue`, `${JSON.stringify(c.hue)} is not a hue or a role`, `Use a role (${Object.keys(roles).join(', ')}) or a hue (${(lib.hues || []).filter((x) => x !== 'gold').join(', ')}).`);
    }
    if (c.group !== undefined && (typeof c.group !== 'string' || !c.group.trim())) add('spec-shape', `${p}.group`, 'group names a learning group of the phase ledger', 'Give the group id, as in ledger.json.');
    // slot
    if (c.anchor !== undefined && typeof c.anchor !== 'boolean') add('spec-shape', `${p}.anchor`, 'anchor must be true or false', 'Set anchor: true on a header component that stays.');
    if (c.slot && c.at === undefined) {
      const s = slots[c.slot];
      if (!s) add('slot-exists', `${p}.slot`, `flow "${flow}"${spec.flowSettings && spec.flowSettings.explain ? ` (explain ${spec.flowSettings.explain})` : ''} has no slot "${c.slot}"`, `Use one of: ${Object.keys(slots).join(', ')}; or place it yourself with "at": [x, y, w, h].`);
      else if (c.slot !== 'header' && c.slot !== 'footer' && !(isObj(c.values) && Array.isArray(c.values.holds) && c.values.holds.length)) { // a holder takes no room
        slotUse[c.slot] = (slotUse[c.slot] || 0) + 1;
        if (slotUse[c.slot] > 1) add('slot-exists', `${p}.slot`, `slot "${c.slot}" already holds a component`, 'Each vK, eK, cK and relation holds one; header and footer hold several. To put this one on or beside it, give it "at": [x, y, w, h] in place of slot.');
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
      // a soft rule says how much was tried, not what is true (truth: the part of it that is): past it, a warning
      let soft = !ok && rule.soft === true;
      if (soft && rule.truth) try { soft = !!compile(rule.truth)(scope); } catch { soft = false; }
      if (soft && tooFar(rule, scope)) add('rule', `${p}.values`, `${rule.message}; this is more than ${PAST} times that`, `Stay within ${PAST} times the tested size. ${rule.fix || ''}`.trim(), 'error', { rule: rule.id });
      else if (soft) add('past-tested', `${p}.values`, rule.message, `This is past what was tried, not refused: look at the picture. ${rule.fix || ''}`.trim(), 'warn', { rule: rule.id });
      else if (!ok) add('rule', `${p}.values`, rule.message || `${rule.id} does not hold: ${rule.test}`, rule.fix || `Change the values so ${rule.test}.`, 'error', { rule: rule.id });
    }
    // notation in string values: checkValues above
    // the open slot (compose): its own grammar, parts, box and count (runtime/compose.js), and the words it paints
    if (variant.named) {
      for (const x of [...composeProblems(r.values, { hues: lib.hues || [], path: `${p}.values` }), ...motionProblems(r.values, { hues: lib.hues || [], path: `${p}.values` }), ...rawProblems(r.values.raw, `${p}.values.raw`)]) add(x.check.slice(6), x.path, x.message, x.fix, x.severity || 'error');
      for (const [s, sp] of textsOf(r.values)) notation(s, sp.replace('$.values', `${p}.values`), true);
    }
  });

  function checkValues(entry, values, path) {
    for (const [n, v] of Object.entries(values)) {
      const d = entry.defs[n];
      if (!d) { add('param-bounds', `${path}.${n}`, `"${n}" is not on the menu of ${entry.card.type}.${entry.variantId}`, `Use: ${Object.keys(entry.defs).join(', ') || '(no params)'}.`); continue; }
      const bad = checkValue(entry.card.kit ? { ...d, hard: true } : d, v, lib); // a kit's own limits were never tried past: they stay as written
      const [chk, sev] = bad && bad.soft ? ['past-tested', 'warn'] : ['param-bounds', 'error'];
      if (bad && bad[2] !== undefined) add(chk, `${path}.${n}[${bad[2]}]`, `${n}[${bad[2]}]: ${bad[0].replace(/^item \d+: /, '')}`, bad[1], sev);
      else if (bad) add(chk, `${path}.${n}`, `${n}: ${bad[0]}`, bad[1], sev);
      // notation in a set's strings too (a widget's worked line lands here): real minus and times
      const maths = d.maths === true || d.notation === 'maths' || bare(entry.card.type) === 'maths-text';
      for (const [s, sp] of Array.isArray(v) ? v.map((x, j) => [x, `${path}.${n}[${j}]`]) : [[v, `${path}.${n}`]]) {
        if (typeof s === 'string' && !/^data:|\.(svg|png|jpe?g|webp|gif)$/i.test(s)) notation(s, sp, maths); // an asset (path or data URI) is not text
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
  // move:point or one of its aliases (tapHint, firstCue, hint)
  const isPointMove = (id) => {
    const m = bare(id), pm = lib.moves && lib.moves.point;
    return m === 'point' || !!(isObj(pm) && (pm.aliases || []).some((x) => bare(x) === m));
  };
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

  // variant.actsWhen: the values under which the variant draws a hit area (its params' defaults filled in).
  // A string covers every verb; { verb: expr } covers the verbs named (the others take the act with no hit area).
  const whenFor = (v, verb) => (typeof v.actsWhen === 'string' ? v.actsWhen : isObj(v.actsWhen) && verb ? v.actsWhen[verb] : undefined);
  const actsNow = (e, verb) => {
    const w = whenFor(e.variant, verb);
    if (typeof w !== 'string') return true;
    const scope = {};
    for (const [n, d] of Object.entries((e.card && e.card.params) || {})) if (isObj(d) && d.default !== undefined) scope[n] = d.default;
    Object.assign(scope, isObj(e.values) ? e.values : {});
    try { return !!compile(w)(scope); } catch { return true; }
  };
  // drawn to be pressed: some verb with no condition (string or none), or a named verb whose condition holds
  const pressable = (e) => {
    const verbs = list(e.variant.verbs).map((x) => bare(typeof x === 'string' ? x : x.id));
    if (isObj(e.variant.actsWhen)) return Object.keys(e.variant.actsWhen).some((vb) => verbs.includes(vb) && actsNow(e, vb));
    return verbs.length > 0 && actsNow(e);
  };

  // a compose variant (variant.named) draws the parts its author names: they join the variant's own parts
  const partsOf = (e) => [...list(e.variant.parts), ...(e.variant.named ? Object.keys(namedParts(e.values)) : [])];
  function partCount(e, part) {
    if (e.variant && e.variant.named && part !== undefined && part in namedParts(e.values)) return namedParts(e.values)[part];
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
      const parts = partsOf(e);
      const part = bare(ref.part);
      if (!parts.includes(part)) add('part-exists', `${path}.part`, `${e.card.type}.${e.variantId} draws no part "${ref.part}"`, `Use one of: ${parts.join(', ')}.`);
      else {
        const idx = ref.index === undefined ? [] : Array.isArray(ref.index) ? ref.index : isObj(ref.index) ? null : [ref.index];
        if (idx === null) {
          if (!isObj(ref.index.where) || !Object.keys(ref.index.where).length) add('part-exists', `${path}.index`, 'index { where } needs at least one field', 'Give { "where": { "value": 3 } }.');
        } else {
          const count = partCount(e, part);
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
    // compose: play names one of the model's own timelines
    if (e.variant.named && m === 'play' && typeof given.timeline === 'string' && !(isObj(e.values.timelines) && given.timeline in e.values.timelines)) {
      add('move-args', `${path}.timeline`, `no timeline "${given.timeline}" in ${e.card.type}`, `Use one of: ${Object.keys(e.values.timelines || {}).join(', ') || '(none: add values.timelines)'}.`);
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

  // words, or { line, do }: a reply, a hint or a reminder, with acts that only point
  function says(x, path, extra = []) {
    if (!isObj(x)) { notation(x, path); return; }
    for (const k of Object.keys(x)) if (!['line', 'do', ...extra].includes(k)) add('spec-shape', `${path}.${k}`, `"${k}" is not a field here`, `Use: ${['line', 'do', ...extra].join(', ')}.`);
    if (typeof x.line === 'string') notation(x.line, `${path}.line`);
    if (x.do === undefined) return;
    acts(x.do, `${path}.do`, { gold: [] });
    const walk = (l, at) => (Array.isArray(l) ? l : []).forEach((a, j) => {
      if (!isObj(a)) return;
      if (a.together) { walk(a.together, `${at}[${j}].together`); return; }
      if (a.set || a.relayout || (a.move && !POINTS.includes(bare(a.move)) && !isPointMove(a.move))) add('reply-points', `${at}[${j}]`, `a reply, hint or reminder points; "${a.move ? bare(a.move) : a.set ? 'set' : 'relayout'}" changes the board`, `Use text (a cue in the header or footer), state, or move ${POINTS.join(', ')}; keep changes for right.do.`);
      if (a.state && ['correct', 'wrong', 'revealed', 'complete'].includes(bare(a.state))) add('reply-points', `${at}[${j}].state`, `"${a.state}" is a verdict; the answer gives it, not a reply`, 'Use emphasis, attention or muted.');
    });
    walk(x.do, `${path}.do`);
  }

  // ladder.replies: one reply per wrong answer, each a real entry of this verb that is not the right one
  function replies(list_, x, path) {
    if (!Array.isArray(list_)) { add('spec-shape', path, 'replies is a list of { answer, line, do }', 'Give one entry per wrong answer you have words for.'); return; }
    const e = isObj(x) && x.on ? byId[typeof x.on === 'string' ? x.on : x.on.id] : null;
    const entry = e && e.variant && lib.verbs && answerEntry(lib.verbs, e.card.type, e.variantId, x.verb);
    const seen = new Set();
    list_.forEach((r, j) => {
      const rp = `${path}[${j}]`;
      if (!isObj(r) || r.answer === undefined || typeof r.line !== 'string' || !r.line.trim()) { add('spec-shape', rp, 'a reply names the wrong answer and what Max says: { answer, line }', 'Give "answer" in the same shape as expect.answer, and "line".'); return; }
      says(r, rp, ['answer']);
      const k = JSON.stringify(r.answer);
      if (seen.has(k)) add('spec-shape', `${rp}.answer`, `two replies for the answer ${k}`, 'Keep one.');
      seen.add(k);
      if (isObj(x) && k === JSON.stringify(x.answer)) add('spec-shape', `${rp}.answer`, 'this is the right answer', 'Say it in right.line; replies are for wrong answers.');
      else if (entry) {
        const onPart = isObj(x.on) && x.on.part ? bare(x.on.part) : undefined;
        const shape = answerShape(entry, bare(x.verb), `${e.card.type}.${e.variantId}`);
        for (const b of checkAnswer(entry, r.answer, { values: e.values, variantId: e.variantId, onPart, shape, compile, partCount: (part) => partCount(e, part) })) add('answer-shape', `${rp}.answer`, b.message, b.fix);
      }
    });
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
        const tslots = Object.keys(slots).filter((k) => k === 'header' || k === 'footer' || /^e\d$/.test(k));
        if (!tslots.includes(a.text.slot)) add('slot-exists', `${ap}.text.slot`, `"${a.text.slot}" is not a text slot of flow "${flow}"`, `Use one of: ${tslots.join(', ')}.`);
        else if (/^e\d$/.test(a.text.slot) && slotUse[a.text.slot]) add('slot-exists', `${ap}.text.slot`, `slot "${a.text.slot}" already holds a component`, 'Write the words into that component with a set act, or use the footer.');
        for (const [k, v] of Object.entries(a.text)) if (k !== 'slot' && typeof v === 'string') notation(v, `${ap}.text.${k}`);
        return;
      }
      if (kind === 'relayout') {
        const r = a.relayout;
        if (!isObj(r)) { add('spec-shape', `${ap}.relayout`, 'relayout is { id, to | at, scale, text, turn, layer } or { frame, flow, frameSettings, flowSettings }', 'Give { "id": "x", "to": "footer" } or { "id": "x", "at": [x, y, w, h] }.'); return; }
        if (r.id !== undefined || r.to !== undefined) {
          if (!byId[r.id]) add('id-defined', `${ap}.relayout.id`, `no component has id "${r.id}"`, `Use one of: ${Object.keys(byId).join(', ')}.`);
          const placed = Object.keys(PLACE).some((k) => r[k] !== undefined);
          if (r.to === undefined && placed) { /* placed by the author */ }
          else if (typeof r.to !== 'string' || !/^(header|footer|relation|[vec][1-4])$/.test(r.to)) add('slot-exists', `${ap}.relayout.to`, `"${r.to}" is not a slot`, 'Use header, footer, v1-v4, e1-e4, c1-c4 or relation; or "at": [x, y, w, h].');
          place(r, `${ap}.relayout`); onBoard(r, `${ap}.relayout`);
          for (const k of Object.keys(r)) if (!['id', 'to', ...Object.keys(PLACE)].includes(k)) add('spec-shape', `${ap}.relayout.${k}`, `"${k}" does not go with a move of one component`, 'Give { id, to } or { id, at, scale, text, turn, layer }, or a separate { frame, flow } relayout.');
          return;
        }
        for (const k of Object.keys(r)) if (!['frame', 'flow', 'frameSettings', 'flowSettings'].includes(k)) add('spec-shape', `${ap}.relayout.${k}`, `"${k}" is not a relayout field`, 'Use frame, flow, frameSettings, flowSettings.');
        if (r.frame !== undefined && !FRAMES[r.frame]) add('id-defined', `${ap}.relayout.frame`, `frame "${r.frame}" is not defined`, 'Use stack or beside.');
        if (r.flow !== undefined && !FLOWS[r.flow]) add('id-defined', `${ap}.relayout.flow`, `flow "${r.flow}" is not defined`, 'Use one, across or down.');
        return;
      }
      if (kind === 'set') {
        if (!isObj(a.set) || !a.set.id) { add('spec-shape', `${ap}.set`, 'set is { id, values }', 'Name the component id.'); return; }
        const e = byId[a.set.id];
        if (!e) add('id-defined', `${ap}.set.id`, `no component has id "${a.set.id}"`, `Use one of: ${Object.keys(byId).join(', ')}.`);
        else if (e.variant) {
          checkValues(e, a.set.values || {}, `${ap}.set.values`);
          // values changed in a step meet the same ceiling (each set adds to the ones before it)
          const now = e.setTo = { ...(e.setTo || e.values), ...(isObj(a.set.values) ? a.set.values : {}) }, scope = { ...now, variant: e.variantId };
          for (const rule of e.card.rules || []) {
            if (!rule.soft || (rule.variants && !rule.variants.includes(e.variantId)) || refs(rule.test).some((n) => scope[n.split('.')[0]] === undefined)) continue;
            if (tooFar(rule, scope)) add('rule', `${ap}.set.values`, `${rule.message}; this is more than ${PAST} times that`, `Stay within ${PAST} times the tested size. ${rule.fix || ''}`.trim(), 'error', { rule: rule.id });
          }
        }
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
        // an interaction hint (move:point, base/hints.json): where a drag comes from or goes to must be drawn
        if (isPointMove(a.move) && isObj(a.args)) {
          const ref = (x, at) => { if (isObj(x) || typeof x === 'string') target(x, at); };
          for (const k of ['from', 'to']) ref(a.args[k], `${ap}.args.${k}`);
          [].concat(a.args.then || []).forEach((x, j) => ref(x, `${ap}.args.then[${j}]`));
          [].concat(a.args.with || []).forEach((w, j) => { if (isObj(w)) for (const k of ['target', 'from', 'to']) ref(w[k], `${ap}.args.with[${j}].${k}`); });
          const GS = ['tap', 'taps', 'drag', 'slide', 'line', 'turn', 'fold', 'stretch'];
          for (const [g, at] of [[a.args.gesture, `${ap}.args.gesture`], ...[].concat(a.args.with || []).map((w, j) => [isObj(w) ? w.gesture : undefined, `${ap}.args.with[${j}].gesture`])]) {
            if ((g !== undefined || at.includes('.with[')) && !GS.includes(g)) add('move-args', at, `no hint gesture "${g}"`, `Use one of: ${GS.join(', ')}.`);
          }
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
          const ok = allowed.includes(st); // chapter 06: an element takes only the states it lists
          if (!ok) add('state-not-allowed', `${ap}.state`, `${t.e.card.type}.${t.e.variantId} does not take state "${st}"`, `Allowed: ${allowed.join(', ')}.`);
        }
        if (a.flag !== undefined && !FLAGS.includes(a.flag)) add('id-defined', `${ap}.flag`, `flag "${a.flag}" is not defined`, `Use one of: ${FLAGS.join(', ')}.`);
      }
      if (gold(a)) phase.gold.push({ ap, id: t && t.ref.id, part: t && t.ref.part });
    });
  }

  function goldPhase(phase, judgedId) {
    if (phase.gold.length > 1) add('gold-one', phase.gold[1].ap, `${phase.gold.length} attention (gold) things in one step`, 'Keep one "look here" per step; use emphasis for the rest.');
    // ruling S3: at the ask, gold may sit on the asked component or its whole choice group (released at the verdict),
    // never on one part of it: one option, one cell, one judged part
    for (const g of phase.gold) if (judgedId && g.id === judgedId && g.part !== undefined) add('gold-one', g.ap, `attention on one part ("${g.part}") of "${judgedId}", the thing being judged`, 'Put the ring on the whole asked component or choice group, or drop it; never on a single option or judged part.');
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
            else if (typeof whenFor(t.e.variant, bare(x.verb)) === 'string' && !actsNow(t.e, bare(x.verb))) {
              // a variant that takes the act only in some looks (surface: kind card or tappable) draws no hit area in the others
              add('verb-not-accepted', `${p}.expect.on`, `${t.e.card.type}.${t.e.variantId} takes "${x.verb}" only when ${whenFor(t.e.variant, bare(x.verb))}; as given it is read-only and draws no hit area`, 'Give it the look that takes a press (kind "tappable" or "card"), or ask on a control (option, button) instead.');
            }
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
        // options with a reply for every wrong one leave nothing for the general reply to answer
        const te = isObj(x) && x.on ? byId[typeof x.on === 'string' ? x.on : x.on.id] : null, opts = te && te.values && te.values.options;
        const covered = l.reply === undefined && Array.isArray(opts) && Array.isArray(l.replies) && new Set(l.replies.map((r) => JSON.stringify(isObj(r) ? r.answer : null))).size >= opts.length - 1;
        if (covered) { /* nothing left to say */ }
        else if (typeof saidOf(l.reply) !== 'string' || !saidOf(l.reply).trim()) add('ladder-ends', `${p}.ladder.reply`, 'the ladder needs a reply for the first not-yet', 'Write one short reply.');
        else says(l.reply, `${p}.ladder.reply`);
        if (l.replies !== undefined) replies(l.replies, x, `${p}.ladder.replies`);
        if (l.hints !== undefined) {
          if (!Array.isArray(l.hints)) add('ladder-ends', `${p}.ladder.hints`, 'hints must be a list', 'Give up to two hints.');
          else {
            if (l.hints.length > 2) add('ladder-ends', `${p}.ladder.hints`, `${l.hints.length} hints; the ladder takes up to two`, 'Keep two hints; the next rung shows the answer.');
            l.hints.forEach((h, j) => { const w = saidOf(h); return (typeof w === 'string' && w.trim()) ? says(h, `${p}.ladder.hints[${j}]`) : add('ladder-ends', `${p}.ladder.hints[${j}]`, typeof w === 'string' ? 'a hint is empty' : 'a hint is text', typeof w === 'string' ? 'Write the hint, or remove it (hints are optional).' : 'Write it as a string, or { line, do }.'); });
          }
        }
        const show = l.show === undefined ? 'auto' : l.show;
        if (show === 'auto') {
          if (!isObj(x) || x.answer === undefined || x.answer === null) add('ladder-ends', `${p}.ladder.show`, 'show "auto" needs expect.answer to derive the demonstration', 'Give expect.answer, or list the show acts.');
        } else if (Array.isArray(show)) acts(show, `${p}.ladder.show`, { gold: [] });
        else add('ladder-ends', `${p}.ladder.show`, 'show is "auto" or a list of acts', 'Use "auto".');
      }
      if (s.wait !== undefined) {
        const w = s.wait, wp = `${p}.wait`;
        if (!isObj(w)) add('spec-shape', wp, 'wait is { every, pulse, reminders, takeover }', 'Give { "reminders": ["..."], "takeover": "..." }.');
        else {
          for (const k of Object.keys(w)) if (!WAIT.includes(k)) add('spec-shape', `${wp}.${k}`, `"${k}" is not a field of wait`, `Use: ${WAIT.join(', ')}.`);
          if (w.every !== undefined && !(Number.isFinite(w.every) && w.every >= 8 && w.every <= 60)) add('spec-shape', `${wp}.every`, `every is the seconds between reminders, 8 to 60, not ${JSON.stringify(w.every)}`, 'Give seconds, or leave it out for the profile\'s pace.');
          if (w.pulse !== undefined && typeof w.pulse !== 'boolean') add('spec-shape', `${wp}.pulse`, 'pulse is true or false', 'true: the first turn only points, silently.');
          if (w.reminders !== undefined) {
            if (!Array.isArray(w.reminders) || w.reminders.length > 3) add('spec-shape', `${wp}.reminders`, 'reminders is a list of up to three', 'Keep three or fewer.');
            else w.reminders.forEach((r, j) => (typeof saidOf(r) === 'string' && saidOf(r).trim() ? says(r, `${wp}.reminders[${j}]`) : add('spec-shape', `${wp}.reminders[${j}]`, 'a reminder is words, or { line, do }', 'Write what Max says.')));
          }
          if (w.takeover !== undefined) { if (typeof w.takeover !== 'string' || !w.takeover.trim()) add('spec-shape', `${wp}.takeover`, 'takeover is what Max says as he shows the answer', 'Write the line.'); else notation(w.takeover, `${wp}.takeover`); }
          else if (!(w.reminders || []).length) add('spec-shape', wp, 'wait says nothing', 'Give reminders, a takeover line, or remove it.');
        }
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
      for (const k of ['expect', 'ladder', 'wait', 'right']) if (s[k] !== undefined) add('spec-shape', `${p}.${k}`, `"${k}" is only for learner steps`, 'Remove it, or set by: "learner".');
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

  // ---------- layout checks (spec/layout.md, rulings L1-L10) ----------
  const kind = spec.kind || 'content';
  const words_ = (t) => words(String(t).replace(/\[\[|\]\]/g, ''));
  const slotOf = (e) => (freeBox(e.c) ? 'free' : e.c.slot || ''); // free: placed by the author, in no zone
  const zoneOf = (e) => slotPart(slotOf(e)).part;
  const DOMAIN = (e) => e.card && e.card.tier === 'domain';
  const WORDS_ONLY = (G && G.words) || ['text', 'list'];
  const CONTEXT = (G && G.context) || [];

  // --- check:zone-role: the header holds context only; a domain model there is an anchor
  for (const e of Object.values(byId)) {
    if (!e.card) continue;
    const t = bare(e.c.type);
    if (zoneOf(e) === 'header') {
      if (DOMAIN(e) && e.c.anchor !== true) add('zone-role', `${e.p}.anchor`, `"${e.c.id}" is a model in the header; the header holds context`, 'Set "anchor": true if it is the model the visual works on, or move it to v1.', 'warn');
      else if (!DOMAIN(e) && CONTEXT.length && !CONTEXT.includes(t)) add('zone-role', `${e.p}.slot`, `"${e.c.id}" (${t}) is not context; the header holds a title, statement, step or anchor`, 'Put choices, entry and Check in the footer; the explanation in vK or eK.', 'warn');
    } else if (e.c.anchor === true) add('zone-role', `${e.p}.anchor`, `"${e.c.id}" is an anchor outside the header`, 'An anchor lives in the header; remove anchor, or put it in the header.', 'warn');
  }
  steps.forEach((s, i) => {
    if (!isObj(s)) return;
    const on = isObj(s.expect) ? (typeof s.expect.on === 'string' ? s.expect.on : isObj(s.expect.on) ? s.expect.on.id : null) : null;
    if (on && byId[on] && zoneOf(byId[on]) === 'header') add('zone-role', `$.steps[${i}].expect.on`, `the learner acts on "${on}" in the header`, 'The header is context; put what the learner acts on in vis or the footer.', 'warn');
    const exits = (list_, path) => (Array.isArray(list_) ? list_ : []).forEach((a, j) => {
      if (!isObj(a)) return;
      if (a.together) return exits(a.together, `${path}[${j}].together`);
      const t = typeof a.target === 'string' ? { id: a.target } : a.target;
      if (a.move && bare(a.move) === 'exit' && isObj(t) && t.part === undefined && byId[t.id] && byId[t.id].c.anchor === true) add('zone-role', `${path}[${j}]`, `anchor "${t.id}" leaves; an anchor keeps its place until a relayout moves it`, 'Use { "relayout": { "id": ..., "to": ... } }, or drop anchor.', 'warn');
    });
    exits(s.do, `$.steps[${i}].do`);
    if (isObj(s.right)) exits(s.right.do, `$.steps[${i}].right.do`);
  });

  // --- check:one-visual: a content board explains with one visual (or formula) in vis
  if (kind === 'content' && comps.length) {
    const vis = Object.values(byId).filter((e) => freeBox(e.c) || /^v\d$/.test(slotOf(e)));
    const drawn = vis.filter((e) => e.card && !WORDS_ONLY.includes(bare(e.c.type)));
    if (!vis.length) add('one-visual', '$.components', 'a content board has nothing in its visualisation (v1)', 'Put the model or formula the board explains in v1, or set kind to intro, section, divider or feedback.', 'warn');
    else if (!drawn.length && vis.every((e) => e.card)) add('one-visual', `${vis[0].p}.type`, 'a content board explains with a visual; v1 holds words only', 'Draw the idea (a model or formula) in v1, or set kind to intro or section for a words-only board.', 'warn');
  }

  // --- static geometry: the solver over estimated heights (the drawn check measures the real ones)
  if (G && G.board) {
    const est = (key, w) => {
      if (key === '$header' || key === '$footer') { const v = shorthandValues(key.slice(1), spec[key.slice(1)]); return v ? textHeight(v.text, v.role, w, lib.base && lib.base.type) : 0; }
      const e = byId[key];
      return e ? estimate({ type: bare(e.c.type), values: e.values || e.c.values }, w, { G, type: lib.base && lib.base.type, card: e.card }) : 0;
    };
    const members = [];
    if (spec.header !== undefined) members.push({ key: '$header', slot: 'header' });
    if (spec.footer !== undefined) members.push({ key: '$footer', slot: 'footer' });
    for (const e of Object.values(byId)) if (e.c.slot && !freeBox(e.c) && slots[e.c.slot] && !(isObj(e.c.values) && Array.isArray(e.c.values.holds) && e.c.values.holds.length)) members.push({ key: e.c.id, slot: e.c.slot }); // a holder takes no room
    if (Object.values(byId).some((e) => freeBox(e.c))) members.push({ key: '$free', slot: 'free' });
    const res = solve(plan({ frame, flow, frameSettings: spec.frameSettings, flowSettings: spec.flowSettings }, members), G, est);
    const IH = G.board.height - 2 * G.pad;
    if (res.zones.header && res.zones.header[3] > G.headerMax + 0.5 && !(isObj(spec.frameSettings) && spec.frameSettings.header === 'column'))
      add('zone-share', '$.header', `the header takes about ${Math.round(res.zones.header[3])} units; at most ${G.headerMax} (a fifth of the board)`, 'Keep the header to its title, statement or anchor; move the rest to the footer or vis.', 'warn');
    if (kind === 'content' && frame === 'stack' && members.some((m) => /^[ve]\d$/.test(m.slot)) && res.zones.vis && res.zones.vis[3] < G.visMin * IH - 0.5)
      add('zone-share', '$.components', `the visualisation keeps about ${Math.round((100 * res.zones.vis[3]) / IH)}% of the usable height; a content board keeps at least ${Math.round(G.visMin * 100)}%`, 'Move supporting items out of the footer (or the header), or split the board.', 'warn');
    if (res.over > 0.5) add('fit', '$.components', `the board runs about ${Math.round(res.over)} units past its usable height`, 'Cut repetition, place a thing yourself with "at", or split the board (type never shrinks).');
  }

  // --- check:footer-echo: the footer cue never repeats Max's line
  const same = (a, b) => typeof a === 'string' && typeof b === 'string' && !!a.trim() && norm(a).replace(/[^\p{L}\p{N} ]/gu, '').trim() === norm(b).replace(/[^\p{L}\p{N} ]/gu, '').trim();
  const cueOf = (v) => (typeof v === 'string' ? v : isObj(v) ? v.cue : undefined);
  const lines = steps.filter(isObj).map((s) => s.line);

  // --- check:spoken-words, check:hyphens-only, check:ask-settled (rulings N2 to N4, warn)
  const DASH = /[\u2013\u2014]/;
  const SIGN = /[=+\u2212\u00d7\u00f7<>\u2264\u2265\u2260\u00b0\u221a\u00b2\u00b3%/]|\d:\d|\d\.\d|\d - \d/;
  const dash = (v, path) => {
    if (typeof v === 'string') { if (!/^data:/.test(v) && DASH.test(v)) add('hyphens-only', path, `a long dash in "${v}"`, 'Use a hyphen, or split the sentence.', 'warn'); }
    else if (Array.isArray(v)) v.forEach((x, j) => dash(x, `${path}[${j}]`));
    else if (isObj(v)) for (const [k, x] of Object.entries(v)) dash(x, `${path}.${k}`);
  };
  for (const k of ['claim', 'header', 'footer', 'steps']) dash(spec[k], `$.${k}`);
  (Array.isArray(spec.components) ? spec.components : []).forEach((c, i) => { if (isObj(c)) dash(c.values, `$.components[${i}].values`); });
  const spoken = (v, path) => {
    const m = typeof v === 'string' && SIGN.exec(v);
    if (m) add('spoken-words', path, `"${v}" is spoken, but "${m[0]}" is notation`, 'Write it as Max should say it: "one half", "divided by", "equals", "3 to 1", "zero point five".', 'warn');
  };
  // these verbs leave nothing written by themselves; a keyed, filled, placed or shaded answer stays on the board
  const LEAVES_NOTHING = ['choose', 'tap', 'pick', 'count'];
  steps.forEach((s, i) => {
    if (!isObj(s)) return;
    const p = `$.steps[${i}]`, l = isObj(s.ladder) ? s.ladder : {}, r = isObj(s.right) ? s.right : {};
    const w = isObj(s.wait) ? s.wait : {};
    spoken(s.line, `${p}.line`); spoken(saidOf(l.reply), `${p}.ladder.reply`); spoken(r.line, `${p}.right.line`); spoken(w.takeover, `${p}.wait.takeover`);
    for (const [k, list_] of [['ladder.hints', l.hints], ['ladder.replies', l.replies], ['wait.reminders', w.reminders]]) (Array.isArray(list_) ? list_ : []).forEach((h, j) => spoken(saidOf(h), `${p}.${k}[${j}]`));
    const b = steps[i - 1];
    if (s.by !== 'learner' || !isObj(b) || b.by !== 'learner' || !isObj(b.expect)) return;
    const acted = (x) => Array.isArray(x) && x.some((a) => isObj(a) && !a.sound); // a sound alone writes nothing
    if (LEAVES_NOTHING.includes(bare(b.expect.verb || '')) && !acted(isObj(b.right) ? b.right.do : null) && !acted(s.do)) {
      add('ask-settled', p, `step "${s.id}" asks again before the answer of "${b.id}" is on the board`, 'Write the answer in with right.do, or put an app step between the two asks.', 'warn');
    }
  });
  if (lines.some((l) => same(cueOf(spec.footer), l))) add('footer-echo', '$.footer.cue', 'the footer cue repeats Max\'s line word for word', 'Make the cue the action (what to tap or look at), not the line.');
  steps.forEach((s, i) => {
    if (!isObj(s)) return;
    const walk = (list_, path, line) => (Array.isArray(list_) ? list_ : []).forEach((a, j) => {
      if (!isObj(a)) return;
      if (a.together) return walk(a.together, `${path}[${j}].together`, line);
      if (isObj(a.text) && a.text.slot === 'footer' && same(a.text.cue, line)) add('footer-echo', `${path}[${j}].text.cue`, 'the footer cue repeats Max\'s line word for word', 'Make the cue the action (what to tap or look at), not the line.');
    });
    walk(s.do, `$.steps[${i}].do`, s.line);
    if (isObj(s.right)) walk(s.right.do, `$.steps[${i}].right.do`, s.right.line);
  });

  // --- check:holds: a group or card holds components on this board, each once, none of them a holder itself
  {
    const comps = (Array.isArray(spec.components) ? spec.components : []).filter(isObj);
    const ids = new Set(comps.map((c) => c.id));
    const held = new Map();
    comps.forEach((c, i) => {
      const h = isObj(c.values) && c.values.holds;
      if (!Array.isArray(h) || !h.length) return;
      const kind = (c.values || {}).kind || 'plain';
      if (!['group', 'card'].includes(kind)) add('holds', `$.components[${i}].values.kind`, `"${c.id}" holds components, so it is a group or a card, not "${kind}"`, 'Set kind to group (a quiet tint) or card (an edge).');
      for (const k of h) {
        if (k === c.id || !ids.has(k)) add('holds', `$.components[${i}].values.holds`, `"${c.id}" holds "${k}", which is ${k === c.id ? 'itself' : 'not on this board'}`, 'Name components on this board.');
        else if (held.has(k)) add('holds', `$.components[${i}].values.holds`, `"${k}" is held by "${held.get(k)}" and "${c.id}"`, 'A component sits on one group or card.');
        else held.set(k, c.id);
        const o = comps.find((x) => x.id === k);
        if (o && isObj(o.values) && Array.isArray(o.values.holds) && o.values.holds.length) add('holds', `$.components[${i}].values.holds`, `"${c.id}" holds "${k}", which holds others`, 'One level: a group holds components, not other groups.');
      }
    });
  }

  // --- check:dead-affordance (warn): a component drawn as pressable that no learner step asks for promises a press it never keeps
  {
    const asked = new Set();
    for (const st of steps) if (isObj(st) && st.by === 'learner' && isObj(st.expect)) {
      const on = typeof st.expect.on === 'string' ? st.expect.on : isObj(st.expect.on) ? st.expect.on.id : null;
      if (!on) continue;
      asked.add(on);
      // what an asked component fills or drives (a pad's blank) is acted on through it
      const ac = (Array.isArray(spec.components) ? spec.components : []).find((c) => isObj(c) && c.id === on);
      if (ac && isObj(ac.values)) for (const v of Object.values(ac.values)) if (typeof v === 'string') asked.add(v);
    }
    (Array.isArray(spec.components) ? spec.components : []).forEach((c, i) => {
      if (!isObj(c) || asked.has(c.id)) return;
      const card = lib.cards && lib.cards[bare(c.type || '')];
      const v = card && card.tier === 'basic' && (card.variants || {})[c.variant];
      if (!v || !pressable({ card, variant: v, values: c.values })) return;
      add('dead-affordance', `$.components[${i}]`, `${bare(c.type)}.${c.variant} "${c.id}" is drawn to be pressed, but no learner step asks for it`, 'Ask for it in a learner step, or use the read-only look (a text pill, a plain or group surface, a text line).', 'warn');
    });
  }

  // --- check:printed-question (ruling L11): a printed question is a short phrase or a question expression, never Max's sentence
  const QMAX = 8;
  const isExpr = (q) => /\d/.test(q) && /[=+\-×÷<>]|\\(times|div)/.test(q);
  const printedQ = (v, path) => {
    if (typeof v === 'string') {
      const q = v.trim();
      if (!q.endsWith('?') || isExpr(q)) return;
      const words = (q.match(/\p{L}+/gu) || []).length;
      if (lines.some((l) => same(q, l))) add('printed-question', path, 'the printed question repeats Max\'s line', 'Max speaks the question; print it only as a short phrase or a question expression (40 - 15 = ?).');
      else if (words > QMAX) add('printed-question', path, `a printed question of ${words} words`, `Print a phrase of ${QMAX} words at most, or a question expression (40 - 15 = ?); Max speaks the full question.`, 'warn');
    } else if (Array.isArray(v)) v.forEach((x, j) => printedQ(x, `${path}[${j}]`));
    else if (isObj(v)) for (const [k, x] of Object.entries(v)) if (!['id', 'type', 'slot', 'hue', 'role'].includes(k)) printedQ(x, `${path}.${k}`);
  };
  printedQ(spec.header, '$.header');
  printedQ(spec.footer, '$.footer');
  (Array.isArray(spec.components) ? spec.components : []).forEach((c, i) => { if (isObj(c) && /^(text|callout)$/.test(bare(c.type || ''))) printedQ(c.values, `$.components[${i}].values`); });

  // --- check:reading-load (warn): re-read words, elements, visible steps and one passage by band (L9)
  const band = lib.bands && lib.bands[spec.band];
  const dens = (band && (band.density || band.ceilings)) || {};
  const fb = CEILINGS[spec.band] || CEILINGS.middle;
  const cap = { words: dens.words ?? fb[0], items: dens.items ?? fb[1], steps: dens.steps ?? fb[2], passage: dens.passage ?? fb[3] };
  let reread = 0, elements = 0, worked = 0;
  const passages = [];
  const read = (t, path, passage) => {
    if (typeof t !== 'string' || !t.trim()) return;
    if (passage && words_(t) > 8) { passages.push([t, path]); elements++; } else reread += words_(t);
  };
  if (isObj(spec.header)) { read(spec.header.title, '$.header.title'); read(spec.header.eyebrow, '$.header.eyebrow'); read(spec.header.statement, '$.header.statement', true); elements++; }
  else if (typeof spec.header === 'string') { read(spec.header, '$.header'); elements++; }
  if (spec.footer !== undefined) { read(cueOf(spec.footer) ?? (isObj(spec.footer) ? spec.footer.caption : undefined), '$.footer'); elements++; }
  for (const e of Object.values(byId)) {
    if (!e.values) continue;
    const t = bare(e.c.type), v = e.values;
    if (t === 'text') { read(v.text, `${e.p}.values.text`, ['body', 'statement', 'aside'].includes(v.role)); if (!['body', 'statement', 'aside'].includes(v.role) || words_(v.text || '') <= 8) elements++; continue; }
    elements++;
    for (const [n, x] of Object.entries(v)) {
      if (Array.isArray(x)) {
        const tableRows = t === 'table' && n === 'rows';
        if (tableRows && x.length > TABLE_ROWS) add('reading-load', `${e.p}.values.${n}`, `${x.length} rows; a table shows at most ${TABLE_ROWS}`, 'Show fewer rows, or split the board.', 'warn');
        if (['items', 'lines', 'working'].includes(n) && t === 'story') worked = Math.max(worked, x.length);
        if (['options', 'items', 'labels', 'legend'].includes(n)) for (const y of x) if (typeof y === 'string') reread += words_(y);
      } else if (typeof x === 'string' && ['label', 'caption', 'lead', 'legend', 'title'].includes(n)) reread += words_(x);
      else if (typeof x === 'string' && n === 'text') read(x, `${e.p}.values.text`, t === 'callout');
    }
  }
  if (reread > cap.words) add('reading-load', '$.components', `${reread} words to re-read (labels, options, legends, controls, header and footer); band ${spec.band || 'middle'} reads at most ${cap.words}`, 'Say less on the board; move detail to the tutor line.', 'warn');
  if (elements > cap.items) add('reading-load', '$.components', `${elements} elements; band ${spec.band || 'middle'} takes at most ${cap.items}`, 'Show fewer things, or split the board.', 'warn');
  if (worked > cap.steps) add('reading-load', '$.components', `${worked} visible steps of working; band ${spec.band || 'middle'} shows at most ${cap.steps}`, 'Show fewer lines at once, or split the board.', 'warn');
  if (passages.length > 1) add('reading-load', passages[1][1], `${passages.length} passages; a board reads one passage at most`, 'Keep one passage; make the rest labels or tutor lines.', 'warn');
  for (const [t, path] of passages) {
    if (!cap.passage) add('reading-load', path, `band ${spec.band} reads no passage (${words_(t)} words)`, 'Use a short label; say the rest in the tutor line.', 'warn');
    else if (words_(t) > cap.passage) add('reading-load', path, `a passage of ${words_(t)} words; at most ${cap.passage}`, 'Cut the passage, or split the board.', 'warn');
  }
  // --- colour (CC chapter 5): the hue budget, families, and the phase ledger (ruling G1)
  {
    const tok = (lib.base || {}).tokens || {};
    const roles = tok.roles || {};
    const hueOf = (h) => { const b = bare(h); return roles[b] ? bare(roles[b].hue) : b; };
    const comps_ = (Array.isArray(spec.components) ? spec.components : []).filter(isObj);
    const set = comps_.filter((c) => typeof c.hue === 'string' && c.hue !== 'gold').map((c) => ({ c, hue: hueOf(c.hue) }));
    const own = [...new Set(set.map((x) => x.hue))];
    const plain = comps_.some((c) => c.hue === undefined && c.role !== 'context');
    const count = own.length + (plain && !own.includes('violet') ? 1 : 0);
    if (count > 4) add('hue-budget', '$.components', `${count} hues on one board (${[...own, ...(plain && !own.includes('violet') ? ['violet'] : [])].join(', ')}); at most four`, 'Keep the focal hue and the groups the idea needs; let the rest be violet or neutral.', 'warn');
    const fam = {};
    for (const [k, v] of Object.entries(tok.families || {})) if (Array.isArray(v)) for (const h of v) fam[h] = k;
    const ang = (h) => ((tok.hues || {})[h] || {}).angle;
    for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) {
      const a = own[i], b = own[j];
      const d = ang(a) !== undefined && ang(b) !== undefined ? Math.min(Math.abs(ang(a) - ang(b)), 360 - Math.abs(ang(a) - ang(b))) : 360;
      if (fam[a] && fam[a] === fam[b]) add('hue-budget', '$.components', `${a} and ${b} are one family (${fam[a]}): two things told apart need hues from different families`, 'Pair across families: violet with orange or teal, orange with blue.', 'warn');
      else if (d < 25) add('hue-budget', '$.components', `${a} and ${b} are ${d} degrees apart; at least 25`, 'Pick hues further apart.', 'warn');
    }
    // the ledger: { groups: { id: { hue, means, first } } } kept per phase beside the specs (opts.ledger)
    const L = isObj(opts.ledger) ? opts.ledger : null;
    if (L) {
      const groups = isObj(L.groups) ? L.groups : {};
      const byHue = {};
      for (const [g, d] of Object.entries(groups)) {
        const h = isObj(d) && typeof d.hue === 'string' ? hueOf(d.hue) : null;
        if (!h || (lib.hues && !lib.hues.includes(h)) || h === 'gold') add('ledger', `ledger.groups.${g}.hue`, `group "${g}" needs a base hue other than gold`, 'Give each learning group one hue from the palette (not gold, green or red).');
        else if (byHue[h]) add('ledger', `ledger.groups.${g}.hue`, `groups "${byHue[h]}" and "${g}" share ${h}`, 'One hue per learning group across the phase: give one of them another hue.');
        else byHue[h] = g;
        if (!isObj(d) || typeof d.means !== 'string' || !d.means.trim()) add('ledger', `ledger.groups.${g}.means`, `group "${g}" does not say what it means`, 'Write what the hue stands for, in a few words.', 'warn');
      }
      comps_.forEach((c) => {
        const p = `$.components[${spec.components.indexOf(c)}]`;
        if (c.group !== undefined) {
          const d = groups[c.group];
          if (!d) add('ledger', `${p}.group`, `group "${c.group}" is not in the ledger`, `Add it to ledger.json (hue, means, first board), or use one of: ${Object.keys(groups).join(', ') || '(none yet)'}.`);
          else if (typeof c.hue !== 'string' || hueOf(c.hue) !== hueOf(d.hue)) add('ledger', `${p}.hue`, `group "${c.group}" is ${d.hue} in the ledger; here it is ${c.hue || 'unset'}`, `Set hue "${d.hue}": a learning group keeps its hue across the phase.`);
        } else if (typeof c.hue === 'string' && !roles[bare(c.hue)] && byHue[hueOf(c.hue)]) {
          add('ledger', `${p}.hue`, `${c.hue} belongs to the group "${byHue[hueOf(c.hue)]}" in the ledger`, `Name the group (group: "${byHue[hueOf(c.hue)]}") if this is it; otherwise pick a hue the ledger has not bound.`, 'warn');
        }
      });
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

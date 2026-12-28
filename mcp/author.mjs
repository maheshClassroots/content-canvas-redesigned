// The author's two reads (start, open), as plain text: everything an agent needs to turn a storyboard into boards,
// and nothing twice. Both are generated from the same data the checks read, so they cannot drift from the runtime:
//   start  the steps, the rules (base/author.json), the board's shape, the moves, the layouts and the menu (every widget and variant)
//   open   the picked ones: values, parts, answers, moves, when to use them, an example that passes check
// The why behind a rule stays in design(stage); full JSON Schemas stay in schema(id).

import fs from 'node:fs';
import path from 'node:path';
import { bare, paramDefs, answerEntry, answerShape } from '../runtime/resolve.js';
import { isKit, home } from '../runtime/resolve.js';

const line = (s, n = 400) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n).replace(/[\s,;(][^\s,;(]*$/, ''); };
const J = (x) => JSON.stringify(x);

function argText(args = {}) {
  return Object.entries(args).filter(([k]) => k !== 'note').map(([k, v]) => {
    if (typeof v === 'string') return `${k}: ${v}`;
    const t = v.type === 'enum' ? (v.values || []).join(' | ') : v.type === 'num' ? 'number or "a/b"' : v.type;
    return `${k}${v.required ? '' : '?'}: ${t}${v.min !== undefined || v.max !== undefined ? ` ${v.min ?? ''}..${v.max ?? ''}` : ''}${v.means ? ` (${v.means})` : ''}`;
  }).join('; ');
}

/** start() -> the guide, one text. */
export function start(L, root) {
  const A = L.design.author, use = (L.design.use || {}).presets || {}, moves = Array.isArray(L.base.moves) ? L.base.moves : (L.base.moves || {}).moves || [];
  const out = ['# Content Canvas: turn a storyboard into boards', '', '## Do this'];
  A.steps.forEach((s, i) => out.push(`${i + 1}. ${s}`));
  out.push('', '## Rules');
  for (const r of A.rules) out.push(r.h ? `${r.h}:` : `- ${r.say}`);
  out.push('', '## A board', ...A.board.map((s) => `- ${s}`));
  out.push('', '## Moves', 'Any component also has moves of its own (open lists them).');
  for (const id of A.moves) { const m = moves.find((x) => bare(x.id) === id); if (!m || !m.args) continue; const a = argText(id === 'point' ? { form: m.args.form, gesture: m.args.gesture.split(':')[0] } : id === 'carry' ? { to: 'the target it goes to', value: m.args.value } : m.args); out.push(`- ${id}: ${m.says}${a ? ` { ${a} }` : ''}`); }
  out.push('', '## Layouts (preset: frame, flow, slots)');
  for (const [k, p] of Object.entries(L.presets || {})) {
    const slots = [...new Set(Object.values(p.slots || {}))].join(' ');
    out.push(`- ${k}: ${p.frame}, ${p.flow}${p.kind ? `, kind ${p.kind}` : ''}${p.frameSettings ? `, frameSettings ${J(p.frameSettings)}` : ''}; ${slots}. ${line((use[k] || {}).useWhen || p.intent, 170)}`);
  }
  out.push('', '## Menu: widgets (a whole board; fill its holes)');
  for (const w of Object.values(L.widgets)) if (w.tier !== 'kit') out.push(`- ${bare(w.widget)}: ${line(w.purpose)}`);
  out.push('', '## Menu: components (open one as type.variant)');
  for (const [tier, name] of [['basic', 'Words, controls and answers'], ['domain', 'Maths models'], ['open', 'Draw your own']]) {
    out.push(`${name}:`);
    for (const c of Object.values(L.cards).filter((x) => x.tier === tier && !x.kit && x.status !== 'lab').sort((a, b) => (a.type < b.type ? -1 : 1))) {
      const vs = Object.entries(c.variants || {});
      out.push(`- ${bare(c.type)}: ${vs.map(([v, d]) => `${v} (${line(d.purpose, 90)})`).join('; ')}`);
    }
  }
  const kits = [...new Set(Object.values(L.widgets).filter((w) => w.tier === 'kit').map((w) => bare(w.widget).split('/')[0]))];
  if (kits.length) out.push('', `Chapter kits, only when the storyboard names one: ${kits.join(', ')} (find { chapter }).`);
  const ex = path.join(root, A.example);
  if (fs.existsSync(ex)) out.push('', '## A whole board that passes', J(JSON.parse(fs.readFileSync(ex, 'utf8'))));
  return `${out.join('\n')}\n`;
}

function param(n, d) {
  const t = d.type === 'enum' ? (d.values || []).join(' | ')
    : d.type === 'list' ? `list of ${typeof d.of === 'string' ? d.of : (d.of || {}).type === 'enum' ? (d.of.values || []).join(' | ') : (d.of || {}).type || 'items'}${(d.of || {}).maxLength ? ` up to ${d.of.maxLength} characters` : ''}`
      : d.type === 'fraction' ? '"a/b"' : d.type;
  const lim = d.type === 'list' ? (d.minItems != null || d.maxItems != null ? `, ${d.minItems ?? 0} to ${d.maxItems ?? 'any'}` : '')
    : `${d.min != null || d.max != null ? ` ${d.min ?? ''}..${d.max ?? ''}` : ''}${d.maxLength ? ` up to ${d.maxLength} characters` : ''}`;
  const def = d.default !== undefined && J(d.default).length < 60 ? `, default ${J(d.default)}` : '';
  return `  ${n}${d.required ? ' (needed)' : ''}: ${t}${lim}${def}. ${line(d.means)}`;
}

function openVariant(L, card, vid, root) {
  const v = card.variants[vid] || {}, id = `${bare(card.type)}.${vid}`, u = ((L.design.use || {}).variants || {})[id] || {};
  const out = [`## ${id}`, `${line(v.purpose)}. ${u.useWhen ? `Use it for: ${line(u.useWhen)}` : ''} Not for: ${(card.notFor || []).join('; ')}.`];
  if ((u.lookAlikes || []).length) out.push(`Look-alikes: ${u.lookAlikes.map((x) => (typeof x === 'string' ? x : x.id || J(x))).join(', ')}`);
  out.push('values:', ...Object.entries(paramDefs(card, vid)).map(([n, d]) => param(n, d)));
  out.push(`parts: ${(v.parts || []).join(', ') || 'none'}; states: ${(v.states || card.states || []).filter((s) => !['default', 'correct', 'wrong', 'revealed', 'complete', 'selected'].includes(s)).join(', ') || 'none'}`);
  for (const vb of v.verbs || []) {
    const e = answerEntry(L.verbs, card.type, vid, vb), when = typeof v.actsWhen === 'string' ? v.actsWhen : (v.actsWhen || {})[vb];
    out.push(`ask: ${e ? answerShape(e, bare(vb), '') : bare(vb)}${when ? `; only when ${when}` : ''}`);
  }
  for (const m of v.moves || []) { const d = (card.moves || {})[bare(m)] || {}; const a = argText(d.args); out.push(`move ${bare(m)}: ${line(d.means)}${a ? ` { ${a} }` : ''}`); }
  for (const r of (card.rules || []).filter((x) => !x.variants || x.variants.includes(vid))) out.push(`rule: ${line(r.message)}`);
  const more = (L.design.author.more || {})[id] || {};
  out.push(...(more.lines || []));
  if (more.example) { out.push(`example (a whole board): ${J(JSON.parse(fs.readFileSync(path.join(root, more.example), 'utf8')))}`); return out; }
  const ex = (card.examples || []).map((x) => { const p = x.preset ? (card.presets || {})[x.preset] || {} : {}; return { variant: x.variant || p.variant, values: { ...(p.values || {}), ...(x.values || {}) } }; }).find((x) => x.variant === vid && Object.keys(x.values).length);
  if (ex) out.push(`example: ${J({ type: bare(card.type), variant: vid, values: ex.values })}`);
  return out;
}

function openWidget(L, w, root) {
  const out = [`## ${bare(w.widget)} (widget)`, `${line(w.purpose)} Not for: ${(w.notFor || []).join('; ')}.`, 'holes:'];
  for (const [n, d] of Object.entries(w.holes || {})) {
    const lim = d.min != null || d.max != null ? ` ${d.min ?? 0}..${d.max ?? ''}` : d.maxLength ? ` up to ${d.maxLength} characters` : '';
    const t = d.kind === 'enum' ? (d.values || []).join(' | ') : d.kind === 'object' ? `{ ${(d.keys || []).join(', ')} }` : d.kind === 'component' ? `{ type, variant, values }, one of ${(d.fits || []).map(bare).join(', ')}` : d.of && typeof d.of === 'string' ? `list of ${d.of}` : d.kind;
    out.push(`  ${n}${d.optional === true ? '' : ' (needed)'}: ${t}${lim}. ${line(d.means)}`);
  }
  if ((w.fixed || []).length) out.push(`fixed: ${w.fixed.join('; ')}`);
  const dir = path.join(root, home('widget', bare(w.widget)), 'boards');
  const f = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()[0] : null;
  const at = f ? path.join(dir, f) : (L.design.author.widgetExamples || {})[bare(w.widget)] && path.join(root, L.design.author.widgetExamples[bare(w.widget)]);
  if (at) out.push(`example: ${J(JSON.parse(fs.readFileSync(at, 'utf8')))}`);
  return out;
}

/** open(ids) -> the picked widgets, components (type or type.variant) and moves, one text. An unknown id names its nearest. */
export function open(L, root, ids = []) {
  const out = [], bad = [];
  for (const raw of [...new Set(ids.map((x) => bare(String(x))))]) {
    const [t, vid] = raw.includes('/') ? [raw] : raw.split('.');
    const card = L.cards[t];
    if (L.widgets[raw] && (!card || isKit(raw))) out.push(...openWidget(L, L.widgets[raw], root), '');
    else if (card && vid && card.variants[vid]) out.push(...openVariant(L, card, vid, root), '');
    else if (card && !vid) {
      const vs = Object.keys(card.variants || {});
      if (vs.length <= 2) for (const v of vs) out.push(...openVariant(L, card, v), '');
      else out.push(`## ${t}`, `Open one: ${vs.map((v) => `${t}.${v} (${line(card.variants[v].purpose, 90)})`).join('; ')}`, '');
    } else bad.push(raw);
  }
  if (bad.length) {
    const all = [...Object.keys(L.widgets).filter((w) => !isKit(w)), ...Object.values(L.cards).filter((c) => !c.kit).flatMap((c) => Object.keys(c.variants || {}).map((v) => `${bare(c.type)}.${v}`))];
    for (const b of bad) { const k = b.split(/[.\-/]/).filter((x) => x.length > 2); out.push(`No "${b}". Near it: ${all.filter((x) => k.some((w) => x.includes(w))).slice(0, 8).join(', ') || 'see the menu in start'}.`); }
  }
  return `${out.join('\n').trim()}\n`;
}

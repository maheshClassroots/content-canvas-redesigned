// list - short rows, left-aligned: bullets, numbered points, a checklist, steps in order.
// Parts: list (the whole), row (each row; kind text), marker (dot, numeral disc, or check mark), text (the row's words).
// A numeral disc is a true circle in the base hue with on-base numerals (never squeezed by its row).
// A done checklist row: a base disc with an on-base tick as its marker; a row left: an open ring.

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--ccr-space-zone-gap);max-width:100%;text-align:left;
  font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);color:var(--ccr-body)}
.ccr-list-row{display:flex;align-items:center;gap:var(--ccr-space-inner);margin:0;color:var(--p-text, var(--ccr-body))}
.ccr-list-marker{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:1.17em;height:1.5em}
.ccr-list-marker::before{content:"";display:block}
.ccr-list[data-kind="bulleted"] .ccr-list-marker::before{width:0.4em;height:0.4em;border-radius:var(--ccr-radius-circle);background:var(--h-base)}
.ccr-list-disc{flex:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:1.17em;height:1.17em;aspect-ratio:1;border-radius:var(--ccr-radius-circle);
  background:var(--h-base);color:var(--ccr-on-base);font-size:0.75em;font-weight:var(--ccr-weight-figure);line-height:1;font-variant-numeric:tabular-nums}
.ccr-list[data-kind="numbered"] .ccr-list-disc,.ccr-list[data-kind="stepped"] .ccr-list-disc{font-size:var(--ccr-type-c-chip);width:1.75em;height:1.75em}
.ccr-list-check{display:inline-flex;align-items:center;justify-content:center;width:1.17em;height:1.17em;border-radius:var(--ccr-radius-circle);
  box-shadow:inset 0 0 0 var(--ccr-stroke-border) var(--ccr-body);color:var(--ccr-on-base);font-size:0.75em;line-height:1}
.ccr-list-check[data-done]{background:var(--h-base);box-shadow:none}
.ccr-list-text{min-width:0;overflow-wrap:break-word}
` + mathsCss;

export function draw(ctx) {
  const { kind = 'bulleted', items = [], done = [] } = ctx.values;
  const list = ctx.h(kind === 'bulleted' || kind === 'checklist' ? 'ul' : 'ol', { class: 'ccr-list', 'data-kind': kind });
  ctx.part(list, { name: 'list', kind: 'text' });
  items.forEach((item, i) => {
    const isDone = kind === 'checklist' && done.includes(i);
    const marker = ctx.h('span', { class: 'ccr-list-marker', 'aria-hidden': 'true' });
    if (kind === 'numbered' || kind === 'stepped') marker.append(ctx.h('span', { class: 'ccr-list-disc' }, String(i + 1)));
    if (kind === 'checklist') marker.append(ctx.h('span', { class: 'ccr-list-check', 'data-done': isDone || null }, isDone ? ctx.h('span', { class: 'ccr-icon', 'data-icon': 'tick', 'aria-hidden': 'true' }) : ''));
    ctx.part(marker, { name: 'marker', index: i, kind: 'text' });
    const words = ctx.h('span', { class: 'ccr-list-text' }, ...mathsInline(ctx, item));
    ctx.part(words, { name: 'text', index: i, kind: 'text', data: { text: item } });
    const row = ctx.h('li', { class: 'ccr-list-row', 'aria-label': kind === 'checklist' ? `${isDone ? 'done' : 'left'}: ${item}` : null }, marker, words);
    ctx.part(row, { name: 'row', index: i, kind: 'text', data: { done: isDone } });
    list.append(row);
  });
  ctx.el.append(list);
  return {};
}

// table - a small grid of values (at most 5 x 5), or key-value pairs as a two-column table.
// White face, radius 16, a 2 outline ring, hairline rules between rows and between columns. Head label 16/700 on surface 2 (T2); body 24 centred, tabular.
// A "?" cell is a missing value (drawn as a blank); a sorted column's head takes emphasis.
// Parts: table (the face), head (kind text), cell (kind text; index = row * columns + column; data { row, column, value }).

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-table-face{max-width:100%;--p-radius:var(--ccr-radius-media);border-radius:var(--p-radius);overflow:hidden}
.ccr-table-wrap{border-radius:var(--ccr-radius-media);box-shadow:inset 0 0 0 var(--ccr-stroke-border) var(--ccr-line2);padding:var(--ccr-stroke-border)}
.ccr-table{border-collapse:collapse;margin:0;font-variant-numeric:tabular-nums;color:var(--ccr-ink)}
.ccr-table th,.ccr-table td{padding:var(--ccr-pad-input-y) var(--ccr-space-block)}
.ccr-table thead th{background:var(--ccr-surface2);font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label);
  color:var(--p-text, var(--ccr-body));text-align:center}
.ccr-table tbody :is(td,th){font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:1.3;text-align:center;
  color:var(--p-text, var(--ccr-ink))}
.ccr-table tbody tr+tr>*,.ccr-table thead+tbody tr:first-child>*{box-shadow:inset 0 var(--ccr-stroke-hairline) 0 0 var(--ccr-line)}
.ccr-table tr>*+*{border-left:var(--ccr-stroke-hairline) solid var(--ccr-line)}
.ccr-table td[data-num]{text-align:right}
.ccr-table[data-kind="key-value"] tbody th{text-align:left;font-weight:var(--ccr-w-control);color:var(--p-text, var(--ccr-body))}
.ccr-table .ccr-mt-blank{font-size:1em}
` + mathsCss;

const NUM = /^-?\d[\d,.]*$/;

export function draw(ctx) {
  const { kind = 'grid', columns = [], rows = [], sortedBy = -1 } = ctx.values;
  const face = ctx.h('div', { class: 'ccr-table-face' });
  ctx.part(face, { name: 'table', kind: 'surface', look: 'none' });
  const wrap = ctx.h('div', { class: 'ccr-table-wrap' });
  const table = ctx.h('table', { class: 'ccr-table', 'data-kind': kind });
  if (columns.length) {
    const tr = ctx.h('tr', {});
    columns.forEach((c, k) => {
      const th = ctx.h('th', { scope: 'col' }, ...mathsInline(ctx, c));
      ctx.part(th, { name: 'head', index: k, kind: 'text', data: { column: k, label: c } });
      tr.append(th);
    });
    table.append(ctx.h('thead', {}, tr));
  }
  const body = ctx.h('tbody', {});
  const n = Math.max(columns.length, ...rows.map((r) => r.length));
  rows.forEach((r, i) => {
    const tr = ctx.h('tr', {});
    for (let k = 0; k < n; k++) {
      const v = String(r[k] ?? '');
      const missing = v === '?';
      const td = ctx.h(kind === 'key-value' && k === 0 ? 'th' : 'td', { scope: kind === 'key-value' && k === 0 ? 'row' : null, 'data-num': NUM.test(v) && kind === 'grid' ? '' : null });
      if (missing) {
        const b = ctx.h('span', { class: 'ccr-mt-blank', 'aria-label': 'blank' }, '?');
        ctx.part(b, { name: 'missing', kind: 'surface', look: 'blank' });
        td.append(b);
      } else td.append(...mathsInline(ctx, v));
      ctx.part(td, { name: 'cell', index: i * n + k, kind: 'text', data: { row: i, column: k, value: v } });
      tr.append(td);
    }
    body.append(tr);
  });
  table.append(body);
  wrap.append(table);
  face.append(wrap);
  ctx.el.append(face);
  if (sortedBy >= 0 && sortedBy < columns.length) ctx.state({ part: 'head', index: sortedBy }, 'emphasis');
  return {};
}

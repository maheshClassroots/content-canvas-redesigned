// place-value - a number's places as headed columns, drawn as an HTML grid (words sit on the ladder 1:1).
//   chart: one column per place from `high` down to `low` (powers of ten), the point column after the ones when
//          low < 0; each column holds a digit (numeral 24/800), counters (up to 15, three to a row) or nothing.
//          Optional period band over the places (Ones, Thousands, Lakhs or Millions, Crores).
//   chart: a ? in `number` is a blank that a pad (linked by blank: <this id>) keys a digit into (`value`).
//   shift: the chart's digits with x10 arcs over the places (arcs: up) or /10 arcs under (arcs: down).
//   table: the same headed columns; each row of `rows` is one number written across them.
// Hues: each period its own hue (ones blue, thousands teal, lakhs or millions orange, crores pink, decimals grape).
// Parts: column[i] (surface, the place; first is the highest), head[i] (text), digit[i] (text), counter[k] (figure),
//        point (text), card[i] (control, place), period[k] (text), cell[r * n + i] (table, surface),
//        blank (surface, look blank / blank-filled), arc[k] (figure; k from the highest pair).
// Rest looks: a lit place (lit) is the hue's deeper tint with a base outline; a counter is the hue's base.
//   Every other state paints from --p-* (the matrix).
// Verbs: pick / tap a place (tap: pick) -> { index, place }; place (tap: place) a digit card into a place:
//   tap or drag a card, then a place -> { index, digit, card }; key (a linked pad) -> { value }.
// Moves: regroup { at } - ten counters of place `at` gather into one counter of the next place up;
//   regroup { at, down: true } - one counter of place `at` opens into ten of the next place down.
//   shift (variant shift) - each digit travels one place along its arc (left for x10, right for /10), the point
//   holds still; the number is written anew and a 0 that now holds a place writes in.

import { kit } from '../../packs/motion/kit.js';
import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-pv{position:relative;display:flex;flex-direction:column;align-items:center;gap:var(--ccr-space-block);font-family:var(--ccr-font)}
.ccr-pv-grid{display:grid;column-gap:var(--ccr-space-tight);row-gap:0;align-items:stretch}
.ccr-pv-col{--p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);min-width:max(var(--ccr-hit), 3.2em);margin-bottom:var(--p-edge-h)}
.ccr-pv[data-tap="pick"] .ccr-pv-col,.ccr-pv[data-tap="place"] .ccr-pv-col{cursor:pointer;min-height:var(--ccr-hit)}
.ccr-pv-col[data-lit][data-state="default"]:not([data-overlay]):not([data-flag]){background-color:var(--h-fill2);outline:var(--ccr-stroke-emphasis) solid var(--h-base);outline-offset:calc(var(--ccr-stroke-emphasis) * -1)}
.ccr-pv-head{position:relative;z-index:1;pointer-events:none;align-self:start;text-align:center;padding:var(--ccr-space-tight) var(--ccr-space-tight) 0;color:var(--h-text);
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label);overflow-wrap:break-word}
.ccr-pv-period{pointer-events:none;text-align:center;color:var(--h-text);font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);
  line-height:var(--ccr-line-label);padding-bottom:var(--ccr-space-tight);border-bottom:var(--ccr-stroke-border) solid var(--h-base);margin-bottom:var(--ccr-space-tight)}
.ccr-pv-num{position:relative;z-index:1;pointer-events:none;align-self:center;text-align:center;color:var(--ccr-ink);font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);
  line-height:var(--ccr-line-numeral);font-variant-numeric:tabular-nums;padding:var(--ccr-space-tight) 0;min-height:calc(var(--ccr-line-numeral) * 1em)}
.ccr-pv-point{pointer-events:none;align-self:center;text-align:center;color:var(--ccr-ink);font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);line-height:var(--ccr-line-numeral)}
.ccr-pv-dots{position:relative;z-index:1;pointer-events:none;display:grid;grid-template-columns:repeat(3, 1em);gap:.25em;justify-content:center;align-content:center;
  font-size:var(--ccr-type-numeral);padding:var(--ccr-space-tight) var(--ccr-space-tight) var(--ccr-space-inner)}
.ccr-pv-dot{width:1em;height:1em;--p-radius:50%;border-radius:50%;background-color:var(--p-fill);box-shadow:inset 0 0 0 .08em var(--p-edge)}
.ccr-pv-dot[data-state="default"]:not([data-overlay]):not([data-flag]){background-color:var(--h-base);box-shadow:none}
.ccr-pv-dot[data-off]{visibility:hidden}
.ccr-pv-cell{align-self:stretch;display:flex;align-items:center;justify-content:center;pointer-events:none;--p-radius:0;outline:var(--ccr-stroke-hairline) solid var(--ccr-line);outline-offset:calc(var(--ccr-stroke-hairline) * -1)}
.ccr-pv-cell[data-state="default"]:not([data-overlay]):not([data-flag]){outline:var(--ccr-stroke-hairline) solid var(--ccr-line)}
.ccr-pv-tray{display:flex;justify-content:center;gap:var(--ccr-space-inner);min-height:var(--ccr-hit)}
.ccr-pv-card{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);min-width:var(--ccr-hit);min-height:var(--ccr-hit);margin-bottom:var(--p-edge-h);
  font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);line-height:var(--ccr-line-numeral);touch-action:none;user-select:none;-webkit-user-select:none}
.ccr-pv-card[data-held]{translate:0 calc(var(--ccr-space-tight) * -1);filter:drop-shadow(var(--ccr-shadow-held))}
.ccr-pv-card[data-used]{visibility:hidden}
.ccr-pv-fly{position:absolute;margin:0;pointer-events:none}
.ccr-pv-num .ccr-mt-blank{font-size:inherit;min-width:1.4em}
.ccr-pv-num:has(.ccr-mt-blank){background:var(--ccr-surface);border-radius:var(--ccr-radius-chip);margin:0 var(--ccr-space-tight)}
.ccr-pv-arcs{position:relative;pointer-events:none;min-height:calc(var(--ccr-line-label) * 1em + 1.1em);font-size:var(--ccr-type-label)}
.ccr-pv-arc{position:absolute;inset:0;color:var(--h-base)}
.ccr-pv-arc>i{position:absolute;box-sizing:border-box;border:var(--ccr-stroke-emphasis) solid currentColor}
.ccr-pv-arc[data-way="up"]>i{bottom:0;height:1.1em;border-bottom:0;border-radius:50% 50% 0 0 / 100% 100% 0 0}
.ccr-pv-arc[data-way="down"]>i{top:0;height:1.1em;border-top:0;border-radius:0 0 50% 50% / 0 0 100% 100%}
.ccr-pv-arc>svg{position:absolute;width:.7em;height:.7em;overflow:visible}
.ccr-pv-arc[data-way="up"]>svg{bottom:-.15em}
.ccr-pv-arc[data-way="down"]>svg{top:-.15em}
.ccr-pv-arc>b{position:absolute;left:0;right:0;text-align:center;color:var(--h-text);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label)}
.ccr-pv-arc[data-way="up"]>b{top:0}
.ccr-pv-arc[data-way="down"]>b{bottom:0}
.ccr-pv-arc:not([data-state="default"])>i,.ccr-pv-arc:not([data-state="default"])>svg{color:var(--p-edge, currentColor)}
` + mathsCss;

const NAMES = {
  international: { 8: ['Hundred millions', 'HM'], 7: ['Ten millions', 'TM'], 6: ['Millions', 'M'], 5: ['Hundred thousands', 'HTh'] },
  indian: { 8: ['Ten crores', 'TCr'], 7: ['Crores', 'Cr'], 6: ['Ten lakhs', 'TL'], 5: ['Lakhs', 'L'] },
  both: { 4: ['Ten thousands', 'TTh'], 3: ['Thousands', 'Th'], 2: ['Hundreds', 'H'], 1: ['Tens', 'T'], 0: ['Ones', 'O'],
    '-1': ['Tenths', '1/10'], '-2': ['Hundredths', '1/100'], '-3': ['Thousandths', '1/1000'] },
};
const PERIODS = {
  international: [[2, 0, 'Ones', 'blue'], [5, 3, 'Thousands', 'teal'], [8, 6, 'Millions', 'orange']],
  indian: [[2, 0, 'Ones', 'blue'], [4, 3, 'Thousands', 'teal'], [6, 5, 'Lakhs', 'orange'], [8, 7, 'Crores', 'pink']],
};
const DEC = [-1, -3, 'Decimals', 'grape'];

/** Digits of a number string by power: { power: digit }. */
export function digitsOf(str) {
  const s = String(str ?? '').replace(/[,\s]/g, '');
  const [a = '', b = ''] = s.split('.');
  const out = {};
  [...a].forEach((d, i) => { if (/[\d?]/.test(d)) out[a.length - 1 - i] = d; });
  [...b].forEach((d, i) => { if (/[\d?]/.test(d)) out[-1 - i] = d; });
  // leading zeros of the whole part are not written (0.5 keeps its 0 ones)
  for (let p = a.length - 1; p > 0 && out[p] === '0'; p--) delete out[p];
  return out;
}

/** A digit map written as a number: no leading zeros, a 0 in the ones, no trailing decimal zeros. */
export function writeDigits(d) {
  const ps = Object.keys(d).map(Number).filter((p) => d[p] !== undefined);
  let top = Math.max(0, ...ps), bot = Math.min(0, ...ps);
  while (top > 0 && (d[top] ?? '0') === '0') top--;
  while (bot < 0 && (d[bot] ?? '0') === '0') bot++;
  let s = '';
  for (let p = top; p >= bot; p--) { if (p === -1) s += '.'; s += d[p] ?? '0'; }
  return s;
}
const FRESH = new WeakMap(); // ctx.el -> powers a shift has just written (they write in)

export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant === 'table' ? 'table' : ctx.variant === 'shift' ? 'shift' : 'chart';
  const sys = v.system === 'indian' ? 'indian' : 'international';
  const high = Math.max(0, Math.min(8, v.high ?? 3)), low = Math.max(-3, Math.min(0, v.low ?? 0));
  const powers = []; for (let p = high; p >= low; p--) powers.push(p);
  const n = powers.length;
  const tap = variant === 'shift' ? 'none' : v.tap || 'none';
  const way = v.arcs === 'down' ? 'down' : 'up';
  const lit = new Set(v.lit || []);
  const periodOf = (p) => (p < 0 ? DEC : PERIODS[sys].find(([hi, lo]) => p <= hi && p >= lo));
  const name = (p) => (NAMES[sys][p] || NAMES.both[p]);
  // grid columns: one per place, the point column after the ones
  const colOf = (i) => i + 1 + (low < 0 && powers[i] < 0 ? 1 : 0);
  const pointCol = high + 2;
  const root = ctx.h('div', { class: 'ccr-pv', 'data-variant': variant, 'data-tap': tap });
  const grid = ctx.h('div', { class: 'ccr-pv-grid', role: 'table' });
  // the places share one width and the chart takes the room of its slot (words stay 1:1 on the ladder)
  const box = ctx.box || { w: 600, h: 300 };
  const hitU = ctx.hitUnits ? ctx.hitUnits() : 56;
  const colW = Math.round(Math.max(hitU, Math.min(150, (box.w * 0.9 - (low < 0 ? 24 : 0)) / n - 8)));
  grid.style.gridTemplateColumns = powers.map((p) => (p === -1 && low < 0 ? `auto ${colW}px` : `${colW}px`)).join(' ');
  root.append(grid);
  const at = (el, col, row, span = 1) => { el.style.gridColumn = `${col} / span ${span}`; el.style.gridRow = String(row); grid.append(el); return el; };
  let row = 1;
  const arcRow = variant === 'shift' ? (way === 'up' ? row++ : -1) : 0;
  if (v.periods && variant !== 'shift') {
    const seen = new Map();
    powers.forEach((p, i) => { const per = periodOf(p); const k = per[2]; if (!seen.has(k)) seen.set(k, { per, from: i, to: i }); else seen.get(k).to = i; });
    let k = 0;
    for (const { per, from, to } of seen.values()) {
      const el = ctx.h('div', { class: 'ccr-pv-period', 'data-hue': per[3] }, ctx.text(per[2]));
      ctx.part(el, { name: 'period', index: k++, kind: 'text' });
      at(el, colOf(from), row, colOf(to) - colOf(from) + 1);
    }
    row++;
  }
  const headRow = row;
  const bodyRows = variant === 'table' ? (v.rows && v.rows.length ? v.rows : ['4305']) : [v.number ?? ''];
  const lastRow = headRow + bodyRows.length;
  const cols = [], nums = [], dots = [];
  let blankEl = null;
  const value = String(v.value ?? '');
  const fillH = Math.round(box.h * (variant === 'table' ? 0.6 : 0.75));
  grid.style.gridTemplateRows = `${arcRow > 0 || (v.periods && variant !== 'shift') ? 'auto ' : ''}auto repeat(${bodyRows.length}, minmax(auto, 1fr))${arcRow < 0 ? ' auto' : ''}`;
  grid.style.height = `${fillH}px`;
  const headText = (p) => {
    if (v.head === 'values') return p >= 0 ? [ctx.text(String(10 ** p))] : mathsInline(ctx, `1/${10 ** -p}`);
    if (v.head === 'short') { const s = name(p)[1]; return s.includes('/') ? mathsInline(ctx, s) : [ctx.text(s)]; }
    return [ctx.text(name(p)[0])];
  };
  powers.forEach((p, i) => {
    const hue = periodOf(p)[3];
    const look = variant === 'chart' && tap !== 'none' ? 'tappable' : 'plain';
    const col = ctx.h('div', { class: 'ccr-pv-col', 'data-hue': hue, 'data-lit': lit.has(p) ? '' : null, role: 'columnheader', 'aria-label': name(p)[0] });
    col.style.gridColumn = String(colOf(i)); col.style.gridRow = `${headRow} / ${variant === 'table' ? headRow + 1 : lastRow + 1}`;
    grid.append(col);
    ctx.part(col, { name: 'column', index: i, kind: 'surface', look, hit: tap !== 'none', data: { index: i, place: p } });
    if (tap === 'pick') col.addEventListener('click', () => ctx.act('pick', { index: i }));
    if (tap === 'place') col.addEventListener('click', () => dropOn(i));
    cols.push(col);
    const hd = at(ctx.h('div', { class: 'ccr-pv-head', 'data-hue': hue }, ...headText(p)), colOf(i), headRow);
    if (variant !== 'table') ctx.part(hd, { name: 'head', index: i, kind: 'text' });
  });
  const hasPoint = low < 0;
  bodyRows.forEach((str, r) => {
    const d = digitsOf(str);
    const R = headRow + 1 + r;
    powers.forEach((p, i) => {
      const hue = periodOf(p)[3];
      if (variant === 'table') {
        const cell = at(ctx.h('div', { class: 'ccr-pv-cell ccr-pv-num', 'data-hue': hue, role: 'cell' }, d[p] !== undefined ? ctx.text(d[p]) : ''), colOf(i), R);
        ctx.part(cell, { name: 'cell', index: r * n + i, kind: 'surface', look: 'none', data: { row: r, place: p } });
      } else if (v.show === 'counters') {
        const c = (v.counts && v.counts[i] !== undefined) ? v.counts[i] : Number(d[p] || 0);
        const box = at(ctx.h('div', { class: 'ccr-pv-dots', 'data-hue': hue }), colOf(i), R);
        const list = [];
        for (let k = 0; k < 15; k++) {
          const dot = ctx.h('span', { class: 'ccr-pv-dot', 'data-off': k < c ? null : '' });
          if (k < c) ctx.part(dot, { name: 'counter', index: dots.length, kind: 'figure', look: 'part', data: { place: p } });
          if (k < c) dots.push(dot);
          box.append(dot); list.push(dot);
        }
        nums[i] = { box, list, count: c };
      } else {
        const empty = (variant === 'chart' && v.show === 'empty') || d[p] === undefined;
        if (d[p] === '?' && variant === 'chart' && !empty) {
          const b = ctx.h('span', { class: 'ccr-mt-blank' }, value ? ctx.text(value) : '?');
          const el = at(ctx.h('div', { class: 'ccr-pv-num' }, b), colOf(i), R);
          if (!blankEl) { ctx.part(b, { name: 'blank', kind: 'surface', look: value ? 'blank-filled' : 'blank', data: { value, place: p } }); blankEl = b; }
          nums[i] = { el };
          return;
        }
        const el = at(ctx.h('div', { class: 'ccr-pv-num' }, empty || d[p] === '?' ? '' : ctx.text(d[p])), colOf(i), R);
        ctx.part(el, { name: 'digit', index: i, kind: 'text', data: { place: p } });
        nums[i] = { el, p, digit: empty ? undefined : d[p] };
      }
    });
    if (hasPoint && (variant !== 'table' || String(str).includes('.'))) {
      const pt = at(ctx.h('div', { class: 'ccr-pv-point' }, '.'), pointCol, R);
      if (r === 0) ctx.part(pt, { name: 'point', index: 0, kind: 'text' });
    }
  });

  // shift: an arc between each pair of places, x10 over (from the lower place up) or /10 under (from the higher down)
  if (variant === 'shift') {
    const R = arcRow > 0 ? arcRow : lastRow + 1;
    const hue = 'orange';
    for (let i = 1; i < n; i++) {
      const a = colOf(i - 1), b = colOf(i);
      const cell = at(ctx.h('div', { class: 'ccr-pv-arcs' }), a, R, b - a + 1);
      const half = `${colW / 2}px`;
      const tip = way === 'up' ? `left:calc(${half} - .35em)` : `right:calc(${half} - .35em)`;
      const arrow = ctx.svg(10, 10);
      arrow.setAttribute('style', tip); arrow.setAttribute('aria-hidden', 'true');
      arrow.append(ctx.s('path', { d: way === 'up' ? 'M0 2 L5 10 L10 2 Z' : 'M0 8 L5 0 L10 8 Z', fill: 'currentColor' }));
      const arc = ctx.h('div', { class: 'ccr-pv-arc', 'data-way': way, 'data-hue': hue, 'aria-label': way === 'up' ? 'times 10' : 'divided by 10' },
        ctx.h('i', { style: `left:${half};right:${half}` }), arrow, ctx.h('b', {}, ctx.text(way === 'up' ? '×10' : '÷10')));
      cell.append(arc);
      ctx.part(arc, { name: 'arc', index: i - 1, kind: 'figure', look: 'none', data: { from: powers[i], to: powers[i - 1] } });
    }
  }

  // place: digit cards in a tray; tap (or drag) a card, then a place
  const cards = [];
  let held = null;
  if (variant === 'chart' && tap === 'place') {
    const tray = ctx.h('div', { class: 'ccr-pv-tray' });
    (v.cards || []).forEach((dg, k) => {
      const b = ctx.h('button', { class: 'ccr-pv-card', type: 'button', 'aria-label': `digit ${dg}` }, ctx.text(dg));
      ctx.part(b, { name: 'card', index: k, kind: 'control', look: 'pill', hit: true, data: { index: k } });
      const lift = () => { cards.forEach((c) => delete c.dataset.held); held = k; b.dataset.held = ''; };
      b.addEventListener('click', (e) => { e.stopPropagation(); if (held === k) { held = null; delete b.dataset.held; } else lift(); });
      b.addEventListener('pointerup', (e) => {
        if (held !== k) return;
        const under = ctx.el.ownerDocument.elementsFromPoint(e.clientX, e.clientY).find((x) => cols.includes(x));
        if (under) { e.preventDefault(); dropOn(cols.indexOf(under)); }
      });
      b.addEventListener('pointerdown', lift);
      cards.push(b); tray.append(b);
    });
    root.append(tray);
  }
  function dropOn(i) {
    if (held === null) return;
    const k = held; held = null;
    delete cards[k].dataset.held;
    ctx.act('place', { index: i, card: k });
  }
  root.setAttribute('aria-label', `Place value ${variant}, ${name(high)[0]} to ${name(low)[0]}`);
  ctx.el.append(root);
  const fresh = FRESH.get(ctx.el);
  FRESH.delete(ctx.el);
  if (fresh && fresh.length) {
    const K = kit(ctx), els = nums.filter((x) => x && x.el && fresh.includes(x.p) && x.digit !== undefined).map((x) => x.el);
    if (!K.reduced && els.length) Promise.resolve().then(() => { K.sound('sound:tick'); K.typeIn(els); });
  }
  const take = ({ value: val } = {}) => {
    const str = String(val ?? '');
    ctx.set({ value: str });
    const num = Number(str);
    return { value: { value: str !== '' && Number.isFinite(num) ? num : str, label: str }, target: { part: 'blank', index: 0 } };
  };

  const digitOfCard = (k) => (v.cards || [])[k];
  const put = (i, k) => {
    if (!nums[i] || !nums[i].el || k === undefined || !cards[k]) return;
    nums[i].el.textContent = ctx.text(digitOfCard(k));
    cards[k].dataset.used = '';
  };
  const pick = ({ index } = {}) => ({ value: { index, place: powers[index] }, target: { part: 'column', index } });
  let last = null;
  return {
    verbs: {
      pick, tap: pick, key: take,
      place: (d = {}) => {
        const k = d.card ?? (v.cards || []).findIndex((c, j) => c === d.digit && !(cards[j] && cards[j].dataset.used !== undefined));
        last = { i: d.index, k };
        return { value: { index: d.index, digit: digitOfCard(k), card: k }, target: { part: 'column', index: d.index } };
      },
    },
    judged: ({ right } = {}) => { if (right && last) put(last.i, last.k); last = null; },
    ...(blankEl ? { field: () => ({ part: 'blank', index: 0 }), hint: () => ({ path: [{ at: blankEl }] }) } : {}),
    reveal: (answer = {}) => {
      if (blankEl && (typeof answer !== 'object' || (answer && 'value' in answer))) {
        take({ value: answer && typeof answer === 'object' ? answer.value ?? answer.label : answer });
        return [{ part: 'blank', index: 0 }];
      }
      const i = typeof answer === 'object' && answer ? answer.index : answer;
      if (ctx.variant !== 'table' && tap === 'place' && Number.isInteger(i)) put(i, Math.max(0, (v.cards || []).findIndex((c) => c === answer.digit)));
      return Number.isInteger(i) ? [{ part: 'column', index: i }] : [];
    },
    candidates: (verb, answer) => {
      if (verb === 'key') {
        const a = String(answer && typeof answer === 'object' ? answer.value ?? answer.label : answer ?? '');
        return [{ value: a }, ...['1', '0', '9'].filter((w) => w !== a).slice(0, 2).map((w) => ({ value: w }))];
      }
      const want = typeof answer === 'object' && answer ? answer.index : answer;
      const others = powers.map((_, i) => i).filter((i) => i !== want).slice(0, 2);
      if (verb === 'place') {
        const k = Math.max(0, (v.cards || []).findIndex((c) => answer && c === answer.digit));
        return [{ index: want, card: k }, ...others.map((i) => ({ index: i, card: k }))];
      }
      return [{ index: want }, ...others.map((i) => ({ index: i }))];
    },
    moves: {
      // regroup: ten counters of place `at` travel up into one counter of the next place
      regroup: async (args = {}) => {
        const i = powers.indexOf(Number(args.at ?? 0));
        if (args.down) return regroupDown(i);
        if (i < 1 || !nums[i] || !nums[i].list) return;
        const src = nums[i], dst = nums[i - 1];
        if (src.count < 10 || dst.count >= 15) return;
        const counts = powers.map((_, j) => nums[j].count);
        counts[i] -= 10; counts[i - 1] += 1;
        const K = kit(ctx);
        if (!K.reduced) {
          const rb = root.getBoundingClientRect(), sc = root.offsetWidth ? rb.width / root.offsetWidth : 1;
          const box = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - rb.left) / sc, y: (r.top - rb.top) / sc, w: r.width / sc, h: r.height / sc }; };
          const goal = box(dst.list[dst.count]);
          const moving = src.list.slice(src.count - 10, src.count);
          const copies = moving.map((el) => {
            const b = box(el), c = el.cloneNode(true);
            for (const key of ['part', 'index', 'comp', 'ccState']) delete c.dataset[key];
            c.dataset.state = 'default';
            c.classList.add('ccr-pv-fly');
            c.dataset.hue = src.box.dataset.hue;
            Object.assign(c.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
            root.append(c);
            el.style.visibility = 'hidden';
            return { c, dx: goal.x - b.x, dy: goal.y - b.y };
          });
          K.sound('sound:whoosh');
          await Promise.all(copies.map(({ c, dx, dy }, j) => K.done(K.anim(c, [{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }],
            { duration: K.D('morph'), delay: j * K.D('stagger'), easing: K.E('move'), fill: 'forwards' }))));
          K.sound('sound:drop');
          ctx.set({ counts });
          copies.forEach(({ c }) => c.remove());
          return;
        }
        ctx.set({ counts });
      },
      shift: async () => {
        const dir = way === 'up' ? 1 : -1;
        const d = digitsOf(v.number);
        const ps = Object.keys(d).map(Number);
        if (!ps.length || ps.some((p) => p + dir > high || p + dir < low) || Object.values(d).includes('?')) return;
        const next = {};
        ps.forEach((p) => { next[p + dir] = d[p]; });
        const number = writeDigits(next);
        const after = digitsOf(number);
        const K = kit(ctx);
        if (!K.reduced) {
          const mid = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
          const sc = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
          K.sound('sound:whoosh');
          await Promise.all(nums.map((x, i) => {
            if (!x || !x.el || x.digit === undefined) return null;
            const j = powers.indexOf(x.p + dir);
            const dx = (mid(cols[j]) - mid(cols[i])) / sc;
            const gone = after[x.p + dir] === undefined;
            if (gone) K.anim(x.el, [{ opacity: 1 }, { opacity: 0 }], { duration: K.D('morph'), easing: K.E('in'), fill: 'forwards' });
            return K.go(x.el, dx, 0, { lift: dir * K.X('arcLift') });
          }));
          K.sound('sound:drop');
        }
        FRESH.set(ctx.el, Object.keys(after).map(Number).filter((p) => next[p] === undefined));
        ctx.set({ number });
      },
    },
  };

  // one counter of place i opens into ten counters of the next place down
  async function regroupDown(i) {
    if (i < 0 || i >= n - 1 || !nums[i] || !nums[i].list) return;
    const src = nums[i], dst = nums[i + 1];
    if (src.count < 1 || dst.count + 10 > 15) return;
    const counts = powers.map((_, j) => nums[j].count);
    counts[i] -= 1; counts[i + 1] += 10;
    const K = kit(ctx);
    if (!K.reduced) {
      const rb = root.getBoundingClientRect(), sc = root.offsetWidth ? rb.width / root.offsetWidth : 1;
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - rb.left) / sc, y: (r.top - rb.top) / sc, w: r.width / sc, h: r.height / sc }; };
      const one = src.list[src.count - 1], b = box(one);
      const goals = dst.list.slice(dst.count, dst.count + 10).map(box);
      one.style.visibility = 'hidden';
      const copies = goals.map((g) => {
        const c = one.cloneNode(true);
        for (const key of ['part', 'index', 'comp', 'ccState']) delete c.dataset[key];
        c.dataset.state = 'default';
        c.classList.add('ccr-pv-fly');
        c.dataset.hue = src.box.dataset.hue;
        c.style.visibility = '';
        Object.assign(c.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
        root.append(c);
        return { c, dx: g.x - b.x, dy: g.y - b.y };
      });
      K.sound('sound:whoosh');
      await Promise.all(copies.map(({ c, dx, dy }, j) => K.done(K.anim(c, [{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }],
        { duration: K.D('morph'), delay: j * K.D('stagger'), easing: K.E('move'), fill: 'forwards' }))));
      K.sound('sound:drop');
      ctx.set({ counts });
      copies.forEach(({ c }) => c.remove());
      return;
    }
    ctx.set({ counts });
  }
}

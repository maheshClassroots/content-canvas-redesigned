// fill-whole - how many of a unit fraction fill one whole (G05C02, Books G5 M01 and M03). An outlined whole,
// "1 whole" over it; pieces are laid in from the left until it is full; under it the count and the fraction sum
// (1/4 + 1/4 + 1/4 + 1/4 = 4/4 = 1). A mix of sizes (pieces: [2, 4, 4]) lays a half and two quarters.
// Drawn in a 640-wide model space, scaled whole into the slot; words at the label step, the sum at the numeral step.
//
// Parts (figure and text parts paint from the state matrix through --p-*; never a state here):
//   whole[0]   the outlined whole (figure)
//   thing[k]   the unit places in the whole (unit mode), dashed while empty: what a count counts (figure)
//   piece[k]   a laid piece (figure); data { den }; its fraction stacked inside when it fits (label[k], text)
//   count[0]   how many pieces are in, and whether they fill the whole (text)
//   sum[0]     the fraction sum (text)
//   add[0]     with ask: the key that lays one more unit piece (control, button-secondary); verb count
// Rest look by value only: a laid piece rests in the hue, an empty place on the surface with a dashed score.
// Move (own): fill { to } - the next pieces travel in from under the whole one after another, then the sum is
// written; the end values are set first (ctx.set) and the way there plays over them.

import { kit } from '../../packs/motion/kit.js';
import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

const W = 640, X0 = 40, BAR = 560, PAD = 8, RH = 120;

export const css = `
.ccr-fw{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;gap:var(--ccr-space-tight)}
.ccr-fw svg{flex:0 1 auto;min-height:0;display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-fw .ccr-fwt,.ccr-fw .ccr-fwt text{fill:currentColor;stroke:none;font-family:var(--ccr-font)}
.ccr-board .ccr-fw .ccr-fwt[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--ccr-ink)}
.ccr-fw .ccr-fwb{stroke:currentColor;stroke-linecap:round}
.ccr-fw .ccr-fwp{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-fw .ccr-fwp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:2}
.ccr-fw .ccr-fwg{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:6 6}
.ccr-board .ccr-fw .ccr-fwg[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface);--p-edge:var(--ccr-faint);--p-width:1.5}
.ccr-board .ccr-fw rect.ccr-fwo{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-fw .ccr-fwo[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-ink);--p-width:3}
.ccr-board .ccr-fw .ccr-fwl{color:var(--h-text)}
.ccr-fw-add{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;gap:var(--ccr-space-tight);
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);margin-bottom:var(--p-edge-h);padding:0 var(--ccr-space-inner);
  min-width:max(var(--ccr-size-button-min), var(--ccr-hit));min-height:max(var(--ccr-size-button-min), var(--ccr-hit));
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
` + mathsCss;

const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const want = (a) => (a && typeof a === 'object' ? (a.count ?? a.value) : a);

/** The pieces laid (denominators, in order) and the places of the whole, from the values. */
export function plan(v) {
  if (Array.isArray(v.pieces) && v.pieces.length) {
    const all = [];
    let top = 0, bot = 1; // the running sum, kept at or under one whole
    for (const x of v.pieces.slice(0, 12)) {
      const d = int(x, 1, 12, 0);
      if (!d) continue;
      const t = top * d + bot, b = bot * d;
      if (t > b) break;
      const g = gcd(t, b); top = t / g; bot = b / g; all.push(d);
    }
    return { mix: true, all, laid: all.slice(0, int(v.placed, 0, all.length, all.length)), unit: 0 };
  }
  const unit = int(v.unit, 2, 12, 4);
  const n = int(v.placed, 0, unit, 0);
  return { mix: false, all: Array(unit).fill(unit), laid: Array(n).fill(unit), unit };
}

/** The sum's tokens: fractions as [n, d], the rest as strings. */
function sumTokens(laid, full) {
  if (!laid.length) return [];
  const L = laid.reduce((a, d) => (a * d) / gcd(a, d), 1), top = laid.reduce((a, d) => a + L / d, 0);
  const same = laid.every((d) => d === laid[0]);
  const t = laid.length > 6 && same ? [String(laid.length), '×', [1, laid[0]]] : laid.flatMap((d, i) => (i ? ['+', [1, d]] : [[1, d]]));
  t.push('=', [top, L]);
  if (full) t.push('=', '1');
  return t;
}

export function draw(ctx) {
  const v = ctx.values;
  const P = plan(v);
  const full = P.laid.reduce((a, d) => a + 1 / d, 0) > 0.999;
  const ask = !!v.ask && !P.mix;
  const wrap = ctx.h('div', { class: 'ccr-fw' });
  if (v.hue) wrap.dataset.hue = v.hue;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 52;
  const boxH = Math.max(40, ctx.box.h - (ask ? hit + 40 : 0));
  const MT = ctx.modelText ? ctx.modelText() : 16, NT = ctx.numeralText ? ctx.numeralText() : 22;
  const showSum = v.sum !== false;
  let sc = 1, T = 16, N = 22, H = 260, y = {};
  for (let pass = 0; pass < 3; pass++) {
    y.cap = PAD + T * 0.8;               // "1 whole"
    y.bar = y.cap + T * 0.6;             // top of the whole
    y.count = y.bar + RH + T * 1.9;      // the count line
    y.sum = y.count + T * 0.7;           // top of the sum (stacked, two lines)
    H = (showSum ? y.sum + N * 2.1 : y.count + T * 0.3) + PAD;
    sc = Math.min(ctx.box.w / W, boxH / H) || 1;
    T = Math.max(14, MT / sc); N = Math.max(14, NT / sc);
  }
  const svg = ctx.svg(W, H);
  svg.setAttribute('role', 'img');
  if (ask) svg.setAttribute('height', Math.floor(Math.min(boxH, ctx.box.w * H / W)));
  svg.setAttribute('aria-label', `one whole with ${P.laid.length} pieces laid${full ? ', full' : ''}`);
  svg.append(ctx.s('text', { class: 'ccr-fwt', x: X0, y: y.cap, 'font-size': T, 'font-weight': 700 }, ctx.text('1 whole')));
  // the places (unit mode): dashed while empty
  if (!P.mix) {
    const pw = BAR / P.unit;
    for (let k = 0; k < P.unit; k++) {
      const g = ctx.s('rect', { class: 'ccr-fwg', x: X0 + k * pw, y: y.bar, width: pw, height: RH });
      ctx.part(g, { name: 'thing', index: k, kind: 'figure', data: { place: k, filled: k < P.laid.length } });
      svg.append(g);
    }
  }
  // the laid pieces, from the left
  let x = X0;
  P.laid.forEach((d, k) => {
    const pw = BAR / d;
    const g = ctx.s('g', { class: 'ccr-fwpg' });
    const r = ctx.s('rect', { class: 'ccr-fwp', x, y: y.bar, width: pw, height: RH });
    ctx.part(r, { name: 'piece', index: k, kind: 'figure', data: { den: d } });
    g.append(r);
    const fs = Math.min(T * 1.4, RH * 0.3);
    if (pw >= fs * 1.6) {
      const cx = x + pw / 2, cy = y.bar + RH / 2, w = String(d).length * fs * 0.62 + fs * 0.3;
      const t = ctx.s('g', { class: 'ccr-fwt ccr-fwl', 'font-weight': 700 },
        ctx.s('text', { x: cx, y: cy - fs * 0.18, 'text-anchor': 'middle', 'font-size': fs }, '1'),
        ctx.s('line', { class: 'ccr-fwb', x1: cx - w / 2, x2: cx + w / 2, y1: cy, y2: cy, 'stroke-width': 2 }),
        ctx.s('text', { x: cx, y: cy + fs * 0.9, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(String(d))));
      ctx.part(t, { name: 'label', index: k, kind: 'text' });
      g.append(t);
    }
    svg.append(g);
    x += pw;
  });
  const whole = ctx.s('rect', { class: 'ccr-fwo', x: X0, y: y.bar, width: BAR, height: RH });
  ctx.part(whole, { name: 'whole', index: 0, kind: 'figure', data: { full } });
  svg.append(whole);
  // the count and the sum
  const n = P.laid.length;
  const words = n === 0 ? 'No pieces yet' : `${n} ${n === 1 ? 'piece' : 'pieces'}${full ? ' fill one whole' : ''}`;
  const count = ctx.s('text', { class: 'ccr-fwt', x: W / 2, y: y.count, 'text-anchor': 'middle', 'font-size': T, 'font-weight': 700 }, ctx.text(words));
  ctx.part(count, { name: 'count', index: 0, kind: 'text', data: { count: n, full } });
  svg.append(count);
  if (showSum) {
    const toks = sumTokens(P.laid, full);
    const wid = (t) => (Array.isArray(t) ? Math.max(String(t[0]).length, String(t[1]).length) * N * 0.62 + N * 0.3 : String(t).length * N * 0.6) + N * 0.35;
    let sx = W / 2 - toks.reduce((a, t) => a + wid(t), 0) / 2;
    const g = ctx.s('g', { class: 'ccr-fwt', 'font-weight': 700 });
    const mid = y.sum + N * 1.02;
    toks.forEach((t) => {
      const cx = sx + wid(t) / 2;
      if (Array.isArray(t)) {
        const w = wid(t) - N * 0.35;
        g.append(ctx.s('text', { x: cx, y: mid - N * 0.2, 'text-anchor': 'middle', 'font-size': N }, ctx.text(String(t[0]))),
          ctx.s('line', { class: 'ccr-fwb', x1: cx - w / 2, x2: cx + w / 2, y1: mid, y2: mid, 'stroke-width': Math.max(2, N * 0.08) }),
          ctx.s('text', { x: cx, y: mid + N * 0.92, 'text-anchor': 'middle', 'font-size': N }, ctx.text(String(t[1]))));
      } else g.append(ctx.s('text', { x: cx, y: mid + N * 0.35, 'text-anchor': 'middle', 'font-size': N }, ctx.text(t)));
      sx += wid(t);
    });
    ctx.part(g, { name: 'sum', index: 0, kind: 'text', data: { full } });
    svg.append(g);
  }
  wrap.append(svg);

  let add = null;
  if (ask) {
    add = ctx.h('button', { class: 'ccr-fw-add', type: 'button', 'aria-label': `lay one more 1/${P.unit}` }, ...mathsInline(ctx, `Lay 1/${P.unit}`));
    ctx.part(add, { name: 'add', index: 0, kind: 'control', look: 'button-secondary', hit: true });
    add.addEventListener('click', async () => { const r = await ctx.act('count', { by: 1 }); if (r === null) lay(n + 1); });
    wrap.append(add);
  }
  ctx.el.append(wrap);
  if (add && full) ctx.state({ part: 'add', index: 0 }, 'disabled');

  // lay: the new count is set (redrawn); the newest piece travels in from under the whole
  function lay(next) {
    const to = int(next, 0, P.unit, n);
    ctx.set({ placed: to });
    const K = kit(ctx);
    if (to > n && !K.reduced) {
      const el = ctx.el.querySelector(`[data-part="piece"][data-index="${to - 1}"]`);
      if (el) K.arrive(el.parentNode, 0, RH * 0.9);
    }
  }
  const result = () => ({ value: { count: int(ctx.values.placed, 0, 12, n) }, target: { part: 'count', index: 0 } });

  return {
    verbs: {
      count(dt = {}, { expect } = {}) {
        if (dt.count !== undefined) { lay(dt.count); return result(); }
        lay(n + (dt.by || 1));
        const goal = want(expect && expect.answer), now = ctx.values.placed;
        if (typeof goal === 'number' && now < goal) return { pending: true, value: { count: now } };
        return result();
      },
    },
    judged: ({ right }) => { if (right && add) ctx.state({ part: 'add', index: 0 }, 'disabled'); },
    candidates(verb, answer) {
      const g = want(answer);
      return [{ count: g }, ...[g - 1, g - 2].filter((c) => c >= 1).map((count) => ({ count }))];
    },
    reveal(answer) { lay(want(answer)); return [{ part: 'count', index: 0 }]; },
    moves: {
      // fill: the next pieces travel in from under the whole, one after another, then the sum is written.
      async fill(args = {}) {
        const K = kit(ctx);
        const to = P.mix ? int(args.to, 0, P.all.length, P.all.length) : int(args.to, 0, P.unit, P.unit);
        ctx.set({ placed: to });
        if (K.reduced || to <= n) return;
        const q = (sel) => [...ctx.el.querySelectorAll(sel)];
        const fresh = q('[data-part="piece"]').slice(n).map((el) => el.parentNode);
        const gap = K.D('enter');
        await Promise.all([...fresh.map((g, i) => K.arrive(g, 0, RH * 1.2, { delay: i * gap })),
          K.typeIn(q('[data-part="count"], [data-part="sum"]'), { delay: (fresh.length - 1) * gap + K.D('morph') })]);
      },
    },
  };
}

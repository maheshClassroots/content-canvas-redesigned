// multiplier-pair - equivalent fractions as one multiplier on top and bottom (G05C02, Books G5 M01 and M03).
// Two stacked fractions side by side; an arc over the tops and an arc under the bottoms carry the same "x k",
// so 2/5 becomes 6/15. Under them, the matching picture: two bars one whole long, the first in d parts with n
// shaded, the second in d x k parts with n x k shaded, so the shaded length is the same.
// Drawn in a 640-wide model space, scaled whole into the slot; the fractions at the figure step, the
// multipliers at the numeral step (ctx.typeSize), so both land on the ladder after the scale.
//
// Parts (figure and text parts paint from the state matrix through --p-*; never a state here):
//   fraction[0|1]  the left and right fraction (text); data { num, den }
//   arc[0|1]       the top and bottom multiplier arcs (figure); times[0|1] their "x k" (text)
//   sign[0]        the equals sign between the fractions (text)
//   bar[0|1]       the picture rows (figure); piece[k] their unit pieces, numbered row by row
//   minus, plus    the multiplier keys when ask: true (control, button-secondary); verb step { by }
// Rest look by value only: a shaded piece rests in the hue, an unshaded one on the surface.
// Move (own): scale { by } - the arcs draw in, the multipliers rise, the right fraction is written in and its
// bar is cut into the finer parts; the end values are set first (ctx.set) and the way there plays over them.

import { kit } from '../../packs/motion/kit.js';

const W = 640, X0 = 40, BAR = 560, XL = 190, XR = 450, PAD = 8;

export const css = `
.ccr-mp{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;gap:var(--ccr-space-tight)}
.ccr-mp svg{flex:0 1 auto;min-height:0;display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-mp .ccr-mpt,.ccr-mp .ccr-mpt text{fill:currentColor;stroke:none;font-family:var(--ccr-font)}
.ccr-board .ccr-mp .ccr-mpt[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--ccr-ink)}
.ccr-mp .ccr-mpb{stroke:currentColor;stroke-linecap:round}
.ccr-mp .ccr-mpa{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-board .ccr-mp .ccr-mpg[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:3}
.ccr-mp .ccr-mpp{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-mp .ccr-mpp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
.ccr-board .ccr-mp .ccr-mpp[data-shaded="0"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface)}
.ccr-mp .ccr-mpo{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-mp .ccr-mpo[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:2}
.ccr-mp [data-hidden]{visibility:hidden}
.ccr-mp-keys{display:flex;align-items:center;gap:var(--ccr-space-inner)}
.ccr-mp-key{appearance:none;-webkit-appearance:none;border:0;margin:0;padding:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);margin-bottom:var(--p-edge-h);
  width:max(var(--ccr-size-button-min), var(--ccr-hit));height:max(var(--ccr-size-button-min), var(--ccr-hit));
  font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral)}
`;

const FRAC = /^\s*(\d+)\s*\/\s*(\d+)\s*$/;
const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
const want = (a) => (a && typeof a === 'object' ? (a.value ?? a.by) : a);

/** The left fraction: { n, d }, from "2/5" (defaults 2/5). */
export function parse(str) {
  const m = FRAC.exec(String(str ?? ''));
  const d = m ? int(+m[2], 1, 12, 5) : 5;
  return { n: m ? int(+m[1], 0, d, 2) : 2, d };
}

function stacked(ctx, x, top, n, d, fs) {
  const g = ctx.s('g', { class: 'ccr-mpt', 'font-weight': 800 });
  const w = Math.max(String(n).length, String(d).length) * fs * 0.62 + fs * 0.3;
  g.append(ctx.s('text', { x, y: top + fs * 0.74, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(String(n))));
  g.append(ctx.s('line', { class: 'ccr-mpb', x1: x - w / 2, x2: x + w / 2, y1: top + fs * 0.98, y2: top + fs * 0.98, 'stroke-width': Math.max(2, fs * 0.07) }));
  g.append(ctx.s('text', { x, y: top + fs * 1.96, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(String(d))));
  return g;
}

export function draw(ctx) {
  const v = ctx.values;
  const { n, d } = parse(v.from);
  const ask = !!v.ask;
  const lo = int(v.min, 1, 12, 1), hi = Math.max(lo, int(v.max, 1, 12, 12));
  let k = int(v.by, 1, 12, ask ? 1 : 3);
  const shown = v.reveal !== 'from';
  const pic = v.picture !== 'none';
  const wrap = ctx.h('div', { class: 'ccr-mp' });
  if (v.hue) wrap.dataset.hue = v.hue;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 52;
  const boxH = Math.max(40, ctx.box.h - (ask ? hit + 40 : 0));
  const FIG = ctx.typeSize ? ctx.typeSize('figure') : 44, NUM = ctx.numeralText ? ctx.numeralText() : 22;
  let sc = 1, F = 44, N = 22, H = 300, L = {};
  for (let pass = 0; pass < 3; pass++) {
    const y = {};
    y.lab = PAD + N * 0.8;                 // baseline of the top "x k"
    y.arcTop = y.lab + N * 0.35;           // apex of the top arc
    y.fr = y.arcTop + 34;                  // top of the fractions
    y.barY = y.fr + F * 0.98;              // the fraction bars
    y.frBot = y.fr + F * 2.05;             // under the denominators
    y.arcBot = y.frBot + 34;               // apex of the bottom arc
    y.labB = y.arcBot + N * 1.1;           // baseline of the bottom "x k"
    y.pic = y.labB + N * 0.7;              // first picture row
    y.rowH = 40; y.gap = 14;
    H = (pic ? y.pic + 2 * y.rowH + y.gap : y.labB + N * 0.3) + PAD;
    L = y;
    sc = Math.min(ctx.box.w / W, boxH / H) || 1;
    F = Math.max(16, FIG / sc); N = Math.max(14, NUM / sc);
  }
  const svg = ctx.svg(W, H);
  svg.setAttribute('role', 'img');
  if (ask) svg.setAttribute('height', Math.floor(Math.min(boxH, ctx.box.w * H / W)));
  svg.setAttribute('aria-label', `${n}/${d} times ${k} over ${k} is ${n * k}/${d * k}`);
  // fractions and the sign
  const fl = stacked(ctx, XL, L.fr, n, d, F);
  ctx.part(fl, { name: 'fraction', index: 0, kind: 'text', data: { num: n, den: d } });
  const fr = stacked(ctx, XR, L.fr, n * k, d * k, F);
  ctx.part(fr, { name: 'fraction', index: 1, kind: 'text', data: { num: n * k, den: d * k } });
  const eq = ctx.s('text', { class: 'ccr-mpt', x: (XL + XR) / 2, y: L.barY + F * 0.33, 'text-anchor': 'middle', 'font-size': F, 'font-weight': 800 }, '=');
  ctx.part(eq, { name: 'sign', index: 0, kind: 'text' });
  // the arcs, an arrow head at the right end; the multiplier above (top) and below (bottom)
  const dx = F * 0.9, later = [fr, eq];
  [[L.fr - 4, L.arcTop, L.lab], [L.frBot + 4, L.arcBot, L.labB]].forEach(([y0, apex, lab], i) => {
    const x1 = XL + dx, x2 = XR - dx, cy = 2 * apex - y0;
    const a = ctx.s('path', { class: 'ccr-mpa ccr-mparc', d: `M${x1} ${y0}Q${(x1 + x2) / 2} ${cy} ${x2} ${y0}`, pathLength: 1 });
    const t = (x2 - x1) / 2, ang = Math.atan2(y0 - cy, t), h = 12;
    const head = ctx.s('path', { class: 'ccr-mpa ccr-mph', d: `M${x2 - h * Math.cos(ang - 0.5)} ${y0 - h * Math.sin(ang - 0.5)}L${x2} ${y0}L${x2 - h * Math.cos(ang + 0.5)} ${y0 - h * Math.sin(ang + 0.5)}` });
    const g = ctx.s("g", { class: "ccr-mpg" }, a, head);
    ctx.part(g, { name: 'arc', index: i, kind: 'figure' });
    const tx = ctx.s('text', { class: 'ccr-mpt', x: (XL + XR) / 2, y: lab, 'text-anchor': 'middle', 'font-size': N, 'font-weight': 700 }, ctx.text(`× ${k}`));
    ctx.part(tx, { name: 'times', index: i, kind: 'text', data: { by: k } });
    svg.append(g, tx);
    later.push(g, tx);
  });
  svg.append(fl, fr, eq);
  // the picture: one whole in d parts, then in d x k parts, the same length shaded
  const rows = [];
  let pk = 0;
  if (pic) {
    [[d, n], [d * k, n * k]].forEach(([parts, sh], r) => {
      const y = L.pic + r * (L.rowH + L.gap), pw = BAR / parts;
      const g = ctx.s('g', {});
      for (let p = 0; p < parts; p++) {
        const el = ctx.s('rect', { class: 'ccr-mpp', x: X0 + p * pw, y, width: pw, height: L.rowH, 'data-shaded': p < sh ? '1' : '0' });
        ctx.part(el, { name: 'piece', index: pk++, kind: 'figure', data: { row: r, shaded: p < sh } });
        g.append(el);
      }
      g.append(ctx.s('rect', { class: 'ccr-mpo', x: X0, y, width: BAR, height: L.rowH }));
      ctx.part(g, { name: 'bar', index: r, kind: 'figure', data: { parts, shaded: sh } });
      svg.append(g);
      rows.push(g);
    });
    later.push(rows[1]);
  }
  if (!shown) later.forEach((el) => { el.dataset.hidden = ''; });
  wrap.append(svg);

  let done = false;
  const keys = {};
  if (ask) {
    const row = ctx.h('div', { class: 'ccr-mp-keys', role: 'group', 'aria-label': 'the multiplier' });
    for (const [name, by] of [['minus', -1], ['plus', 1]]) {
      const b = ctx.h('button', { class: 'ccr-mp-key', type: 'button', 'aria-label': by < 0 ? 'multiply by one less' : 'multiply by one more' }, by < 0 ? '−' : '+');
      ctx.part(b, { name, kind: 'control', look: 'button-secondary', hit: true, data: { by } });
      b.addEventListener('click', async () => { const r = await ctx.act('step', { by }); if (r === null) set(k + by); });
      keys[name] = b;
      row.append(b);
    }
    wrap.append(row);
  }
  ctx.el.append(wrap);

  function bounds() {
    if (!ask) return;
    for (const [name, at] of [['minus', k <= lo], ['plus', k >= hi]]) {
      const off = at || done, b = keys[name];
      if (off && b.dataset.state !== 'disabled') ctx.state({ part: name, index: 0 }, 'disabled');
      if (!off && b.dataset.state === 'disabled') ctx.state({ part: name, index: 0 }, 'default');
    }
  }
  function set(next) { k = int(next, lo, hi, k); ctx.set({ by: k, reveal: 'all' }); }
  bounds();
  const result = () => ({ value: { value: k, by: k }, target: { part: 'fraction', index: 1 } });

  return {
    verbs: {
      step(dt = {}, { expect } = {}) {
        const before = k;
        if (dt.value !== undefined) { set(dt.value); return result(); }
        k = int(k + (dt.by || 0), lo, hi, k);
        const goal = want(expect && expect.answer);
        set(k);
        if (typeof goal === 'number' && k !== goal && Math.abs(goal - k) < Math.abs(goal - before)) return { pending: true, value: { value: k } };
        return result();
      },
    },
    judged: ({ right }) => { if (right) { done = true; bounds(); } },
    candidates(verb, answer) {
      const g = want(answer);
      return [{ value: g }, ...[g + 1, g - 1, g + 2].filter((x) => x >= lo && x <= hi).slice(0, 2).map((value) => ({ value }))];
    },
    reveal(answer) { set(want(answer)); done = true; return [{ part: 'fraction', index: 1 }]; },
    moves: {
      // scale: the arcs draw in, the multipliers rise, the right fraction is written, its bar cut finer.
      async scale(args = {}) {
        const K = kit(ctx);
        ctx.set({ by: int(args.by, 1, 12, k), reveal: 'all' });
        if (K.reduced) return;
        const q = (sel) => [...ctx.el.querySelectorAll(sel)];
        const D = K.D('draw'), Ent = K.D('enter');
        const arcs = q('[data-part="arc"] .ccr-mparc'), heads = q('[data-part="arc"] .ccr-mph');
        const tim = q('[data-part="times"]'), right = q('[data-part="fraction"][data-index="1"], [data-part="sign"]');
        const bar = q('[data-part="bar"][data-index="1"]');
        await Promise.all([
          ...arcs.map((el) => K.done(K.anim(el, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: D, easing: K.E('move') }))),
          ...heads.map((el) => K.done(K.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('fast'), delay: D * 0.85 }))),
          K.typeIn(tim, { delay: D }),
          K.typeIn(right, { delay: D + Ent * 1.5 }),
          ...bar.map((el) => K.done(K.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: Ent, delay: D + Ent * 3, easing: K.E('out') }))),
        ]);
      },
    },
  };
}

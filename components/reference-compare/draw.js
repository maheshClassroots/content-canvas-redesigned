// reference-compare - two fractions judged against a benchmark (0, 1/2 or 1): each on its own line, same scale,
// a dashed benchmark line through both; a gap bar from the benchmark to each point says which side and how far.
// Frame: 760 wide; card column on the left (the fraction, pressable), the lines on the right.
// Parts: card[r] (the fraction's card), line[r] (axis), tick[r] (each row's ticks are one part index per row),
// tick-label (wholes), benchmark (the dashed line), benchmark-label, point[r], gap[r] (the bar), gap-label[r].
// Rest look by value: each row carries its own hue (hues); the benchmark is neutral. States come from the matrix.
// Verb: pick (tap a card: the bigger, or the one nearer). Move: measure { row } - ctx.set first, then the gap grows.
import { kit } from '../../packs/motion/kit.js';
import { ratio, nameOf, mathsSvg } from '../unit-walk/draw.js';

const W = 760, CX = 76, LX0 = 190, LX1 = 720;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-rc{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-rc .ccr-mt{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label)}
.ccr-rc .ccr-mt[data-num]{font-weight:var(--ccr-weight-numeral)}
.ccr-rc .ccr-mt-bar{stroke:var(--ccr-ink);stroke-width:1.5;stroke-linecap:round}
.ccr-rc .ccr-rc-cg .ccr-mt{fill:var(--h-text)}
.ccr-rc .ccr-rc-cg .ccr-mt-bar{stroke:var(--h-text);stroke-width:2.5}
.ccr-rc .ccr-rc-gg .ccr-mt{fill:var(--h-text)}
.ccr-rc .ccr-rc-gg .ccr-mt-bar{stroke:var(--h-text)}
.ccr-rc :is(.ccr-rc-a,.ccr-rc-k,.ccr-rc-b){fill:none;stroke-linecap:round;pointer-events:none}
.ccr-rc .ccr-rc-b{stroke-dasharray:8 6}
.ccr-board .ccr-rc .ccr-rc-a${REST}{--p-edge:var(--ccr-body);--p-width:2.5}
.ccr-rc .ccr-rc-k{stroke:var(--ccr-body);stroke-width:1.5}
.ccr-board .ccr-rc .ccr-rc-b${REST}{--p-edge:var(--ccr-ink);--p-width:2.5}
.ccr-board .ccr-rc .ccr-rc-c${REST}{--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-rc .ccr-rc-d${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-board .ccr-rc .ccr-rc-g${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-rc .ccr-rc-c{cursor:pointer}
`;

export function draw(ctx) {
  const v = ctx.values;
  const max = Math.max(1, Math.min(2, v.max || 1));
  const bm = ratio(v.benchmark ?? '1/2');
  const B = bm.n / bm.d;
  const fr = [v.a ?? '3/8', v.b ?? '5/8'].map((x) => ratio(x));
  const hues = Array.isArray(v.hues) && v.hues.length ? v.hues : ['violet', 'teal'];
  const gaps = new Set((Array.isArray(v.gaps) ? v.gaps : []).filter((r) => r === 0 || r === 1));
  const tap = v.tap === 'pick';
  const lay = (sc) => {
    const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
    const ns = Math.max(20, Math.ceil((ctx.numeralText ? ctx.numeralText() : 24) / sc));
    const fh = 2 * fs * 1.08 + 6, nh = 2 * ns * 1.08 + 6;
    const hit = (ctx.hitUnits ? ctx.hitUnits() : 44) / sc;
    const cw = Math.max(hit, ns * 1.6 + 36), ch = Math.max(hit, nh + 24);
    const above = fh + 34, below = 16 + fs * 1.1 + 8;
    const RH = Math.max(above + below, ch + 20), TB = nh + 18;
    return { fs, ns, fh, nh, cw, ch, above, RH, TB, H: TB + 2 * RH };
  };
  // words sit at their role after the scale, so the height follows the scale: settle the two together
  let sc = ctx.box.w / W || 1, L = lay(sc);
  for (let i = 0; i < 8 && L.H * sc > ctx.box.h + 0.5; i++) { sc = Math.min(sc, ctx.box.h / L.H) || sc; L = lay(sc); }
  const { fs, ns, cw, ch, above, RH, TB, H } = L;
  const X = (x) => LX0 + (Math.max(0, Math.min(max, x)) / max) * (LX1 - LX0);
  const Yr = (r) => TB + r * RH + Math.max(above, (RH - (16 + fs * 1.1 + 8) + above) / 2);
  const name = (q) => nameOf(q.n, q.d);

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-rc');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${name(fr[0])} and ${name(fr[1])} against ${name(bm)}`);

  // the benchmark: its name on top, a dashed line down through both lines
  const xb = X(B);
  const bl = mathsSvg(ctx, xb, 6, name(bm), ns, { num: true });
  ctx.part(bl.g, { name: 'benchmark-label', index: 0, kind: 'text' });
  const bline = ctx.s('line', { class: 'ccr-rc-b', x1: xb, x2: xb, y1: TB - 6, y2: Yr(1) + 12 });
  ctx.part(bline, { name: 'benchmark', index: 0, kind: 'figure' });
  svg.append(bline, bl.g);

  const cards = [];
  fr.forEach((q, r) => {
    const y = Yr(r), val = q.n / q.d;
    const g = ctx.s('g', { 'data-hue': hues[r] || hues[0], 'data-row': r });
    // the card
    const cg = ctx.s('g', { class: 'ccr-rc-cg' });
    const c = ctx.s('rect', { class: 'ccr-rc-c', x: CX - cw / 2, y: y - ch / 2, width: cw, height: ch, rx: 12 });
    ctx.part(c, { name: 'card', index: r, kind: 'figure', hit: tap, data: { index: r, value: name(q), radius: '12px' } });
    if (tap) {
      c.setAttribute('role', 'button');
      c.setAttribute('tabindex', '0');
      c.setAttribute('aria-label', name(q));
      c.addEventListener('click', () => ctx.act('pick', { index: r }));
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ctx.act('pick', { index: r }); } });
    }
    const ct = mathsSvg(ctx, CX, y - L.nh / 2, name(q), ns, { num: true });
    ct.g.style.pointerEvents = 'none';
    cg.append(c, ct.g);
    cards.push(c);
    // the line, its ticks (the row's own parts), the wholes
    const ax = ctx.s('line', { class: 'ccr-rc-a', x1: LX0, x2: LX1, y1: y, y2: y });
    ctx.part(ax, { name: 'line', index: r, kind: 'figure' });
    g.append(cg, ax);
    const parts = v.parts === false ? 1 : q.d;
    for (let k = 0; k <= max * parts; k++) {
      const whole = k % parts === 0, x = X(k / parts);
      const tk = ctx.s('line', { class: 'ccr-rc-k', x1: x, x2: x, y1: y - (whole ? 12 : 7), y2: y + (whole ? 12 : 7) });
      g.append(tk);
      if (whole) {
        const t = mathsSvg(ctx, x, y + 16, String(k / parts), fs);
        ctx.part(t.g, { name: 'tick-label', index: r * (max + 1) + k / parts, kind: 'text' });
        g.append(t.g);
      }
    }
    // the gap: a bar from the benchmark to the point, named with its side (+ past, − short)
    if (gaps.has(r)) {
      const xp = X(val), num = q.n * bm.d - bm.n * q.d, den = q.d * bm.d;
      let g0 = Math.abs(num), d0 = den;
      while (d0) [g0, d0] = [d0, g0 % d0];
      const said = num === 0 ? '0' : nameOf(num / g0, den / g0, false, true);
      const gg = ctx.s('g', { class: 'ccr-rc-gg', 'data-gap': r });
      const bar = ctx.s('rect', { class: 'ccr-rc-g', x: Math.min(xb, xp), y: y - 22, width: Math.max(4, Math.abs(xp - xb)), height: 10, rx: 5 });
      ctx.part(bar, { name: 'gap', index: r, kind: 'figure', data: { radius: '5px' } });
      const dir = num < 0 ? -1 : 1, probe = mathsSvg(ctx, 0, 0, said, fs).w;
      const lab = mathsSvg(ctx, xb + dir * Math.max(Math.abs(xp - xb) / 2, probe / 2 + 10), y - 30 - L.fh, said, fs);
      ctx.part(lab.g, { name: 'gap-label', index: r, kind: 'text' });
      gg.append(bar, lab.g);
      g.append(gg);
    }
    const dot = ctx.s('circle', { class: 'ccr-rc-d', cx: X(val), cy: y, r: 10 });
    ctx.part(dot, { name: 'point', index: r, kind: 'figure', data: { radius: '50%' } });
    g.append(dot);
    svg.append(g);
  });
  ctx.el.append(svg);

  const idx = (a) => (a && typeof a === 'object' ? Number(a.index) : Number(a));
  return {
    verbs: {
      pick(detail = {}) {
        const r = idx(detail) === 1 ? 1 : 0;
        return { value: { index: r, value: name(fr[r]) }, target: { part: 'card', index: r } };
      },
    },
    candidates(verb, ans) {
      const r = idx(ans) === 1 ? 1 : 0;
      return [{ index: r }, { index: 1 - r }];
    },
    reveal(answer) {
      return [{ part: 'card', index: idx(answer) === 1 ? 1 : 0 }];
    },
    moves: {
      // measure: the gap of row `row` grows out of the benchmark to the point, then its name rises in.
      async measure(args = {}) {
        const r = Number(args.row) === 1 ? 1 : 0;
        const K = kit(ctx);
        if (gaps.has(r)) return;
        ctx.set({ gaps: [...gaps, r].sort() });
        if (K.reduced) return;
        const gg = ctx.el.querySelector(`.ccr-rc [data-gap="${r}"]`);
        if (!gg) return;
        const bar = gg.querySelector('.ccr-rc-g'), lab = [...gg.children].filter((e) => e !== bar);
        Object.assign(bar.style, { transformBox: 'view-box', transformOrigin: `${xb}px 0px` });
        K.sound('sound:whoosh');
        await Promise.all([K.done(K.anim(bar, [{ scale: '0 1' }, { scale: '1 1' }], { duration: K.D('morph'), easing: K.E('move') })), K.typeIn(lab, { delay: K.D('morph') })]);
      },
    },
  };
}

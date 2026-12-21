// shape-circle - a circle (squash 1) or an ellipse (squash under 1) with its centre O and up to three segments,
// in the order of show: a radius OA, a diameter BC, a chord DE. Each segment is named by its ends, and in words.
// Model space 560 x 416, centre (280, 208), radius 170 across (an ellipse is as wide, less high).
// Parts: rim, centre, seg[k] (in show order), label (O and the ends), word[k]. Verbs: pick a segment or the centre.
// Move: draw { count } - the next segments are drawn out from their first end.

import { kit } from '../../packs/motion/kit.js';
import { band } from '../shape-line/draw.js';

const W = 560, H = 416, C = [280, 208], R = 170;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const KINDS = ['radius', 'diameter', 'chord'];

export const css = `
.ccr-sc{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sc .ccr-scs{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-sc .ccr-scf{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-sc .ccr-scrim${REST}{--p-fill:var(--h-tint);--p-edge:var(--ccr-ink);--p-width:4}
.ccr-board .ccr-sc .ccr-scseg${REST}{--p-edge:var(--h-base);--p-width:5}
.ccr-board .ccr-sc .ccr-scvx${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:0}
.ccr-sc .ccr-scdot{fill:var(--p-edge);stroke:none}
.ccr-sc .ccr-schit{fill:none;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-sc .ccr-schitc{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-sc [data-pick]{cursor:pointer}
.ccr-sc .ccr-scgrow{transform-box:view-box}
.ccr-sc .ccr-sct{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-sc .ccr-scw{fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
`;

const f = (n) => +Number(n).toFixed(2);

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const q = Math.max(0.4, Math.min(1, Number.isFinite(v.squash) ? v.squash : ctx.variant === 'ellipse' ? 0.6 : 1));
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sc'); svg.setAttribute('role', 'img'); if (v.hue) svg.dataset.hue = v.hue;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const t = v.tap || 'none';
  const at = (deg) => [C[0] + R * Math.cos((deg * Math.PI) / 180), C[1] - R * q * Math.sin((deg * Math.PI) / 180)];
  const show = (Array.isArray(v.show) && v.show.length ? v.show : KINDS).filter((s, i, a) => KINDS.includes(s) && a.indexOf(s) === i);
  const shown = Number.isInteger(v.shown) && v.shown >= 0 ? Math.min(v.shown, show.length) : show.length;
  // where each segment runs (degrees round the rim), chosen so none crosses another's words
  const runs = { radius: [null, 50], diameter: [180, 0], chord: [215, 320] };
  const ends = { radius: ['O', 'A'], diameter: ['B', 'C'], chord: ['D', 'E'] };

  svg.append(part(S('g', { class: 'ccr-scrim' }, S('ellipse', { class: 'ccr-scf', cx: C[0], cy: C[1], rx: R, ry: f(R * q) })), 'rim', 0, 'figure'));
  const txt = (cls, x, y, s, name, i) => svg.append(part(S('text', { class: cls, x: f(x), y: f(y + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(s)), name, i, 'text'));
  const o = 12 + fs * 0.6;
  show.forEach((kind, k) => {
    if (k >= shown) return;
    const [a0, a1] = runs[kind], A = a0 === null ? C : at(a0), B = at(a1), d = `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}`;
    const st = t === 'seg';
    const g = S('g', { class: 'ccr-scseg ccr-scgrow', 'data-pick': st ? '' : null, 'data-from': `${f(A[0])} ${f(A[1])}` });
    if (st) { g.append(S('path', { class: 'ccr-schitc', d: band(d, hitM) })); g.addEventListener('click', () => ctx.act('pick', { index: k })); }
    g.append(S('path', { class: 'ccr-scs', d }));
    for (const P of [A, B]) if (P !== C) g.append(S('circle', { class: 'ccr-scdot', cx: f(P[0]), cy: f(P[1]), r: 6 }));
    svg.append(part(g, 'seg', k, 'figure', { hit: st }));
    if (v.names !== false) [a0, a1].forEach((a, j) => {
      if (a === null) return;
      const P = at(a), dx = P[0] - C[0], dy = P[1] - C[1], L = Math.hypot(dx, dy) || 1;
      txt('ccr-sct', P[0] + (dx / L) * o, P[1] + (dy / L) * o, ends[kind][j], 'label', 1 + k * 2 + j);
    });
    if (v.words) {
      // the word sits beside the segment's middle, on the side away from the centre (a radius: above it)
      const w = kind === 'diameter' ? 0.25 : 0.5, mx = A[0] + (B[0] - A[0]) * w, my = A[1] + (B[1] - A[1]) * w, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      let nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      if (kind === 'chord' ? (mx - C[0]) * nx + (my - C[1]) * ny < 0 : ny > 0) { nx = -nx; ny = -ny; }
      const g2 = kind === 'chord' ? -1 : 1; // a chord's word goes inside, towards the centre
      txt('ccr-scw', mx + nx * fs * 0.9 * g2, my + ny * fs * 0.9 * g2, kind, 'word', k);
    }
  });
  const ct = t === 'centre';
  const gc = S('g', { class: 'ccr-scvx', 'data-pick': ct ? '' : null, style: '--p-radius:50%' });
  if (ct) { gc.append(S('circle', { class: 'ccr-schitc', cx: C[0], cy: C[1], r: f(hitM / 2) })); gc.addEventListener('click', () => ctx.act('pick', { index: 0 })); }
  gc.append(S('circle', { class: 'ccr-scf', cx: C[0], cy: C[1], r: 7 }));
  svg.append(part(gc, 'centre', 0, 'figure', { hit: ct }));
  if (v.names !== false) txt('ccr-sct', C[0] - o * 0.8, C[1] + o * 0.75, 'O', 'label', 0);
  svg.setAttribute('aria-label', `${q < 1 ? 'An ellipse' : 'A circle'} with centre O${shown ? `, ${show.slice(0, shown).join(', ')}` : ''}`);
  ctx.el.append(svg);

  const name = ct ? 'centre' : 'seg';
  return {
    verbs: { pick: ({ index } = {}) => ({ value: { index }, target: { part: name, index } }) },
    candidates(verb, ans) {
      const want = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: want }, ...(ct ? [] : show.slice(0, shown).map((_, i) => i).filter((i) => i !== want).slice(0, 2).map((index) => ({ index })))];
    },
    reveal(answer) { return [{ part: name, index: answer && typeof answer === 'object' ? answer.index : answer }]; },
    moves: {
      // draw: the next segments (to count, default one more) are drawn out from their first end
      async draw(a = {}) {
        const to = Math.min(show.length, Number.isInteger(a.count) ? a.count : shown + 1);
        if (to <= shown) return;
        const k = kit(ctx);
        ctx.set({ shown: to });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll('.ccr-scgrow')].slice(shown, to);
        await Promise.all(els.map((el, i) => {
          el.style.transformOrigin = el.dataset.from.split(' ').map((x) => `${x}px`).join(' ');
          return k.done(k.anim(el, [{ scale: '0', opacity: 0 }, { scale: '0.15', opacity: 1, offset: 0.15 }, { scale: '1', opacity: 1 }],
            { duration: k.D('draw'), delay: i * k.D('typeGap'), easing: k.E('out') }));
        }));
      },
    },
  };
}

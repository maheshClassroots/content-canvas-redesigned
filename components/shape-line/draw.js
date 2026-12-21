// shape-line - named points and the straight things through them, with no grid: a segment stops at its two
// endpoints (dots), a ray starts at a point and goes on one way (one arrowhead), a line goes on both ways (two).
// Model space 560 x 416: x 0 to 10, y 0 to 7 (y up), 48 a unit, a 40 margin.
// Parts: line[k] (each entry of lines), point[p], label[p]. Verbs: pick a point or a line (tap).
// Move: draw { count } - the next lines grow out from their first point.

import { kit } from '../../packs/motion/kit.js';

const W = 560, H = 416, U = 48, M = 40;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-sl{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sl .ccr-sls{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-sl .ccr-slh{fill:var(--p-edge);stroke:none}
.ccr-board .ccr-sl .ccr-slline${REST}{--p-edge:var(--h-base);--p-width:4}
.ccr-board .ccr-sl .ccr-slpt${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:0}
.ccr-sl .ccr-slpt .ccr-sld{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-sl .ccr-slhit{fill:none;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-sl .ccr-slhitc{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-sl [data-pick]{cursor:pointer}
.ccr-sl .ccr-slgrow{transform-box:view-box}
.ccr-sl .ccr-slt{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
`;

const f = (n) => +Number(n).toFixed(2);
export const NAMES = 'ABCDEFGHPQRS';

/** Where the ray from a through b leaves the box [lo, hi] (model units). */
export function toEdge(a, b, lo, hi) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  let t = Infinity;
  if (dx > 1e-9) t = Math.min(t, (hi[0] - a[0]) / dx); else if (dx < -1e-9) t = Math.min(t, (lo[0] - a[0]) / dx);
  if (dy > 1e-9) t = Math.min(t, (hi[1] - a[1]) / dy); else if (dy < -1e-9) t = Math.min(t, (lo[1] - a[1]) / dy);
  return Number.isFinite(t) ? [a[0] + dx * t, a[1] + dy * t] : b;
}

/** The hit band round a straight stroke d = 'Mx yLx y': a filled rectangle w wide (a stroke has no box to measure). */
export function band(d, w) {
  const [x1, y1, x2, y2] = d.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number), L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / L) * w / 2, ny = ((x2 - x1) / L) * w / 2, ex = ((x2 - x1) / L) * 6, ey = ((y2 - y1) / L) * 6;
  const P = [[x1 - ex + nx, y1 - ey + ny], [x2 + ex + nx, y2 + ey + ny], [x2 + ex - nx, y2 + ey - ny], [x1 - ex - nx, y1 - ey - ny]];
  return `M${P.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
}

/** An arrowhead at p pointing along (ux, uy). */
export const head = (p, ux, uy, s = 16) =>
  `M${f(p[0])} ${f(p[1])}L${f(p[0] - ux * s - uy * s * 0.6)} ${f(p[1] - uy * s + ux * s * 0.6)}L${f(p[0] - ux * s + uy * s * 0.6)} ${f(p[1] - uy * s - ux * s * 0.6)}Z`;

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sl');
  svg.setAttribute('role', 'img');
  if (v.hue) svg.dataset.hue = v.hue;
  const raw = (Array.isArray(v.points) ? v.points : []).filter((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const src = raw.length ? raw : [[2, 3.5]];
  const pts = src.map(([x, y]) => [M + x * U, M + (7 - y) * U]);
  const nm = src.map((p, i) => (typeof p[2] === 'string' ? p[2] : NAMES[i] || ''));
  const n = pts.length;
  const lines = (Array.isArray(v.lines) ? v.lines : []).filter((l) => Array.isArray(l) && l.length >= 2 && [0, 1].every((k) => Number.isInteger(l[k]) && l[k] >= 0 && l[k] < n && l[0] !== l[1]));
  const shown = Number.isInteger(v.shown) && v.shown >= 0 ? Math.min(v.shown, lines.length) : lines.length;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const lineT = v.tap === 'line', ptT = v.tap === 'point';
  const lo = [18, 18], hi = [W - 18, H - 18];

  lines.forEach(([a, b, kind = 'segment'], k) => {
    if (k >= shown) return;
    const A = pts[a], B = pts[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
    const end = kind === 'segment' ? B : toEdge(A, B, lo, hi);
    const start = kind === 'line' ? toEdge(B, A, lo, hi) : A;
    const d = `M${f(start[0])} ${f(start[1])}L${f(end[0])} ${f(end[1])}`;
    const g = S('g', { class: 'ccr-slline ccr-slgrow', 'data-pick': lineT ? '' : null, 'data-from': `${f(A[0])} ${f(A[1])}` });
    if (lineT) g.append(S('path', { class: 'ccr-slhitc', d: band(d, hitM) }));
    g.append(S('path', { class: 'ccr-sls', d }));
    if (kind !== 'segment') g.append(S('path', { class: 'ccr-slh', d: head(end, ux, uy) }));
    if (kind === 'line') g.append(S('path', { class: 'ccr-slh', d: head(start, -ux, -uy) }));
    if (lineT) g.addEventListener('click', () => ctx.act('pick', { index: k }));
    svg.append(part(g, 'line', k, 'figure', { hit: lineT }));
  });

  const cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  pts.forEach((p, i) => {
    const g = S('g', { class: 'ccr-slpt', 'data-pick': ptT ? '' : null, style: '--p-radius:50%' });
    if (ptT) g.append(S('circle', { class: 'ccr-slhitc', cx: f(p[0]), cy: f(p[1]), r: f(hitM / 2) }));
    g.append(S('circle', { class: 'ccr-sld', cx: f(p[0]), cy: f(p[1]), r: 7 }));
    if (ptT) g.addEventListener('click', () => ctx.act('pick', { index: i }));
    svg.append(part(g, 'point', i, 'figure', { hit: ptT }));
    if (v.names === false || !nm[i]) return;
    // the name sits away from the middle of the points (above when there is one point), clear of any line through it
    let ux = p[0] - cx, uy = p[1] - cy; const L = Math.hypot(ux, uy);
    if (L < 1) { ux = -0.5; uy = -1; } const LL = Math.hypot(ux, uy); ux /= LL; uy /= LL;
    const through = lines.slice(0, shown).filter((l) => l[0] === i || l[1] === i);
    if (through.length) { // turn the name off the line: put it on the line's normal, the side away from the middle
      const [a, b] = through[0], q = pts[a === i ? b : a], dl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      let nx = -(q[1] - p[1]) / dl, ny = (q[0] - p[0]) / dl; if (ny > 0) { nx = -nx; ny = -ny; } ux = nx; uy = ny;
    }
    const o = 14 + fs * 0.6;
    svg.append(part(S('text', { class: 'ccr-slt', x: f(p[0] + ux * o), y: f(p[1] + uy * o + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(nm[i])), 'label', i, 'text'));
  });
  const kinds = lines.slice(0, shown).map((l) => l[2] || 'segment');
  svg.setAttribute('aria-label', `${n} named points${kinds.length ? `, ${kinds.join(', ')}` : ''}`);
  ctx.el.append(svg);

  const pick = ({ index } = {}) => ({ value: { index }, target: { part: ptT ? 'point' : 'line', index } });
  const pool = () => (ptT ? pts.map((_, i) => i) : lines.slice(0, shown).map((_, i) => i));
  return {
    verbs: { pick },
    candidates(verb, ans) {
      const want = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: want }, ...pool().filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))];
    },
    reveal(answer) { return [{ part: ptT ? 'point' : 'line', index: answer && typeof answer === 'object' ? answer.index : answer }]; },
    moves: {
      // draw: the next lines (to count, default one more) grow out from their first point, one after another
      async draw(a = {}) {
        const to = Math.min(lines.length, Number.isInteger(a.count) ? a.count : shown + 1);
        if (to <= shown) return;
        const k = kit(ctx);
        ctx.set({ shown: to });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll('.ccr-slgrow')].slice(shown, to);
        await Promise.all(els.map((el, i) => {
          el.style.transformOrigin = el.dataset.from.split(' ').map((x) => `${x}px`).join(' ');
          return k.done(k.anim(el, [{ scale: '0', opacity: 0 }, { scale: '0.15', opacity: 1, offset: 0.15 }, { scale: '1', opacity: 1 }],
            { duration: k.D('draw'), delay: i * k.D('typeGap'), easing: k.E('out') }));
        }));
      },
    },
  };
}

// shape-polygon - plane polygons with no grid. polygon: a regular polygon of 3 to 12 sides (flat at the bottom) or
// the polygon through the given points, vertices named A, B, C.. ; row: regular polygons side by side, each with its
// side count under it; cut: the polygon cut along a line into two pieces that move apart along the cut's normal.
// Model space 560 x 416: x 0 to 10, y 0 to 7 (y up), 48 a unit, a 40 margin (row: 140 a shape, 560 high band).
// Parts: side[i], vertex[i], label[i], face; row: piece[k], label[k]; cut: piece[0, 1], cut-line, vertex, label.
// Verbs: pick a side, a vertex or a piece (tap). Move (cut): cut - the cut is drawn, then the pieces part.

import { kit } from '../../packs/motion/kit.js';
import { NAMES, band } from '../shape-line/draw.js';

const W = 560, H = 416, U = 48, M = 40, GAP = 34;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-sp{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sp .ccr-sps{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-sp .ccr-spf{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-board .ccr-sp .ccr-spside${REST}{--p-edge:var(--ccr-ink);--p-width:4}
.ccr-board .ccr-sp .ccr-spface${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-tint);--p-width:0}
.ccr-board .ccr-sp .ccr-spface.ccr-spnone${REST}{--p-fill:var(--ccr-surface)}
.ccr-board .ccr-sp .ccr-sppc${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-base);--p-width:4}
.ccr-board .ccr-sp .ccr-spcut${REST}{--p-edge:var(--ccr-muted);--p-width:3}
.ccr-sp .ccr-spcut .ccr-sps{stroke-dasharray:12 10}
.ccr-board .ccr-sp .ccr-spvx${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:0}
.ccr-sp .ccr-sphit{fill:none;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-sp .ccr-sphitc{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-sp [data-pick]{cursor:pointer}
.ccr-sp .ccr-sppose{transform-box:view-box}
.ccr-sp .ccr-spt{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
`;

const f = (n) => +Number(n).toFixed(2);
const path = (ps) => `M${ps.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
/** A regular polygon of n sides about (cx, cy) with circumradius r, its bottom side flat. */
export const regular = (n, cx, cy, r) => Array.from({ length: n }, (_, i) => {
  const a = Math.PI / 2 + Math.PI / n - (2 * Math.PI * i) / n; // bottom-left first, then round anticlockwise as seen
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
/** The part of a polygon on one side of the line a-b (s = 1 left, -1 right): Sutherland-Hodgman on a half plane. */
function clip(ps, a, b, s) {
  const side = (p) => s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const out = [];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length], sp = side(p), sq = side(q);
    if (sp >= -1e-9) out.push(p);
    if ((sp > 1e-9 && sq < -1e-9) || (sp < -1e-9 && sq > 1e-9)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

export function draw(ctx) {
  const v = ctx.values, S = ctx.s, vid = ctx.variant || ctx.variantId || '';
  const isRow = vid === 'row' || (Array.isArray(v.row) && v.row.length && !v.cut);
  const isCut = !isRow && (vid === 'cut' || Array.isArray(v.cut));
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const t = v.tap || 'none';
  const txt = (svg, x, y, s, name, i) => svg.append(part(S('text', { class: 'ccr-spt', x: f(x), y: f(y + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(s)), name, i, 'text'));

  if (isRow) {
    const row = (Array.isArray(v.row) && v.row.length ? v.row : [3, 4, 5, 6]).map((n) => Math.max(3, Math.min(12, Math.round(n) || 3)));
    const cell = 150, RW = cell * row.length, RH = 150 + fs * 2;
    const svg = ctx.svg(RW, RH);
    svg.setAttribute('class', 'ccr-sp'); svg.setAttribute('role', 'img'); if (v.hue) svg.dataset.hue = v.hue;
    row.forEach((n, k) => {
      const cx = cell * k + cell / 2, ps = regular(n, cx, 78, 62);
      const g = S('g', { class: 'ccr-sppc', 'data-pick': t === 'piece' ? '' : null }, S('path', { class: 'ccr-spf', d: path(ps) }));
      if (t === 'piece') g.addEventListener('click', () => ctx.act('pick', { index: k }));
      svg.append(part(g, 'piece', k, 'figure', { hit: t === 'piece' }));
      txt(svg, cx, 150 + fs * 0.6, String(n), 'label', k);
    });
    svg.setAttribute('aria-label', `Regular polygons of ${row.join(', ')} sides`);
    ctx.el.append(svg);
    return api(row.map((_, i) => i), 'piece');
  }

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sp'); svg.setAttribute('role', 'img'); if (v.hue) svg.dataset.hue = v.hue;
  const raw = (Array.isArray(v.points) ? v.points : []).filter((p) => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite));
  const n0 = Math.max(3, Math.min(12, Math.round(v.sides) || 5));
  let ps = raw.length >= 3 ? raw.map(([x, y]) => [M + x * U, M + (7 - y) * U]) : regular(n0, W / 2, H / 2 + (n0 % 2 ? 14 : 0), 168);
  const n = ps.length;
  const cx = ps.reduce((s, p) => s + p[0], 0) / n, cy = ps.reduce((s, p) => s + p[1], 0) / n;

  const names = () => {
    if (v.names === false) return;
    const o = 14 + fs * 0.6;
    ps.forEach((p, i) => {
      const dx = p[0] - cx, dy = p[1] - cy, L = Math.hypot(dx, dy) || 1;
      txt(svg, p[0] + (dx / L) * o, p[1] + (dy / L) * o, NAMES[i] || '', 'label', i);
    });
  };
  const vertices = (into) => ps.forEach((p, i) => {
    const vt = t === 'vertex';
    const g = S('g', { class: 'ccr-spvx', 'data-pick': vt ? '' : null, style: '--p-radius:50%' });
    if (vt) { g.append(S('circle', { class: 'ccr-sphitc', cx: f(p[0]), cy: f(p[1]), r: f(hitM / 2) })); g.addEventListener('click', () => ctx.act('pick', { index: i })); }
    g.append(S('circle', { class: 'ccr-spf', cx: f(p[0]), cy: f(p[1]), r: 6 }));
    into.append(part(g, 'vertex', i, 'figure', { hit: vt }));
  });

  if (isCut) {
    const cp = (Array.isArray(v.cut) ? v.cut : []).filter((p) => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite)).map(([x, y]) => [M + x * U, M + (7 - y) * U]);
    const [a, b] = cp.length === 2 ? cp : [[cx, M], [cx, H - M]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const pieces = [clip(ps, a, b, 1), clip(ps, a, b, -1)];
    // each piece moves out along the normal, away from the cut (piece 0 is on the left of a to b)
    const sgn = [1, -1];
    pieces.forEach((pc, k) => {
      if (pc.length < 3) return;
      const dx = sgn[k] * nx * GAP, dy = sgn[k] * ny * GAP;
      const g = S('g', { class: 'ccr-sppc', 'data-pick': t === 'piece' ? '' : null }, S('path', { class: 'ccr-spf', d: path(pc) }));
      if (t === 'piece') g.addEventListener('click', () => ctx.act('pick', { index: k }));
      const pose = S('g', { class: 'ccr-sppose', 'data-dx': f(dx), 'data-dy': f(dy), style: v.apart ? `translate:${f(dx)}px ${f(dy)}px` : null }, part(g, 'piece', k, 'figure', { hit: t === 'piece' }));
      svg.append(pose);
    });
    const ext = (p, q) => [p[0] + (p[0] - q[0]) / L * 30, p[1] + (p[1] - q[1]) / L * 30];
    svg.append(part(S('g', { class: 'ccr-spcut', style: v.apart ? 'opacity:0' : null }, S('path', { class: 'ccr-sps', d: `M${ext(a, b).map(f).join(' ')}L${ext(b, a).map(f).join(' ')}` })), 'cut-line', 0, 'figure'));
    if (!v.apart) { vertices(svg); names(); }
    svg.setAttribute('aria-label', `A ${n}-sided shape cut into two pieces${v.apart ? ', moved apart' : ''}`);
    ctx.el.append(svg);
    const out = api([0, 1], 'piece');
    out.moves = {
      // cut: the cut line is drawn along its length, then the two pieces move apart from it
      async cut() {
        if (v.apart) return;
        const k = kit(ctx);
        if (!k.reduced) {
          const line = svg.querySelector('.ccr-spcut'), lab = [...svg.querySelectorAll('.ccr-spvx,.ccr-spt')];
          line.style.transformBox = 'view-box'; line.style.transformOrigin = `${f(a[0])}px ${f(a[1])}px`;
          await k.done(k.anim(line, [{ scale: '0' }, { scale: '1' }], { duration: k.D('draw'), easing: k.E('out'), fill: 'forwards' }));
          lab.forEach((el) => k.anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: k.D('enter'), fill: 'forwards' }));
          await Promise.all([...svg.querySelectorAll('.ccr-sppose')].map((el) =>
            k.done(k.anim(el, [{ translate: '0 0' }, { translate: `${el.dataset.dx}px ${el.dataset.dy}px` }], { duration: k.D('morph'), easing: k.E('move'), fill: 'forwards' }))));
          k.anim(line, [{ opacity: 1 }, { opacity: 0 }], { duration: k.D('enter'), fill: 'forwards' });
          await k.wait(k.D('enter'));
        }
        ctx.set({ apart: true });
      },
    };
    return out;
  }

  svg.append(part(S('g', { class: `ccr-spface${v.face === false ? ' ccr-spnone' : ''}` }, S('path', { class: 'ccr-spf', d: path(ps) })), 'face', 0, 'figure'));
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % n], d = `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, st = t === 'side';
    const g = S('g', { class: 'ccr-spside', 'data-pick': st ? '' : null });
    if (st) { g.append(S('path', { class: 'ccr-sphitc', d: band(d, hitM) })); g.addEventListener('click', () => ctx.act('pick', { index: i })); }
    g.append(S('path', { class: 'ccr-sps', d }));
    svg.append(part(g, 'side', i, 'figure', { hit: st }));
  });
  vertices(svg); names();
  svg.setAttribute('aria-label', `A ${raw.length >= 3 ? '' : 'regular '}polygon of ${n} sides`);
  ctx.el.append(svg);
  return api(ps.map((_, i) => i), t === 'vertex' ? 'vertex' : 'side');

  function api(pool, name) {
    return {
      verbs: { pick: ({ index } = {}) => ({ value: { index }, target: { part: name, index } }) },
      candidates(verb, ans) {
        const want = ans && typeof ans === 'object' ? ans.index : ans;
        return [{ index: want }, ...pool.filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))];
      },
      reveal(answer) { return [{ part: name, index: answer && typeof answer === 'object' ? answer.index : answer }]; },
    };
  }
}

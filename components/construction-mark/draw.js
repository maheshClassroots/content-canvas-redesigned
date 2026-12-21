// construction-mark - a figure from points and sides, with the marks geometry uses: equal-side ticks, angle arcs,
// right-angle squares, parallel arrows and dimension lines. Model space 560 x 416: x 0 to 10, y 0 to 7 (y up),
// 48 a unit, a 40 margin. It draws its own figure (it cannot mark another component's parts).
// Parts: side[i] (sides in order), angle[p] (at point p, between its first two sides), point[p], label[p] (A, B..),
// mark[k] (every mark in order: ticks, arcs, rights, arrows, dims), dim-label[k] (each dimension's length).
// Verbs: pick a side (tap: side) or an angle (tap: angle). Move: mark { count } draws marks in, up to count.

import { kit } from '../../packs/motion/kit.js';

const W = 560, H = 416, U = 48, M = 40;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-cm{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-cm .ccr-cmf{fill:var(--h-tint);stroke:none}
.ccr-cm .ccr-cms,.ccr-cm .ccr-cmk,.ccr-cm .ccr-cma{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-board .ccr-cm .ccr-cmside${REST}{--p-edge:var(--ccr-ink);--p-width:3}
.ccr-board .ccr-cm .ccr-cmang${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-tint);--p-width:0}
.ccr-cm .ccr-cmang .ccr-cma{fill:var(--p-fill);}
.ccr-board .ccr-cm .ccr-cmmk${REST}{--p-edge:var(--h-base);--p-width:3.5}
.ccr-cm .ccr-cmhit{fill:none;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-cm .ccr-cmhitc{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-cm [data-pick]{cursor:pointer}
.ccr-cm .ccr-cmt{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-cm .ccr-cmd{fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-cm .ccr-cmp{fill:var(--ccr-ink)}
`;

const f = (n) => +Number(n).toFixed(2);
const P2 = (l) => (Array.isArray(l) ? l.filter((p) => Array.isArray(p) && p.length >= 1) : []);

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-cm');
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const raw = P2(v.points).filter((p) => p.length === 2 && p.every(Number.isFinite));
  const pts = (raw.length >= 2 ? raw : [[1, 1], [8, 1], [8, 6]]).map(([x, y]) => [M + x * U, M + (7 - y) * U]);
  const n = pts.length;
  const sides = P2(v.sides).filter((s) => s.length === 2 && s.every((i) => Number.isInteger(i) && i >= 0 && i < n));
  const SD = sides.length ? sides : pts.map((_, i) => [i, (i + 1) % n]).slice(0, n === 2 ? 1 : n);
  const cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; };
  const nb = (p) => SD.filter((s) => s.includes(p)).map((s) => (s[0] === p ? s[1] : s[0])).slice(0, 2);

  if (!sides.length && n > 2) svg.append(S('path', { class: 'ccr-cmf', d: `M${pts.map((p) => p.map(f).join(' ')).join('L')}Z` }));

  // angles under the sides (a light wedge, the pick area when tap: angle)
  const angT = v.tap === 'angle', sideT = v.tap === 'side';
  const angles = [];
  pts.forEach((p, i) => {
    const q = nb(i); if (q.length < 2) return;
    const [ax, ay] = unit(p, pts[q[0]]), [bx, by] = unit(p, pts[q[1]]), r = 34;
    const sweep = ax * by - ay * bx > 0 ? 1 : 0;
    const g = S('g', { class: 'ccr-cmang', 'data-pick': angT ? '' : null },
      S('path', { class: 'ccr-cma', d: `M${f(p[0])} ${f(p[1])}L${f(p[0] + ax * r)} ${f(p[1] + ay * r)}A${r} ${r} 0 0 ${sweep} ${f(p[0] + bx * r)} ${f(p[1] + by * r)}Z` }));
    if (angT) {
      const mx = ax + bx, my = ay + by, L = Math.hypot(mx, my) || 1;
      g.append(S('circle', { class: 'ccr-cmhitc', cx: f(p[0] + (mx / L) * hitM * 0.5), cy: f(p[1] + (my / L) * hitM * 0.5), r: f(hitM / 2) }));
      g.addEventListener('click', () => ctx.act('pick', { index: i }));
    }
    svg.append(part(g, 'angle', i, 'figure', { hit: angT }));
    angles.push(i);
  });

  SD.forEach(([a, b], i) => {
    const d = `M${f(pts[a][0])} ${f(pts[a][1])}L${f(pts[b][0])} ${f(pts[b][1])}`;
    const g = S('g', { class: 'ccr-cmside', 'data-pick': sideT ? '' : null }, S('path', { class: 'ccr-cmhit', d, 'stroke-width': f(hitM) }), S('path', { class: 'ccr-cms', d }));
    if (sideT) g.addEventListener('click', () => ctx.act('pick', { index: i }));
    svg.append(part(g, 'side', i, 'figure', { hit: sideT }));
  });

  // marks, in one order: ticks, arcs, rights, arrows, dims
  const marks = [];
  const mk = (d, extra) => marks.push({ d, extra });
  for (const [s, k = 1] of P2(v.ticks)) {
    const sd = SD[s]; if (!sd) continue;
    const a = pts[sd[0]], b = pts[sd[1]], [ux, uy] = unit(a, b), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let d = '';
    for (let j = 0; j < k; j++) { const o = (j - (k - 1) / 2) * 9, x = mx + ux * o, y = my + uy * o; d += `M${f(x - uy * 13)} ${f(y + ux * 13)}L${f(x + uy * 13)} ${f(y - ux * 13)}`; }
    mk(d);
  }
  for (const [p, k = 1, lab] of P2(v.arcs)) {
    const q = nb(p); if (q.length < 2) continue;
    const c = pts[p], [ax, ay] = unit(c, pts[q[0]]), [bx, by] = unit(c, pts[q[1]]), sweep = ax * by - ay * bx > 0 ? 1 : 0;
    let d = '';
    for (let j = 0; j < k; j++) { const r = 26 + j * 7; d += `M${f(c[0] + ax * r)} ${f(c[1] + ay * r)}A${r} ${r} 0 0 ${sweep} ${f(c[0] + bx * r)} ${f(c[1] + by * r)}`; }
    let txt = null;
    if (lab) { const mx = ax + bx, my = ay + by, L = Math.hypot(mx, my) || 1, r = 40 + k * 7 + fs * 0.6; txt = [c[0] + (mx / L) * r, c[1] + (my / L) * r + fs * 0.35, String(lab)]; }
    mk(d, txt);
  }
  for (const p of (Array.isArray(v.rights) ? v.rights : [])) {
    const q = nb(p); if (q.length < 2) continue;
    const c = pts[p], [ax, ay] = unit(c, pts[q[0]]), [bx, by] = unit(c, pts[q[1]]), s = 18;
    mk(`M${f(c[0] + ax * s)} ${f(c[1] + ay * s)}L${f(c[0] + (ax + bx) * s)} ${f(c[1] + (ay + by) * s)}L${f(c[0] + bx * s)} ${f(c[1] + by * s)}`);
  }
  for (const [s, k = 1] of P2(v.arrows)) {
    const sd = SD[s]; if (!sd) continue;
    const a = pts[sd[0]], b = pts[sd[1]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let [ux, uy] = unit(a, b);
    if (ux < -1e-6 || (Math.abs(ux) <= 1e-6 && uy > 0)) { ux = -ux; uy = -uy; } // parallel sides' chevrons all point one way
    let d = '';
    for (let j = 0; j < k; j++) { const o = (j - (k - 1) / 2) * 10 + 5, x = mx + ux * o, y = my + uy * o; d += `M${f(x - ux * 10 - uy * 8)} ${f(y - uy * 10 + ux * 8)}L${f(x)} ${f(y)}L${f(x - ux * 10 + uy * 8)} ${f(y - uy * 10 - ux * 8)}`; }
    mk(d);
  }
  for (const [s, lab] of P2(v.dims)) {
    const sd = SD[s]; if (!sd) continue;
    const a = pts[sd[0]], b = pts[sd[1]], [ux, uy] = unit(a, b);
    let nx = -uy, ny = ux;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const o = 26, A = [a[0] + nx * o, a[1] + ny * o], B = [b[0] + nx * o, b[1] + ny * o], h = 9;
    const d = `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}M${f(A[0] - nx * h)} ${f(A[1] - ny * h)}L${f(A[0] + nx * h)} ${f(A[1] + ny * h)}M${f(B[0] - nx * h)} ${f(B[1] - ny * h)}L${f(B[0] + nx * h)} ${f(B[1] + ny * h)}`;
    const r = o + fs * 0.9;
    mk(d, [mx + nx * r, my + ny * r + fs * 0.35, String(lab ?? ''), true]);
  }
  const shown = Number.isInteger(v.shown) && v.shown >= 0 ? Math.min(v.shown, marks.length) : marks.length;
  const markEls = [];
  marks.forEach((m, k) => {
    if (k >= shown) return;
    const g = S('g', { class: 'ccr-cmmkg' }, part(S('path', { class: 'ccr-cmk ccr-cmmk', d: m.d }), 'mark', k, 'figure'));
    if (m.extra && m.extra[2]) g.append(part(S('text', { class: 'ccr-cmd', x: f(m.extra[0]), y: f(m.extra[1]), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(m.extra[2])), m.extra[3] ? 'dim-label' : 'angle-label', k, 'text'));
    svg.append(g); markEls.push(g);
  });

  // points and names
  pts.forEach((p, i) => {
    svg.append(part(S('circle', { class: 'ccr-cmp', cx: f(p[0]), cy: f(p[1]), r: 4 }), 'point', i, 'figure'));
    if (v.names === false) return;
    const [ux, uy] = unit([cx, cy], p), o = 14 + fs * 0.6;
    svg.append(part(S('text', { class: 'ccr-cmt', x: f(p[0] + ux * o), y: f(p[1] + uy * o + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text('ABCDEF'[i])), 'label', i, 'text'));
  });
  svg.setAttribute('aria-label', `A figure with ${n} points and ${marks.length} marks`);
  ctx.el.append(svg);

  const pick = ({ index } = {}) => ({ value: { index }, target: { part: v.tap === 'angle' ? 'angle' : 'side', index } });
  const pool = () => (v.tap === 'angle' ? angles : SD.map((_, i) => i));
  return {
    verbs: { pick },
    candidates(verb, ans) {
      const want = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: want }, ...pool().filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))];
    },
    reveal(answer) {
      const i = answer && typeof answer === 'object' ? answer.index : answer;
      return [{ part: v.tap === 'angle' ? 'angle' : 'side', index: i }];
    },
    moves: {
      // mark: the next marks (to count, default one more) are drawn in, rising into place one after another
      async mark(a = {}) {
        const to = Math.min(marks.length, Number.isInteger(a.count) ? a.count : shown + 1);
        if (to <= shown) return;
        const k = kit(ctx);
        ctx.set({ shown: to });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll('.ccr-cmmkg')].slice(shown, to);
        await k.typeIn(els);
      },
    },
  };
}

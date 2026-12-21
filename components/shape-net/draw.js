// shape-net - the net of a cuboid (a cube when length = width = height), laid flat as a cross: the base in the
// middle, front below it, back above it with the top on the back, left and right beside the base. The fold lines
// (hinges) are dashed. folded draws the solid obliquely (front, top and right faces seen).
// Model space 560 x 416. Parts: face[0 base, 1 front, 2 right, 3 back, 4 left, 5 top], hinge[k], word[face].
// Verbs: pick a face (tap: face). Move: fold - the flaps fold up on their hinges, then the solid stands.

import { kit } from '../../packs/motion/kit.js';

const W = 560, H = 416;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const WORDS = ['base', 'front', 'right', 'back', 'left', 'top'];

export const css = `
.ccr-sn{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sn .ccr-snf{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-board .ccr-sn .ccr-snface${REST}{--p-fill:var(--h-tint);--p-edge:var(--ccr-ink);--p-width:3.5}
.ccr-board .ccr-sn .ccr-snface.ccr-snbase${REST}{--p-fill:var(--h-fill);--p-edge:var(--ccr-ink)}
.ccr-board .ccr-sn .ccr-snface.ccr-snside${REST}{--p-fill:var(--h-fill);--p-edge:var(--ccr-ink)}
.ccr-sn .ccr-snh{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:10 8;stroke-linecap:round}
.ccr-board .ccr-sn .ccr-snhinge${REST}{--p-edge:var(--ccr-surface);--p-width:2.5}
.ccr-sn [data-pick]{cursor:pointer}
.ccr-sn .ccr-snpose{transform-box:view-box}
.ccr-sn .ccr-snw{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
`;

const f = (n) => +Number(n).toFixed(2);
const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const cl = (n) => Math.max(1, Math.min(6, Math.round(n) || 2));
  const a = cl(v.length), b = cl(v.width), c = cl(v.height);
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sn'); svg.setAttribute('role', 'img'); if (v.hue) svg.dataset.hue = v.hue;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const t = v.tap === 'face';
  const face = (i, d, cx, cy, extra = '') => {
    const g = S('g', { class: `ccr-snface${i === 0 ? ' ccr-snbase' : ''}${extra}`, 'data-pick': t ? '' : null }, S('path', { class: 'ccr-snf', d }));
    if (v.words) g.append(part(S('text', { class: 'ccr-snw', x: f(cx), y: f(cy + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(WORDS[i])), 'word', i, 'text'));
    if (t) g.addEventListener('click', () => ctx.act('pick', { index: i }));
    return part(g, 'face', i, 'figure', { hit: t });
  };

  if (v.folded) {
    // oblique: the front true, the depth back up and to the right at half scale
    const k = 0.5 * Math.SQRT1_2, u = Math.min((W - 80) / (a + b * k), (H - 60) / (c + b * k));
    const dx = b * k * u, dy = b * k * u, fw = a * u, fh = c * u;
    const x0 = (W - fw - dx) / 2, y0 = (H - fh - dy) / 2 + dy;
    const F = [[x0, y0], [x0 + fw, y0], [x0 + fw, y0 + fh], [x0, y0 + fh]];
    const pth = (ps) => `M${ps.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
    svg.append(face(5, pth([F[0], F[1], [F[1][0] + dx, F[1][1] - dy], [F[0][0] + dx, F[0][1] - dy]]), x0 + fw / 2 + dx / 2, y0 - dy / 2));
    svg.append(face(2, pth([F[1], [F[1][0] + dx, F[1][1] - dy], [F[2][0] + dx, F[2][1] - dy], F[2]]), x0 + fw + dx / 2, y0 + fh / 2 - dy / 2, ' ccr-snside'));
    svg.append(face(1, pth(F), x0 + fw / 2, y0 + fh / 2));
    svg.setAttribute('aria-label', `A ${a === b && b === c ? 'cube' : 'cuboid'} folded up from its net`);
    ctx.el.append(svg);
    return api();
  }

  const u = Math.min((W - 80) / (2 * c + a), (H - 40) / (2 * b + 2 * c));
  const x0 = (W - (2 * c + a) * u) / 2, y0 = (H - (2 * b + 2 * c) * u) / 2;
  const X = (n) => x0 + n * u, Y = (n) => y0 + n * u;
  const R = (i, x, y, w, h) => face(i, rect(X(x), Y(y), w * u, h * u), X(x + w / 2), Y(y + h / 2));
  // each flap sits in a pose group pinned at its hinge; the top rides on the back
  const pose = (ox, oy, axis, ...kids) => S('g', { class: 'ccr-snpose', 'data-axis': axis, style: `transform-origin:${f(ox)}px ${f(oy)}px` }, ...kids);
  svg.append(R(0, c, b + c, a, b));
  svg.append(pose(X(c), Y(2 * b + c), 'y', R(1, c, 2 * b + c, a, c)));
  svg.append(pose(X(c + a), Y(b + c), 'x', R(2, c + a, b + c, c, b)));
  svg.append(pose(X(c), Y(b + c), 'x', R(4, 0, b + c, c, b)));
  svg.append(pose(X(c), Y(b + c), 'y', R(3, c, b, a, c), R(5, c, 0, a, b)));
  const hinges = [[c, b + c, c + a, b + c], [c, 2 * b + c, c + a, 2 * b + c], [c, b + c, c, 2 * b + c], [c + a, b + c, c + a, 2 * b + c], [c, b, c + a, b]];
  hinges.forEach(([x1, y1, x2, y2], k) => svg.append(part(S('g', { class: 'ccr-snhinge' }, S('path', { class: 'ccr-snh', d: `M${f(X(x1))} ${f(Y(y1))}L${f(X(x2))} ${f(Y(y2))}` })), 'hinge', k, 'figure')));
  svg.setAttribute('aria-label', `The net of a ${a === b && b === c ? 'cube' : 'cuboid'}: six faces, base in the middle`);
  ctx.el.append(svg);
  const out = api();
  out.moves = {
    // fold: each flap turns up on its hinge (seen from above it narrows onto the hinge), the top last; the solid stands
    async fold() {
      const k = kit(ctx);
      if (!k.reduced) {
        const poses = [...svg.querySelectorAll('.ccr-snpose')];
        await Promise.all(poses.map((el, i) => k.done(k.anim(el, [{ scale: '1 1', opacity: 1 }, { scale: el.dataset.axis === 'x' ? '0.12 1' : '1 0.12', opacity: 0.85 }],
          { duration: k.D('morph'), delay: i * k.D('typeGap'), easing: k.E('move'), fill: 'forwards' }))));
        k.anim(svg, [{ opacity: 1 }, { opacity: 0 }], { duration: k.D('enter'), fill: 'forwards' });
        await k.wait(k.D('enter'));
      }
      ctx.set({ folded: true });
      if (k.reduced) return;
      const now = ctx.el.querySelector('.ccr-sn');
      await k.done(k.anim(now, [{ opacity: 0, scale: '0.94' }, { opacity: 1, scale: '1' }], { duration: k.D('enter'), easing: k.E('out') }));
    },
  };
  return out;

  function api() {
    return {
      verbs: { pick: ({ index } = {}) => ({ value: { index }, target: { part: 'face', index } }) },
      candidates(verb, ans) {
        const want = ans && typeof ans === 'object' ? ans.index : ans;
        return [{ index: want }, ...[0, 1, 2, 3, 4, 5].filter((i) => i !== want && (!v.folded || [1, 2, 5].includes(i))).slice(0, 2).map((index) => ({ index }))];
      },
      reveal(answer) { return [{ part: 'face', index: answer && typeof answer === 'object' ? answer.index : answer }]; },
    };
  }
}

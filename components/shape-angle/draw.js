// shape-angle - one angle: two arms from a vertex B, the first arm to C along the right, the turned arm to A,
// the turn between them as a wedge with an arc (a square at 90), the size in degrees and the kind in words.
// Model space 560 x 300 (vertex near the bottom) for angles up to 180, 560 x 500 (vertex in the middle) past it.
// Parts: arm[0] (BC), arm[1] (BA), vertex[0], angle[0] (the wedge), label (A, B, C), size, kind.
// Verbs: pick an arm, the vertex or the angle (tap). Move: open { deg } - the turned arm sweeps round.

import { kit } from '../../packs/motion/kit.js';
import { head, band } from '../shape-line/draw.js';

const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-sa{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sa .ccr-sas{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-sa .ccr-sah{fill:var(--p-edge);stroke:none}
.ccr-sa .ccr-saw{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-sa .ccr-saarm${REST}{--p-edge:var(--ccr-ink);--p-width:4}
.ccr-board .ccr-sa .ccr-saang${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-sa .ccr-savx${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:0}
.ccr-sa .ccr-sahit{fill:none;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-sa .ccr-sahitc{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-sa [data-pick]{cursor:pointer}
.ccr-sa .ccr-sapose{transform-box:view-box}
.ccr-sa .ccr-sat{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-sa .ccr-sad{fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
`;

const f = (n) => +Number(n).toFixed(2);
export const kindOf = (d) => (d < 90 ? 'acute' : d === 90 ? 'right' : d < 180 ? 'obtuse' : d === 180 ? 'straight' : 'reflex');

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const deg = Math.max(1, Math.min(359, Math.round(Number.isFinite(v.shown) && v.shown > 0 ? v.shown : Number.isFinite(v.deg) ? v.deg : 50)));
  const big = deg > 180 || (Number.isFinite(v.deg) && v.deg > 180);
  const W = 560, H = big ? 500 : 300, R = big ? 215 : 205;
  // up to 180 the vertex sits so the drawing is centred across (an acute angle leaves no empty left half)
  const bx = (d) => (d > 180 ? 280 : 280 - (Math.min(0, Math.cos((d * Math.PI) / 180)) * R + R) / 2);
  const B = big ? [280, 250] : [f(bx(deg)), 236];
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sa');
  svg.setAttribute('role', 'img');
  if (v.hue) svg.dataset.hue = v.hue;
  const part = (el, name, index, kind, extra = {}) => { ctx.part(el, { name, index, kind, ...extra }); return el; };
  const t = v.tap || 'none';
  const at = (a, r) => [B[0] + Math.cos((a * Math.PI) / 180) * r, B[1] - Math.sin((a * Math.PI) / 180) * r];
  // straight and acute angles at the vertex sit with the first arm reaching right from it; up to 180 the vertex is centred
  const C = at(0, R), A = at(deg, R);

  // the turn: a wedge with its arc, or the square at 90
  const r = deg === 90 ? 34 : 54;
  const wedge = deg === 90
    ? `M${f(B[0])} ${f(B[1])}L${f(B[0] + r)} ${f(B[1])}L${f(B[0] + r)} ${f(B[1] - r)}L${f(B[0])} ${f(B[1] - r)}Z`
    : `M${f(B[0])} ${f(B[1])}L${f(B[0] + r)} ${f(B[1])}A${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${f(at(deg, r)[0])} ${f(at(deg, r)[1])}Z`;
  const ga = S('g', { class: 'ccr-saang', 'data-pick': t === 'angle' ? '' : null }, S('path', { class: 'ccr-saw', d: wedge }));
  if (t === 'angle') {
    const m = at(deg / 2, Math.max(r * 0.6, hitM * 0.5));
    ga.append(S('circle', { class: 'ccr-sahitc', cx: f(m[0]), cy: f(m[1]), r: f(hitM / 2) }));
    ga.addEventListener('click', () => ctx.act('pick', { index: 0 }));
  }
  svg.append(part(ga, 'angle', 0, 'figure', { hit: t === 'angle' }));

  // the arms: the first along the right, the turned one in a pose group that the open move rotates about B
  const arm = (P, k) => {
    const ux = (P[0] - B[0]) / R, uy = (P[1] - B[1]) / R, d = `M${f(B[0])} ${f(B[1])}L${f(P[0])} ${f(P[1])}`;
    const g = S('g', { class: 'ccr-saarm', 'data-pick': t === 'arm' ? '' : null });
    if (t === 'arm') g.append(S('path', { class: 'ccr-sahitc', d: band(d, hitM) }));
    g.append(S('path', { class: 'ccr-sas', d }), S('path', { class: 'ccr-sah', d: head([P[0] + ux * 14, P[1] + uy * 14], ux, uy) }));
    if (t === 'arm') g.addEventListener('click', () => ctx.act('pick', { index: k }));
    return part(g, 'arm', k, 'figure', { hit: t === 'arm' });
  };
  svg.append(arm(C, 0));
  const pose = S('g', { class: 'ccr-sapose', style: `transform-origin:${B[0]}px ${B[1]}px` }, arm(A, 1));
  svg.append(pose);

  const gv = S('g', { class: 'ccr-savx', 'data-pick': t === 'vertex' ? '' : null, style: '--p-radius:50%' });
  if (t === 'vertex') { gv.append(S('circle', { class: 'ccr-sahitc', cx: B[0], cy: B[1], r: f(hitM / 2) })); gv.addEventListener('click', () => ctx.act('pick', { index: 0 })); }
  gv.append(S('circle', { class: 'ccr-saw', cx: B[0], cy: B[1], r: 7 }));
  svg.append(part(gv, 'vertex', 0, 'figure', { hit: t === 'vertex' }));

  const txt = (cls, x, y, s, name, i) => svg.append(part(S('text', { class: cls, x: f(x), y: f(y + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(s)), name, i, 'text'));
  if (v.names !== false) {
    const o = 14 + fs * 0.6;
    const lab = (a, P, s, i) => { const n = at(a + 90, 1), q = [n[0] - B[0], n[1] - B[1]]; txt('ccr-sat', P[0] + q[0] * o * (a === 0 ? -1 : 1), P[1] + q[1] * o * (a === 0 ? -1 : 1), s, 'label', i); };
    lab(deg, A, 'A', 0);
    // B goes outside the turn: opposite the middle of the wedge
    const m = at(deg / 2 + 180, o + 4); txt('ccr-sat', m[0], m[1], 'B', 'label', 1);
    lab(0, C, 'C', 2);
  }
  if (v.size) { const m = at(deg / 2, r + 16 + fs * 1.3); txt('ccr-sad', m[0], m[1], `${deg}°`, 'size', 0); }
  if (v.kind) {
    const s = kindOf(deg);
    // past 180 the word sits in the turn, past the size; else under the first arm, where nothing is drawn
    const m = deg > 180 ? at(deg / 2, r + 16 + fs * (v.size ? 3.4 : 1.3)) : [B[0] + R * 0.5, B[1] + fs * 1.5];
    txt('ccr-sad', m[0], m[1], s, 'kind', 0);
  }
  svg.setAttribute('aria-label', `An angle of ${deg} degrees, ${kindOf(deg)}`);
  ctx.el.append(svg);

  const pick = ({ index } = {}) => ({ value: { index }, target: { part: t === 'none' ? 'angle' : t, index } });
  return {
    verbs: { pick },
    candidates(verb, ans) {
      const want = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: want }, ...(t === 'arm' ? [{ index: 1 - want }] : [])];
    },
    reveal(answer) { return [{ part: t === 'none' ? 'angle' : t, index: answer && typeof answer === 'object' ? answer.index : answer }]; },
    moves: {
      // open: the turned arm (A) sweeps round the vertex to the new size; the wedge and words follow at the end
      async open(a = {}) {
        const to = Math.max(1, Math.min(359, Math.round(a.deg)));
        if (!Number.isFinite(to) || to === deg) return;
        const k = kit(ctx);
        if (!k.reduced) {
          const fade = [...svg.querySelectorAll('.ccr-saang,.ccr-sad')];
          fade.forEach((el) => k.anim(el, [{ opacity: 1 }, { opacity: 0.25 }], { duration: k.D('enter'), fill: 'forwards' }));
          await k.done(k.anim(pose, [{ rotate: '0deg' }, { rotate: `${deg - to}deg` }], { duration: k.D('draw') * 1.6, easing: k.E('move'), fill: 'forwards' }));
        }
        ctx.set({ deg: to, shown: 0 });
        if (k.reduced) return;
        // the vertex may sit elsewhere at the new size: the new drawing glides over from where the old one was
        const nb = to > 180 || big ? null : bx(to), now = ctx.el.querySelector('.ccr-sa');
        if (nb !== null && Math.abs(nb - B[0]) > 0.5 && now) {
          const px = ((B[0] - nb) * (now.getBoundingClientRect().width || W)) / W;
          k.anim(now, [{ translate: `${f(px)}px 0` }, { translate: '0 0' }], { duration: k.D('morph'), easing: k.E('move') });
        }
        const els = [...ctx.el.querySelectorAll('.ccr-saang,.ccr-sad')];
        await Promise.all(els.map((el) => k.done(k.anim(el, [{ opacity: 0.25 }, { opacity: 1 }], { duration: k.D('enter'), easing: k.E('out') }))));
      },
    },
  };
}

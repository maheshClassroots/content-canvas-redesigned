// CBG06P1C01/virahanka-spiral - Virahanka's numbers as squares (chapter kit CBG06P1C01, ruling K1).
// Square k has side t[k] (1, 1, 2, 3, 5, 8, ...) and is laid on the long side of the rectangle so far, turning right,
// up, left, down; a quarter circle in each makes the spiral; each side is written in its square. Under the picture,
// the strip: one box per number, a dashed "?" until its square stands. At the end the strip sits in a titled card.
// Looks, by step: the newest square gold, the rest grey (laying); the spiral in orange's edge; a sum: the two squares
// before in violet, the sum square orange, + and = in the strip, the sum box gold, the rest of the strip muted;
// the result: every square orange.
// Parts: square[k] (figure), arc[k] (figure), box[k] (figure: the strip box; carries a keyed answer's verdict), card.
// A pad fills the open box (pad.blank = this id): set({ value }) writes it; field() names box[laid].
// Own moves (built from packs/motion/kit.js): lay { at }, spiral, sum { at }, result.

import { kit } from '../../../packs/motion/kit.js';

const OK = '[data-state="default"]:not([data-overlay]):not([data-flag])';
export const css = `
.ccr-vs{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font)}
.ccr-vs text{stroke:none;text-anchor:middle;dominant-baseline:central;font-variant-numeric:tabular-nums}
.ccr-vs-sq rect{stroke-width:2.5}
.ccr-vs-sq text{font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);fill:var(--p-text, var(--ccr-ink))}
.ccr-vs-sq${OK} rect{fill:var(--h-fill);stroke:var(--h-base)}
.ccr-vs-sq${OK}[data-role="new"] rect{fill:var(--h-fill2)}
.ccr-vs-sq${OK}[data-role="rest"] rect{fill:var(--ccr-surface2);stroke:var(--ccr-line2)}
.ccr-vs-sq${OK}[data-role="rest"] text{fill:var(--ccr-muted)}
.ccr-vs path.ccr-vs-arc{fill:none;stroke-width:3;stroke-linecap:round}
.ccr-vs path.ccr-vs-arc${OK}{stroke:var(--h-edge)}
.ccr-vs path.ccr-vs-arc${OK}[data-role="rest"]{stroke:var(--ccr-faint)}
.ccr-vs-box rect{stroke:none}
.ccr-vs-box text{font-size:var(--ccr-type-title);font-weight:var(--ccr-weight-title);fill:var(--p-text, var(--h-text))}
.ccr-vs-box${OK} rect{fill:var(--h-sel-face)}
.ccr-vs[data-theme="dark"] .ccr-vs-box${OK}:not([data-role]) rect{fill:var(--h-fill)}
.ccr-vs-box${OK}[data-role="sum"] rect{fill:var(--h-fill)}
.ccr-vs-box${OK}[data-role="rest"] rect{fill:var(--ccr-surface2)}
.ccr-vs-box${OK}[data-role="rest"] text{fill:var(--ccr-faint)}
.ccr-vs-box${OK}[data-role="blank"] rect{fill:var(--ccr-surface);stroke:var(--ccr-line2);stroke-width:2;stroke-dasharray:6 5}
.ccr-vs-box${OK}[data-role="blank"] text{fill:var(--ccr-faint)}
.ccr-vs-sign{font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-numeral);fill:var(--ccr-muted)}
.ccr-vs-card rect{stroke:none}
.ccr-vs-card[data-off] rect{fill:none}
.ccr-vs-card${OK} rect{fill:var(--h-tint1)}
.ccr-vs[data-theme="dark"] .ccr-vs-card${OK} rect{fill:var(--h-card)}
.ccr-vs-card text{font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);fill:var(--ccr-ink)}
`;

const DIRS = ['right', 'up', 'left', 'down'];
const terms = (n) => { const t = [1, 1]; while (t.length < n) t.push(t[t.length - 1] + t[t.length - 2]); return t.slice(0, n); };

/** squares(n) -> [{ x, y, s, dir }] in units (y down), and the bounding box. */
function layout(n) {
  const t = terms(n), out = [];
  let x0 = 0, y0 = 0, x1 = 1, y1 = 1;
  out.push({ x: 0, y: 0, s: 1, dir: 'down' });
  for (let i = 1; i < n; i++) {
    const s = t[i], dir = DIRS[(i - 1) % 4];
    const at = { right: [x1, y0], up: [x0, y0 - s], left: [x0 - s, y0], down: [x0, y1] }[dir];
    out.push({ x: at[0], y: at[1], s, dir });
    x0 = Math.min(x0, at[0]); y0 = Math.min(y0, at[1]); x1 = Math.max(x1, at[0] + s); y1 = Math.max(y1, at[1] + s);
  }
  return { sq: out, x0, y0, w: x1 - x0, h: y1 - y0, t };
}

// the quarter circle in a square: from where the spiral comes in to where it goes on (centre by the way it was laid)
function arcPath({ x, y, s, dir }, u) {
  const [a, b] = { right: [[x, y + s], [x + s, y]], up: [[x + s, y + s], [x, y]], left: [[x + s, y], [x, y + s]], down: [[x, y], [x + s, y + s]] }[dir];
  const f = (n) => (n * u).toFixed(2);
  return `M${f(a[0])} ${f(a[1])}A${f(s)} ${f(s)} 0 0 0 ${f(b[0])} ${f(b[1])}`;
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const n = Math.max(4, Math.min(8, v.squares || 6)), laid = Math.max(0, Math.min(n, v.laid ?? n));
  const sum = Number.isInteger(v.sum) && v.sum >= 2 && v.sum < laid ? v.sum : null;
  const L = layout(n), W = ctx.box.w, H = ctx.box.h;
  // the strip block under the picture (its card title room kept, so nothing moves at the result)
  const BOX = [79, 68], TITLE = 30, PAD = 14, stripH = PAD + TITLE + BOX[1] + PAD, GAP = 24;
  const u = Math.min((W - 8) / L.w, (H - stripH - GAP) / L.h);
  const ox = (W - L.w * u) / 2 - L.x0 * u, oy = 4 - L.y0 * u;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-vs');
  svg.dataset.theme = ctx.theme || 'light';
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Virahanka's numbers as squares: ${L.t.slice(0, laid).join(', ')}${v.spiral ? ', with the spiral' : ''}`);
  const pic = s('g', { transform: `translate(${ox.toFixed(2)} ${oy.toFixed(2)})` });
  svg.append(pic);

  const roleOf = (k) => (v.result ? ['', 'orange']
    : sum !== null ? (k === sum ? ['', 'orange'] : k === sum - 1 || k === sum - 2 ? ['', 'violet'] : ['rest', null])
    : !v.spiral && k === laid - 1 ? ['new', 'gold'] : ['rest', null]);
  for (let k = 0; k < laid; k++) {
    const q = L.sq[k], [role, hue] = roleOf(k);
    const g = s('g', { class: 'ccr-vs-sq', 'data-role': role || null, 'data-hue': hue },
      s('rect', { x: (q.x * u).toFixed(2), y: (q.y * u).toFixed(2), width: (q.s * u).toFixed(2), height: (q.s * u).toFixed(2) }),
      s('text', { x: ((q.x + q.s / 2) * u).toFixed(2), y: ((q.y + q.s / 2) * u).toFixed(2) }, String(L.t[k])));
    ctx.part(g, { name: 'square', index: k, kind: 'figure', look: 'part', data: { index: k, side: L.t[k] } });
    pic.append(g);
  }
  if (v.spiral) {
    const spiral = s('g', { 'data-hue': 'orange' });
    for (let k = 0; k < laid; k++) {
      const p = s('path', { class: 'ccr-vs-arc', d: arcPath(L.sq[k], u), 'data-role': sum !== null ? 'rest' : null });
      ctx.part(p, { name: 'arc', index: k, kind: 'figure', look: 'part', data: { index: k } });
      spiral.append(p);
    }
    pic.append(spiral);
  }

  // the strip: one box per number, evenly across; the card round it at the result
  const top = H - stripH, pitch = Math.min(149, (W - 24) / n), bw = Math.min(BOX[0], pitch - 14);
  const cx = (k) => W / 2 + (k - (n - 1) / 2) * pitch, by = top + PAD + TITLE;
  // the card's room is always drawn (empty until the result), so the picture keeps its place when the card comes
  const cw = pitch * (n - 1) + bw + 2 * PAD + 16;
  const card = s('g', { class: 'ccr-vs-card', 'data-off': v.result ? null : '' },
    s('rect', { x: (W / 2 - cw / 2).toFixed(2), y: top.toFixed(2), width: cw.toFixed(2), height: stripH, rx: 20 }),
    v.result ? s('text', { x: W / 2, y: (top + PAD + TITLE / 2).toFixed(2) }, ctx.text(v.title || "Virahanka's numbers")) : '');
  if (v.result) ctx.part(card, { name: 'card', kind: 'figure', look: 'part' });
  svg.append(card);
  for (let k = 0; k < n; k++) {
    const open = k >= laid, keyed = open && k === laid && v.value !== undefined && v.value !== '';
    const role = open ? (keyed ? null : 'blank') : sum === null ? null : k === sum ? 'sum' : k === sum - 1 || k === sum - 2 ? null : 'rest';
    const g = s('g', { class: 'ccr-vs-box', 'data-role': role, 'data-hue': role === 'sum' ? 'gold' : null },
      s('rect', { x: (cx(k) - bw / 2).toFixed(2), y: by.toFixed(2), width: bw.toFixed(2), height: BOX[1], rx: 12 }),
      s('text', { x: cx(k).toFixed(2), y: (by + BOX[1] / 2).toFixed(2) }, open ? (keyed ? ctx.text(String(v.value)) : '?') : String(L.t[k])));
    ctx.part(g, { name: 'box', index: k, kind: 'figure', look: 'part', data: { index: k, value: L.t[k] } });
    svg.append(g);
  }
  if (sum !== null) for (const [k, sign] of [[sum - 1.5, '+'], [sum - 0.5, '=']]) {
    svg.append(s('text', { class: 'ccr-vs-sign', x: cx(k).toFixed(2), y: (by + BOX[1] / 2).toFixed(2) }, sign));
  }
  ctx.el.append(svg);
  return { moves: moves(ctx), field: () => ({ part: 'box', index: laid }) };
}

function moves(ctx) {
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const fills = () => new Map(q('.ccr-vs-sq rect, .ccr-vs-box rect').map((r) => [r.closest('[data-index]')?.dataset.part + r.closest('[data-index]')?.dataset.index, getComputedStyle(r).fill]));
  const recolourAll = (K, was) => Promise.all(q('.ccr-vs-sq rect, .ccr-vs-box rect').map((r) => {
    const g = r.closest('[data-index]');
    return K.recolour(r, was.get(g.dataset.part + g.dataset.index));
  }));
  const at = (part, k) => ctx.el.querySelector(`[data-part="${part}"][data-index="${k}"]`);

  /** lay: square `at` stands (it grows out from where it goes, gold), its side is written into its box. */
  async function lay({ at: k = 0 } = {}) {
    const K = kit(ctx), was = fills();
    ctx.set({ laid: k + 1, value: '' });
    if (K.reduced) return;
    const sq = at('square', k), box = at('box', k);
    sq.style.transformBox = 'fill-box'; sq.style.transformOrigin = 'center';
    K.sound('sound:pop');
    await Promise.all([
      K.done(K.anim(sq, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: K.D('morph'), easing: K.E('out') })),
      recolourAll(K, was),
      (async () => { await K.typeIn([box.querySelector('text')], { delay: K.D('enter') }); await K.bounce(box); })(),
    ]);
  }

  /** spiral: a quarter circle in each square draws, one after another, joining up. */
  async function spiral() {
    const K = kit(ctx);
    ctx.set({ spiral: true });
    if (K.reduced) return;
    const arcs = q('path.ccr-vs-arc'), each = K.D('arcSweep') / Math.max(1, arcs.length);
    let delay = 0;
    await Promise.all(arcs.map((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 100;
      const a = K.anim(p, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], { duration: each, delay, easing: 'linear' });
      delay += each;
      return K.done(a);
    }));
  }

  /** sum: square `at` is the sum of the two before: they turn violet, it turns orange, + and = are written. */
  async function sumUp({ at: k = 2 } = {}) {
    const K = kit(ctx), was = fills();
    ctx.set({ sum: k });
    if (K.reduced) return;
    K.sound('sound:tick');
    await Promise.all([recolourAll(K, was), K.typeIn(q('.ccr-vs-sign'), { delay: K.D('fast') })]);
    await K.bounce(at('box', k), true);
  }

  /** result: every square orange, the spiral back in orange, the strip in its card. */
  async function result() {
    const K = kit(ctx), was = fills();
    ctx.set({ result: true, sum: undefined, spiral: true });
    if (K.reduced) return;
    const card = ctx.el.querySelector('.ccr-vs-card:not([data-off])');
    await Promise.all([recolourAll(K, was), card ? K.done(K.anim(card, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') })) : null]);
  }

  return { lay, spiral, sum: sumUp, result };
}

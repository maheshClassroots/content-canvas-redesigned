// structure-pairs - two sets and the pairs between them.
// mapping: each set a column in a rounded frame, arrows from members of the first to members of the second.
// fan: every member of the first joined to every member of the second; lit picks one member's joins.
// sample-space: the first set down the side, the second across the top, each cell the outcome of its pair
//   (the two written together, or their sum or product).
// Drawn in a 640-wide model space, scaled whole into the slot; members and cells at the numeral step, set
// names at the label step (ctx.typeSize), so they land on the ladder after the scale.
//
// Parts (paint from the matrix through --p-*; never a state here):
//   left[i], right[j] the members (figure: chip and word); set[0|1] a set's frame (figure); name[0|1] (text)
//   arrow[k] the k-th pair's arrow or join (figure); cell[k] a sample-space cell, row by row (figure)
// Verbs: pick { index } on left, right or cell (the part the step names).
// Moves (own): join { from } - the arrows (or one member's joins) draw out one after another;
//   fill { row } - the cells of the next row (or the one named) are written in.

import { kit } from '../../packs/motion/kit.js';

const W = 640;

export const css = `
.ccr-sp{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sp text{fill:currentColor;stroke:none;font-family:var(--ccr-font)}
.ccr-sp .ccr-spm{--p-radius:var(--ccr-radius-chip);font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-sp .ccr-spm .ccr-spb{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-sp .ccr-spm[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){color:var(--ccr-ink);--p-fill:var(--ccr-surface);--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-sp .ccr-spm[data-head][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-fill)}
.ccr-board .ccr-sp .ccr-spm[data-empty][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-muted);--p-width:1.5}
.ccr-sp .ccr-spf{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-sp .ccr-spf[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-tint1);--p-edge:var(--ccr-muted);--p-width:1.5}
.ccr-sp .ccr-spa{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-board .ccr-sp .ccr-spa[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-sp .ccr-spa[data-dim][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-muted);--p-width:1.5}
.ccr-sp .ccr-spn{font-weight:var(--ccr-weight-label)}
.ccr-board .ccr-sp .ccr-spn[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--h-text)}
.ccr-sp .ccr-sph{fill:var(--ccr-surface);fill-opacity:0;stroke:none;cursor:pointer}
`;

const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
const arr = (x, n) => (Array.isArray(x) ? x : []).slice(0, n).map((s) => String(s ?? ''));

/** The outcome of a pair in the sample space. */
export function outcome(a, b, combine, joiner) {
  if (combine === 'sum' || combine === 'product') {
    const x = Number(a), y = Number(b);
    if (Number.isFinite(x) && Number.isFinite(y)) return String(combine === 'sum' ? x + y : x * y);
  }
  return `${a}${joiner}${b}`;
}

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant || 'mapping';
  const grid = variant === 'sample-space';
  const L = arr(v.left, grid ? 6 : 8), R = arr(v.right, grid ? 6 : 8);
  const names = arr(v.names, 2);
  const pairs = variant === 'fan' ? L.flatMap((_, i) => R.map((_, j) => [i, j]))
    : (Array.isArray(v.pairs) ? v.pairs : []).filter((p) => Array.isArray(p) && p[0] >= 0 && p[0] < L.length && p[1] >= 0 && p[1] < R.length).slice(0, 24);
  const joined = Number.isInteger(v.joined) ? int(v.joined, 0, pairs.length, pairs.length) : pairs.length;
  const lit = Number.isInteger(v.lit) && v.lit >= 0 && v.lit < L.length ? v.lit : -1;
  const filled = Number.isInteger(v.filled) ? int(v.filled, 0, L.length, L.length) : L.length;
  const NUM = ctx.numeralText ? ctx.numeralText() : 24, LAB = ctx.typeSize ? ctx.typeSize('label') : 16;
  const asked = ctx.askedParts.filter((a) => a.verb === 'pick').map((a) => a.part);
  let sc = 1, ns = 24, fs = 16, H = 300, G = {}, VW = W;
  const wOf = (s) => s.length * ns * 0.6 + ns * 0.9;
  for (let pass = 0; pass < 5; pass++) {
    const top = names.some(Boolean) ? fs * 1.5 + 8 : 6;
    if (grid) {
      const outs = L.flatMap((a) => R.map((b) => outcome(a, b, v.combine, v.joiner ?? '')));
      const cw = Math.max(ns * 2.2, ...outs.map(wOf), ...R.map(wOf), asked.length ? (ctx.hitUnits ? ctx.hitUnits() : 52) / sc : 0) + 8;
      const hw = Math.max(ns * 2.2, ...L.map(wOf), names[0] ? names[0].length * fs * 0.6 + 16 : 0) + 8;
      const hu = asked.length ? (ctx.hitUnits ? ctx.hitUnits() : 52) / sc + 1 : 0;
      const ch = Math.max(ns * 1.7, 40, hu);
      const gw = hw + R.length * cw;
      VW = gw + 16;
      G = { top, cw, hw, ch, x0: 8 };
      H = top + (L.length + 1) * ch + 6;
    } else {
      const row = Math.max(ns * 1.9, 44, asked.length ? (ctx.hitUnits ? ctx.hitUnits() : 52) / sc + 8 : 0), n = Math.max(L.length, R.length);
      G = { top, row, lx: 150, rx: W - 150, fh: n * row + 24 };
      H = top + G.fh + 6;
    }
    sc = Math.min(ctx.box.w / VW, ctx.box.h / H) || 1;
    ns = Math.max(14, NUM / sc); fs = Math.max(13, LAB / sc);
  }

  const svg = ctx.svg(VW, H);
  svg.setAttribute('class', 'ccr-sp');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', grid ? `a sample space of ${L.length} by ${R.length}` : `${names[0] || 'one set'} to ${names[1] || 'another set'}`);
  const hitR = (ctx.hitUnits ? ctx.hitUnits() : 52) / sc;
  const chip = (name, index, x, y, w, h, label, o = {}) => {
    const g = ctx.s('g', { class: 'ccr-spm' });
    if (o.head) g.dataset.head = '';
    if (o.empty) g.dataset.empty = '';
    g.append(ctx.s('rect', { class: 'ccr-spb', x: x - w / 2, y: y - h / 2, width: w, height: h, rx: Math.min(12, h / 3) }),
      ctx.s('text', { x, y: y + ns * 0.36, 'font-size': ns, 'text-anchor': 'middle' }, ctx.text(label)));
    ctx.part(g, { name, index, kind: 'figure', data: o.data || {} });
    if (asked.includes(name)) {
      const hw = Math.max(w, Math.min(hitR, w + 6)), hh = Math.max(h, Math.min(hitR, h + 6));
      const hit = ctx.s('rect', { class: 'ccr-sph', x: x - hw / 2, y: y - hh / 2, width: hw, height: hh, 'data-ccr-hit': '', role: 'button', tabindex: '0', 'aria-label': label || `${name} ${index + 1}` });
      const go = () => { if (g.dataset.state !== 'disabled' && !g.hasAttribute('data-ccr-judged')) ctx.act('pick', { index }); };
      hit.addEventListener('click', go);
      hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.append(hit);
    }
    svg.append(g);
    return g;
  };
  const nameAt = (i, x, y, a = 'middle') => {
    if (!names[i]) return;
    const t = ctx.s('text', { class: 'ccr-spn', x, y, 'font-size': fs, 'text-anchor': a }, ctx.text(names[i]));
    ctx.part(t, { name: 'name', index: i, kind: 'text' });
    svg.append(t);
  };
  const pos = { left: [], right: [] };

  if (grid) {
    const { top, cw, hw, ch, x0 } = G;
    nameAt(1, x0 + hw + R.length * cw / 2, top - 8);
    nameAt(0, x0 + 8, top + ch / 2 + fs * 0.35, 'start');
    R.forEach((b, j) => chip('right', j, x0 + hw + cw * (j + 0.5), top + ch / 2, cw - 6, ch - 6, b, { head: true }));
    L.forEach((a, i) => chip('left', i, x0 + hw / 2, top + ch * (i + 1.5), hw - 6, ch - 6, a, { head: true }));
    L.forEach((a, i) => R.forEach((b, j) => {
      const on = i < filled;
      chip('cell', i * R.length + j, x0 + hw + cw * (j + 0.5), top + ch * (i + 1.5), cw - 6, ch - 6, on ? outcome(a, b, v.combine, v.joiner ?? '') : '', { empty: !on, data: { row: i, col: j } });
    }));
  } else {
    const { top, row, lx, rx, fh } = G;
    const n = Math.max(L.length, R.length);
    [[L, lx, 0], [R, rx, 1]].forEach(([S, x, s]) => {
      const fw = Math.max(ns * 3, ...S.map(wOf)) + 36;
      const f = ctx.s('rect', { class: 'ccr-spf', x: x - fw / 2, y: top, width: fw, height: fh, rx: Math.min(fw / 2, 40) });
      ctx.part(f, { name: 'set', index: s, kind: 'figure' });
      svg.append(f);
      nameAt(s, x, top - 8);
      S.forEach((m, i) => {
        const y = top + 12 + row * (i + 0.5) + (n - S.length) * row / 2, w = wOf(m);
        pos[s ? 'right' : 'left'][i] = [x, y, w];
        chip(s ? 'right' : 'left', i, x, y, w, Math.min(row - 8, ns * 1.5), m);
      });
    });
    const aG = ctx.s('g');
    svg.insertBefore(aG, svg.firstChild);
    pairs.forEach(([i, j], k) => {
      if (k >= joined) return;
      const [x1, y1, w1] = pos.left[i], [x2, y2, w2] = pos.right[j];
      const ax = x1 + w1 / 2 + 6, bx = x2 - w2 / 2 - 6;
      const a = Math.atan2(y2 - y1, bx - ax), h = 13;
      const g = ctx.s('g', { class: 'ccr-spa' });
      g.append(ctx.s('path', { d: `M${ax} ${y1}L${bx} ${y2}`, pathLength: 1 }));
      if (variant === 'mapping') g.append(ctx.s('path', { class: 'ccr-spah', d: `M${bx - h * Math.cos(a - 0.45)} ${y2 - h * Math.sin(a - 0.45)}L${bx} ${y2}L${bx - h * Math.cos(a + 0.45)} ${y2 - h * Math.sin(a + 0.45)}` }));
      if (lit >= 0 && i !== lit) g.dataset.dim = '';
      ctx.part(g, { name: 'arrow', index: k, kind: 'figure', data: { from: i, to: j } });
      if (lit >= 0 && i === lit) aG.append(g); else aG.insertBefore(g, aG.firstChild);
    });
  }
  ctx.el.append(svg);

  return {
    verbs: {
      pick({ index } = {}, { expect } = {}) {
        const part = (expect && expect.on && expect.on.part) || (grid ? 'cell' : 'right');
        return { value: { index }, target: { part: String(part).replace(/^part:/, ''), index } };
      },
    },
    candidates(verb, ans) {
      const right = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: right }, ...[0, 1, 2, 3].filter((i) => i !== right).slice(0, 2).map((index) => ({ index }))];
    },
    reveal(ans) {
      const i = ans && typeof ans === 'object' ? ans.index : ans;
      const part = asked[0] || (grid ? 'cell' : 'right');
      if (part === 'cell') ctx.set({ filled: L.length });
      return Number.isInteger(i) ? [{ part, index: i }] : [];
    },
    moves: {
      // join: the arrows (or one member's joins) draw out, one after another; the rest dim.
      async join(args = {}) {
        const K = kit(ctx);
        const from = Number.isInteger(args.from) ? args.from : -1;
        const was = joined;
        ctx.set(from >= 0 ? { joined: pairs.length, lit: from } : { joined: pairs.length, lit: -1 });
        if (K.reduced) return;
        const els = [...ctx.el.querySelectorAll('[data-part="arrow"]')].filter((el) => (from >= 0 ? pairs[+el.dataset.index][0] === from : +el.dataset.index >= (was < pairs.length ? was : 0)));
        await Promise.all(els.map((el, j) => Promise.all([...el.children].map((p, c) => K.done(c === 0
          ? K.anim(p, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: K.D('draw'), delay: j * K.D('stagger') * 2, easing: K.E('move') })
          : K.anim(p, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('fast'), delay: j * K.D('stagger') * 2 + K.D('draw') * 0.85 }))))));
      },
      // fill: the cells of the next row (or the one named) are written in.
      async fill(args = {}) {
        const K = kit(ctx);
        const row = Number.isInteger(args.row) ? int(args.row, 0, L.length - 1, 0) : filled;
        if (row >= L.length) return;
        ctx.set({ filled: Math.max(filled, row + 1) });
        if (K.reduced) return;
        const cells = [...ctx.el.querySelectorAll('[data-part="cell"]')].filter((el) => Math.floor(+el.dataset.index / R.length) >= Math.min(row, filled) && Math.floor(+el.dataset.index / R.length) <= row);
        await K.typeIn(cells.map((el) => el.querySelector('text')));
      },
    },
  };
}

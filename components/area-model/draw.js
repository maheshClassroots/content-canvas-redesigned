// area-model - multiplication as a rectangle. Drawn 1:1 in its slot (viewBox = the slot box).
//   array:   rows x cols of tiles or dots in equal rows, top-left anchored on a pitch planned for `plan`
//            (so resize never shrinks it). A pitch under the tile floor draws a ruled rectangle instead.
//   split:   the same rectangle cut after column `at` into two parts (7 x 13 = 7 x 10 + 7 x 3); each part
//            has its width on top, its sum and product under it. pickCut: the column lines take a pick.
//   partial: a grid split by place (a rows, b columns, e.g. [20, 3] x [10, 4]), drawn near to scale,
//            each cell's product inside it. pickable: the cells take a pick.
//   tenths:  a 10 x 10 grid of one whole; the first a tenths (rows) shaded in the hue, the first b tenths
//            (columns) in bHue; the overlap is a hundredths and is the product.
// Parts: cell[i] (figure; data row, col, part / inA, inB, both), region[k] (a split part or the whole, figure),
//        gap[i] (split pickCut: the line after column i + 1), side[k] (text: widths, then heights),
//        expr[k] (text under a part), product[k] (text; hidden unless products), count (tenths sum).
// Moves: split { at } (a cut slides down, the right part moves away, the sums are written),
//        resize { rows, cols } (top-left stays; new tiles come in row by row, lost ones fade).
import { kit } from '../../packs/motion/kit.js';

const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const TILE_MIN = 12; // under this pitch the rectangle is ruled, not tiled

export const css = `
.ccr-am{width:100%;height:100%;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-am .ccr-am-c,.ccr-am .ccr-am-r,.ccr-am .ccr-am-g{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-am .ccr-am-c${REST}{--p-fill:var(--h-fill2);--p-edge:var(--h-base);--p-width:1.5}
.ccr-board .ccr-am .ccr-am-c[data-dot]${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-board .ccr-am .ccr-am-c[data-in="none"]${REST}{--p-fill:var(--ccr-surface);--p-edge:var(--ccr-muted);--p-width:1}
.ccr-board .ccr-am .ccr-am-c[data-in="both"]${REST}{--p-fill:var(--h-base);--p-edge:var(--h-edge)}
.ccr-board .ccr-am .ccr-am-r${REST}{--p-fill:var(--ccr-surface);--p-edge:var(--h-base);--p-width:2.5;fill-opacity:0}
.ccr-board .ccr-am .ccr-am-r[data-ruled]${REST}{--p-fill:var(--h-fill2);fill-opacity:1}
.ccr-board .ccr-am .ccr-am-r[data-pick]${REST}{--p-fill:var(--h-fill2);fill-opacity:1}
.ccr-board .ccr-am .ccr-am-gg${REST}{--p-fill:var(--ccr-surface);--p-width:0}
.ccr-am .ccr-am-gg${REST} .ccr-am-g{fill-opacity:0}
.ccr-am .ccr-am-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-am [data-pick],.ccr-am .ccr-am-gg{cursor:pointer}
.ccr-am .ccr-am-rule{stroke:var(--h-base);stroke-width:1;stroke-opacity:0.6;pointer-events:none}
.ccr-am .ccr-am-cut{stroke:var(--ccr-ink);stroke-width:var(--ccr-stroke-emphasis);stroke-dasharray:8 6;stroke-linecap:round;pointer-events:none}
.ccr-am .ccr-am-t{fill:var(--ccr-ink-numeral);font-family:var(--ccr-font);font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-am .ccr-am-p{fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-am .ccr-am-in{pointer-events:none}
`;

const f2 = (n) => +n.toFixed(2);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const fmt = (n) => String(+n.toFixed(4));

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant;
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const MT = ctx.numeralText ? ctx.numeralText() : 22;
  const LH = Math.ceil(MT * 1.5);
  const s = ctx.s, T = ctx.text;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-am');
  svg.setAttribute('role', 'img');
  let ci = 0;
  const text = (cls, x, y, str, name, index, hidden, anchor = 'middle') => {
    const t = s('text', { class: cls, x: f2(x), y: f2(y), 'text-anchor': anchor, 'font-size': MT }, T(str));
    ctx.part(t, { name, index, kind: 'text' });
    if (hidden) t.dataset.ccrOut = '';
    return t;
  };
  const rect = (cls, x, y, w, h, extra = {}) => s('rect', { class: cls, x: f2(x), y: f2(y), width: f2(w), height: f2(h), ...extra });
  const verbs = {};
  let candidates = () => [];

  if (variant === 'array' || variant === 'split') {
    const R = v.rows || 1, C = v.cols || 1, plan = v.plan || [];
    const PR = Math.max(R, plan[0] || 0), PC = Math.max(C, plan[1] || 0);
    const split = variant === 'split', at = split ? Math.max(0, Math.min(C - 1, v.at || 0)) : 0;
    const sides = split || !!v.sides;
    const L = sides ? MT * 1.2 + String(R).length * MT * 0.6 : 8, TOP = sides ? LH + 4 : 8;
    const BOT = split ? 2 * LH + 18 : 8;
    const gapW = split && v.apart !== false ? Math.max(18, MT) : 0; // reserved uncut too, so the split never rescales
    const p = Math.min(96, (W - L - 12 - gapW) / PC, (H - TOP - BOT) / PR);
    const tiled = p >= TILE_MIN;
    const gw = PC * p + gapW, x0 = L + Math.max(0, (W - L - 12 - gw) / 2) + (at ? 0 : gapW / 2), y0 = TOP + Math.max(0, (H - TOP - BOT - PR * p) / 2);
    // the planned room, unpainted, so the slot holds the size a resize will reach
    svg.append(rect('ccr-am-plan', x0 - (at ? 0 : gapW / 2), y0, gw, PR * p, { fill: 'none', stroke: 'none', 'aria-hidden': 'true' }));
    const parts = at ? [[0, at], [at, C]] : [[0, C]];
    parts.forEach(([c0, c1], k) => {
      const g = s('g', { class: 'ccr-am-part', 'data-k': k });
      const px = x0 + c0 * p + (k ? gapW : 0), pw = (c1 - c0) * p;
      const reg = rect('ccr-am-r', px, y0, pw, R * p, tiled ? {} : { 'data-ruled': '' });
      ctx.part(reg, { name: 'region', index: k, kind: 'figure', data: { cols: c1 - c0, rows: R } });
      g.append(reg);
      if (tiled) {
        for (let r = 0; r < R; r++) for (let c = c0; c < c1; c++) {
          const cx = px + (c - c0) * p, cy = y0 + r * p;
          const el = v.mark === 'dot' ? s('circle', { class: 'ccr-am-c', 'data-dot': '', cx: f2(cx + p / 2), cy: f2(cy + p / 2), r: f2(p * 0.3) })
            : rect('ccr-am-c', cx + 1.5, cy + 1.5, p - 3, p - 3, { rx: f2(Math.min(6, p * 0.12)) });
          ctx.part(el, { name: 'cell', index: ci++, kind: 'figure', data: { row: r, col: c, part: k } });
          el.dataset.rc = `${r},${c}`;
          g.append(el);
        }
      } else {
        // a ruled rectangle: a line every unit while they stay apart, else every ten
        const every = p >= 4 ? 1 : 10;
        for (let c = every; c < c1 - c0; c += every) g.append(s('line', { class: 'ccr-am-rule', x1: f2(px + c * p), y1: f2(y0), x2: f2(px + c * p), y2: f2(y0 + R * p) }));
        for (let r = every; r < R; r += every) g.append(s('line', { class: 'ccr-am-rule', x1: f2(px), y1: f2(y0 + r * p), x2: f2(px + pw), y2: f2(y0 + r * p) }));
      }
      if (sides) g.append(text('ccr-am-t', px + pw / 2, y0 - LH * 0.35, String(c1 - c0), 'side', k));
      if (split) {
        g.append(text('ccr-am-t', px + pw / 2, y0 + R * p + LH, `${R} × ${c1 - c0}`, 'expr', k));
        g.append(text('ccr-am-p', px + pw / 2, y0 + R * p + 2 * LH, String(R * (c1 - c0)), 'product', k, !v.products));
      }
      svg.append(g);
    });
    if (sides) svg.append(text('ccr-am-t', x0 - MT * 0.5, y0 + (R * p) / 2 + MT * 0.35, String(R), 'side', parts.length, false, 'end'));
    if (split && v.pickCut && !at) {
      for (let i = 0; i < C - 1; i++) {
        const bx = x0 + (i + 1) * p, w = Math.max(hit, p);
        const gp = s('g', { class: 'ccr-am-gg' });
        gp.append(rect('ccr-am-hit', bx - w / 2, y0, w, Math.max(R * p, hit)), rect('ccr-am-g', bx - 4, y0 - 6, 8, R * p + 12, { rx: 4 }));
        ctx.part(gp, { name: 'gap', index: i, kind: 'figure', hit: true, data: { at: i + 1 } });
        gp.style.setProperty('--p-radius', '4px');
        gp.addEventListener('click', () => ctx.act('pick', { index: i }));
        svg.append(gp);
      }
      verbs.pick = ({ index } = {}) => ({ value: { index }, target: { part: 'gap', index } });
      candidates = (verb, ans) => { const want = ans && typeof ans === 'object' ? ans.index : ans; return [{ index: want }, ...[0, 1, 2].map((d) => (want + 1 + d) % (C - 1)).filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))]; };
    }
    svg.setAttribute('aria-label', at ? `A ${R} by ${C} rectangle cut into ${R} by ${at} and ${R} by ${C - at}` : `A ${R} by ${C} ${tiled ? (v.mark === 'dot' ? 'array of dots' : 'rectangle of tiles') : 'ruled rectangle'}`);
  } else if (variant === 'partial') {
    const A = (v.a && v.a.length ? v.a : [20, 3]), B = (v.b && v.b.length ? v.b : [10, 4]);
    // near to scale: each band at least a floor share, so its product fits
    const share = (xs, floor) => { const t = sum(xs), raw = xs.map((x) => Math.max(x / t, floor)), q = sum(raw); return raw.map((x) => x / q); };
    const L = MT * 0.6 * Math.max(...A.map((x) => String(x).length)) + MT, TOP = LH + 4;
    const gw = W - L - 16, gh = H - TOP - 8;
    const ws = share(B, 0.3), hs = share(A, 0.3);
    const x0 = L + 4, y0 = TOP;
    let y = y0;
    A.forEach((a, r) => {
      let x = x0;
      const h = hs[r] * gh;
      svg.append(text('ccr-am-t', x0 - MT * 0.5, y + h / 2 + MT * 0.35, String(a), 'side', B.length + r, false, 'end'));
      B.forEach((b, c) => {
        const w = ws[c] * gw, i = r * B.length + c;
        const cell = rect('ccr-am-r', x, y, w, h, { 'data-pick': '' });
        ctx.part(cell, { name: 'cell', index: i, kind: 'figure', hit: !!v.pickable, data: { row: r, col: c } });
        if (v.pickable) cell.addEventListener('click', () => ctx.act('pick', { index: i }));
        svg.append(cell);
        const pr = text('ccr-am-p', x + w / 2, y + h / 2 + MT * 0.35, fmt(a * b), 'product', i, !v.products);
        pr.classList.add('ccr-am-in');
        svg.append(pr);
        if (!r) svg.append(text('ccr-am-t', x + w / 2, y0 - LH * 0.35, String(b), 'side', c));
        x += w;
      });
      y += h;
    });
    if (v.pickable) {
      verbs.pick = ({ index } = {}) => ({ value: { index }, target: { part: 'cell', index } });
      const n = A.length * B.length;
      candidates = (verb, ans) => { const want = ans && typeof ans === 'object' ? ans.index : ans; return [{ index: want }, ...[...Array(n).keys()].filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))]; };
    }
    svg.setAttribute('aria-label', `${sum(A)} × ${sum(B)} split by place into ${A.length * B.length} parts`);
  } else {
    // tenths: a 10 x 10 whole
    const a = v.ta ?? 3, b = v.tb ?? 4;
    const L = MT * 2.6, TOP = LH + 4, BOT = LH + 8;
    const p = Math.min(48, (W - L - 16) / 10, (H - TOP - BOT) / 10);
    const x0 = L + Math.max(0, (W - L - 16 - 10 * p) / 2), y0 = TOP;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
      const inA = r < a, inB = c < b, both = inA && inB;
      const el = rect('ccr-am-c', x0 + c * p + 1, y0 + r * p + 1, p - 2, p - 2, { rx: f2(Math.min(4, p * 0.1)), 'data-in': both ? 'both' : inA ? 'a' : inB ? 'b' : 'none' });
      if (inB && !inA) el.setAttribute('data-hue', v.bHue || 'orange');
      ctx.part(el, { name: 'cell', index: ci++, kind: 'figure', data: { row: r, col: c, inA, inB, both } });
      svg.append(el);
    }
    svg.append(text('ccr-am-t', x0 - MT * 0.4, y0 + (a * p) / 2 + MT * 0.35, fmt(a / 10), 'side', 1, !a, 'end'));
    const bt = text('ccr-am-t', x0 + (b * p) / 2, y0 - LH * 0.35, fmt(b / 10), 'side', 0, !b);
    svg.append(bt);
    svg.append(text('ccr-am-p', x0 + 5 * p, y0 + 10 * p + LH, `${fmt(a / 10)} × ${fmt(b / 10)} = ${fmt((a * b) / 100)}`, 'count', 0, !v.counts));
    svg.setAttribute('aria-label', `A hundred grid: ${a} tenths by ${b} tenths, ${a * b} hundredths overlap`);
  }
  ctx.el.append(svg);
  return { verbs, candidates, moves: moves(ctx) };
}

// ---- own moves ----
function moves(ctx) {
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const snap = () => { const o = ctx.el.querySelector('svg'); return o ? o.cloneNode(true) : null; };
  const overlay = (old) => {
    if (!old) return null;
    for (const e of [old, ...old.querySelectorAll('*')]) { e.removeAttribute('data-part'); e.removeAttribute('data-comp'); }
    Object.assign(old.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none' });
    ctx.el.append(old);
    return old;
  };
  /** split: a cut slides down after column `at`, the right part moves away, each part's sum and product come in. */
  async function split({ at = 1 } = {}) {
    const K = kit(ctx);
    ctx.set({ at, apart: true, products: true });
    if (K.reduced) return;
    const half = Math.max(18, ctx.numeralText ? ctx.numeralText() : 22) / 2;
    const left = ctx.el.querySelector('.ccr-am-part[data-k="0"]'), right = ctx.el.querySelector('.ccr-am-part[data-k="1"]');
    const words = q('[data-part="expr"],[data-part="product"],[data-part="side"]');
    for (const w of words) w.style.opacity = '0';
    if (left && right) {
      const reg = right.querySelector('[data-part="region"]'), y0 = +reg.getAttribute('y'), h = +reg.getAttribute('height');
      const cx = +reg.getAttribute('x') - half;
      const cut = ctx.s('line', { class: 'ccr-am-cut', x1: cx, y1: y0 - 8, x2: cx, y2: y0 + h + 8, 'data-ccr-motion': '', 'aria-hidden': 'true' });
      ctx.el.querySelector('svg').append(cut);
      Object.assign(cut.style, { transformBox: 'fill-box', transformOrigin: 'top' });
      const hold = [{ translate: `${half}px 0` }, { translate: `${half}px 0` }], holdR = [{ translate: `${-half}px 0` }, { translate: `${-half}px 0` }];
      K.anim(left, hold, { duration: K.D('morph') }); K.anim(right, holdR, { duration: K.D('morph') });
      K.sound('sound:whoosh');
      await K.done(K.anim(cut, [{ scale: '1 0' }, { scale: '1 1' }], { duration: K.D('morph'), easing: K.E('out') }));
      K.anim(cut, [{ opacity: 1 }, { opacity: 0 }], { duration: K.D('morph'), easing: K.E('in'), fill: 'forwards' });
      await Promise.all([K.done(K.anim(left, [{ translate: `${half}px 0` }, { translate: '0 0' }], { duration: K.D('morph'), easing: K.E('move') })),
        K.done(K.anim(right, [{ translate: `${-half}px 0` }, { translate: '0 0' }], { duration: K.D('morph'), easing: K.E('move') }))]);
      cut.remove();
    }
    for (const w of words) w.style.opacity = '';
    K.sound('sound:pop');
    await K.typeIn(words);
  }
  /** resize: the top-left corner stays; tiles that are new come in row by row, tiles that go fade out. */
  async function resize({ rows, cols } = {}) {
    const K = kit(ctx);
    const R0 = ctx.values.rows, C0 = ctx.values.cols;
    const old = K.reduced ? null : snap();
    ctx.set({ ...(rows ? { rows } : {}), ...(cols ? { cols } : {}) });
    if (K.reduced) return;
    const fresh = q('[data-part="cell"]').filter((c) => { const [r, cc] = (c.dataset.rc || '0,0').split(',').map(Number); return r >= R0 || cc >= C0; });
    for (const c of fresh) c.style.opacity = '0';
    const keep = overlay(old);
    if (keep) for (const c of keep.querySelectorAll('.ccr-am-c,text')) c.remove(); // only lost lines and the old edge fade
    const fade = K.fadeOver(keep);
    const byRow = new Map();
    for (const c of fresh) { const r = c.getAttribute('y') || c.getAttribute('cy'); if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push(c); }
    if (fresh.length) K.sound('sound:tick');
    for (const row of byRow.values()) {
      for (const c of row) { c.style.opacity = ''; K.anim(c, [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: K.D('enter'), easing: K.E('out') }); Object.assign(c.style, { transformBox: 'fill-box', transformOrigin: 'center' }); }
      await K.wait(Math.max(K.D('typeGap'), 600 / byRow.size));
    }
    await fade;
    await K.wait(K.D('enter'));
  }
  return { split, resize };
}

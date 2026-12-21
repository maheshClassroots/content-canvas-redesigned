// tally - a count in tally marks: four upright strokes, the fifth struck across them, five to a group.
// Parts: thing[i] (one mark, figure; data { index, group }), group[g] (a complete five, the box behind it),
//        count (the total under the marks, hidden until a step enters it).
// Drawn 1:1 in its slot. Marks are rounded bars in the ones hue (blue) at rest; every other state from --p-*.
// Verbs: count - tap each mark in turn; each is numbered; judged { count } when all are counted.
//        pick  - tap one mark (judged { index }).
// Move: mark { to } - the marks from `shown` up to `to` are struck one by one (ctx.set({ shown: to }) at the end).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-tly{width:100%;height:100%;overflow:visible}
.ccr-tly .ccr-tly-bar{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);transform-box:fill-box}
.ccr-tly [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-tly-bar{fill:var(--h-base);stroke:none}
.ccr-tly .ccr-tly-box{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-tly [data-part="group"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-tly-box{fill:none;stroke:none}
.ccr-tly .ccr-tly-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none;cursor:pointer}
.ccr-tly .ccr-tly-count{fill:var(--h-base);stroke:none;font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);font-family:var(--ccr-font);font-variant-numeric:tabular-nums}
.ccr-tly .ccr-tly-num{fill:var(--ccr-ink);stroke:var(--ccr-surface);stroke-width:4;paint-order:stroke;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);font-family:var(--ccr-font);pointer-events:none}
`;

const COUNT_ROW = 42, NUM_ROW = 32; // the total under the marks; count numerals over them

/** Plan (slot units): pitch p, mark height h, one entry per mark. Pure. */
export function plan(n, W, H, hit, asked = true) {
  const G = Math.max(1, Math.ceil(n / 5));
  const pMin = asked ? hit * 1.2 : 14;
  let best = null;
  for (let C = 1; C <= G; C++) {
    const R = Math.ceil(G / C);
    // a group is 4p wide (+ the fifth's overhang), groups 1.6p apart; a row is 2.6p high, rows 0.9p apart
    const p = Math.min(64, (W - 16) / (C * 4.0 + (C - 1) * 0.8), (H - COUNT_ROW - R * NUM_ROW - 8) / (R * 1.7 + (R - 1) * 0.3));
    best = !best || (p > best.p && (best.p < pMin || p >= pMin)) || (best.p < pMin && p > best.p) ? { C, R, p } : best;
  }
  const p = Math.max(pMin, best.p), { C, R } = best;
  const h = 1.7 * p, gw = 4.0 * p, gap = 0.8 * p, rg = 0.3 * p + NUM_ROW;
  const rowsW = Math.min(G, C) * gw + (Math.min(G, C) - 1) * gap, th = R * h + (R - 1) * rg;
  const x0 = (W - rowsW) / 2, y0 = NUM_ROW + Math.max(0, (H - COUNT_ROW - NUM_ROW - th) / 2);
  const t = Math.max(6, p * 0.2);
  const marks = [], groups = [];
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), j = i % 5;
    const gx = x0 + (g % C) * (gw + gap), gy = y0 + Math.floor(g / C) * (h + rg);
    if (j === 0) groups.push({ x: gx, y: gy, w: gw, h, full: n >= (g + 1) * 5 });
    if (j < 4) marks.push({ i, g, x: gx + 0.5 * p + j * p, y: gy + h / 2, len: h, ang: 0 });
    else marks.push({ i, g, x: gx + gw / 2, y: gy + h / 2, len: Math.hypot(gw, h * 0.5), ang: -Math.atan2(h * 0.5, gw) * 180 / Math.PI });
  }
  return { p, h, t, marks, groups, total: { x: W / 2, y: y0 + th + 34 } };
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const W = ctx.box.w, H = ctx.box.h;
  const n = v.count | 0;
  const shown = v.shown < 0 || v.shown == null ? n : Math.min(n, v.shown | 0);
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const asked = !Array.isArray(ctx.asked) || ctx.asked.some((x) => ['pick', 'count'].includes(x));
  const P = plan(n, W, H, hit, asked);
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-tly');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${shown} in tally marks`);
  svg.dataset.hue = 'blue';

  P.groups.forEach((b, g) => {
    if (!b.full) return;
    const node = s('g', {}, s('rect', { class: 'ccr-tly-box', x: b.x - P.p * 0.2, y: b.y - P.p * 0.3, width: b.w + P.p * 0.4, height: b.h + P.p * 0.6, rx: 12 }));
    node.style.setProperty('--p-radius', '12px');
    ctx.part(node, { name: 'group', index: g, kind: 'figure' });
    svg.append(node);
  });
  const marks = P.marks.map((m) => {
    const L = m.len, T = P.t, fifth = m.i % 5 === 4;
    const hw = fifth ? L : P.p, hh = fifth ? Math.max(P.p * 0.8, T * 3) : P.h + P.p * 0.4;
    const bar = s('rect', { class: 'ccr-tly-bar', x: -T / 2, y: -L / 2, width: T, height: L, rx: T / 2 });
    const inner = s('g', { transform: `rotate(${fifth ? 90 + m.ang : 0})` }, bar);
    const node = s('g', { transform: `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})` },
      s('rect', { class: 'ccr-tly-hit', x: -hw / 2, y: -hh / 2, width: hw, height: hh }), inner);
    bar.style.transformOrigin = '50% 100%';
    node.addEventListener('click', () => ctx.act(tapVerb, { index: m.i }));
    ctx.part(node, { name: 'thing', index: m.i, kind: 'figure', hit: asked, data: { index: m.i, group: m.g } });
    // the count numeral, drawn hidden so the draw-time fit holds room for it
    const num = s('text', { class: 'ccr-tly-num', x: fifth ? P.p * 2.3 : 0, y: fifth ? -P.h * 0.2 : -P.h / 2 - 10, 'text-anchor': 'middle' }, String(m.i + 1));
    num.dataset.ccrOut = '';
    node.append(num);
    if (m.i >= shown) node.dataset.ccrOut = '';
    svg.append(node);
    return { ...m, node, bar, num };
  });
  if (v.total !== false) {
    const c = s('text', { class: 'ccr-tly-count', x: P.total.x, y: P.total.y, 'text-anchor': 'middle' }, ctx.text(String(n)));
    ctx.part(c, { name: 'count', index: 0, kind: 'text' });
    c.dataset.ccrOut = '';
    svg.append(c);
  }
  ctx.el.append(svg);

  let tapVerb = Array.isArray(ctx.asked) && ctx.asked.includes('pick') && !ctx.asked.includes('count') ? 'pick' : 'count';
  const counted = [];
  function countOne(i) {
    const m = marks[i];
    if (!m || m.i >= shown) return { pending: true, value: {} };
    if (!counted.includes(i)) {
      counted.push(i);
      m.num.textContent = String(counted.length);
      delete m.num.dataset.ccrOut;
    }
    if (counted.length < shown) return { pending: true, value: { count: counted.length } };
    return { value: { count: counted.length }, target: { part: 'thing', index: i } };
  }

  return {
    verbs: {
      count: (d = {}) => {
        tapVerb = 'count';
        if (d.all) { let r; for (let i = 0; i < shown; i++) r = countOne(i); return r || { value: { count: 0 } }; }
        return countOne(d.index);
      },
      pick: (d = {}) => {
        tapVerb = 'pick';
        const i = d.index | 0;
        return { value: { index: i }, target: { part: 'thing', index: i } };
      },
    },
    candidates: (verb, answer = {}) => {
      if (verb === 'count') return [{ all: true }];
      if (verb === 'pick') { const i = typeof answer === 'object' ? answer.index | 0 : answer | 0; return [{ index: i }, { index: (i + 1) % Math.max(1, shown) }]; }
      return [];
    },
    moves: {
      mark: async (args = {}) => {
        const to = Math.max(shown, Math.min(n, args.to == null ? n : args.to | 0));
        if (to === shown) return;
        const K = kit(ctx);
        const list = marks.slice(shown, to);
        if (!K.reduced) {
          await Promise.all(list.map((m, k) => {
            delete m.node.dataset.ccrOut;
            const delay = k * K.D('markGap');
            if (k === 0 || m.i % 5 === 4) setTimeout(() => K.sound('sound:tick'), delay);
            return Promise.all([
              K.done(K.anim(m.bar, [{ scale: '1 0' }, { scale: '1 1' }], { duration: K.D('morph'), delay, easing: K.E('out') })),
              K.done(K.anim(m.node, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('fast'), delay, easing: K.E('out') })),
            ]);
          }));
        }
        v.shown = to;
        ctx.set({ shown: to });
      },
    },
  };
}

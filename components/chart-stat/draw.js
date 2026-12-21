// chart-stat - totals over categories on a scale from 0 (chart-bar's frame), 640 x 420 model space.
//   stacked:    a column per category of two or three parts stacked, a key names the parts.
//   area:       points joined, the region under the line filled down to 0.
//   cumulative: the running total of the values, point to point (each point is the sum so far).
// Parts: bar[i] (stacked, column-major: i = category * layers + part), area (figure), point[i], segment[i] (figure),
//   value[i] (text: column total or point value), tick[k], tick-label[k], category[i], key[s], axis, name.
// Verbs: pick a bar (tap "bar"), a point (tap "point") or a tick (tap "tick") -> { index, value }.
// Moves: grow { to } columns or the area rise from the axis; trace: the line is drawn point to point.
import { kit } from '../../packs/motion/kit.js';
import { chartCss, frame, niceScale, tickCands, fmt, num } from '../chart-bar/draw.js';

export const css = chartCss + `
.ccr-ch .ccr-chl{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chl{stroke:var(--h-base);stroke-width:4}
.ccr-ch [data-part="point"]{transform-box:fill-box;transform-origin:50% 50%}
.ccr-ch .ccr-cht{fill:var(--p-fill);stroke:none}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-cht{fill:var(--h-fill2);fill-opacity:0.7}
`;

const VW = 640, VH = 420;
const HUES = ['blue', 'orange', 'teal'];

export function draw(ctx) {
  const v = ctx.values, s = ctx.s, variant = ctx.variant;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-ch');
  svg.setAttribute('role', 'img');
  const cats = v.categories || [], n = cats.length;
  const lists = [v.values, v.values2, v.values3].map((l) => (l || []).map(Number));
  const stacked = variant === 'stacked', cum = variant === 'cumulative';
  const L = stacked ? (lists[2].length ? 3 : 2) : 1;
  const hues = [...(v.hues || []), ...HUES].slice(0, 3);
  if (!stacked) svg.dataset.hue = hues[0];
  let run = 0;
  const vals = stacked ? cats.map((_, i) => lists.slice(0, L).reduce((a, l) => a + (l[i] || 0), 0))
    : cum ? lists[0].map((x) => (run += x)) : lists[0];
  const sc = niceScale(Math.max(...vals, 0), v.max || 0, v.step || 0);
  const series = stacked ? (v.series || []).slice(0, L) : [];
  const F = frame(ctx, svg, VW, VH, { n, cats, max: sc.max, step: sc.step, yName: v.yName, xName: v.xName,
    keys: series.map((name, i) => ({ name, hue: hues[i] })), tick: v.tap === 'tick' });
  const shown = v.shown >= 0 ? v.shown : n;
  const G = s('g'), marks = [];
  const label = (i, x, y, val, hide) => {
    const l = s('text', { x: fmt(x), y: fmt(y - F.t * 0.45), 'text-anchor': 'middle', 'font-size': fmt(F.t), 'data-hide': hide || !v.labels ? '' : null }, ctx.text(num(val)));
    ctx.part(l, { name: 'value', index: i, kind: 'text', data: { index: i } });
    G.append(l);
  };
  if (stacked) {
    const gap = F.bw * 0.22, w = F.bw - 2 * gap;
    for (let i = 0; i < n; i++) {
      let base = 0;
      const hide = i >= shown;
      for (let p = 0; p < L; p++) {
        const val = lists[p][i] || 0, idx = i * L + p, ya = F.y(base + val), yb = F.y(base), x = F.x0 + F.bw * i + gap;
        const hh = v.tap === 'bar' ? Math.max(yb - ya, F.hitM) : 0, hw = v.tap === 'bar' ? Math.max(w, F.hitM) : 0;
        const g = s('g', { 'data-hue': hues[p], 'data-pick': v.tap === 'bar' ? '' : null, 'data-hide': hide ? '' : null },
          hh ? s('rect', { class: 'ccr-chh', x: fmt(x + w / 2 - hw / 2), y: fmt((ya + yb) / 2 - hh / 2), width: fmt(hw), height: fmt(hh) }) : null,
          s('rect', { class: 'ccr-chm ccr-chb', x: fmt(x), y: fmt(ya), width: fmt(w), height: fmt(yb - ya) }));
        if (hh) g.addEventListener('click', () => ctx.act('pick', { index: idx }));
        ctx.part(g, { name: 'bar', index: idx, kind: 'figure', hit: !!hh, data: { index: idx, value: val } });
        G.append(g);
        marks[idx] = { value: val };
        base += val;
      }
      label(i, F.bx(i), F.y(base), base, hide);
    }
  } else {
    const pts = vals.map((val, i) => [F.bx(i), F.y(val)]);
    if (!cum) {
      const d = `M${fmt(pts[0][0])} ${fmt(F.y1)} ` + pts.map((p) => `L${fmt(p[0])} ${fmt(p[1])}`).join(' ') + ` L${fmt(pts[n - 1][0])} ${fmt(F.y1)} Z`;
      const a = s('g', { 'data-hide': shown < n ? '' : null }, s('path', { class: 'ccr-cht ccr-chb', d }));
      ctx.part(a, { name: 'area', index: 0, kind: 'figure' });
      G.append(a);
    }
    pts.slice(1).forEach((p, i) => {
      const g = s('g', { 'data-hide': i + 1 >= shown ? '' : null }, s('line', { class: 'ccr-chl', x1: fmt(pts[i][0]), y1: fmt(pts[i][1]), x2: fmt(p[0]), y2: fmt(p[1]) }));
      ctx.part(g, { name: 'segment', index: i, kind: 'figure', data: { index: i } });
      G.append(g);
    });
    pts.forEach((p, i) => {
      const hr = v.tap === 'point' ? Math.max(F.hitM / 2, 12) : 0;
      const g = s('g', { 'data-pick': hr ? '' : null, 'data-hide': i >= shown ? '' : null },
        hr ? s('circle', { class: 'ccr-chh', cx: fmt(p[0]), cy: fmt(p[1]), r: fmt(hr) }) : null,
        s('circle', { class: 'ccr-chm', cx: fmt(p[0]), cy: fmt(p[1]), r: 8 }));
      if (hr) g.addEventListener('click', () => ctx.act('pick', { index: i }));
      ctx.part(g, { name: 'point', index: i, kind: 'figure', hit: !!hr, data: { index: i, value: vals[i] } });
      G.append(g);
      label(i, p[0], p[1] - 4, vals[i], i >= shown);
      marks[i] = { value: vals[i] };
    });
  }
  svg.insertBefore(G, svg.lastChild);
  const what = stacked ? `A stacked column chart of ${series.join(', ')}` : cum ? 'A cumulative line, running totals' : 'An area chart';
  svg.setAttribute('aria-label', `${what}, scale 0 to ${num(sc.max)}: ${cats.map((c, i) => `${c} ${num(vals[i])}`).join(', ')}`);
  ctx.el.append(svg);

  const part = v.tap === 'tick' ? 'tick' : stacked ? 'bar' : 'point';
  const list = part === 'tick' ? F.ticks : marks;
  const pick = (d = {}) => ({ value: { index: d.index, value: (list[d.index] || {}).value }, target: { part, index: d.index } });
  const want = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index : list.findIndex((x) => x && Math.abs(x.value - Number(a.value)) < 1e-9)) : Number(a));
  const pop = async (k, from) => {
    const p = [...ctx.el.querySelectorAll('[data-part="point"]')], g = [...ctx.el.querySelectorAll('[data-part="segment"]')];
    const labs = [...ctx.el.querySelectorAll('[data-part="value"]')], st = k.D('beat');
    await Promise.all([...p.slice(from).map((el, j) => k.done(k.anim(el, [{ opacity: 0, scale: '0.4' }, { opacity: 1, scale: '1' }], { duration: k.D('enter'), delay: j * st, easing: k.E('out') }))),
      ...(v.labels ? labs.slice(from).map((el, j) => k.done(k.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: k.D('enter'), delay: j * st, easing: k.E('move') }))) : []),
      ...g.slice(Math.max(from - 1, 0)).map((el, j) => k.done(k.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: st, delay: j * st + k.D('fast'), easing: k.E('move') })))]);
  };
  return {
    verbs: { pick },
    candidates(verb, a) {
      const w = want(a);
      if (part === 'tick') return tickCands(F.ticks, w);
      return [{ index: w }, ...list.map((_, i) => i).filter((i) => i !== w).slice(0, 2).map((i) => ({ index: i }))];
    },
    reveal(a) { return [{ part, index: want(a) }]; },
    moves: {
      // grow: stacked columns (part on part) or the area rise from the axis, up to column `to`
      async grow(args = {}) {
        const k = kit(ctx);
        if (!stacked) {
          ctx.set({ shown: -1 });
          if (k.reduced) return;
          const a = ctx.el.querySelector('.ccr-cht');
          k.sound('sound:whoosh');
          await Promise.all([a ? k.done(k.anim(a, [{ scale: '1 0' }, { scale: '1 1' }], { duration: k.D('draw'), easing: k.E('out') })) : null, pop(k, shown >= n ? 0 : shown)]);
          return;
        }
        const to = Number.isInteger(args.to) ? Math.min(args.to, n - 1) : n - 1;
        const from = shown >= n || shown > to ? 0 : shown;
        ctx.set({ shown: to + 1 >= n ? -1 : to + 1 });
        if (k.reduced) return;
        const bs = ctx.el.querySelectorAll('.ccr-chb'), labs = ctx.el.querySelectorAll('[data-part="value"]'), list2 = [];
        for (let i = from; i <= to; i++) {
          const d0 = (i - from) * k.D('barGap');
          for (let p = 0; p < L; p++) list2.push(k.done(k.anim(bs[i * L + p], [{ scale: '1 0' }, { scale: '1 1' }], { duration: k.D('morph'), delay: d0 + p * k.D('morph'), easing: k.E('out'), fill: 'backwards' })));
          if (v.labels && labs[i]) list2.push(k.done(k.anim(labs[i], [{ opacity: 0 }, { opacity: 1 }], { duration: k.D('enter'), delay: d0 + L * k.D('morph'), fill: 'backwards' })));
        }
        k.sound('sound:whoosh');
        await Promise.all(list2);
      },
      // trace: the line is drawn point by point (area and cumulative)
      async trace() {
        if (stacked) return;
        const k = kit(ctx);
        ctx.set({ shown: -1 });
        if (k.reduced) return;
        await pop(k, shown >= n ? 0 : shown);
      },
    },
  };
}

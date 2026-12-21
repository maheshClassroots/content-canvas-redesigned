// chart-spread - how data spreads, 640 x 420 model space (box-plot: 640 x 300), scaled whole into the slot.
//   box-plot: the five-number summary (min, lower quartile, median, upper quartile, max) over a number line;
//             a second plot under it to compare, a key names them.
//   scatter:  a point per (x, y) pair on scales from 0 (chart-bar's frame for y), an optional trend line.
// Parts: box[g], whisker[g * 2 + j] (figure), mark[g * 5 + j] (figure: the five values), label[j] (text, first plot),
//   point[i] (figure), trend (figure), tick[k], tick-label[k], xtick-label[k] (text), key[g], axis, name.
// Verbs: pick a mark (tap "mark"), a point (tap "point") or a tick (tap "tick") -> { index, value }.
// Moves: grow: the box opens out from the median and the whiskers reach out; plot { to }: points come in one by one;
//   trace: the trend line is drawn.
import { kit } from '../../packs/motion/kit.js';
import { chartCss, frame, niceScale, tickCands, fmt, num } from '../chart-bar/draw.js';

export const css = chartCss + `
.ccr-ch .ccr-chl{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chl{stroke:var(--h-base);stroke-width:4}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chl.ccr-chk{stroke:var(--ccr-ink);stroke-width:5}
.ccr-ch [data-part="point"],.ccr-ch [data-part="box"],.ccr-ch [data-part="whisker"]{transform-box:fill-box}
.ccr-ch [data-part="point"]{transform-origin:50% 50%}
`;

const NAMES = ['Min', 'Q1', 'Median', 'Q3', 'Max'];

export function draw(ctx) {
  const v = ctx.values, s = ctx.s, variant = ctx.variant, box = variant === 'box-plot';
  const VW = 640, VH = box ? 300 : 420;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-ch');
  svg.setAttribute('role', 'img');
  const hues = [...(v.hues || []), 'blue', 'orange'];
  svg.dataset.hue = hues[0];
  const sc = Math.min(ctx.box.w / VW, ctx.box.h / VH) || 1;
  const t = (ctx.modelText ? ctx.modelText() : 16) / sc, hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const name = (str, i, x, y, anchor) => { if (!str) return; const n = s('text', { class: 'ccr-chn', x: fmt(x), y: fmt(y), 'text-anchor': anchor, 'font-size': fmt(t) }, ctx.text(str)); ctx.part(n, { name: 'name', index: i, kind: 'text' }); svg.append(n); };
  const marks = [];
  let ticks = [], part = 'tick', trendOn = false, X, Yf;
  const shown = v.shown >= 0 ? v.shown : Infinity;

  if (box) {
    part = v.tap === 'mark' ? 'mark' : 'tick';
    const sets = [v.five, (v.five2 || []).length ? v.five2 : null].filter(Boolean).map((f) => f.map(Number).sort((a, b) => a - b));
    const lo = Number(v.min) || 0, all = sets.flat();
    const ns = niceScale(Math.max(...all) - lo, v.max > lo ? v.max - lo : 0, v.step || 0);
    const hi = lo + ns.max, step = ns.step, nt = Math.round(ns.max / step);
    const two = sets.length > 1, keyW = two ? Math.max(...(v.series || []).map((x) => String(x).length)) * t * 0.6 + t : 0;
    const x0 = 24 + keyW, x1 = VW - 24, y1 = VH - t * 1.6 - (v.xName ? t * 1.6 : 0) - 8;
    X = (x) => x0 + ((x1 - x0) * (x - lo)) / (hi - lo);
    const top = t * (v.labels ? 3.9 : 2.6), rowH = (y1 - top - 10) / sets.length, bh = Math.min(rowH * 0.62, 110);
    for (let k = 0; k <= nt; k++) {
      const x = X(lo + k * step), val = +(lo + k * step).toFixed(6);
      const hh = v.tap === 'tick' ? Math.max(hitM, t * 2) : 0, hw = v.tap === 'tick' ? Math.max(hitM * 0.6, Math.min((x1 - x0) / nt, hitM)) : 0;
      const g = s('g', { 'data-pick': hh ? '' : null },
        hh ? s('rect', { class: 'ccr-chh', x: fmt(x - hw / 2), y: fmt(y1 - 4), width: fmt(hw), height: fmt(hh) }) : null,
        s('line', { class: 'ccr-chg', x1: fmt(x), x2: fmt(x), y1: fmt(top - 4), y2: fmt(y1 + 8) }));
      if (hh) g.addEventListener('click', () => ctx.act('pick', { index: k }));
      ctx.part(g, { name: 'tick', index: k, kind: 'figure', hit: !!hh, data: { index: k, value: val } });
      const l = s('text', { x: fmt(x), y: fmt(y1 + 8 + t * 1.1), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(num(val)));
      ctx.part(l, { name: 'tick-label', index: k, kind: 'text', data: { index: k } });
      svg.append(g, l);
      ticks.push({ index: k, value: val });
    }
    sets.forEach((f, gi) => {
      const cy = top + rowH * (gi + 0.5), ya = cy - bh / 2, yb = cy + bh / 2;
      const G = s('g', { 'data-hue': hues[gi] });
      [[f[0], f[1], 100], [f[3], f[4], 0]].forEach(([a, b, o], j) => {
        const w = s('g', {}, s('line', { class: 'ccr-chl ccr-chk', x1: fmt(X(a)), x2: fmt(X(b)), y1: fmt(cy), y2: fmt(cy) }));
        w.style.transformOrigin = `${o}% 50%`;
        ctx.part(w, { name: 'whisker', index: gi * 2 + j, kind: 'figure' });
        G.append(w);
      });
      const bx = s('g', {}, s('rect', { class: 'ccr-chm', x: fmt(X(f[1])), y: fmt(ya), width: fmt(X(f[3]) - X(f[1])), height: fmt(bh), rx: 4 }));
      const span = f[3] - f[1];
      bx.style.transformOrigin = `${fmt(span > 0 ? ((f[2] - f[1]) / span) * 100 : 50)}% 50%`;
      ctx.part(bx, { name: 'box', index: gi, kind: 'figure', data: { index: gi } });
      G.append(bx);
      f.forEach((val, j) => {
        const x = X(val), idx = gi * 5 + j, end = j === 0 || j === 4, h = end ? bh * 0.5 : bh;
        const hw = v.tap === "mark" ? hitM : 0, hh = hw ? Math.max(h, hitM) : 0;
        const g = s('g', { 'data-pick': hw ? '' : null },
          hw ? s('rect', { class: 'ccr-chh', x: fmt(x - hw / 2), y: fmt(cy - hh / 2), width: fmt(hw), height: fmt(hh) }) : null,
          s('line', { class: 'ccr-chl ccr-chk', x1: fmt(x), x2: fmt(x), y1: fmt(cy - h / 2), y2: fmt(cy + h / 2) }));
        if (hw) g.addEventListener('click', () => ctx.act('pick', { index: idx }));
        ctx.part(g, { name: 'mark', index: idx, kind: 'figure', hit: !!hw, data: { index: idx, value: val } });
        G.append(g);
        marks[idx] = { value: val };
        if (v.labels && gi === 0) {
          const l = s('text', { x: fmt(x), y: fmt(ya - t * 0.5 - (j % 2 ? t * 1.15 : 0)), 'text-anchor': 'middle', 'font-size': fmt(t * 0.9) }, ctx.text(NAMES[j]));
          ctx.part(l, { name: 'label', index: j, kind: 'text', data: { index: j } });
          G.append(l);
        }
      });
      if (two) {
        const k = s('text', { x: fmt(x0 - t * 0.6), y: fmt(cy + t * 0.35), 'text-anchor': 'end', 'font-size': fmt(t) }, ctx.text(String((v.series || [])[gi] || '')));
        ctx.part(k, { name: 'key', index: gi, kind: 'text', data: { index: gi } });
        G.append(k);
      }
      svg.append(G);
    });
    const ax = s('path', { class: 'ccr-cha', d: `M${fmt(x0 - 10)} ${fmt(y1)} L${fmt(x1 + 10)} ${fmt(y1)}` });
    ctx.part(ax, { name: 'axis', index: 0, kind: 'figure' });
    svg.append(ax);
    name(v.xName, 0, VW / 2, VH - t * 0.3, 'middle');
    svg.setAttribute('aria-label', `A box plot${two ? 's' : ''}: ${sets.map((f) => NAMES.map((nm, j) => `${nm} ${num(f[j])}`).join(', ')).join('; ')}`);
  } else {
    part = v.tap === 'point' ? 'point' : 'tick';
    const xs = (v.xs || []).map(Number), ys = (v.ys || []).map(Number), n = Math.min(xs.length, ys.length);
    const sy = niceScale(Math.max(...ys, 0), v.max || 0, v.step || 0), sx = niceScale(Math.max(...xs, 0), v.xMax || 0, v.xStep || 0);
    const F = frame(ctx, svg, VW, VH, { n: 1, max: sy.max, step: sy.step, yName: v.yName, xName: v.xName, tick: v.tap === 'tick' });
    ticks = F.ticks;
    X = (x) => F.x0 + ((F.x1 - F.x0 - 12) * x) / sx.max; Yf = F.y;
    const nx = Math.round(sx.max / sx.step);
    for (let k = 1; k <= nx; k++) {
      const x = X(k * sx.step), l = s('text', { x: fmt(x), y: fmt(F.y1 + t * 1.25), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(num(k * sx.step)));
      ctx.part(l, { name: 'xtick-label', index: k, kind: 'text', data: { index: k } });
      svg.insertBefore(s('line', { class: 'ccr-chg', x1: fmt(x), x2: fmt(x), y1: fmt(F.y0), y2: fmt(F.y1) }), svg.firstChild);
      svg.append(l);
    }
    // the least-squares line, clipped to the frame
    const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n, my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    const m = sxx ? sxy / sxx : 0, c = my - m * mx, f = (x) => m * x + c;
    let a = 0, b = sx.max;
    const clip = (yv) => (m ? (yv - c) / m : null);
    [0, sy.max].forEach((yv) => { const x = clip(yv); if (x === null) return; if (m > 0 ? yv === 0 : yv === sy.max) a = Math.max(a, x); else b = Math.min(b, x); });
    trendOn = !!v.trend && n > 1 && a < b;
    const tr = s('g', { 'data-hide': trendOn ? null : '' }, s('line', { class: 'ccr-chu', x1: fmt(X(a)), y1: fmt(F.y(f(a))), x2: fmt(X(b)), y2: fmt(F.y(f(b))) }));
    tr.style.transformOrigin = m > 0 ? '0% 100%' : '0% 0%';
    ctx.part(tr, { name: 'trend', index: 0, kind: 'figure' });
    svg.append(tr);
    for (let i = 0; i < n; i++) {
      const px = X(xs[i]), py = F.y(ys[i]), hr = v.tap === 'point' ? Math.max(hitM / 2, 12) : 0;
      const g = s('g', { 'data-pick': hr ? '' : null, 'data-hide': i >= shown ? '' : null },
        hr ? s('circle', { class: 'ccr-chh', cx: fmt(px), cy: fmt(py), r: fmt(hr) }) : null,
        s('circle', { class: 'ccr-chm', cx: fmt(px), cy: fmt(py), r: 8 }));
      if (hr) g.addEventListener('click', () => ctx.act('pick', { index: i }));
      ctx.part(g, { name: 'point', index: i, kind: 'figure', hit: !!hr, data: { index: i, value: ys[i], x: xs[i] } });
      svg.append(g);
      marks[i] = { value: ys[i] };
    }
    svg.setAttribute('aria-label', `A scatter of ${n} points${trendOn ? ' with a trend line' : ''}: ${xs.slice(0, n).map((x, i) => `(${num(x)}, ${num(ys[i])})`).join(', ')}`);
  }
  ctx.el.append(svg);

  const list = part === 'tick' ? ticks : marks;
  const pick = (d = {}) => ({ value: { index: d.index, value: (list[d.index] || {}).value }, target: { part, index: d.index } });
  const want = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index : list.findIndex((x) => x && Math.abs(x.value - Number(a.value)) < 1e-9)) : Number(a));
  return {
    verbs: { pick },
    candidates(verb, a) {
      const w = want(a);
      if (part === 'tick') return tickCands(ticks, w);
      return [{ index: w }, ...list.map((_, i) => i).filter((i) => i !== w).slice(0, 2).map((i) => ({ index: i }))];
    },
    reveal(a) { return [{ part, index: want(a) }]; },
    moves: {
      // grow: each box opens out from its median, then the whiskers reach to min and max
      async grow() {
        if (!box) return;
        const k = kit(ctx);
        if (k.reduced) return;
        const bs = [...ctx.el.querySelectorAll('[data-part="box"]')], ws = [...ctx.el.querySelectorAll('[data-part="whisker"]')];
        k.sound('sound:whoosh');
        await Promise.all([...bs.map((el) => k.done(k.anim(el, [{ scale: '0 1' }, { scale: '1 1' }], { duration: k.D('morph'), easing: k.E('out') }))),
          ...ws.map((el) => k.done(k.anim(el, [{ scale: '0 1' }, { scale: '1 1' }], { duration: k.D('morph'), delay: k.D('morph'), easing: k.E('out') })))]);
      },
      // plot: points come in one by one, up to point `to` (default all)
      async plot(args = {}) {
        if (box) return;
        const last = marks.length - 1, to = Number.isInteger(args.to) ? Math.min(args.to, last) : last;
        const from = shown > to || shown === Infinity ? 0 : shown, k = kit(ctx);
        ctx.set({ shown: to >= last ? -1 : to + 1 });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll('[data-part="point"]')].slice(from, to + 1);
        k.sound('sound:drop');
        await Promise.all(els.map((el, j) => k.done(k.anim(el, [{ opacity: 0, scale: '0.4' }, { opacity: 1, scale: '1' }], { duration: k.D('enter'), delay: j * k.D('stagger'), easing: k.E('out') }))));
      },
      // trace: the trend line is drawn from its left end
      async trace() {
        if (box) return;
        const k = kit(ctx);
        ctx.set({ trend: true });
        if (k.reduced) return;
        const el = ctx.el.querySelector('[data-part="trend"]');
        if (el) await k.done(k.anim(el, [{ scale: '0' }, { scale: '1' }], { duration: k.D('draw'), easing: k.E('move') }));
      },
    },
  };
}

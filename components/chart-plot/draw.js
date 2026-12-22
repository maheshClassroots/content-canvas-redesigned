// chart-plot - school charts of marks in a 640 x 420 model space, scaled whole into the slot.
//   pictogram: a row of symbols per category, one symbol stands for `per`, a half symbol for half of it; a key.
//   dot-plot:  a dot per data value stacked over a number line (min to max in steps).
//   line:      a point per category joined in order, on a scale from 0 (chart-bar's frame).
// Parts: symbol[k] / dot[k] / point[k] (figure), row[i] (figure: a pictogram row), segment[i] (figure, line),
//   category[i] (text), tick[k] (figure), tick-label[k] (text), key (text), axis (figure), name (text).
// Rest looks: marks are the hue (fill2, base edge); other states from --p-*.
// Verbs: pick a row (pictogram), a tick (dot-plot, line: reads a value) or a point (line) -> { index, value }.
// Moves: stack { to } symbols or dots come in one by one up to row/value `to`; trace: the line is drawn point to point.
import { kit } from '../../packs/motion/kit.js';
import { chartCss, frame, niceScale, tickCands, fmt, num } from '../chart-bar/draw.js';

export const css = chartCss + `
.ccr-ch .ccr-chl{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chl{stroke:var(--h-base);stroke-width:4}
.ccr-ch [data-part="point"]{transform-box:fill-box;transform-origin:50% 50%}
.ccr-ch .ccr-chr{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-ch [data-pick] > rect{pointer-events:all} /* a pick target takes the pointer whatever its look paints (fill none included) */
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chr{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
`;

const VW = 640, VH = 420;

function symbol(s, kind, x, y, S) {
  const c = { class: 'ccr-chm' };
  if (kind === 'square') return s('rect', { ...c, x: fmt(x + S * 0.08), y: fmt(y + S * 0.08), width: fmt(S * 0.84), height: fmt(S * 0.84), rx: fmt(S * 0.12) });
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.2 : 0.48) * S, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push(`${fmt(x + S / 2 + r * Math.cos(a))},${fmt(y + S * 0.53 + r * Math.sin(a))}`); }
    return s('polygon', { ...c, points: pts.join(' '), 'stroke-linejoin': 'round' });
  }
  return s('circle', { ...c, cx: fmt(x + S / 2), cy: fmt(y + S / 2), r: fmt(S * 0.42) });
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s, variant = ctx.variant;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-ch');
  svg.setAttribute('role', 'img');
  if (v.hue) svg.dataset.hue = v.hue;
  const sc = Math.min(ctx.box.w / VW, ctx.box.h / VH) || 1;
  const t = (ctx.modelText ? ctx.modelText() : 16) / sc, hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const shown = v.shown >= 0 ? v.shown : Infinity;
  const marks = [], rows = [];
  let ticks = [], pickPart = 'tick';
  const name = (str, i, x, y, anchor) => { if (!str) return; const n = s('text', { class: 'ccr-chn', x: fmt(x), y: fmt(y), 'text-anchor': anchor, 'font-size': fmt(t) }, ctx.text(str)); ctx.part(n, { name: 'name', index: i, kind: 'text' }); svg.append(n); };

  if (variant === 'pictogram') {
    pickPart = 'row';
    const cats = v.categories || [], vals = (v.values || []).map(Number), per = v.per || 1;
    const counts = vals.map((x) => x / per), most = Math.max(1, ...counts.map(Math.ceil));
    const lw = Math.max(...cats.map((c) => String(c).length)) * t * 0.6 + t;
    const keyH = t * 2;
    const rowH = Math.min((VH - keyH - 8) / cats.length, 110);
    const S = Math.min(rowH * 0.8, (VW - lw - 16) / most, 72);
    let k = 0;
    cats.forEach((c, i) => {
      const y = 4 + rowH * i, sy = y + (rowH - S) / 2;
      // a pickable row keeps the full, equal width (options look alike); a read-only row's band (a frame lands on it)
      // hugs its label and its pictures, so a framed row reads as that row and nothing past it
      const pick = v.tap === 'row';
      const rx0 = pick ? lw - t * 0.4 : lw - t - String(c).length * t * 0.6 - t * 0.5;
      const rx1 = pick ? VW - 4 : lw + S * Math.ceil(counts[i] - 0.25 + 1e-9) - (counts[i] % 1 > 0.25 ? S / 2 : 0) + t * 0.5;
      const g = s('g', { 'data-pick': pick ? '' : null },
        s('rect', { class: 'ccr-chr', x: fmt(rx0), y: fmt(y + rowH / 2 - Math.max(rowH, pick ? hitM : 0) / 2), width: fmt(rx1 - rx0), height: fmt(Math.max(rowH, pick ? hitM * 1.04 : 0)), rx: 8 }));
      if (v.tap === 'row') g.addEventListener('click', () => ctx.act('pick', { index: i }));
      ctx.part(g, { name: 'row', index: i, kind: 'figure', hit: v.tap === 'row', data: { index: i, value: vals[i] } });
      svg.append(g);
      const l = s('text', { x: fmt(lw - t), y: fmt(y + rowH / 2 + t * 0.35), 'text-anchor': 'end', 'font-size': fmt(t) }, ctx.text(String(c)));
      ctx.part(l, { name: 'category', index: i, kind: 'text', data: { index: i } });
      svg.append(l);
      const whole = Math.floor(counts[i] + 1e-9), half = counts[i] - whole > 0.25;
      for (let j = 0; j < whole + (half ? 1 : 0); j++) {
        const x = lw + S * j, part = j === whole;
        const sym = symbol(s, v.symbol, part ? 0 : x, part ? 0 : sy, S);
        const m = s('g', { 'data-hide': i >= shown ? '' : null, 'pointer-events': v.tap === 'row' ? 'none' : null }, part ? s('svg', { x: fmt(x), y: fmt(sy), width: fmt(S / 2), height: fmt(S), overflow: 'hidden' }, sym) : sym);
        // the half's own box (notes, rings and marks sit on the half, not on the whole it is cut from)
        if (part) m.append(s('rect', { 'data-ccr-box': '', x: fmt(x), y: fmt(sy), width: fmt(S / 2), height: fmt(S), fill: 'none', stroke: 'none' }));
        ctx.part(m, { name: 'symbol', index: k, kind: 'figure', data: { index: k, row: i, half: part } });
        svg.append(m);
        marks.push({ el: m, row: i }); k++;
      }
      rows.push({ value: vals[i] });
    });
    const ky = 4 + rowH * cats.length + t * 1.9, kg = s('g', {}, symbol(s, v.symbol, 4, ky - t * 1.35, t * 1.7),
      s('text', { x: fmt(4 + t * 2.1), y: fmt(ky), 'font-size': fmt(t) }, ctx.text(`stands for ${num(per)}${v.unit ? ' ' + v.unit : ''}`)));
    ctx.part(kg, { name: 'key', index: 0, kind: 'text' });
    svg.append(kg);
    svg.setAttribute('aria-label', `A pictogram, one symbol for ${num(per)}: ${cats.map((c, i) => `${c} ${num(vals[i])}`).join(', ')}`);
  } else if (variant === 'dot-plot') {
    const data = (v.data || []).map(Number).sort((a, b) => a - b);
    const lo = v.min ?? 0, step = v.step || 1, hi = Math.max(v.max || 0, data[data.length - 1] ?? 0, lo + step), n = Math.max(1, Math.ceil((hi - lo) / step - 1e-9));
    const x0 = t * 1.5, x1 = VW - t * 1.5, y1 = VH - t * 1.8 - (v.xName ? t * 1.5 : 0), gap = (x1 - x0) / n;
    const X = (val) => x0 + ((val - lo) / step) * gap;
    const col = {}; data.forEach((d) => { col[d] = (col[d] || 0) + 1; });
    const tall = Math.max(1, ...Object.values(col));
    const r = Math.min(gap * 0.36, (y1 - 12) / tall / 2.2, 26);
    const seen = {};
    data.forEach((d, k) => {
      const h = seen[d] = (seen[d] || 0) + 1;
      const m = s('g', { 'data-hide': k >= shown ? '' : null }, s('circle', { class: 'ccr-chm', cx: fmt(X(d)), cy: fmt(y1 - 6 - r - (h - 1) * r * 2.2), r: fmt(r) }));
      ctx.part(m, { name: 'dot', index: k, kind: 'figure', data: { index: k, value: d } });
      svg.append(m);
      marks.push({ el: m, value: d });
    });
    for (let k = 0; k <= n; k++) {
      const x = X(lo + k * step), val = +(lo + k * step).toFixed(6);
      const hh = v.tap === 'tick' ? Math.max(hitM, t * 2) : 0, hw = v.tap === 'tick' ? Math.max(hitM * 0.6, Math.min(gap, hitM)) : 0;
      const g = s('g', { 'data-pick': v.tap === 'tick' ? '' : null },
        v.tap === 'tick' ? s('rect', { class: 'ccr-chh', x: fmt(x - hw / 2), y: fmt(y1 - 4), width: fmt(hw), height: fmt(hh) }) : null,
        s('line', { class: 'ccr-chg', x1: fmt(x), x2: fmt(x), y1: fmt(y1), y2: fmt(y1 + 8) }));
      if (v.tap === 'tick') g.addEventListener('click', () => ctx.act('pick', { index: k }));
      ctx.part(g, { name: 'tick', index: k, kind: 'figure', hit: v.tap === 'tick', data: { index: k, value: val } });
      const l = s('text', { x: fmt(x), y: fmt(y1 + 8 + t * 1.1), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(num(val)));
      ctx.part(l, { name: 'tick-label', index: k, kind: 'text', data: { index: k } });
      svg.append(g, l);
      ticks.push({ index: k, value: val });
    }
    const ax = s('path', { class: 'ccr-cha', d: `M${fmt(x0 - 10)} ${fmt(y1)} L${fmt(x1 + 10)} ${fmt(y1)}` });
    ctx.part(ax, { name: 'axis', index: 0, kind: 'figure' });
    svg.append(ax);
    name(v.xName, 0, VW / 2, VH - t * 0.3, 'middle');
    svg.setAttribute('aria-label', `A dot plot of ${data.length} values from ${num(lo)} to ${num(hi)}: ${data.map(num).join(', ')}`);
  } else {
    pickPart = v.tap === 'point' ? 'point' : 'tick';
    const cats = v.categories || [], vals = (v.values || []).map(Number);
    const scl = niceScale(Math.max(...vals, 0), v.max || 0, v.step || 0);
    const F = frame(ctx, svg, VW, VH, { n: cats.length, cats, max: scl.max, step: scl.step, yName: v.yName, xName: v.xName, tick: v.tap === 'tick' });
    ticks = F.ticks;
    const pts = vals.map((val, i) => [F.bx(i), F.y(val)]);
    pts.slice(1).forEach((p, i) => {
      const g = s('g', { 'data-hide': i + 1 >= shown ? '' : null }, s('line', { class: 'ccr-chl', x1: fmt(pts[i][0]), y1: fmt(pts[i][1]), x2: fmt(p[0]), y2: fmt(p[1]) }));
      ctx.part(g, { name: 'segment', index: i, kind: 'figure', data: { index: i } });
      svg.append(g);
    });
    pts.forEach((p, i) => {
      const hr = v.tap === 'point' ? Math.max(hitM / 2, 12) : 0;
      const g = s('g', { 'data-pick': v.tap === 'point' ? '' : null, 'data-hide': i >= shown ? '' : null },
        hr ? s('circle', { class: 'ccr-chh', cx: fmt(p[0]), cy: fmt(p[1]), r: fmt(hr) }) : null,
        s('circle', { class: 'ccr-chm', cx: fmt(p[0]), cy: fmt(p[1]), r: 8 }));
      if (hr) g.addEventListener('click', () => ctx.act('pick', { index: i }));
      ctx.part(g, { name: 'point', index: i, kind: 'figure', hit: !!hr, data: { index: i, value: vals[i] } });
      svg.append(g);
      marks.push({ el: g, value: vals[i] });
    });
    svg.setAttribute('aria-label', `A line graph, scale 0 to ${num(scl.max)}: ${cats.map((c, i) => `${c} ${num(vals[i])}`).join(', ')}`);
  }
  ctx.el.append(svg);

  const list = pickPart === 'row' ? rows : pickPart === 'point' ? marks : ticks;
  const pick = (d = {}) => ({ value: { index: d.index, value: (list[d.index] || {}).value }, target: { part: pickPart, index: d.index } });
  const want = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index : list.findIndex((x) => Math.abs(x.value - Number(a.value)) < 1e-9)) : Number(a));
  return {
    verbs: { pick },
    candidates(verb, a) {
      const w = want(a);
      if (pickPart === 'tick') return tickCands(ticks, w);
      return [{ index: w }, ...list.map((_, i) => i).filter((i) => i !== w).slice(0, 2).map((i) => ({ index: i }))];
    },
    reveal(a) { return [{ part: pickPart, index: want(a) }]; },
    moves: {
      // stack: symbols (row by row) or dots (one by one) come in, up to row or dot `to` (default all)
      async stack(args = {}) {
        if (variant === 'line') return;
        const last = variant === 'pictogram' ? (v.categories || []).length - 1 : (v.data || []).length - 1;
        const to = Number.isInteger(args.to) ? Math.min(args.to, last) : last;
        const from = shown > to || shown === Infinity ? 0 : shown, k = kit(ctx);
        ctx.set({ shown: to >= last ? -1 : to + 1 });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll(variant === 'pictogram' ? '[data-part="symbol"]' : '[data-part="dot"]')];
        const go = marks.map((m, i) => [m, els[i]]).filter(([m], i) => (variant === 'pictogram' ? m.row >= from && m.row <= to : i >= from && i <= to));
        k.sound('sound:drop');
        await Promise.all(go.map(([, el], j) => k.done(k.anim(el, [{ opacity: 0, translate: `0 ${-k.X('rise') * 2}px` }, { opacity: 1, translate: '0 0' }],
          { duration: k.D('enter'), delay: j * k.D('stagger'), easing: k.E('out') }))));
      },
      // trace: the line is drawn point by point, each joining segment after its point
      async trace() {
        if (variant !== 'line') return;
        const k = kit(ctx);
        ctx.set({ shown: -1 });
        if (k.reduced) return;
        const p = [...ctx.el.querySelectorAll('[data-part="point"]')], g = [...ctx.el.querySelectorAll('[data-part="segment"]')];
        const step = k.D('beat');
        await Promise.all([...p.map((el, i) => k.done(k.anim(el, [{ opacity: 0, scale: '0.4' }, { opacity: 1, scale: '1' }], { duration: k.D('enter'), delay: i * step, easing: k.E('out') }))),
          ...g.map((el, i) => k.done(k.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: step, delay: i * step + k.D('fast'), easing: k.E('move') })))]);
      },
    },
  };
}

// chart-bar - school bar charts in a 640 x 420 model space, scaled whole into the slot.
//   bar:        one series, a bar per category, the value scale from 0 (honest bars).
//   double-bar: two series side by side per category, a key names them.
//   histogram:  bars that touch over class intervals (edges), the edges named under the axis.
// Parts: bar[i] (figure; double-bar: category-major, i = category * 2 + series), value[i] (text over a bar),
//   tick[k] (figure, a gridline at k steps), tick-label[k] (text), category[i] (text), key[s] (text),
//   axis (figure), guide (figure: a dashed read line from a bar's top to the scale), name (text: axis names).
// Rest looks: a bar is its series hue (fill2, base edge); every other state from --p-*.
// Verbs: pick a bar (tap: "bar") or a tick (tap: "tick", reads a value) -> { index, value }.
// Moves: grow { to } bars rise from the axis to their values (shown); read { index } the guide runs to the scale.
// Shared with chart-plot (line) and chart-round: frame(), niceScale(), chartCss.
import { kit } from '../../packs/motion/kit.js';

export const chartCss = `
.ccr-ch{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font);user-select:none;-webkit-user-select:none}
.ccr-ch text{fill:var(--ccr-ink);stroke:none;font-weight:var(--ccr-weight-label);font-variant-numeric:tabular-nums;pointer-events:none}
.ccr-ch .ccr-chm{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-chm{fill:var(--h-fill2);stroke:var(--h-base);stroke-width:1.5}
.ccr-ch .ccr-chb{transform-box:fill-box;transform-origin:50% 100%}
.ccr-ch .ccr-chg{stroke:var(--p-edge);stroke-width:var(--p-width);fill:none}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-chg{stroke:var(--ccr-line);stroke-width:1}
.ccr-ch .ccr-cha{stroke:var(--ccr-ink);stroke-width:2;fill:none;stroke-linecap:round}
.ccr-ch .ccr-chu{stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:6 5;fill:none}
.ccr-ch .ccr-chu[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-ink);stroke-width:2}
.ccr-ch .ccr-chh{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-ch [data-pick]{cursor:pointer}
.ccr-ch .ccr-chs{fill:var(--h-fill2);stroke:var(--h-base);stroke-width:1.5}
.ccr-ch .ccr-chn{fill:var(--ccr-body)}
.ccr-ch [data-hide]{visibility:hidden}
`;
export const css = chartCss;

export const fmt = (n) => +Number(n).toFixed(2);
export const num = (x) => String(+Number(x).toFixed(3));

/** A scale from 0: { max, step } with step 1, 2 or 5 x 10^k, at most 10 steps; author max/step win. */
export function niceScale(top, max = 0, step = 0) {
  if (max > 0 && step > 0) return { max, step };
  const want = max > 0 ? max : Math.max(top, 1e-9);
  let s = step;
  if (!(s > 0)) {
    const raw = want / 5, p = 10 ** Math.floor(Math.log10(raw));
    s = [1, 2, 5, 10].map((m) => m * p).find((m) => m >= raw);
  }
  return { max: max > 0 ? max : Math.ceil(want / s - 1e-9) * s, step: s };
}

/** The plot frame: y scale, category bands, axes, gridlines and ticks, axis names, the key.
 *  o: { n (bands), cats, edges, max, step, yName, xName, keys: [{ name, hue }], tick (taps) } */
export function frame(ctx, svg, VW, VH, o) {
  const s = ctx.s, sc = Math.min(ctx.box.w / VW, ctx.box.h / VH) || 1;
  const t = (ctx.modelText ? ctx.modelText() : 16) / sc;
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const { max, step } = o;
  const nt = Math.round(max / step);
  const tl = Array.from({ length: nt + 1 }, (_, k) => num(k * step));
  const lw = Math.max(...tl.map((x) => x.length)) * t * 0.6;
  const top = (o.yName || (o.keys && o.keys.length > 1) ? t * 2.2 : t * 0.8);
  const x0 = Math.max(lw + t * 0.8, o.tick ? hitM * 0.9 : 0) + 6, x1 = VW - 10;
  const y1 = VH - t * 1.6 - (o.xName ? t * 1.5 : 0) - (o.edges ? t * 0.2 : 0), y0 = top + 4;
  const y = (v) => y1 - ((y1 - y0) * v) / max;
  const bw = (x1 - x0) / o.n, bx = (i) => x0 + bw * (i + 0.5);
  const ticks = [];
  for (let k = 0; k <= nt; k++) {
    const yy = y(k * step);
    const g = s('g', { 'data-pick': o.tick ? '' : null }, s('line', { class: 'ccr-chg', x1: fmt(x0), x2: fmt(x1), y1: fmt(yy), y2: fmt(yy) }));
    if (o.tick) {
      const hh = Math.max(hitM * 1.08, t * 1.2), hw = Math.max(hitM * 1.08, lw + t);
      g.prepend(s('rect', { class: 'ccr-chh', x: fmt(x0 - hw), y: fmt(yy - hh / 2), width: fmt(hw), height: fmt(hh) }));
      g.addEventListener('click', () => ctx.act('pick', { index: k }));
    }
    ctx.part(g, { name: 'tick', index: k, kind: 'figure', hit: !!o.tick, data: { index: k, value: k * step } });
    const lab = s('text', { x: fmt(x0 - t * 0.4), y: fmt(yy + t * 0.35), 'text-anchor': 'end', 'font-size': fmt(t) }, ctx.text(tl[k]));
    ctx.part(lab, { name: 'tick-label', index: k, kind: 'text', data: { index: k } });
    svg.append(g, lab);
    ticks.push({ index: k, value: k * step, y: yy });
  }
  const ax = s('path', { class: 'ccr-cha', d: `M${fmt(x0)} ${fmt(y0 - 4)} L${fmt(x0)} ${fmt(y1)} L${fmt(x1)} ${fmt(y1)}` });
  ctx.part(ax, { name: 'axis', index: 0, kind: 'figure' });
  const names = [];
  if (o.yName) names.push(s('text', { class: 'ccr-chn', x: fmt(x0 - lw - t * 0.4), y: fmt(t * 1.1), 'font-size': fmt(t) }, ctx.text(o.yName)));
  if (o.xName) names.push(s('text', { class: 'ccr-chn', x: fmt((x0 + x1) / 2), y: fmt(VH - t * 0.3), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(o.xName)));
  names.forEach((n, i) => { ctx.part(n, { name: 'name', index: i, kind: 'text' }); svg.append(n); });
  (o.cats || []).forEach((c, i) => {
    const l = s('text', { x: fmt(bx(i)), y: fmt(y1 + t * 1.25), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(String(c)));
    ctx.part(l, { name: 'category', index: i, kind: 'text', data: { index: i } });
    svg.append(l);
  });
  (o.edges || []).forEach((e, i) => {
    const l = s('text', { x: fmt(x0 + bw * i), y: fmt(y1 + t * 1.25), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(num(e)));
    ctx.part(l, { name: 'category', index: i, kind: 'text', data: { index: i } });
    svg.append(l);
  });
  if (o.keys && o.keys.length > 1) {
    let kx = x1;
    [...o.keys].reverse().forEach((k, r) => {
      const i = o.keys.length - 1 - r, w = String(k.name).length * t * 0.58;
      const g = s('g', { 'data-hue': k.hue || null },
        s('rect', { class: 'ccr-chs', x: fmt(kx - w - t * 1.3), y: fmt(t * 0.3), width: fmt(t * 0.9), height: fmt(t * 0.9), rx: 2 }),
        s('text', { x: fmt(kx - w), y: fmt(t * 1.1), 'font-size': fmt(t) }, ctx.text(String(k.name))));
      ctx.part(g, { name: 'key', index: i, kind: 'text', data: { index: i } });
      svg.append(g);
      kx -= w + t * 2.4;
    });
  }
  svg.append(ax);
  return { t, hitM, x0, x1, y0, y1, y, bw, bx, ticks, max, step };
}

/** Tick candidates: the right tick and two others far enough apart. */
export function tickCands(ticks, want) {
  const w = ticks.filter((k) => k.index !== want && Math.abs(k.index - want) > 1).slice(0, 2);
  return [{ index: want }, ...w.map((k) => ({ index: k.index }))];
}

const VW = 640, VH = 420;
const HUES = ['blue', 'orange'];

export function draw(ctx) {
  const v = ctx.values, s = ctx.s, variant = ctx.variant;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-ch');
  svg.setAttribute('role', 'img');
  const vals = (v.values || []).map(Number), vals2 = (v.values2 || []).map(Number);
  const two = variant === 'double-bar', hist = variant === 'histogram';
  const hues = [...(v.hues || []), ...HUES].slice(0, 2);
  const cats = hist ? null : (v.categories || []);
  const n = vals.length;
  const sc = niceScale(Math.max(...vals, ...(two ? vals2 : []), 0), v.max || 0, v.step || 0);
  const series = two ? (v.series || ['A', 'B']) : [];
  const F = frame(ctx, svg, VW, VH, { n, cats, edges: hist ? v.edges : null, max: sc.max, step: sc.step, yName: v.yName, xName: v.xName,
    keys: series.map((name, i) => ({ name, hue: hues[i] })), tick: v.tap === 'tick' });
  const shown = v.shown >= 0 ? v.shown : n;
  const bars = [];
  const barsG = s('g');
  for (let i = 0; i < n; i++) {
    const row = two ? [vals[i], vals2[i] ?? 0] : [vals[i]];
    const gap = hist ? 0 : F.bw * (two ? 0.16 : 0.22);
    const w = (F.bw - 2 * gap) / row.length;
    row.forEach((val, si) => {
      const idx = two ? i * 2 + si : i, x = F.x0 + F.bw * i + gap + w * si;
      const hide = i >= shown, yy = F.y(val);
      const hh = v.tap === 'bar' ? Math.max(F.y1 - yy, F.hitM) : 0, hw = v.tap === 'bar' ? Math.max(w, F.hitM) : 0;
      const g = s('g', { 'data-hue': two ? hues[si] : (hues[0] || null), 'data-pick': v.tap === 'bar' ? '' : null, 'data-hide': hide ? '' : null },
        v.tap === 'bar' ? s('rect', { class: 'ccr-chh', x: fmt(x + w / 2 - hw / 2), y: fmt(F.y1 - hh), width: fmt(hw), height: fmt(hh) }) : null,
        s('rect', { class: 'ccr-chm ccr-chb', x: fmt(x), y: fmt(yy), width: fmt(w), height: fmt(F.y1 - yy) }));
      if (v.tap === 'bar') g.addEventListener('click', () => ctx.act('pick', { index: idx }));
      ctx.part(g, { name: 'bar', index: idx, kind: 'figure', hit: v.tap === 'bar', data: { index: idx, value: val } });
      barsG.append(g);
      const lab = s('text', { x: fmt(x + w / 2), y: fmt(yy - F.t * 0.35), 'text-anchor': 'middle', 'font-size': fmt(F.t), 'data-hide': hide || !v.labels ? '' : null }, ctx.text(num(val)));
      ctx.part(lab, { name: 'value', index: idx, kind: 'text', data: { index: idx } });
      barsG.append(lab);
      bars[idx] = { value: val, x: x + w / 2, y: yy };
    });
  }
  svg.insertBefore(barsG, svg.lastChild);
  const gi = v.guide >= 0 && bars[v.guide] ? bars[v.guide] : null;
  const guide = s('path', { class: 'ccr-chu', d: gi ? `M${fmt(gi.x)} ${fmt(gi.y)} L${fmt(F.x0)} ${fmt(gi.y)}` : 'M0 0', 'data-hide': gi ? null : '' });
  ctx.part(guide, { name: 'guide', index: 0, kind: 'figure' });
  svg.append(guide);
  const what = hist ? 'A histogram' : two ? `A double bar chart of ${series.join(' and ')}` : 'A bar chart';
  svg.setAttribute('aria-label', `${what}, scale 0 to ${num(sc.max)} in steps of ${num(sc.step)}: ${vals.map(num).join(', ')}`);
  ctx.el.append(svg);

  const tickV = (i) => (F.ticks[i] || {}).value;
  const pick = (d = {}) => (v.tap === 'tick'
    ? { value: { index: d.index, value: tickV(d.index) }, target: { part: 'tick', index: d.index } }
    : { value: { index: d.index, value: (bars[d.index] || {}).value }, target: { part: 'bar', index: d.index } });
  const want = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index
    : (v.tap === 'tick' ? F.ticks.findIndex((k) => Math.abs(k.value - Number(a.value)) < 1e-9) : bars.findIndex((b) => b && Math.abs(b.value - Number(a.value)) < 1e-9))) : Number(a));
  return {
    verbs: { pick },
    candidates(verb, a) {
      const w = want(a);
      if (v.tap === 'tick') return tickCands(F.ticks, w);
      return [{ index: w }, ...bars.map((_, i) => i).filter((i) => i !== w).slice(0, 2).map((i) => ({ index: i }))];
    },
    reveal(a) { return [{ part: v.tap === 'tick' ? 'tick' : 'bar', index: want(a) }]; },
    moves: {
      // grow: bars from the last shown up to `to` rise from the axis (all of them when every bar is already shown)
      async grow(args = {}) {
        const to = Number.isInteger(args.to) ? Math.min(args.to, n - 1) : n - 1;
        const from = shown >= n || shown > to ? 0 : shown, k = kit(ctx);
        ctx.set({ shown: to + 1 >= n ? -1 : to + 1 });
        if (k.reduced) return;
        const gs = ctx.el.querySelectorAll('.ccr-chb'), labs = ctx.el.querySelectorAll('[data-part="value"]');
        const per = two ? 2 : 1, list = [];
        for (let i = from; i <= to; i++) for (let si = 0; si < per; si++) {
          const d = (i - from) * k.D('barGap');
          list.push(k.done(k.anim(gs[i * per + si], [{ scale: '1 0' }, { scale: '1 1' }], { duration: k.D('morph'), delay: d, easing: k.E('out') })));
          if (labs[i * per + si]) list.push(k.done(k.anim(labs[i * per + si], [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: k.D('morph'), delay: d })));
        }
        k.sound('sound:whoosh');
        await Promise.all(list);
      },
      // read: a dashed guide runs from the top of bar `index` across to the scale
      async read(args = {}) {
        const i = Number(args.index);
        if (!bars[i]) return;
        const k = kit(ctx);
        ctx.set({ guide: i });
        if (k.reduced) return;
        const el = ctx.el.querySelector('.ccr-chu');
        if (!el) return;
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = '100% 50%';
        await k.done(k.anim(el, [{ scale: '0 1' }, { scale: '1 1' }], { duration: k.D('morph'), easing: k.E('move') }));
      },
    },
  };
}

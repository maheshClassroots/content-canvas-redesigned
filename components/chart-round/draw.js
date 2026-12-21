// chart-round - a pie or donut chart in a 640 x 420 model space, scaled whole into the slot.
//   pie:   slices from the top, clockwise, each as big as its share of the total; a key names each.
//   donut: the same as a ring, the centre carrying a word (the total).
// Parts: slice[i] (figure), key[i] (text: swatch, name, value or percent), centre (text, donut).
// Rest looks: a slice is its own hue (hues[i]: fill2, base edge, a surface gap between slices); other states from --p-*.
// Verbs: pick a slice (tap: "slice") -> { index, value }.
// Moves: sector { to } slices sweep round one after another up to slice `to`.
import { kit } from '../../packs/motion/kit.js';
import { chartCss, fmt, num } from '../chart-bar/draw.js';

export const css = chartCss + `
.ccr-ch .ccr-chp{stroke-linejoin:round}
.ccr-ch [data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-chp{stroke:var(--ccr-surface);stroke-width:3}
`;

const VW = 640, VH = 420, HUES = ['blue', 'orange', 'pink', 'teal', 'violet', 'azure'];

export function draw(ctx) {
  const v = ctx.values, s = ctx.s, donut = ctx.variant === 'donut';
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-ch');
  svg.setAttribute('role', 'img');
  const sc = Math.min(ctx.box.w / VW, ctx.box.h / VH) || 1;
  const t = (ctx.modelText ? ctx.modelText() : 16) / sc, hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const vals = (v.values || []).map(Number), cats = v.categories || [];
  const hues = [...(v.hues || []), ...HUES.filter((h) => !(v.hues || []).includes(h))];
  const total = vals.reduce((a, b) => a + b, 0) || 1;
  const R = 190, cx = 14 + R, cy = VH / 2, r0 = donut ? R * 0.55 : 0;
  const shown = v.shown >= 0 ? v.shown : vals.length;
  const P = (a, r) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  let a = 0;
  const slices = [];
  vals.forEach((val, i) => {
    const da = (2 * Math.PI * val) / total, b = a + da, big = da > Math.PI ? 1 : 0;
    let d;
    if (da >= 2 * Math.PI - 1e-6) {
      d = `M${fmt(cx)} ${fmt(cy - R)} A${R} ${R} 0 1 1 ${fmt(cx - 0.01)} ${fmt(cy - R)} Z` + (r0 ? ` M${fmt(cx)} ${fmt(cy - r0)} A${fmt(r0)} ${fmt(r0)} 0 1 0 ${fmt(cx - 0.01)} ${fmt(cy - r0)} Z` : '');
    } else {
      const [x1, y1] = P(a, R), [x2, y2] = P(b, R);
      if (r0) { const [x3, y3] = P(b, r0), [x4, y4] = P(a, r0); d = `M${fmt(x1)} ${fmt(y1)} A${R} ${R} 0 ${big} 1 ${fmt(x2)} ${fmt(y2)} L${fmt(x3)} ${fmt(y3)} A${fmt(r0)} ${fmt(r0)} 0 ${big} 0 ${fmt(x4)} ${fmt(y4)} Z`; }
      else d = `M${fmt(cx)} ${fmt(cy)} L${fmt(x1)} ${fmt(y1)} A${R} ${R} 0 ${big} 1 ${fmt(x2)} ${fmt(y2)} Z`;
    }
    const [mx, my] = P(a + da / 2, R); // the badge sits on the slice's outer arc (runtime: data-ccr-mark-at)
    const g = s('g', { 'data-hue': hues[i], 'data-pick': v.tap === 'slice' ? '' : null, 'data-hide': i >= shown ? '' : null }, s('path', { class: 'ccr-chm ccr-chp', d, 'fill-rule': 'evenodd' }), s('circle', { cx: fmt(mx), cy: fmt(my), r: 0.5, fill: 'none', stroke: 'none', style: 'stroke:none;fill:none', 'data-ccr-mark-at': '' }));
    if (v.tap === 'slice') g.addEventListener('click', () => ctx.act('pick', { index: i }));
    ctx.part(g, { name: 'slice', index: i, kind: 'figure', hit: v.tap === 'slice', data: { index: i, value: val } });
    g.style.transformBox = 'view-box'; g.style.transformOrigin = `${fmt(cx)}px ${fmt(cy)}px`;
    svg.append(g);
    slices.push({ value: val, a, da });
    a = b;
  });
  const kx = cx + R + 34, rowH = Math.max(t * 1.9, v.tap === 'slice' ? 0 : 0), ky0 = cy - (rowH * vals.length) / 2;
  vals.forEach((val, i) => {
    const y = ky0 + rowH * (i + 0.5);
    const word = v.show === 'percent' ? `${num((100 * val) / total)}%` : v.show === 'value' ? num(val) : '';
    const g = s('g', { 'data-hue': hues[i] },
      s('rect', { class: 'ccr-chs', x: fmt(kx), y: fmt(y - t * 0.55), width: fmt(t * 1.1), height: fmt(t * 1.1), rx: 3 }),
      s('text', { x: fmt(kx + t * 1.6), y: fmt(y + t * 0.36), 'font-size': fmt(t) }, ctx.text(`${cats[i] ?? ''}${word ? '  ' + word : ''}`)));
    ctx.part(g, { name: 'key', index: i, kind: 'text', data: { index: i } });
    svg.append(g);
  });
  if (donut && v.centre) {
    const c = s('text', { x: fmt(cx), y: fmt(cy + t * 0.36), 'text-anchor': 'middle', 'font-size': fmt(t) }, ctx.text(v.centre));
    ctx.part(c, { name: 'centre', index: 0, kind: 'text' });
    svg.append(c);
  }
  svg.setAttribute('aria-label', `A ${donut ? 'donut' : 'pie'} chart: ${cats.map((c, i) => `${c} ${num(vals[i])}`).join(', ')}`);
  ctx.el.append(svg);
  void hitM;

  const pick = (d = {}) => ({ value: { index: d.index, value: (slices[d.index] || {}).value }, target: { part: 'slice', index: d.index } });
  const want = (x) => (x && typeof x === 'object' ? (Number.isInteger(x.index) ? x.index : slices.findIndex((q) => Math.abs(q.value - Number(x.value)) < 1e-9)) : Number(x));
  return {
    verbs: { pick },
    candidates(verb, x) {
      const w = want(x);
      return [{ index: w }, ...slices.map((_, i) => i).filter((i) => i !== w).slice(0, 2).map((i) => ({ index: i }))];
    },
    reveal(x) { return [{ part: 'slice', index: want(x) }]; },
    moves: {
      // sector: each slice sweeps round from where the last one ended, one after another, up to slice `to`
      async sector(args = {}) {
        const last = slices.length - 1, to = Number.isInteger(args.to) ? Math.min(args.to, last) : last;
        const from = shown > to || shown >= slices.length ? 0 : shown, k = kit(ctx);
        ctx.set({ shown: to >= last ? -1 : to + 1 });
        if (k.reduced) return;
        const els = [...ctx.el.querySelectorAll('[data-part="slice"]')];
        const per = k.D('morph');
        k.sound('sound:whoosh');
        await Promise.all(els.slice(from, to + 1).map((el, j) => {
          const deg = (slices[from + j].da * 180) / Math.PI;
          return k.done(k.anim(el, [{ rotate: `${-deg}deg`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { rotate: '0deg', opacity: 1 }], { duration: per, delay: j * per * 0.8, easing: k.E('move') }));
        }));
      },
    },
  };
}

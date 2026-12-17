// story - a word problem's own object, drawn plainly as context (no gold, no attention).
//   road (420 x 240 space): the road x 40 to 380 (band y 118 to 142), its parts marked on it, the part
//        travelled dashed at y 156 in the object's hue, part labels y 180, the total's span y 202 and its
//        label y 226, place names over the ends, a bus or car at `at` parts.
//   tank (420 x 320 space): the tank x 150 to 270, y 40 to 250; parts stacked from the bottom on surface 2;
//        water to `done` parts in the hue; part labels on the right (thinned under 28 high); the water's
//        brace and label on the left; the total's span y 268 and label y 294; the name over it.
// Scaled whole into the slot. Parts are figures and texts with rest looks; other states from --p-*.

export const css = `
.ccr-story{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font)}
.ccr-story .ccr-st-f{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-story .ccr-st-road[data-state="default"]:not([data-flag]){fill:var(--ccr-line2);stroke:var(--ccr-body);stroke-width:1.5}
.ccr-story .ccr-st-centre{fill:none;stroke:var(--ccr-surface);stroke-width:2;stroke-dasharray:10 8}
.ccr-story .ccr-st-mark{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-story .ccr-st-mark[data-state="default"]:not([data-flag]){stroke:var(--h-base);stroke-width:2.5}
.ccr-story.ccr-st-tank .ccr-st-mark[data-state="default"]:not([data-flag]){stroke:var(--ccr-muted);stroke-width:1.5;stroke-dasharray:6 4}
.ccr-story .ccr-st-trav[data-state="default"]:not([data-flag]){fill:none;stroke:var(--h-base);stroke-width:3;stroke-dasharray:8 5;stroke-linecap:round}
.ccr-story .ccr-st-span{fill:none;stroke:var(--ccr-body);stroke-width:1.5;stroke-linecap:round}
.ccr-story .ccr-st-text{fill:var(--ccr-body);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
.ccr-story .ccr-st-total{fill:var(--ccr-ink);stroke:none;font-size:var(--ccr-type-label);font-weight:800}
.ccr-story .ccr-st-veh[data-state="default"]:not([data-flag]) .ccr-st-body{fill:var(--h-fill);stroke:var(--h-base);stroke-width:2}
.ccr-story .ccr-st-veh .ccr-st-body{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-story .ccr-st-veh .ccr-st-win{fill:var(--ccr-surface);stroke:var(--h-base);stroke-width:1}
.ccr-story .ccr-st-veh .ccr-st-wheel{fill:var(--ccr-ink);stroke:none}
.ccr-story .ccr-st-tankbody[data-state="default"]:not([data-flag]){fill:var(--ccr-surface2);stroke:var(--ccr-body);stroke-width:2.5}
.ccr-story .ccr-st-part{fill:var(--p-fill);stroke:none}
.ccr-story .ccr-st-part[data-state="default"]:not([data-flag]){fill:none}
.ccr-story .ccr-st-part[data-water][data-state="default"]:not([data-flag]){fill:var(--h-fill)}
.ccr-story .ccr-st-surface{fill:none;stroke:var(--h-base);stroke-width:2.5}
.ccr-story .ccr-st-brace{fill:none;stroke:var(--h-base);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.ccr-story .ccr-st-water{fill:var(--h-text);stroke:none;font-size:var(--ccr-type-label);font-weight:800}
`;

const fmt = (n) => +Number(n).toFixed(2);

export function draw(ctx) {
  const v = ctx.values;
  const s = ctx.s;
  const road = ctx.variant === 'road';
  const VW = 420, VH = road ? 240 : 320;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', `ccr-story ${road ? 'ccr-st-roadv' : 'ccr-st-tank'}`);
  svg.setAttribute('role', 'img');
  svg.dataset.hue = v.hue || (road ? 'orange' : 'azure');
  const n = v.parts || 1;
  const done = Math.min(v.done || 0, n);
  const labels = v.labels || [];
  const part = (node, name, index, kind = 'figure', data) => { ctx.part(node, { name, index, kind, data }); return node; };
  const text = (cls, x, y, str, anchor = 'middle') => s('text', { class: cls, x: fmt(x), y: fmt(y), 'text-anchor': anchor }, ctx.text(str));
  const span = (x1, x2, y) => s('path', { class: 'ccr-st-span', d: `M${fmt(x1)} ${fmt(y - 6)} V${fmt(y + 6)} M${fmt(x1)} ${fmt(y)} H${fmt(x2)} M${fmt(x2)} ${fmt(y - 6)} V${fmt(y + 6)}` });

  if (road) {
    const x0 = 40, L = 340, pw = L / n;
    if (v.from) svg.append(part(text('ccr-st-text', x0, 70, v.from, 'start'), 'place', 0, 'text'));
    if (v.to) svg.append(part(text('ccr-st-text', x0 + L, 70, v.to, 'end'), 'place', 1, 'text'));
    svg.append(part(s('rect', { class: 'ccr-st-f ccr-st-road', x: x0, y: 118, width: L, height: 24, rx: 4 }), 'road', 0));
    svg.append(s('line', { class: 'ccr-st-centre', x1: x0 + 6, y1: 130, x2: x0 + L - 6, y2: 130 }));
    if (v.split !== false) for (let i = 0; i <= n; i++) svg.append(part(s('line', { class: 'ccr-st-mark', x1: fmt(x0 + i * pw), y1: 112, x2: fmt(x0 + i * pw), y2: 148 }), 'mark', i));
    if (done > 0) svg.append(part(s('line', { class: 'ccr-st-f ccr-st-trav', x1: x0, y1: 156, x2: fmt(x0 + done * pw), y2: 156 }), 'travelled', 0));
    labels.forEach((t, i) => t && svg.append(part(text('ccr-st-text', x0 + (i + 0.5) * pw, 180, t), 'part-label', i, 'text')));
    if (v.total) {
      svg.append(part(span(x0, x0 + L, 202), 'total-span', 0));
      svg.append(part(text('ccr-st-total', x0 + L / 2, 228, v.total), 'total', 0, 'text'));
    }
    if (v.vehicle !== 'none') {
      const x = Math.max(x0 + 26, Math.min(x0 + L - 26, x0 + (v.at || 0) * pw));
      const g = s('g', { class: 'ccr-st-veh', transform: `translate(${fmt(x)} 0)` });
      if (v.vehicle === 'car') {
        g.append(s('path', { class: 'ccr-st-body', d: 'M-22 112 V102 Q-22 98 -18 98 H-12 L-6 90 H8 L14 98 H18 Q22 98 22 102 V112 Z' }),
          s('rect', { class: 'ccr-st-win', x: -5, y: 92, width: 11, height: 6, rx: 1 }));
      } else {
        g.append(s('rect', { class: 'ccr-st-body', x: -24, y: 88, width: 48, height: 24, rx: 4 }));
        for (const wx of [-19, -7, 5]) g.append(s('rect', { class: 'ccr-st-win', x: wx, y: 92, width: 9, height: 8, rx: 1 }));
      }
      for (const wx of [-13, 13]) g.append(s('circle', { class: 'ccr-st-wheel', cx: wx, cy: 114, r: 5 }));
      svg.append(part(g, 'vehicle', 0));
    }
    svg.setAttribute('aria-label', `A road${v.from ? ` from ${v.from}` : ''}${v.to ? ` to ${v.to}` : ''} in ${n} equal parts, ${done} travelled${v.total ? `; ${v.total}` : ''}`);
  } else {
    const x0 = 150, w = 120, top = 40, bottom = 250, ph = (bottom - top) / n;
    if (v.name) svg.append(part(text('ccr-st-total', x0 + w / 2, 24, v.name), 'name', 0, 'text'));
    svg.append(part(s('rect', { class: 'ccr-st-f ccr-st-tankbody', x: x0, y: top, width: w, height: bottom - top, rx: 6 }), 'tank', 0));
    for (let i = 0; i < n; i++) {
      const r = s('rect', { class: 'ccr-st-part', x: x0 + 1.5, y: fmt(bottom - (i + 1) * ph), width: w - 3, height: fmt(ph), 'data-water': i < done ? '' : null });
      svg.append(part(r, 'part', i, 'figure', { index: i, water: i < done }));
    }
    if (v.split !== false) for (let i = 1; i < n; i++) svg.append(part(s('line', { class: 'ccr-st-mark', x1: x0, y1: fmt(bottom - i * ph), x2: x0 + w, y2: fmt(bottom - i * ph) }), 'mark', i - 1));
    if (done > 0) svg.append(s('line', { class: 'ccr-st-surface', x1: x0 + 1.5, y1: fmt(bottom - done * ph), x2: x0 + w - 1.5, y2: fmt(bottom - done * ph) }));
    // part labels on the right; thinned when a part is under 28 high (the bottom one kept)
    const every = ph >= 28 ? 1 : ph >= 14 ? 2 : 3;
    labels.forEach((t, i) => { if (t && i % every === 0) svg.append(part(text('ccr-st-text', x0 + w + 12, bottom - (i + 0.5) * ph + 5, t, 'start'), 'part-label', i, 'text')); });
    if (done > 0 && v.water) {
      const y1 = bottom - done * ph + 2, y2 = bottom - 2, ym = (y1 + y2) / 2, x = x0 - 8, d = 14, hh = d / 2, q = Math.min(7, (y2 - y1) / 4);
      const br = s('path', { class: 'ccr-st-brace', d: `M${x} ${fmt(y1)} Q${x - hh} ${fmt(y1)} ${x - hh} ${fmt(y1 + q)} L${x - hh} ${fmt(ym - q)} Q${x - hh} ${fmt(ym)} ${x - d} ${fmt(ym)} Q${x - hh} ${fmt(ym)} ${x - hh} ${fmt(ym + q)} L${x - hh} ${fmt(y2 - q)} Q${x - hh} ${fmt(y2)} ${x} ${fmt(y2)}` });
      svg.append(part(br, 'water', 0));
      svg.append(text('ccr-st-water', x - d - 8, ym + 5, v.water, 'end'));
    }
    if (v.total) {
      svg.append(part(span(x0, x0 + w, 270), 'total-span', 0));
      svg.append(part(text('ccr-st-total', x0 + w / 2, 296, v.total), 'total', 0, 'text'));
    }
    svg.setAttribute('aria-label', `A tank in ${n} equal parts, ${done} filled${v.total ? `; ${v.total}` : ''}`);
  }
  ctx.el.append(svg);
  return {};
}

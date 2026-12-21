// graph - the coordinate plane: a grid in one or four quadrants with exact axis numbers, named points,
// segments and lines through points, and a polygon from its vertices (side lengths and angle marks optional).
// Model space: one cell is 40 units; the frame is the grid plus room for numbers and the axis names,
// scaled whole into the slot. Text lands at the label step after the scale (ctx.modelText).
// Parts: grid (the cells), axis[0 x, 1 y], tick-label[i] (x numbers, then y numbers), point[k], point-label[k],
// guide[k] (dashed leaders, from both axes, of the points guides names, or a point with guide: true), segment[k], line[k], polygon, side-label[k], angle[k].
// Verbs: place (a tap on the plane snaps to the nearest crossing; the learner's point is point[len(points)]),
// pick (a tap on a point or vertex).
// Moves (packs/motion/kit.js): plot { x, y, name } (leaders draw from the axes, the point drops in),
// join { from, to, line } (a segment, or a whole line, draws from one point to the other).

import { kit } from '../../packs/motion/kit.js';

const C = 40, ML = 46, MR = 36, MT0 = 36, MB = 42;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const ALL = '.ccr-board .ccr-gr';

export const css = `
.ccr-gr{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-gr .ccr-grt{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control);paint-order:stroke;stroke:var(--ccr-surface);stroke-width:4;stroke-linejoin:round}
.ccr-gr .ccr-grt[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-gr .ccr-grn{font-style:italic}
.ccr-gr .ccr-grc{fill:none;stroke:var(--ccr-muted);stroke-opacity:0.35;stroke-width:1;pointer-events:none}
.ccr-gr :is(.ccr-gra,.ccr-grg,.ccr-grs,.ccr-grl,.ccr-grm){fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round;pointer-events:none;vector-effect:non-scaling-stroke}
.ccr-gr .ccr-grg{stroke-dasharray:5 5}
.ccr-gr .ccr-grh{fill:var(--ccr-ink);pointer-events:none}
.ccr-gr .ccr-grp,.ccr-gr .ccr-gry{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-gr .ccr-gry{pointer-events:none}
.ccr-gr .ccr-grp{--p-radius:50%}
.ccr-gr .ccr-grp .ccr-grhit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-gr .ccr-grp[data-pick]{cursor:pointer}
.ccr-gr .ccr-grp[data-ghost]{opacity:0}
${ALL} .ccr-gra${REST}{--p-edge:var(--ccr-ink);--p-width:2.5}
${ALL} .ccr-grg${REST}{--p-edge:var(--h-base);--p-width:2}
${ALL} .ccr-grs${REST}{--p-edge:var(--h-base);--p-width:4}
${ALL} .ccr-grl${REST}{--p-edge:var(--h-base);--p-width:3}
${ALL} .ccr-grm${REST}{--p-edge:var(--h-edge);--p-width:2.5}
${ALL} .ccr-gry${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-base);--p-width:3}
${ALL} .ccr-grp${REST}{--p-fill:var(--h-base);--p-edge:var(--ccr-surface);--p-width:2.5}
.ccr-gr-hit{position:absolute;cursor:crosshair;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const PT = /^\s*([A-Za-z]'?)?\s*\(\s*([−-]?\d+(?:\.\d+)?)\s*,\s*([−-]?\d+(?:\.\d+)?)\s*\)\s*$/;
const nm = (s) => Number(String(s).replace('−', '-'));
/** A point as written: "A(2, 3)", "(−1, 4)" or { name, x, y, guide } -> { name, x, y, guide } or null (guide: led though unnamed). */
export function parsePoint(p) {
  if (p && typeof p === 'object') return Number.isFinite(+p.x) && Number.isFinite(+p.y) ? { name: p.name || '', x: +p.x, y: +p.y, guide: !!p.guide } : null;
  const m = PT.exec(String(p ?? ''));
  return m ? { name: m[1] || '', x: nm(m[2]), y: nm(m[3]) } : null;
}
const sgn = (n) => (n < 0 ? `−${Math.abs(n)}` : String(n));
const pair = (p) => `(${sgn(p.x)}, ${sgn(p.y)})`;

export function draw(ctx) {
  const v = ctx.values;
  const S = ctx.s;
  const x0 = v.xmin ?? 0, x1 = v.xmax ?? 6, y0 = v.ymin ?? 0, y1 = v.ymax ?? 6, every = v.every || 1;
  const nx = Math.max(1, x1 - x0), ny = Math.max(1, y1 - y0);
  const W = ML + nx * C + MR, H = MT0 + ny * C + MB;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const MTx = ctx.modelText ? ctx.modelText() : 16;
  const fs = Math.max(14, Math.ceil(MTx / sc));
  const fsN = Math.max(fs, Math.ceil((ctx.numeralText ? ctx.numeralText() : 22) * 0.8 / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 44) / sc;
  const X = (x) => ML + (x - x0) * C, Y = (y) => MT0 + (y1 - y) * C;
  const ax = Math.max(x0, Math.min(x1, 0)), ay = Math.max(y0, Math.min(y1, 0));

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-gr');
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const add = (el, name, index, kind, data, extra = {}) => { ctx.part(el, { name, index, kind, ...extra, ...(data ? { data } : {}) }); return el; };
  const text = (x, y, str, { anchor = 'middle', size = fs, big = false, cls = '' } = {}) =>
    S('text', { class: `ccr-grt ${cls}`.trim(), x: +x.toFixed(2), y: +y.toFixed(2), 'text-anchor': anchor, 'font-size': size, 'data-big': big ? '' : null }, ctx.text(str));

  // the grid
  let d = '';
  for (let i = 0; i <= nx; i++) d += `M${X(x0 + i)} ${Y(y1)}V${Y(y0)}`;
  for (let j = 0; j <= ny; j++) d += `M${X(x0)} ${Y(y0 + j)}H${X(x1)}`;
  svg.append(add(S('path', { class: 'ccr-grc', d }), 'grid', 0, 'figure'));

  // the polygon under everything drawn on it
  const pts = (Array.isArray(v.points) ? v.points : []).map(parsePoint).filter(Boolean);
  const byName = (n) => pts.find((p) => p.name && p.name === n);
  const layer = S('g', {});
  svg.append(layer);
  const poly = String(v.polygon || '').replace(/[^A-Za-z']/g, '').match(/[A-Za-z]'?/g) || [];
  const verts = poly.map(byName).filter(Boolean);
  if (verts.length >= 3) {
    layer.append(add(S('path', { class: 'ccr-gry', d: `M${verts.map((p) => `${X(p.x)} ${Y(p.y)}`).join('L')}Z` }), 'polygon', 0, 'figure'));
  }

  // axes, with arrowheads at the positive ends and their names
  const axes = S('g', {});
  axes.append(add(S('path', { class: 'ccr-gra', d: `M${X(x0)} ${Y(ay)}H${X(x1) + 22}` }), 'axis', 0, 'figure'));
  axes.append(add(S('path', { class: 'ccr-gra', d: `M${X(ax)} ${Y(y0)}V${Y(y1) - 22}` }), 'axis', 1, 'figure'));
  axes.append(S('path', { class: 'ccr-grh', d: `M${X(x1) + 30} ${Y(ay)}l-12 -6v12z M${X(ax)} ${Y(y1) - 30}l-6 12h12z` }));
  axes.append(text(X(x1) + 30, Y(ay) + fs * 1.25, v.xName || 'x', { cls: 'ccr-grn', big: true }));
  axes.append(text(X(ax) - 10, Y(y1) - 24, v.yName || 'y', { anchor: 'end', cls: 'ccr-grn', big: true }));
  svg.append(axes);

  // the numbers: x under the x axis, y left of the y axis; 0 once, under and left of the origin
  let ti = 0;
  const origin = ax === 0 && ay === 0;
  for (let x = x0; x <= x1; x++) {
    if ((x - x0) % every && x !== 0) continue;
    if (x === 0 && origin) continue;
    const t = text(X(x), Y(ay) + 8 + fs * 0.9, sgn(x));
    svg.append(add(t, 'tick-label', ti++, 'text', { axis: 'x', value: x }));
  }
  for (let y = y0; y <= y1; y++) {
    if ((y - y0) % every && y !== 0) continue;
    if (y === 0 && origin) continue;
    svg.append(add(text(X(ax) - 8, Y(y) + fs * 0.34, sgn(y), { anchor: 'end' }), 'tick-label', ti++, 'text', { axis: 'y', value: y }));
  }
  if (origin) svg.append(add(text(X(0) - 8, Y(0) + 8 + fs * 0.9, '0', { anchor: 'end', big: true }), 'tick-label', ti++, 'text', { axis: 'o', value: 0 }));

  // segments and lines through named points
  const pairOf = (s) => (Array.isArray(s) ? s : String(s).match(/[A-Za-z]'?/g) || []).map(byName);
  const clip = (a, b) => {
    // the line through a and b, cut to the grid
    const dx = b.x - a.x, dy = b.y - a.y, ts = [];
    if (dx) ts.push((x0 - a.x) / dx, (x1 - a.x) / dx);
    if (dy) ts.push((y0 - a.y) / dy, (y1 - a.y) / dy);
    const inside = ts.filter((t) => { const x = a.x + t * dx, y = a.y + t * dy; return x >= x0 - 1e-6 && x <= x1 + 1e-6 && y >= y0 - 1e-6 && y <= y1 + 1e-6; });
    const lo = Math.min(...inside), hi = Math.max(...inside);
    return [{ x: a.x + lo * dx, y: a.y + lo * dy }, { x: a.x + hi * dx, y: a.y + hi * dy }];
  };
  const segEls = [];
  const drawSeg = (s, k, isLine) => {
    const [a, b] = pairOf(s);
    if (!a || !b || (a.x === b.x && a.y === b.y)) return null;
    const [p, q] = isLine ? clip(a, b) : [a, b];
    const el = S('path', { class: isLine ? 'ccr-grl' : 'ccr-grs', d: `M${X(p.x)} ${Y(p.y)}L${X(q.x)} ${Y(q.y)}`, 'data-from': `${X(a.x)} ${Y(a.y)}` });
    layer.append(add(el, isLine ? 'line' : 'segment', k, 'figure', { from: a.name, to: b.name }));
    segEls.push(el);
    return el;
  };
  (Array.isArray(v.lines) ? v.lines : []).forEach((s, k) => drawSeg(s, k, true));
  (Array.isArray(v.segments) ? v.segments : []).forEach((s, k) => drawSeg(s, k, false));

  // side lengths and angle marks of the polygon
  if (verts.length >= 3) {
    const n = verts.length;
    const cx = verts.reduce((s, p) => s + p.x, 0) / n, cy = verts.reduce((s, p) => s + p.y, 0) / n;
    if (v.sides) verts.forEach((p, k) => {
      const q = verts[(k + 1) % n], len = Math.hypot(q.x - p.x, q.y - p.y);
      if (Math.abs(len * 10 - Math.round(len * 10)) > 1e-6) return;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      let ox = -(q.y - p.y), oy = q.x - p.x;
      const ol = Math.hypot(ox, oy) || 1;
      ox /= ol; oy /= ol;
      if (ox * (mx - cx) + oy * (my - cy) < 0) { ox = -ox; oy = -oy; }
      const tx = X(mx) + ox * (fs * 0.9 + 6), ty = Y(my) - oy * (fs * 0.9 + 6) + fs * 0.34;
      svg.append(add(text(tx, ty, `${Number(len.toFixed(1))}${v.unit ? ` ${v.unit}` : ''}`, { big: true }), 'side-label', k, 'text', { value: len }));
    });
    if (v.angles) verts.forEach((p, k) => {
      const a = verts[(k + n - 1) % n], b = verts[(k + 1) % n];
      const u = [X(a.x) - X(p.x), Y(a.y) - Y(p.y)], w = [X(b.x) - X(p.x), Y(b.y) - Y(p.y)];
      const lu = Math.hypot(...u), lw = Math.hypot(...w), r = 16;
      const ua = [u[0] / lu, u[1] / lu], wa = [w[0] / lw, w[1] / lw];
      const px = X(p.x), py = Y(p.y);
      let dd;
      if (Math.abs(ua[0] * wa[0] + ua[1] * wa[1]) < 1e-6) dd = `M${px + ua[0] * r} ${py + ua[1] * r}l${wa[0] * r} ${wa[1] * r}l${-ua[0] * r} ${-ua[1] * r}`;
      else {
        const sweep = ua[0] * wa[1] - ua[1] * wa[0] > 0 ? 1 : 0;
        dd = `M${px + ua[0] * r} ${py + ua[1] * r}A${r} ${r} 0 0 ${sweep} ${px + wa[0] * r} ${py + wa[1] * r}`;
      }
      layer.append(add(S('path', { class: 'ccr-grm', d: dd }), 'angle', k, 'figure'));
    });
  }

  // guides (dashed leaders from both axes) and points
  const guide = (p, k) => {
    const g = S('path', { class: 'ccr-grg', d: `M${X(p.x)} ${Y(ay)}V${Y(p.y)}M${X(ax)} ${Y(p.y)}H${X(p.x)}` });
    layer.append(add(g, 'guide', k, 'figure'));
    return g;
  };
  const cs = verts.length >= 3 ? verts : pts, cen = cs.length >= 3 ? { x: cs.reduce((a, p) => a + p.x, 0) / cs.length, y: cs.reduce((a, p) => a + p.y, 0) / cs.length } : null;
  const R = 8, tap = v.tap === 'pick' || v.tap === 'place' ? v.tap : null;
  const dots = [];
  const point = (p, k, ghost) => {
    const g = S('g', { class: 'ccr-grp', 'data-pick': tap === 'pick' ? '' : null, 'data-ghost': ghost ? '' : null, 'data-k': k });
    g.append(S('circle', { class: 'ccr-grhit', cx: X(p.x), cy: Y(p.y), r: tap === 'pick' ? Math.max(R + 4, hitM / 2) : R }), S('circle', { cx: X(p.x), cy: Y(p.y), r: R }));
    if (tap === 'pick') g.addEventListener('click', () => ctx.act('pick', { index: k }));
    svg.append(add(g, 'point', k, 'figure', { x: p.x, y: p.y, name: p.name }, { hit: tap === 'pick' }));
    dots.push(g);
    return g;
  };
  const labelOf = (p, k) => {
    const str = `${p.name}${v.coords ? pair(p) : ''}`;
    if (!str) return null;
    // the name sits away from the plane's centre so it does not sit on the axes
    // below and right of the point (the verdict disc takes its top right), above when it sits on the x axis,
    // left when it is at the right edge
    let right = p.x >= x1 - 0.5 || (p.x < ax && p.x === x0) ? -1 : 1, up = p.y === ay || p.y <= y0 + 0.5 ? 1 : -1;
    // with three points or more: away from their centre (outside a shape)
    if (cen && (p.x !== cen.x || p.y !== cen.y)) { right = p.x < cen.x ? -1 : 1; up = p.y < cen.y ? -1 : 1; }
    // up and right is where the verdict disc sits: there the name goes right, level with the point
    const ur = up > 0 && right > 0;
    const t = text(X(p.x) + right * (ur ? 16 : 13), Y(p.y) + (ur ? fsN * 0.75 : up > 0 ? -12 : 12 + fsN * 0.75), str, { anchor: right > 0 ? 'start' : 'end', size: fsN, big: true });
    svg.append(add(t, 'point-label', k, 'text'));
    return t;
  };
  const gs = String(v.guides || '');
  pts.forEach((p, k) => { if (gs === '*' || p.guide || (p.name && gs.includes(p.name))) guide(p, k); });
  pts.forEach((p, k) => { point(p, k); labelOf(p, k); });
  const n0 = pts.length;
  let mine = null;
  if (tap === 'place') mine = point({ x: ax, y: ay, name: '' }, n0, true);
  svg.setAttribute('aria-label', `Coordinate grid, x from ${x0} to ${x1}, y from ${y0} to ${y1}${pts.length ? `, points ${pts.map((p) => `${p.name} ${pair(p)}`).join(', ')}` : ''}`);
  ctx.el.append(svg);

  // place: the tap area over the grid (HTML, so it holds the band's hit size); a tap snaps to the nearest crossing
  const snap = (mx, my) => ({ x: Math.max(x0, Math.min(x1, Math.round((mx - ML) / C + x0))), y: Math.max(y0, Math.min(y1, Math.round(y1 - (my - MT0) / C))) });
  const node = (p) => (p.y - y0) * (nx + 1) + (p.x - x0);
  const moveMine = (p) => {
    if (!mine) return;
    for (const c of mine.querySelectorAll('circle')) { c.setAttribute('cx', X(p.x)); c.setAttribute('cy', Y(p.y)); }
    delete mine.dataset.ghost;
  };
  let cur = { x: ax, y: ay };
  if (tap === 'place') {
    const ox = (ctx.box.w - W * sc) / 2, oy = (ctx.box.h - H * sc) / 2;
    const area = ctx.h('div', { class: 'ccr-gr-hit', role: 'application', tabindex: '0', 'aria-label': `${svg.getAttribute('aria-label')}. Tap a crossing to place a point; arrows move it.`, 'data-ccr-hit': '' });
    Object.assign(area.style, { left: `${ox + (ML - C / 2) * sc}px`, top: `${oy + (MT0 - C / 2) * sc}px`, width: `max(var(--ccr-hit), ${(nx + 1) * C * sc}px)`, height: `max(var(--ccr-hit), ${(ny + 1) * C * sc}px)` });
    const toModel = (e) => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(m.inverse());
    };
    let down = false;
    area.addEventListener('pointerdown', (e) => { down = true; try { area.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    area.addEventListener('pointermove', (e) => { if (!down) return; const p = toModel(e); if (p) moveMine(snap(p.x, p.y)); });
    area.addEventListener('pointerup', (e) => { if (!down) return; down = false; const p = toModel(e); if (!p) return; cur = snap(p.x, p.y); moveMine(cur); ctx.act('place', { ...cur }); });
    area.addEventListener('pointercancel', () => { down = false; });
    area.addEventListener('keydown', (e) => {
      const dx = { ArrowRight: 1, ArrowLeft: -1 }[e.key] || 0, dy = { ArrowUp: 1, ArrowDown: -1 }[e.key] || 0;
      if (!dx && !dy && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!dx && !dy) { ctx.act('place', { ...cur }); return; }
      cur = { x: Math.max(x0, Math.min(x1, cur.x + dx)), y: Math.max(y0, Math.min(y1, cur.y + dy)) };
      moveMine(cur);
    });
    ctx.el.append(area);
  }

  const placed = (detail = {}) => {
    if (Number.isFinite(+detail.x) && Number.isFinite(+detail.y)) return { x: +detail.x, y: +detail.y };
    if (Number.isInteger(detail.index)) return { x: x0 + (detail.index % (nx + 1)), y: y0 + Math.floor(detail.index / (nx + 1)) };
    return parsePoint(detail.value) || cur;
  };
  const K = () => kit(ctx);
  const at = (sel) => ctx.el.querySelector(sel);

  return {
    verbs: {
      place(detail = {}) {
        const p = placed(detail);
        cur = p;
        moveMine(p);
        return { value: { x: p.x, y: p.y, index: node(p), value: pair(p) }, target: { part: 'point', index: n0 } };
      },
      pick(detail = {}) {
        const k = Number.isInteger(detail.index) ? detail.index : Math.max(0, pts.findIndex((p) => p.name === detail.name));
        const p = pts[k] || {};
        return { value: { index: k, name: p.name, x: p.x, y: p.y }, target: { part: 'point', index: k } };
      },
    },
    candidates(verb, ans) {
      if (verb === 'pick') {
        const right = ans && typeof ans === 'object' ? ans.index ?? 0 : Number(ans) || 0;
        return [{ index: right }, ...pts.map((_, i) => i).filter((i) => i !== right).slice(0, 2).map((index) => ({ index }))];
      }
      const p = placed(ans && typeof ans === 'object' ? ans : { value: ans });
      // the classic slip: x and y swapped, then one off
      const w = [{ x: p.y, y: p.x }, { x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }].filter((q) => (q.x !== p.x || q.y !== p.y) && q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1);
      return [p, ...w.slice(0, 2)];
    },
    reveal(answer) {
      if (tap === 'place') { moveMine(placed(answer && typeof answer === 'object' ? answer : { value: answer })); return [{ part: 'point', index: n0 }]; }
      return [{ part: 'point', index: answer && typeof answer === 'object' ? answer.index ?? 0 : Number(answer) || 0 }];
    },
    moves: {
      // plot: the leaders draw out from both axes, then the point drops in at (x, y) and its name rises in
      async plot(args = {}) {
        const x = Number(args.x), y = Number(args.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const k = K(), name = args.name || '';
        const list = (Array.isArray(v.points) ? v.points.slice() : []);
        // a named point is led through guides; an unnamed one carries its own leaders (guide: true)
        list.push(name ? `${name}(${x}, ${y})` : { x, y, guide: true });
        ctx.set({ points: list, guides: v.guides === '*' ? '*' : `${v.guides || ''}${name || ''}` });
        if (k.reduced) return;
        const idx = list.length - 1;
        const gl = ctx.el.querySelectorAll('.ccr-grg'), g = gl[gl.length - 1], dot = at(`.ccr-grp[data-k="${idx}"]`);
        const labs = ctx.el.querySelectorAll('.ccr-grt[data-big]');
        const lab = name || v.coords ? labs[labs.length - 1] : null;
        if (dot) dot.style.opacity = '0';
        if (lab) lab.style.opacity = '0';
        k.sound('sound:whoosh');
        await k.done(k.anim(g, [{ opacity: 0 }, { opacity: 1 }], { duration: k.D('draw'), easing: k.E('move') }));
        if (dot) dot.style.opacity = '';
        await k.arrive(dot, 0, -C * 1.5, { lift: 0 });
        k.sound('sound:drop');
        if (lab) { lab.style.opacity = ''; await k.typeIn([lab]); }
      },
      // join: a segment (or with line: true, the whole line) grows from `from` to `to`
      async join(args = {}) {
        const pair2 = `${args.from || ''}${args.to || ''}`;
        const [a, b] = pairOf(pair2);
        if (!a || !b) return;
        const k = K(), isLine = !!args.line, key = isLine ? 'lines' : 'segments';
        const list = (Array.isArray(v[key]) ? v[key].slice() : []);
        list.push(pair2);
        ctx.set({ [key]: list });
        if (k.reduced) return;
        const el = ctx.el.querySelectorAll(isLine ? '.ccr-grl' : '.ccr-grs')[list.length - 1];
        if (!el) return;
        el.style.transformBox = 'view-box';
        el.style.transformOrigin = `${X(a.x)}px ${Y(a.y)}px`;
        await k.done(k.anim(el, [{ scale: '0' }, { scale: '1' }], { duration: k.D('draw'), easing: k.E('move') }));
        el.style.transformOrigin = '';
        el.style.transformBox = '';
      },
    },
  };
}

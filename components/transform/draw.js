// transform - a shape on a grid and its image under a reflection, rotation, translation or dilation (or one shape
// fitted onto a target). Model space: cols x rows grid squares of 40, a 44 margin; grid y counts up (maths).
// Parts: shape (the object, the component hue), image[i] (the true image at index `at`, decoys round it, the
// second hue), target (fit: the dashed place to land), guide (mirror line, turn arc, vector arrow or rays),
// centre (rotation, dilation), vertex[i] / vertex-image[i] (A, B, C and A′, B′, C′), node[i] (grid points, only
// with tap: place; index = y * (cols + 1) + x), mark (the placed point).
// Verbs: pick an image (tap: pick), place a vertex on a grid point (tap: place).
// Moves: reflect, rotate, translate, scale - the image is drawn (shown) and plays in from the object's pose.

import { kit } from '../../packs/motion/kit.js';

const U = 40, M = 56;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-tf{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-tf .ccr-tfg{stroke:var(--ccr-line);stroke-width:1;fill:none}
.ccr-tf .ccr-tfs{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-board .ccr-tf .ccr-tfs${REST}{--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-tf .ccr-tfi${REST}{--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-tf .ccr-tft${REST}{--p-fill:none;--p-edge:var(--h-base);--p-width:2.5}
.ccr-tf .ccr-tft{stroke-dasharray:8 6}
.ccr-tf .ccr-tfu{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-board .ccr-tf .ccr-tfu${REST}{--p-edge:var(--ccr-body);--p-width:2.5}
.ccr-tf .ccr-tfu[data-dash]{stroke-dasharray:10 7}
.ccr-tf .ccr-tfc{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-tf .ccr-tfc${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:1}
.ccr-tf .ccr-tfl{fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-tf .ccr-tfhit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-tf [data-pick]{cursor:pointer}
.ccr-tf .ccr-tfpose{transform-box:view-box;transform-origin:0 0}
`;

const f = (n) => +Number(n).toFixed(2);
const pts = (l) => (Array.isArray(l) ? l.filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) : []);
const NAMES = 'ABCDEF';

/** The map of the variant (with move args over the values): p -> p', and the CSS pose that carries p' back to p. */
export function mapOf(variant, v, a = {}) {
  const g = (k, d) => (a[k] != null ? a[k] : v[k] != null ? v[k] : d);
  if (variant === 'reflection' || a.mirror) {
    const [x1, y1, x2, y2] = g('mirror', [5, 0, 5, 8]);
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, dx = (x2 - x1) / L, dy = (y2 - y1) / L;
    return { kind: 'reflect', line: [x1, y1, x2, y2], at: (p) => { const t = (p[0] - x1) * dx + (p[1] - y1) * dy; return [2 * (x1 + t * dx) - p[0], 2 * (y1 + t * dy) - p[1]]; } };
  }
  if (variant === 'rotation' || a.turn != null) {
    const [cx, cy] = g('centre', [5, 4]), t = Number(g('turn', 90)), r = (t * Math.PI) / 180, c = Math.round(Math.cos(r)), s = Math.round(Math.sin(r));
    return { kind: 'rotate', centre: [cx, cy], turn: t, at: (p) => [cx + c * (p[0] - cx) - s * (p[1] - cy), cy + s * (p[0] - cx) + c * (p[1] - cy)] };
  }
  if (variant === 'dilation' || a.factor != null) {
    const [cx, cy] = g('centre', [1, 1]), k = Number(g('factor', 2));
    return { kind: 'scale', centre: [cx, cy], factor: k, at: (p) => [cx + k * (p[0] - cx), cy + k * (p[1] - cy)] };
  }
  const [vx, vy] = g('vector', [4, 2]);
  return { kind: 'translate', vector: [vx, vy], at: (p) => [p[0] + vx, p[1] + vy] };
}

export function draw(ctx) {
  const v = ctx.values, S = ctx.s;
  const variant = ctx.variant || 'reflection';
  const C = v.cols ?? 10, R = v.rows ?? 8, W = C * U + 2 * M, H = R * U + 2 * M;
  const X = (x) => M + x * U, Y = (y) => M + (R - y) * U;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-tf');
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const shape = pts(v.shape).length >= 2 ? pts(v.shape) : [[1, 1], [3, 1], [1, 4]];
  const map = mapOf(variant, v);
  const truth = variant === 'fit' && pts(v.image).length === shape.length ? pts(v.image) : shape.map(map.at);
  const d = (ps) => `M${ps.map((p) => `${f(X(p[0]))} ${f(Y(p[1]))}`).join('L')}Z`;
  const part = (el, name, index, kind, o) => { ctx.part(el, { name, index, kind, ...(o || {}) }); return el; };

  // grid
  let gd = '';
  for (let i = 0; i <= C; i++) gd += `M${X(i)} ${Y(0)}V${Y(R)}`;
  for (let j = 0; j <= R; j++) gd += `M${X(0)} ${Y(j)}H${X(C)}`;
  svg.append(S('path', { class: 'ccr-tfg', d: gd }));

  // guide
  const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 14; return `M${f(x2 - h * Math.cos(a - 0.45))} ${f(y2 - h * Math.sin(a - 0.45))}L${f(x2)} ${f(y2)}L${f(x2 - h * Math.cos(a + 0.45))} ${f(y2 - h * Math.sin(a + 0.45))}`; };
  let guide = '', dash = false;
  if (variant === 'reflection') {
    const [x1, y1, x2, y2] = map.line, L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    // the line across the grid: clip the long line to the grid box
    let t0 = -1e3, t1 = 1e3;
    for (const [p, q, lo, hi] of [[x1, ux, 0, C], [y1, uy, 0, R]]) {
      if (Math.abs(q) < 1e-9) continue;
      const a = (lo - p) / q, b = (hi - p) / q;
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    guide = `M${f(X(x1 + t0 * ux))} ${f(Y(y1 + t0 * uy))}L${f(X(x1 + t1 * ux))} ${f(Y(y1 + t1 * uy))}`; dash = true;
  } else if (variant === 'translation') {
    const [a, b] = [shape[shape.length - 1], truth[shape.length - 1]]; // on the last vertex, so A′ is left to find
    guide = `M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}` + arrow(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]));
  } else if (variant === 'rotation') {
    const [cx, cy] = map.centre, a = shape.find((p) => p[0] !== cx || p[1] !== cy) || shape[0], b = map.at(a), r = Math.hypot(a[0] - cx, a[1] - cy) * U;
    const t = map.turn, sweep = t > 0 ? 0 : 1, large = Math.abs(t) > 180 ? 1 : 0;
    const ang = Math.atan2(Y(b[1]) - Y(cy), X(b[0]) - X(cx)), tan = ang + (sweep ? 1 : -1) * Math.PI / 2;
    guide = `M${X(a[0])} ${Y(a[1])}A${f(r)} ${f(r)} 0 ${large} ${sweep} ${X(b[0])} ${Y(b[1])}` + arrow(X(b[0]) - 20 * Math.cos(tan), Y(b[1]) - 20 * Math.sin(tan), X(b[0]), Y(b[1]));
    dash = true;
  } else if (variant === 'dilation') {
    const [cx, cy] = map.centre;
    shape.forEach((p, i) => { const q = truth[i], far = Math.hypot(q[0] - cx, q[1] - cy) > Math.hypot(p[0] - cx, p[1] - cy) ? q : p; guide += `M${X(cx)} ${Y(cy)}L${X(far[0])} ${Y(far[1])}`; });
    dash = true;
  }
  if (guide) svg.append(part(S('path', { class: 'ccr-tfu', d: guide, 'data-dash': dash ? '' : null }), 'guide', 0, 'figure'));
  if (map.centre && variant !== 'translation' && variant !== 'reflection' && variant !== 'fit') svg.append(part(S('circle', { class: 'ccr-tfc', cx: X(map.centre[0]), cy: Y(map.centre[1]), r: 6 }), 'centre', 0, 'figure'));

  // object
  svg.append(part(S('path', { class: 'ccr-tfs', d: d(shape) }), 'shape', 0, 'figure'));
  const hue2 = v.imageHue || 'orange';
  if (variant === 'fit') {
    const t = S('g', { 'data-hue': hue2 }, part(S('path', { class: 'ccr-tfs ccr-tft', d: d(truth) }), 'target', 0, 'figure'));
    svg.append(t);
  }

  // images: the true one at `at`, decoys round it; all in the second hue so none stands out
  const decoys = (Array.isArray(v.decoys) ? v.decoys : []).map(pts).filter((p) => p.length === shape.length);
  const at = Math.max(0, Math.min(decoys.length, v.at ?? 0));
  const images = decoys.slice(); images.splice(at, 0, truth);
  const picking = v.tap === 'pick';
  if (v.shown !== false) images.forEach((ps, i) => {
    const xs = ps.map((p) => X(p[0])), ys = ps.map((p) => Y(p[1]));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const hw = Math.max(x1 - x0, hitM), hh = Math.max(y1 - y0, hitM);
    const g = S('g', { class: 'ccr-tfi', 'data-pick': picking ? '' : null },
      S('rect', { class: 'ccr-tfhit', x: f((x0 + x1 - hw) / 2), y: f((y0 + y1 - hh) / 2), width: f(hw), height: f(hh) }),
      S('path', { class: 'ccr-tfs', d: d(ps) }));
    if (picking) g.addEventListener('click', () => ctx.act('pick', { index: i }));
    ctx.part(g, { name: 'image', index: i, kind: 'figure', hit: picking, data: { index: i } });
    svg.append(S('g', { 'data-hue': hue2 }, S('g', { class: 'ccr-tfpose', 'data-i': i === at ? 'true' : null }, g)));
  });

  // names
  if (v.names !== false) {
    const nm = (ps, name, prime, hue, into = svg) => {
      const cx = ps.reduce((s, p) => s + p[0], 0) / ps.length, cy = ps.reduce((s, p) => s + p[1], 0) / ps.length;
      const g = S('g', hue ? { 'data-hue': hue } : {});
      ps.forEach((p, i) => {
        const dx = p[0] - cx, dy = p[1] - cy, L = Math.hypot(dx, dy) || 1, o = 0.5 + fs / U / 2;
        const t = S('text', { class: 'ccr-tfl', x: f(X(p[0] + (dx / L) * o)), y: f(Y(p[1] + (dy / L) * o) + fs * 0.35), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(NAMES[i] + (prime ? '′' : '')));
        g.append(part(t, name, i, 'text'));
      });
      into.append(g);
    };
    nm(shape, 'vertex', false);
    const pose = svg.querySelector('.ccr-tfpose[data-i]');
    if ((v.shown !== false && !picking) || variant === 'fit') nm(truth, 'vertex-image', true, hue2, pose && variant !== 'fit' ? pose : svg);
  }

  // place: a tap on the grid snaps to the nearest grid point
  const nodeOf = (x, y) => Math.round(y) * (C + 1) + Math.round(x);
  const xyOf = (i) => [i % (C + 1), Math.floor(i / (C + 1))];
  let markEl = null;
  const putMark = (i) => {
    const [x, y] = xyOf(i);
    if (!markEl) { markEl = part(S('circle', { class: 'ccr-tfc', r: 9 }), 'mark', 0, 'figure'); svg.append(S('g', { 'data-hue': hue2 }, markEl)); }
    markEl.setAttribute('cx', X(x)); markEl.setAttribute('cy', Y(y));
  };
  if (Number.isInteger(v.mark) && v.mark >= 0) putMark(v.mark);
  svg.setAttribute('aria-label', `A shape on a grid and its image by ${map.kind}`);
  ctx.el.append(svg);
  if (v.tap === 'place') {
    // every grid point is a node part: a hit square of the band's hit size round it (neighbours may overlap)
    const g = S('g', { 'data-pick': '' });
    for (let y = 0; y <= R; y++) for (let x = 0; x <= C; x++) {
      const i = nodeOf(x, y), h = Math.max(U, hitM);
      const r = S('rect', { class: 'ccr-tfhit', x: f(X(x) - h / 2), y: f(Y(y) - h / 2), width: f(h), height: f(h) });
      r.addEventListener('click', () => { putMark(i); ctx.act('place', { index: i }); });
      g.append(part(r, 'node', i, 'figure', { hit: true }));
    }
    svg.append(g);
  }

  const play = async (kind, a = {}) => {
    const k = kit(ctx), mp = mapOf(variant === 'fit' ? kind : variant, v, a);
    if (variant !== 'fit' && mp.kind !== kind) return;
    const keep = {};
    for (const key of ['mirror', 'centre', 'turn', 'vector', 'factor']) if (a[key] != null && variant !== 'fit') keep[key] = a[key];
    ctx.set({ ...keep, shown: true });
    if (k.reduced) return;
    const el = ctx.el.querySelector('.ccr-tfpose[data-i]');
    if (!el) return;
    let from = 'translate(0px,0px)', to = from;
    if (kind === 'reflect') {
      const [x1, y1, x2, y2] = mp.line, th = (Math.atan2(Y(y2) - Y(y1), X(x2) - X(x1)) * 180) / Math.PI, P = `translate(${X(x1)}px,${Y(y1)}px) rotate(${f(th)}deg)`, Q = `rotate(${f(-th)}deg) translate(${-X(x1)}px,${-Y(y1)}px)`;
      from = `${P} scale(1,-1) ${Q}`; to = `${P} scale(1,1) ${Q}`;
    } else if (kind === 'rotate') {
      const P = `translate(${X(mp.centre[0])}px,${Y(mp.centre[1])}px)`, Q = `translate(${-X(mp.centre[0])}px,${-Y(mp.centre[1])}px)`;
      from = `${P} rotate(${mp.turn}deg) ${Q}`; to = `${P} rotate(0deg) ${Q}`;
    } else if (kind === 'scale') {
      const P = `translate(${X(mp.centre[0])}px,${Y(mp.centre[1])}px)`, Q = `translate(${-X(mp.centre[0])}px,${-Y(mp.centre[1])}px)`;
      from = `${P} scale(${f(1 / mp.factor)}) ${Q}`; to = `${P} scale(1) ${Q}`;
    } else {
      from = `translate(${-mp.vector[0] * U}px,${mp.vector[1] * U}px)`;
    }
    k.sound('sound:whoosh');
    await k.done(k.anim(el, [{ transform: from }, { transform: to }], { duration: k.D('draw'), easing: k.E('move') }));
  };

  const pick = ({ index } = {}) => ({ value: { index }, target: { part: 'image', index } });
  const place = ({ index } = {}) => { putMark(index); return { value: { index }, target: { part: 'mark', index: 0 } }; };
  return {
    verbs: { pick, place },
    candidates(verb, ans) {
      const want = ans && typeof ans === 'object' ? ans.index : ans;
      if (verb === 'pick') return [{ index: want }, ...images.map((_, i) => i).filter((i) => i !== want).slice(0, 2).map((index) => ({ index }))];
      const [x, y] = xyOf(want), far = [];
      for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (x + dx >= 0 && x + dx <= C && y + dy >= 0 && y + dy <= R && far.length < 2) far.push({ index: nodeOf(x + dx, y + dy) });
      return [{ index: want }, ...far];
    },
    reveal(answer) {
      const i = answer && typeof answer === 'object' ? answer.index : answer;
      if (v.tap === 'place') { putMark(i); return [{ part: 'mark', index: 0 }]; }
      return [{ part: 'image', index: i }];
    },
    moves: {
      reflect: (a) => play('reflect', a), rotate: (a) => play('rotate', a),
      translate: (a) => play('translate', a), scale: (a) => play('scale', a),
    },
  };
}

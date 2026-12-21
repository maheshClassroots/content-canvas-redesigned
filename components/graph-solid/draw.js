// graph-solid - a simple 3D solid drawn obliquely: cuboid (and cube), triangular prism, square pyramid, cylinder.
// Model space 440 x 340: the front face is drawn true, the depth goes back up and to the right at half scale.
// Hidden edges are dashed; hidden faces sit under the seen ones.
// Parts: face[i], edge[i], vertex[i], vertex-label[i], dim-label[0 length, 1 height, 2 depth].
// Verb: pick (tap names the part the learner picks: a face, an edge or a vertex).
// Move: light { part, index } - one face, edge or vertex takes the hue's full colour (lit: "face 5" at rest).

import { kit } from '../../packs/motion/kit.js';

const W = 440, H = 340;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const ALL = '.ccr-board .ccr-gs';

export const css = `
.ccr-gs{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-gs .ccr-gst{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-gs :is(.ccr-gsf,.ccr-gse,.ccr-gsv){fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round;stroke-linecap:round}
.ccr-gs .ccr-gse{fill:none}
.ccr-gs .ccr-gse[data-hidden]{stroke-dasharray:7 7}
.ccr-gs .ccr-gsv{--p-radius:50%}
.ccr-gs .ccr-gshit{fill:var(--ccr-surface);fill-opacity:0;stroke:var(--ccr-surface);stroke-opacity:0}
.ccr-gs [data-pick]{cursor:pointer}
.ccr-gs :not([data-pick]) > .ccr-gshit,.ccr-gs .ccr-gsf:not([data-pick]),.ccr-gs .ccr-gse:not([data-pick]),.ccr-gs .ccr-gsv:not([data-pick]){pointer-events:none}
${ALL} .ccr-gsf${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-tint);--p-width:0}
${ALL} .ccr-gsf[data-hidden]${REST}{--p-fill:var(--ccr-surface)}
${ALL} .ccr-gse${REST}{--p-edge:var(--h-base);--p-width:3}
${ALL} .ccr-gse[data-hidden]${REST}{--p-edge:var(--ccr-body);--p-width:2}
${ALL} .ccr-gsf[data-lit]${REST}{--p-fill:var(--h-base)}
${ALL} .ccr-gse[data-lit]${REST}{--p-edge:var(--h-edge);--p-width:6}
${ALL} .ccr-gsv[data-lit]${REST}{--p-fill:var(--h-edge)}
${ALL} .ccr-gsv${REST}{--p-fill:var(--h-base);--p-edge:var(--ccr-surface);--p-width:2}
`;

/** The solid as vertices, faces (vertex lists, back to front), edges (vertex pairs), hidden vertices, dims. */
function build(variant, L, Ht, D) {
  const k = Math.cos(Math.PI / 6) * 0.5, j = Math.sin(Math.PI / 6) * 0.5;
  const ox = D * k, oy = -D * j;
  const spanX = L + ox, spanY = Ht - oy;
  const u = Math.min(300 / spanX, 230 / spanY);
  const x0 = (W - spanX * u) / 2, y0 = (H + spanY * u) / 2 + 6;
  const P = (x, y, z) => [x0 + (x + z * k) * u, y0 - (y + z * j) * u];
  if (variant === 'cylinder') {
    const r = L / 2, rx = r * u, ry = Math.max(14, rx * 0.32), cx = W / 2, top = (H - Ht * u) / 2 + ry / 2, bot = top + Ht * u;
    return { cyl: { cx, rx, ry, top, bot }, u };
  }
  let v, faces, edges, hidden;
  if (variant === 'pyramid') {
    v = [P(0, 0, 0), P(L, 0, 0), P(L, 0, D), P(0, 0, D), P(L / 2, Ht, D / 2)];
    faces = [[0, 1, 2, 3], [3, 0, 4], [2, 3, 4], [0, 1, 4], [1, 2, 4]];
    edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]];
    hidden = [3];
  } else if (variant === 'prism') {
    v = [P(0, 0, 0), P(L, 0, 0), P(L / 2, Ht, 0), P(0, 0, D), P(L, 0, D), P(L / 2, Ht, D)];
    faces = [[3, 4, 5], [0, 1, 4, 3], [0, 3, 5, 2], [0, 1, 2], [1, 4, 5, 2]];
    edges = [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]];
    hidden = [3];
  } else {
    v = [P(0, 0, 0), P(L, 0, 0), P(L, Ht, 0), P(0, Ht, 0), P(0, 0, D), P(L, 0, D), P(L, Ht, D), P(0, Ht, D)];
    faces = [[4, 5, 6, 7], [0, 1, 5, 4], [0, 4, 7, 3], [0, 1, 2, 3], [1, 5, 6, 2], [3, 2, 6, 7]];
    edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    hidden = [4];
  }
  // the dims: along the front bottom (length), up the front right (height), back along the right bottom (depth)
  const dims = variant === 'pyramid' ? [[0, 1], [1, 4], [1, 2]] : variant === 'prism' ? [[0, 1], null, [1, 4]] : [[0, 1], [1, 2], [1, 5]];
  return { v, faces, edges, hidden, dims, u };
}

export function draw(ctx) {
  const val = ctx.values, S = ctx.s;
  const variant = ['cuboid', 'prism', 'pyramid', 'cylinder'].includes(ctx.variant) ? ctx.variant : 'cuboid';
  const L = val.length ?? 3, Ht = val.height ?? 3, D = variant === 'cylinder' ? L : val.depth ?? 3;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
  const fsN = Math.max(fs, Math.ceil((ctx.numeralText ? ctx.numeralText() : 22) * 0.85 / sc));
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 44) / sc;
  const tap = ['face', 'edge', 'vertex'].includes(val.tap) ? val.tap : null;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-gs');
  if (val.hue) svg.dataset.hue = val.hue;
  svg.setAttribute('role', 'img');
  const names = { cuboid: L === Ht && Ht === D ? 'cube' : 'cuboid', prism: 'triangular prism', pyramid: 'square pyramid', cylinder: 'cylinder' };
  svg.setAttribute('aria-label', `A ${names[variant]}`);
  const unit = val.unit ? ` ${val.unit}` : '';
  const text = (x, y, s, size = fs) => S('text', { class: 'ccr-gst', x: +x.toFixed(2), y: +y.toFixed(2), 'text-anchor': 'middle', 'font-size': size }, ctx.text(s));
  const pickable = (el, part, i) => {
    if (tap !== part) return;
    el.dataset.pick = '';
    el.addEventListener('click', () => ctx.act('pick', { index: i }));
  };
  const [litPart, litIdx] = String(val.lit || '').split(/\s+/);
  const part = (el, name, i, hit, kind = 'figure') => {
    if (name === litPart && String(i) === litIdx) el.dataset.lit = '';
    ctx.part(el, { name, index: i, kind, hit: !!hit });
    return el;
  };
  const m = build(variant, L, Ht, D);

  if (m.cyl) {
    const { cx, rx, ry, top, bot } = m.cyl;
    const side = `M${cx - rx} ${top}V${bot}A${rx} ${ry} 0 0 0 ${cx + rx} ${bot}V${top}A${rx} ${ry} 0 0 1 ${cx - rx} ${top}Z`;
    const faces = [
      S('ellipse', { class: 'ccr-gsf', cx, cy: bot, rx, ry, 'data-hidden': '' }),
      S('path', { class: 'ccr-gsf', d: side }),
      S('ellipse', { class: 'ccr-gsf', cx, cy: top, rx, ry }),
    ];
    // faces: 0 top, 1 bottom, 2 curved
    [[faces[2], 0], [faces[0], 1], [faces[1], 2]].forEach(([el, i]) => { part(el, 'face', i, tap === 'face'); pickable(el, 'face', i); });
    svg.append(faces[0], faces[1], faces[2]);
    const hit = (cy) => (tap === 'edge' ? [S('ellipse', { class: 'ccr-gshit', cx, cy, rx: rx + hitM / 2, ry: ry + hitM / 2 })] : []);
    const e0 = S('g', { class: 'ccr-gse' }, ...hit(top), S('ellipse', { cx, cy: top, rx, ry }));
    const e1 = S('g', { class: 'ccr-gse' }, ...hit(bot),
      S('path', { d: `M${cx - rx} ${bot}A${rx} ${ry} 0 0 0 ${cx + rx} ${bot}`, fill: 'none' }),
      S('path', { d: `M${cx - rx} ${bot}A${rx} ${ry} 0 0 1 ${cx + rx} ${bot}`, fill: 'none', 'stroke-dasharray': '7 7', 'stroke-width': 2 }));
    svg.append(S('path', { d: `M${cx - rx} ${top}V${bot}M${cx + rx} ${top}V${bot}`, fill: 'none', stroke: 'var(--h-base)', 'stroke-width': 3, 'aria-hidden': 'true' }));
    [e0, e1].forEach((el, i) => {
      part(el, 'edge', i, tap === 'edge'); pickable(el, 'edge', i); svg.append(el);
    });
    if (val.dims) {
      svg.append(part(text(cx, bot + ry + fs * 1.3, `${L}${unit}`), 'dim-label', 0, false, 'text'));
      svg.append(part(text(cx + rx + 14 + fs, (top + bot) / 2 + fs * 0.34, `${Ht}${unit}`), 'dim-label', 1, false, 'text'));
    }
    ctx.el.append(svg);
    return api();
  }

  const { v, faces, edges, hidden, dims } = m;
  const isHid = (list) => list.some((i) => hidden.includes(i));
  const fl = S('g', {}), el = S('g', {}), vl = S('g', {});
  svg.append(fl, el, vl);
  faces.forEach((f, i) => {
    const pth = S('path', { class: 'ccr-gsf', d: `M${f.map((n) => v[n].map((c) => c.toFixed(2)).join(' ')).join('L')}Z`, 'data-hidden': isHid(f) ? '' : null });
    // a hidden face is drawn but takes no pick (it lies behind the seen ones)
    part(pth, 'face', i, tap === 'face' && !isHid(f));
    if (!isHid(f)) pickable(pth, 'face', i);
    fl.append(pth);
  });
  // seen faces over hidden ones
  [...fl.children].filter((c) => c.hasAttribute('data-hidden')).forEach((c) => fl.prepend(c));
  edges.forEach(([a, b], i) => {
    const hid = isHid([a, b]);
    const g = S('g', { class: 'ccr-gse', 'data-hidden': hid ? '' : null });
    if (tap === 'edge') g.append(S('line', { class: 'ccr-gshit', x1: v[a][0], y1: v[a][1], x2: v[b][0], y2: v[b][1], 'stroke-width': hitM }));
    g.append(S('line', { x1: v[a][0], y1: v[a][1], x2: v[b][0], y2: v[b][1] }));
    part(g, 'edge', i, tap === 'edge');
    pickable(g, 'edge', i);
    (hid ? el.prepend(g) : el.append(g));
  });
  const cx = v.reduce((s, p) => s + p[0], 0) / v.length, cy = v.reduce((s, p) => s + p[1], 0) / v.length;
  if (tap === 'vertex' || val.names) v.forEach((p, i) => {
    const g = S('g', { class: 'ccr-gsv' });
    if (tap === 'vertex') g.append(S('circle', { class: 'ccr-gshit', cx: p[0], cy: p[1], r: hitM / 2 }));
    g.append(S('circle', { cx: p[0], cy: p[1], r: 7 }));
    part(g, 'vertex', i, tap === 'vertex');
    pickable(g, 'vertex', i);
    vl.append(g);
    if (val.names) {
      const dx = p[0] - cx, dy = p[1] - cy, dl = Math.hypot(dx, dy) || 1, off = 14 + fsN * 0.5;
      const t = text(p[0] + (dx / dl) * off, p[1] + (dy / dl) * off + fsN * 0.36, String.fromCharCode(65 + i), fsN);
      ctx.part(t, { name: 'vertex-label', index: i, kind: 'text' });
      vl.append(t);
    }
  });
  if (val.dims) dims.forEach((e, i) => {
    if (!e) return;
    const [a, b] = e, mx = (v[a][0] + v[b][0]) / 2, my = (v[a][1] + v[b][1]) / 2;
    const dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1, off = 12 + fs * 0.9;
    const n = [L, Ht, D][i];
    vl.append(part(text(mx + (dx / dl) * off, my + (dy / dl) * off + fs * 0.34, `${n}${unit}`), 'dim-label', i, false, 'text'));
  });
  ctx.el.append(svg);
  return api();

  function api() {
    return {
      verbs: {
        pick(detail = {}) {
          const i = Number.isInteger(detail.index) ? detail.index : 0;
          return { value: { index: i }, target: { part: tap || 'face', index: i } };
        },
      },
      moves: {
        // light: the part's colour moves from its rest tint to the hue's full colour
        async light(args = {}) {
          const k = kit(ctx), key = `${args.part} ${args.index}`;
          const sel = { face: '.ccr-gsf', edge: '.ccr-gse', vertex: '.ccr-gsv' }[args.part];
          const was = sel && ctx.el.querySelectorAll(`.ccr-gs ${sel}`)[0];
          const from = was ? getComputedStyle(was).fill : null;
          ctx.set({ lit: key });
          if (k.reduced || !sel) return;
          const el = ctx.el.querySelector(`.ccr-gs ${sel}[data-lit]`);
          if (!el) return;
          await (args.part === 'face' ? k.recolour(el, from) : k.done(k.anim(el, [{ opacity: 0.3 }, { opacity: 1 }], { duration: k.D('enter'), easing: k.E('move') })));
        },
      },
      reveal(answer) {
        return [{ part: tap || 'face', index: answer && typeof answer === 'object' ? answer.index ?? 0 : Number(answer) || 0 }];
      },
    };
  }
}

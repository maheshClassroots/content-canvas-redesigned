// sheet - a sheet of paper the lesson acts on, each variant in its own model space scaled whole into the slot.
//   flat   (440 x 280): a square or oblong sheet with dotted fold lines (v, h, d, a). Folded on line i, the flap
//          lies turned over on the sheet (its back in the hue); creased lines stay as solid creases.
//   strip  (760 x 210): a strip whose right end folds across the dotted line onto its left end, up to three
//          times; opened, each crease is tagged with the fold that made it (1, 2, 3). Opened last fold first.
//   grid   (440 x 280): a sheet ruled in squares, some coloured, an outline round the coloured shape, numbers.
//   rolled (440 x 280): a sheet whose width edge (in the hue) becomes the rim of a tube.
// Moves (packs/motion/kit.js): fold, unfold (a flap turns over its line: a reflection squeezed through edge-on),
// roll, unroll, tally. Every move sets its end values first (ctx.set), then animates the drawn end state from
// where it was; reduced motion rests on the end state.
import { kit } from '../../packs/motion/kit.js';
import { material, ensureMaterialCss } from '../../packs/materials/index.js';

export const css = `
.ccr-sh{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font);user-select:none;-webkit-user-select:none}
.ccr-sh .ccr-sh-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-sh-face{fill:var(--ccr-surface);stroke:var(--ccr-body);stroke-width:1.5}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-sh-face[data-back]{fill:var(--h-fill);stroke:var(--h-base)}
.ccr-sh .ccr-sh-mat{pointer-events:none}
.ccr-sh .ccr-sh-ln{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sh-ln{stroke:var(--ccr-body);stroke-width:2;stroke-dasharray:6 6}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sh-ln[data-crease]{stroke:var(--h-text);stroke-width:2;stroke-dasharray:none}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sh-ln[data-round]{stroke:var(--h-base);stroke-width:5;stroke-dasharray:none}
.ccr-sh .ccr-sh-box{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-sh [data-pick]{cursor:pointer}
.ccr-sh .ccr-sh-sq{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sh-sq{fill:var(--ccr-surface);fill-opacity:0;stroke:var(--ccr-line2);stroke-width:1}
.ccr-sh [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sh-sq[data-on]{fill:var(--h-fill);fill-opacity:1;stroke:var(--h-base)}
.ccr-sh .ccr-sh-out{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-sh .ccr-sh-out[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-text);stroke-width:4}
.ccr-sh .ccr-sh-t{fill:var(--ccr-ink);stroke:none;font-weight:var(--ccr-weight-label);pointer-events:none}
.ccr-sh .ccr-sh-t[data-hue-ink]{fill:var(--h-text)}
.ccr-sh .ccr-sh-ghost{fill:none;stroke:var(--ccr-body);stroke-width:1.5;stroke-dasharray:5 5}
.ccr-sh .ccr-sh-turn{transform-box:view-box;transform-origin:0 0}
`;

const f2 = (n) => +Number(n).toFixed(2);
const pts = (P) => P.map((q) => `${f2(q[0])},${f2(q[1])}`).join(' ');
const num = (x) => String(+Number(x).toFixed(2));

// a line through p along unit u; cross > 0 on its left
const cross = (p, u, q) => u[0] * (q[1] - p[1]) - u[1] * (q[0] - p[0]);
function clip(P, p, u, sg) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ca = sg * cross(p, u, a), cb = sg * cross(p, u, b);
    if (ca >= 0) out.push(a);
    if ((ca >= 0) !== (cb >= 0)) { const t = ca / (ca - cb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
function reflect(q, p, u) {
  const dx = q[0] - p[0], dy = q[1] - p[1], al = dx * u[0] + dy * u[1];
  return [p[0] + 2 * al * u[0] - dx, p[1] + 2 * al * u[1] - dy];
}
// the turn of a flap about its line: k = 1 rests, k = -1 is the mirror (through edge-on at 0)
const turn = (L, k) => `translate(${f2(L.p[0])}px,${f2(L.p[1])}px) rotate(${f2(L.deg)}deg) scale(1,${k}) rotate(${f2(-L.deg)}deg) translate(${f2(-L.p[0])}px,${f2(-L.p[1])}px)`;
function lineOf(kind, x0, y0, x1, y1) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, W = x1 - x0, H = y1 - y0, n = Math.hypot(W, H);
  const L = {
    v: { a: [cx, y0], b: [cx, y1], u: [0, 1], sg: -1 },
    h: { a: [x0, cy], b: [x1, cy], u: [1, 0], sg: 1 },
    d: { a: [x0, y0], b: [x1, y1], u: [W / n, H / n], sg: 1 },
    a: { a: [x1, y0], b: [x0, y1], u: [-W / n, H / n], sg: -1 },
  }[kind] || null;
  if (L) { L.p = [cx, cy]; L.deg = (Math.atan2(L.u[1], L.u[0]) * 180) / Math.PI; }
  return L;
}

export function draw(ctx) {
  ensureMaterialCss(ctx.el.ownerDocument);
  const v = ctx.values, s = ctx.s, V = ctx.variant;
  const [VW, VH] = V === 'strip' ? [760, 210] : [440, 280];
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-sh');
  svg.setAttribute('role', 'img');
  const sc = Math.min(ctx.box.w / VW, ctx.box.h / VH) || 1;
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / sc;
  const FS = (ctx.modelText ? ctx.modelText() : 16) / sc;
  const NS = (ctx.numeralText ? ctx.numeralText() : 22) / sc;
  const paper = material('paper');
  const text = (x, y, str, o = {}) => s('text', { class: 'ccr-sh-t', x: f2(x), y: f2(y), 'text-anchor': o.anchor || 'middle', 'font-size': f2(o.size || FS), 'data-hue-ink': o.hue ? '' : null}, ctx.text(str));
  const pickOn = (g, part, index) => {
    if (!v.pickable) return;
    g.setAttribute('data-pick', '');
    g.addEventListener('click', () => ctx.act('pick', { index }));
  };
  // a line part: the drawn stroke, and under it a wide clear stroke as the hit when pickable
  const linePart = (name, index, a, b, attrs = {}, hit = v.pickable) => {
    const g = s('g', {});
    if (hit) {
      const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ex = (-dy / n) * hitM / 2, ey = (dx / n) * hitM / 2;
      g.append(s('polygon', { class: 'ccr-sh-box', points: pts([[a[0] + ex, a[1] + ey], [b[0] + ex, b[1] + ey], [b[0] - ex, b[1] - ey], [a[0] - ex, a[1] - ey]]) }));
    }
    g.append(s('line', { class: 'ccr-sh-ln', x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]), ...attrs }));
    if (hit) pickOn(g, name, index);
    ctx.part(g, { name, index, kind: 'figure', hit: !!hit, data: { index } });
    return g;
  };
  let label = '';
  // what a move animates is found again in the redrawn end state by these marks
  const mark = (el, role, L, extra = {}) => { el.setAttribute('data-sh', role); if (L) el.setAttribute('data-turn', JSON.stringify({ p: L.p, deg: L.deg })); for (const [k, x] of Object.entries(extra)) el.setAttribute(`data-${k}`, x); return el; };
  const late = (el) => { el.setAttribute('data-late', ''); return el; };

  if (V === 'flat') {
    const [x0, y0, x1, y1] = v.shape === 'oblong' ? [70, 50, 370, 230] : [130, 40, 310, 220];
    const sheetP = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const lines = (v.lines || []).map((k) => lineOf(k, x0, y0, x1, y1));
    const creased = new Set(v.creased || []);
    const fi = Number.isInteger(v.folded) && lines[v.folded] ? v.folded : -1;
    const sheet = s('g', {});
    const last = (v.creased || []).length ? lines[v.creased[v.creased.length - 1]] : null;
    if (fi >= 0) {
      const L = lines[fi];
      sheet.append(s('polygon', { class: 'ccr-sh-face', points: pts(clip(sheetP, L.p, L.u, -L.sg)) }));
      ctx.part(sheet, { name: 'sheet', index: 0, kind: 'figure' });
      svg.append(s('polygon', { class: 'ccr-sh-ghost', points: pts(sheetP) }), sheet);
      const flap = s('g', { class: 'ccr-sh-turn' }, s('polygon', { class: 'ccr-sh-face', 'data-back': '', points: pts(clip(sheetP, L.p, L.u, L.sg).map((q) => reflect(q, L.p, L.u))) }));
      ctx.part(flap, { name: 'flap', index: 0, kind: 'figure' });
      svg.append(flap, linePart('line', fi, L.a, L.b, { 'data-crease': '' }));
      mark(flap, 'flap', L);
    } else {
      // opened: the face is split on the last crease, so an unfold can turn its flap side back
      if (last) {
        sheet.append(s('polygon', { class: 'ccr-sh-face', points: pts(clip(sheetP, last.p, last.u, -last.sg)) }));
        const side = s('g', { class: 'ccr-sh-turn', 'data-side': '' }, s('polygon', { class: 'ccr-sh-face', points: pts(clip(sheetP, last.p, last.u, last.sg)) }));
        sheet.append(side);
        mark(side, 'side', last);
      } else sheet.append(s('polygon', { class: 'ccr-sh-face', points: pts(sheetP) }));
      ctx.part(sheet, { name: 'sheet', index: 0, kind: 'figure' });
      svg.append(sheet);
      lines.forEach((L, i) => { if (L) svg.append(late(linePart('line', i, L.a, L.b, creased.has(i) ? { 'data-crease': '' } : {}))); });
    }
    label = `A ${v.shape === 'oblong' ? 'sheet' : 'square sheet'} with ${lines.length} fold lines${fi >= 0 ? ', folded on one' : ''}`;
  } else if (V === 'strip') {
    const F = Math.max(0, Math.min(3, v.folds | 0)), f = Math.max(0, Math.min(F, v.folded | 0));
    const x0 = 40, L = 680, y = 70, hh = 110, Lv = L / 2 ** f, n = 2 ** F;
    const rect = (a, b, back) => s('rect', { class: 'ccr-sh-face', 'data-back': back ? '' : null, x: f2(x0 + a), y, width: f2(b - a), height: hh, rx: 2 });
    // when a fold can still open, the top layer's right half is its own group (an unfold turns it out)
    const end = f < F ? Lv / 2 : Lv;
    // folded, a dashed ghost keeps the whole strip's length in view
    if (f > 0) svg.append(s('rect', { class: 'ccr-sh-ghost', x: x0, y, width: L, height: hh, rx: 2 }));
    const strip = s('g', {}, rect(0, end, f >= 2));
    ctx.part(strip, { name: 'strip', index: 0, kind: 'figure' });
    svg.append(strip);
    // the top layer: the strip itself when open, else the flap (the back of the paper) over it
    const top = f > 0 ? s('g', { class: 'ccr-sh-turn' }, rect(0, end, true)) : strip;
    if (f > 0) { ctx.part(top, { name: 'flap', index: 0, kind: 'figure' }); svg.append(top); mark(top, 'flap', { p: [x0 + Lv, y], deg: 90 }); }
    const right = f < F ? s('g', { class: 'ccr-sh-turn' }, rect(Lv / 2, Lv, f > 0)) : null;
    if (right) { top.append(right); mark(right, 'side', { p: [x0 + Lv / 2, y], deg: 90 }); }
    for (let i = 0; i < n - 1; i++) {
      const x = ((i + 1) * L) / n;
      if (x > Lv - 0.5) continue;
      let j = i + 1, t = F; while (j % 2 === 0) { j /= 2; t--; }
      const g = linePart('crease', i, [x0 + x, y], [x0 + x, y + hh], { 'data-crease': '' });
      (right && x > Lv / 2 + 0.5 ? right : top).append(g);
      if (v.tags) {
        const tg = text(x0 + x, y - 14, String(t), { size: NS, hue: true });
        ctx.part(tg, { name: 'tag', index: i, kind: 'text' });
        svg.append(tg);
        if (right && x > Lv / 2 + 0.5) late(tg);
      }
    }
    if (v.next && f === F && F < 3) svg.append(linePart('next', 0, [x0 + Lv / 2, y - 10], [x0 + Lv / 2, y + hh + 10], {}, false));
    label = `A paper strip, folded ${F} times${f ? `, ${f} still shut` : ', opened'}`;
  } else if (V === 'grid') {
    const C = Math.max(1, v.cols | 0), R = Math.max(1, v.rows | 0), c = Math.min(400 / C, 236 / R);
    const ox = (440 - c * C) / 2, oy = (280 - c * R) / 2, m = Math.min(14, c / 3);
    const sheet = s('g', {}, s('rect', { class: 'ccr-sh-face', x: f2(ox - m), y: f2(oy - m), width: f2(c * C + 2 * m), height: f2(c * R + 2 * m) }));
    ctx.part(sheet, { name: 'sheet', index: 0, kind: 'figure' });
    svg.append(sheet);
    const on = new Set(v.shaded || []);
    for (let i = 0; i < C * R; i++) {
      const x = ox + (i % C) * c, yy = oy + Math.floor(i / C) * c;
      const g = s('g', {}, s('rect', { class: 'ccr-sh-sq', x: f2(x), y: f2(yy), width: f2(c), height: f2(c), 'data-on': on.has(i) ? '' : null }));
      pickOn(g, 'square', i);
      ctx.part(g, { name: 'square', index: i, kind: 'figure', hit: !!v.pickable, data: { index: i, on: on.has(i) } });
      svg.append(g);
    }
    if (v.outline && on.size) {
      let d = '';
      const has = (col, row) => col >= 0 && row >= 0 && col < C && row < R && on.has(row * C + col);
      for (const i of on) {
        const col = i % C, row = Math.floor(i / C), x = ox + col * c, yy = oy + row * c;
        if (!has(col, row - 1)) d += `M${f2(x)} ${f2(yy)}h${f2(c)}`;
        if (!has(col, row + 1)) d += `M${f2(x)} ${f2(yy + c)}h${f2(c)}`;
        if (!has(col - 1, row)) d += `M${f2(x)} ${f2(yy)}v${f2(c)}`;
        if (!has(col + 1, row)) d += `M${f2(x + c)} ${f2(yy)}v${f2(c)}`;
      }
      const o = s('path', { class: 'ccr-sh-out', d });
      ctx.part(o, { name: 'outline', index: 0, kind: 'figure' });
      svg.append(o);
    }
    (v.shaded || []).slice(0, v.numbered | 0).forEach((i, k) => {
      const t = text(ox + (i % C) * c + c / 2, oy + Math.floor(i / C) * c + c / 2 + Math.min(FS, c * 0.5) * 0.35, String(k + 1), { size: Math.min(FS, c * 0.5) });
      ctx.part(t, { name: 'number', index: k, kind: 'text' });
      t.setAttribute('data-k', k);
      svg.append(t);
    });
    label = `Squared paper, ${C} by ${R}, ${on.size} squares coloured`;
  } else {
    const W0 = Math.max(1, v.width || 1), H0 = Math.max(1, v.height || 1), k = 170 / Math.max(W0, H0);
    const W = W0 * k, H = H0 * k, scx = 165, top = 140 - H / 2, d = W / Math.PI, ry = Math.max(6, d * 0.24), tcx = 355;
    const u = v.unit ? ` ${v.unit}` : '';
    const x0 = scx - W / 2;
    const sheet = s('g', { class: 'ccr-sh-turn' });
    const labs = [];
    if (v.rolled) {
      sheet.append(s('rect', { class: 'ccr-sh-ghost', x: f2(x0), y: f2(top), width: f2(W), height: f2(H) }));
      ctx.part(sheet, { name: 'sheet', index: 0, kind: 'figure' });
      const tube = s('g', { class: 'ccr-sh-turn' },
        s('path', { class: 'ccr-sh-face', d: `M${f2(tcx - d / 2)} ${f2(top)}V${f2(top + H)}A${f2(d / 2)} ${f2(ry)} 0 0 0 ${f2(tcx + d / 2)} ${f2(top + H)}V${f2(top)}A${f2(d / 2)} ${f2(ry)} 0 0 0 ${f2(tcx - d / 2)} ${f2(top)}` }));
      ctx.part(tube, { name: 'tube', index: 0, kind: 'figure' });
      svg.append(sheet, tube);
      const rim = s('g', {});
      if (v.pickable) rim.append(s('ellipse', { class: 'ccr-sh-box', cx: tcx, cy: f2(top), rx: f2(Math.max(d / 2, hitM / 2)), ry: f2(Math.max(ry, hitM / 2)) }));
      rim.append(s('ellipse', { class: 'ccr-sh-ln', 'data-round': '', cx: tcx, cy: f2(top), rx: f2(d / 2), ry: f2(ry) }));
      pickOn(rim, 'edge', 0);
      ctx.part(rim, { name: 'edge', index: 0, kind: 'figure', hit: !!v.pickable, data: { index: 0 } });
      tube.append(rim, linePart('edge', 1, [tcx, top + ry], [tcx, top + H + ry], { 'data-crease': '' }));
      labs.push(text(tcx, top - ry - 22, `${num(W0)}${u} round`, { hue: true }), text(tcx + d / 2 + 12, top + H / 2 + FS * 0.35, `${num(H0)}${u}`, { anchor: 'start' }));
      mark(tube, 'tube', null, { from: `translate(${scx}px,0px) scale(${f2(W / d)},1) translate(${-tcx}px,0px)`, to: `translate(${tcx}px,0px) scale(1,1) translate(${-tcx}px,0px)` });
    } else {
      if (paper) sheet.append(Object.assign(paper.draw(s, { kind: 'rect', x: x0, y: top, w: W, h: H }), {}));
      sheet.append(s('rect', { class: 'ccr-sh-face', x: f2(x0), y: f2(top), width: f2(W), height: f2(H), 'fill-opacity': paper ? 0 : null }));
      ctx.part(sheet, { name: 'sheet', index: 0, kind: 'figure' });
      sheet.append(linePart('edge', 0, [x0, top], [x0 + W, top], { 'data-round': '' }), linePart('edge', 1, [x0, top], [x0, top + H], { 'data-crease': '' }));
      svg.append(sheet);
      labs.push(text(scx, top - 14, `${num(W0)}${u}`, { hue: true }), text(x0 - 10, top + H / 2 + FS * 0.35, `${num(H0)}${u}`, { anchor: 'end' }));
      mark(sheet, 'tube', null, { from: `translate(${tcx}px,0px) scale(${f2(d / W)},1) translate(${-scx}px,0px)`, to: `translate(${scx}px,0px) scale(1,1) translate(${-scx}px,0px)` });
    }
    labs.forEach((t, i) => { ctx.part(t, { name: 'label', index: i, kind: 'text' }); svg.append(late(t)); });
    label = `A sheet ${num(W0)}${u} wide and ${num(H0)}${u} high${v.rolled ? ', rolled into a tube' : ''}`;
  }
  svg.setAttribute('aria-label', label);
  ctx.el.append(svg);

  const pick = ({ index } = {}) => ({ value: { index }, target: { part: { flat: 'line', strip: 'crease', grid: 'square', rolled: 'edge' }[V], index } });
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const fadeIn = (K, els) => Promise.all(els.map((e) => K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') }))));
  // the drawn end state animates from where it was: a flap turns from its mirror (k -1) through edge-on to rest
  const turnIn = async (K, role) => {
    const el = q(`[data-sh="${role}"]`)[0];
    if (!el) return;
    const L = JSON.parse(el.getAttribute('data-turn'));
    const lateEls = q('[data-late]');
    for (const e of lateEls) e.style.opacity = '0';
    K.sound('sound:whoosh');
    await K.done(K.anim(el, [{ transform: turn(L, -1) }, { transform: turn(L, 1) }], { duration: K.D('morph'), easing: K.E('move') }));
    for (const e of lateEls) e.style.opacity = '';
    await fadeIn(K, lateEls);
  };
  return {
    verbs: { pick, tap: pick },
    candidates: (verb, answer) => {
      const want = typeof answer === 'object' && answer ? answer.index : answer;
      return [{ index: want }, { index: want === 0 ? 1 : 0 }];
    },
    moves: {
      async fold(args = {}) {
        const K = kit(ctx);
        if (V === 'flat') {
          const at = Number(args.at ?? 0), cr = (v.creased || []).filter((i) => i !== at);
          if (!(v.lines || [])[at] || (Number.isInteger(v.folded) && v.folded >= 0)) return;
          ctx.set({ folded: at, creased: [...cr, at] });
        } else if (V === 'strip') {
          const F = v.folds | 0, f = v.folded | 0;
          if (f < F) ctx.set({ folded: f + 1 }); else if (F < 3) ctx.set({ folds: F + 1, folded: F + 1 }); else return;
        } else return;
        if (!K.reduced) await turnIn(K, 'flap');
      },
      async unfold() {
        const K = kit(ctx);
        if (V === 'flat') {
          if (!(Number.isInteger(v.folded) && v.folded >= 0)) return;
          const at = v.folded;
          ctx.set({ folded: -1, creased: [...(v.creased || []).filter((i) => i !== at), at] });
        } else if (V === 'strip') {
          if (!((v.folded | 0) > 0)) return;
          ctx.set({ folded: (v.folded | 0) - 1 });
        } else return;
        if (!K.reduced) await turnIn(K, 'side');
      },
      async roll() { await rollTo(true); },
      async unroll() { await rollTo(false); },
      async tally(args = {}) {
        if (V !== 'grid') return;
        const K = kit(ctx), from = v.numbered | 0, n = (v.shaded || []).length, to = Math.min(n, Number(args.to ?? n));
        ctx.set({ numbered: to });
        if (K.reduced) return;
        const fresh = q('[data-k]').filter((e) => Number(e.getAttribute('data-k')) >= from);
        for (const e of fresh) e.style.opacity = '0';
        for (const e of fresh) {
          e.style.opacity = '';
          K.sound('sound:pop');
          await K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('beat'), easing: K.E('out') }));
        }
      },
    },
  };

  async function rollTo(on) {
    if (V !== 'rolled' || !!v.rolled === on) return;
    const K = kit(ctx);
    ctx.set({ rolled: on });
    if (K.reduced) return;
    const el = q('[data-sh="tube"]')[0], lateEls = q('[data-late]');
    if (!el) return;
    for (const e of lateEls) e.style.opacity = '0';
    K.sound('sound:whoosh');
    await K.done(K.anim(el, [{ transform: el.getAttribute('data-from') }, { transform: el.getAttribute('data-to') }], { duration: K.D('draw'), easing: K.E('move') }));
    for (const e of lateEls) e.style.opacity = '';
    await fadeIn(K, lateEls);
  }
}

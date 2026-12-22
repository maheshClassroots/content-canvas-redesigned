// CBG06P1C01/figure-row - a row of figures, figure k over box k of the sequence strip under it (the same pitch as
// sequence.strip, so the centres line up when both fill one width). Each figure gives a number.
//   polygon-row     regular polygons from 3 sides, flat foot, a tick on each side, a dot at each corner (orange)
//   complete-graph  K2 up: points on a circle, every pair joined (pink)
//   koch            the Koch snowflake, each side becoming 4 (blue)
//   doubling        point, line, square, cube, two cubes: two copies of the last, each point joined to its copy (teal)
// Under each figure: its name (muted), then its count (bold): polygons "n sides" and "n corners" once walked;
// the others their count as soon as drawn. The newest figure, drawn but not yet counted into its box (told), shows
// its new part in gold and the old part grey (complete graphs, doubling, koch); tell settles it in its hue.
// Parts: figure[k], side[i] + corner[i] (polygons), point[i] + line[i] (graphs, doubling; data { figure, new }),
//        label[k] (the name), count[k] (the bold count line: a carry's source), note[k] (polygons: "n corners").
// Own moves: draw { at }, walk { at } (polygons), bump { at } (koch), tell { at }.

import { kit } from '../../../packs/motion/kit.js';

export const css = `
.ccr-fr{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font)}
.ccr-fr [data-part]{transform-box:fill-box;transform-origin:50% 50%}
.ccr-fr .fr-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-fr .fr-ln{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-fr .fr-dot{fill:var(--p-edge);stroke:none}
.ccr-fr [data-state="default"]:not([data-overlay]):not([data-flag])>.fr-face{fill:var(--h-fill);stroke:var(--h-base);stroke-width:2.5}
.ccr-fr [data-kind="koch"][data-state="default"]:not([data-overlay]):not([data-flag])>.fr-face{fill:none}
.ccr-fr [data-state="default"]:not([data-overlay]):not([data-flag])>.fr-ln,.ccr-fr .fr-ln[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-base);stroke-width:2.5}
.ccr-fr .fr-ln[data-join][data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-fill2)}
.ccr-fr .fr-dot[data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base)}
.ccr-fr .fr-dot[data-copy][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-edge)}
.ccr-fr .fr-tick{fill:none;stroke:var(--h-base);stroke-width:2}
.ccr-fr .fr-ln[data-old][data-state="default"]:not([data-overlay]):not([data-flag]),.ccr-fr [data-state="default"]:not([data-overlay]):not([data-flag])>.fr-face[data-old]{stroke:var(--ccr-faint);fill:none}
.ccr-fr .fr-dot[data-old][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--ccr-faint)}
.ccr-fr .fr-ln[data-new][data-state="default"]:not([data-overlay]):not([data-flag]),.ccr-fr [data-state="default"]:not([data-overlay]):not([data-flag])>.fr-face[data-new]{stroke:var(--ccr-gold-base)}
.ccr-fr .fr-dot[data-new][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--ccr-gold-base)}
.ccr-fr .fr-lit{fill:none;stroke:var(--ccr-gold-base);stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.ccr-fr .fr-near rect{fill:var(--ccr-surface2);stroke:var(--ccr-line2);stroke-width:1}
.ccr-fr .fr-near .fr-was{fill:none;stroke:var(--ccr-faint);stroke-width:2.5}
.ccr-fr .fr-near .fr-now{fill:none;stroke:var(--h-base);stroke-width:2.5;stroke-linejoin:round}
.ccr-fr text{stroke:none;font-size:var(--ccr-type-label);line-height:1;font-variant-numeric:tabular-nums}
.ccr-fr .fr-name{fill:var(--ccr-muted);font-weight:var(--ccr-weight-label)}
.ccr-fr .fr-count{fill:var(--ccr-ink);font-weight:var(--ccr-weight-numeral)}
.ccr-fr tspan[data-was]{fill:var(--ccr-muted)}
.ccr-fr tspan[data-add]{fill:var(--ccr-gold-base)}
`;

const HUE = { 'polygon-row': 'orange', 'complete-graph': 'pink', koch: 'teal', doubling: 'orange' };
const POLY = ['triangle', 'quadrilateral', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon'];
const PICT = ['a point', 'a line', 'a square', 'a cube', 'two cubes joined'];
const fmt = (n) => +Number(n).toFixed(2);
const pts = (P) => P.map((p) => p.map(fmt).join(',')).join(' ');

/** count(kind, k) -> figure k's number (k from 1). */
export function count(kind, k) {
  if (kind === 'polygon-row') return k + 2;
  if (kind === 'complete-graph') return (k * (k + 1)) / 2;
  if (kind === 'koch') return 3 * 4 ** (k - 1);
  return 2 ** (k - 1);
}

// a regular n-gon about (0,0), radius 1, its foot flat
const ngon = (n) => Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + Math.PI / n + (2 * Math.PI * i) / n; return [Math.cos(a), Math.sin(a)]; });
// one koch step on an open or closed path: each segment a -> 4, the bump to the left of a->b
function kochStep(p, closed) {
  const q = [], c = Math.cos(-Math.PI / 3), s = Math.sin(-Math.PI / 3), n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], dx = (bx - ax) / 3, dy = (by - ay) / 3;
    q.push([ax, ay], [ax + dx, ay + dy], [ax + dx + dx * c - dy * s, ay + dy + dx * s + dy * c], [ax + 2 * dx, ay + 2 * dy]);
  }
  if (!closed) q.push(p[p.length - 1]);
  return q;
}
function koch(L) { let p = ngon(3); for (let l = 0; l < L; l++) p = kochStep(p, true); return p; }
function kochSide(L) { let p = [[0, 0], [1, 0]]; for (let l = 0; l < L; l++) p = kochStep(p, false); return p; }
// copy and join: picture k's points (k from 1), its lines, which picture each point came in, and which lines join copies
const SHIFT = [null, [1, 0], [0, 1], [0.45, -0.45], [1.15, 0.7]];
function doubling(k) {
  let P = [[0, 0]], lines = [], gen = [0], join = [];
  for (let j = 1; j < k; j++) {
    const [sx, sy] = SHIFT[j], n = P.length;
    P = P.concat(P.map(([x, y]) => [x + sx, y + sy]));
    lines = lines.concat(lines.map(([a, b]) => [a + n, b + n]));
    join = join.concat(join.map(() => false));
    for (let i = 0; i < n; i++) { lines.push([i, i + n]); join.push(true); }
    gen = gen.concat(Array(n).fill(j));
  }
  return { P, lines, gen, join };
}
// fit points into a box F wide and F high, centred at (cx, cy)
function fit(P, F, cx, cy, Fh = F) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0, h = y1 - y0, k = w || h ? Math.min(w ? F / w : Infinity, h ? Fh / h : Infinity) : 0;
  return P.map(([x, y]) => [cx + (x - (x0 + x1) / 2) * k, cy + (y - (y0 + y1) / 2) * k]);
}

export function draw(ctx) {
  const v = ctx.values, kind = ctx.variant, s = ctx.s;
  const N = v.figures || 4, shown = Math.min(v.shown ?? 0, N), told = Math.min(v.told ?? 0, shown), near = v.near ?? -1;
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  // one pitch with sequence.strip: its box is the widest count or the hit size
  const B = v.boxes || N;
  const bw = Math.ceil(Math.max(hit, String(count(kind, N)).length * 22 + 32) + 1);
  const pitch = Math.min((W - 32) / Math.max(B, 1), bw + 1.5 * hit);
  const cx = (i) => W / 2 + (i - (B - 1) / 2) * pitch;
  const LH = 26, rows = kind === 'polygon-row' ? 3 : 2;
  const F = Math.max(40, Math.min(pitch - 22, 132, H - 36 - rows * LH));
  const top = Math.max(0, (H - (F + 36 + rows * LH)) / 2), fy = top + F / 2, ty = top + F + 36 + 8;

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-fr');
  svg.setAttribute('role', 'img');
  svg.dataset.hue = HUE[kind];
  const nums = Array.from({ length: shown }, (_, i) => count(kind, i + 1));
  svg.setAttribute('aria-label', shown ? `A row of figures: ${nums.join(', ')}` : 'A row of figures, not yet drawn');
  let side = 0, corner = 0, point = 0, line = 0;

  for (let k = 0; k < N; k++) {
    const g = s('g', { class: 'fr-fig', 'data-k': k, 'data-kind': kind === 'koch' ? 'koch' : '' });
    ctx.part(g, { name: 'figure', index: k, kind: 'figure', data: { index: k, count: count(kind, k + 1) } });
    if (k >= shown) g.dataset.ccrOut = '';
    const x = cx(k), fresh = k === shown - 1 && k >= told && k > 0 && kind !== 'polygon-row';
    if (kind === 'polygon-row') {
      const P = fit(ngon(k + 3), F * 0.94, x, fy);
      g.append(s('polygon', { class: 'fr-face', points: pts(P) }));
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / L * 6, ny = (b[0] - a[0]) / L * 6;
        const sg = s('g', {}, s('line', { class: 'fr-ln', x1: fmt(a[0]), y1: fmt(a[1]), x2: fmt(b[0]), y2: fmt(b[1]) }),
          s('line', { class: 'fr-tick', x1: fmt(mx - nx), y1: fmt(my - ny), x2: fmt(mx + nx), y2: fmt(my + ny) }));
        ctx.part(sg, { name: 'side', index: side++, kind: 'figure', data: { figure: k, side: i } });
        g.append(sg);
      });
      P.forEach((a, i) => {
        const c = s('circle', { class: 'fr-dot', cx: fmt(a[0]), cy: fmt(a[1]), r: 4.5 });
        ctx.part(c, { name: 'corner', index: corner++, kind: 'figure', data: { figure: k, corner: i } });
        g.append(c);
      });
    } else if (kind === 'koch') {
      // the snowflake: one scale for all (the triangle's corners fix the size), the last shape grey under the new one while fresh
      const R = F / Math.sqrt(3) * 1.02, at = (P) => P.map(([a, b]) => [x + a * R, fy + 0.15 * R + b * R]);
      const face = s('polygon', { class: 'fr-face', points: pts(at(koch(k))) });
      if (fresh) { face.dataset.new = ''; g.append(s('polygon', { class: 'fr-face', points: pts(at(koch(k - 1))), 'data-old': '' })); }
      g.append(face);
    } else {
      // complete graph K(k+2): points on a circle; doubling: picture k + 1
      let P, lines, isNew, join = [], copy = () => false;
      if (kind === 'complete-graph') {
        const n = k + 2;
        P = n === 2 ? [[-1, 0], [1, 0]] : ngon(n);
        lines = [];
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) lines.push([a, b]);
        isNew = { pt: (i) => i === n - 1, ln: ([, b]) => b === n - 1 };
      } else {
        const d = doubling(k + 1);
        P = d.P; lines = d.lines; join = d.join;
        isNew = { pt: (i) => d.gen[i] === k, ln: ([, b]) => d.gen[b] === k };
        copy = (i) => d.gen[i] % 2 === 0;
      }
      const scale = kind === 'doubling' ? [0, 0.5, 0.62, 1, 1.12][k] ?? 1 : 1;
      P = fit(P, F * scale, x, fy, F);
      lines.forEach((ab, j) => {
        const l = s('line', { class: 'fr-ln', x1: fmt(P[ab[0]][0]), y1: fmt(P[ab[0]][1]), x2: fmt(P[ab[1]][0]), y2: fmt(P[ab[1]][1]) });
        if (fresh) l.dataset[isNew.ln(ab) ? 'new' : 'old'] = '';
        if (join[j]) l.dataset.join = '';
        ctx.part(l, { name: 'line', index: line++, kind: 'figure', data: { figure: k, new: isNew.ln(ab) } });
        g.append(l);
      });
      P.forEach((p, i) => {
        const c = s('circle', { class: 'fr-dot', cx: fmt(p[0]), cy: fmt(p[1]), r: 4.5 });
        if (fresh) c.dataset[isNew.pt(i) ? 'new' : 'old'] = '';
        if (copy(i)) c.dataset.copy = '';
        ctx.part(c, { name: 'point', index: point++, kind: 'figure', data: { figure: k, new: isNew.pt(i) } });
        g.append(c);
      });
    }
    // the name, then the count
    const name = kind === 'polygon-row' ? POLY[k] : kind === 'complete-graph' ? `K${k + 2}` : kind === 'koch' ? `shape ${k + 1}` : PICT[k];
    const lab = s('text', { class: 'fr-name', x: fmt(x), y: fmt(ty), 'text-anchor': 'middle' }, ctx.text(name));
    ctx.part(lab, { name: 'label', index: k, kind: 'text' });
    g.append(lab);
    const f = count(kind, k + 1), prev = k ? count(kind, k) : 0, add = kind === 'complete-graph' ? k + 1 : prev;
    const cnt = s('text', { class: 'fr-count', x: fmt(x), y: fmt(ty + LH), 'text-anchor': 'middle' });
    if (k && (kind === 'complete-graph' || kind === 'doubling')) cnt.append(s('tspan', { 'data-was': '' }, String(prev)), ' + ', s('tspan', fresh ? { 'data-add': '' } : {}, String(add)), ` = ${f}`);
    else if (kind === 'koch') cnt.append(s('tspan', fresh ? { 'data-add': '' } : {}, String(f)), ' sides');
    else cnt.append(ctx.text(kind === 'polygon-row' ? `${f} sides` : kind === 'complete-graph' ? '1 line' : '1 point'));
    ctx.part(cnt, { name: 'count', index: k, kind: 'text', data: { value: f } });
    if (kind === 'polygon-row' && k >= told) cnt.dataset.ccrOut = '';
    g.append(cnt);
    if (kind === 'polygon-row') {
      const note = s('text', { class: 'fr-count', x: fmt(x), y: fmt(ty + 2 * LH), 'text-anchor': 'middle' }, ctx.text(`${f} corners`));
      ctx.part(note, { name: 'note', index: k, kind: 'text' });
      if (k >= told) note.dataset.ccrOut = '';
      g.append(note);
    }
    svg.append(g);
  }
  // koch: one side close up, in the slot of the shape to come (near: that shape's index)
  if (kind === 'koch' && near > 0 && near < N) {
    const x = cx(near), w = Math.min(pitch - 8, 220), h = F + 36 + 2 * LH, y0 = top - 8;
    const gp = s('g', { class: 'fr-near' });
    gp.append(s('rect', { x: fmt(x - w / 2), y: fmt(y0), width: fmt(w), height: fmt(h), rx: 12 }));
    gp.append(s('text', { class: 'fr-name', x: fmt(x), y: fmt(y0 + 26), 'text-anchor': 'middle' }, ctx.text('one side, close up')));
    const at = (P) => P.map(([a, b]) => [x - (w - 20) / 2 + a * (w - 20), fy + 18 + b * (w - 20)]);
    gp.append(s('polyline', { class: 'fr-was', points: pts(at(kochSide(near - 1))) }), s('polyline', { class: 'fr-now', points: pts(at(kochSide(near))) }));
    gp.append(s('text', { class: 'fr-count', x: fmt(x), y: fmt(ty), 'text-anchor': 'middle' }, ctx.text('each side becomes 4')));
    gp.append(s('text', { class: 'fr-count', x: fmt(x), y: fmt(ty + LH), 'text-anchor': 'middle' }, s('tspan', { 'data-was': '' }, String(count(kind, near))), ` × 4 = ${count(kind, near + 1)}`));
    ctx.part(gp, { name: 'closeup', index: 0, kind: 'figure', data: { figure: near } });
    svg.append(gp);
  }
  ctx.el.append(svg);
  return { moves: moves(ctx, kind) };
}

function moves(ctx, kind) {
  const fig = (at) => ctx.el.querySelector(`.fr-fig[data-k="${at}"]`);
  const kids = (g, sel) => (g ? [...g.querySelectorAll(sel)] : []);
  /** draw: figure `at` comes in, its sides or lines one after another, then its points, then its words. */
  async function draw({ at = 0 } = {}) {
    const K = kit(ctx);
    const near = ctx.el.querySelector('.fr-near');
    const old = near && near.cloneNode(true);
    ctx.set({ shown: at + 1, near: -1 });
    if (K.reduced) return;
    if (old) { ctx.el.querySelector('svg').append(old); K.leave([old]).then(() => old.remove()); }
    const g = fig(at);
    const lines = kids(g, kind === 'polygon-row' ? '[data-part="side"]' : '.fr-ln'), dots = kids(g, '.fr-dot');
    const face = kids(g, '.fr-face'), words = kids(g, 'text').filter((t) => !t.hasAttribute('data-ccr-out'));
    for (const el of [...lines, ...dots, ...face, ...words]) el.style.opacity = '0';
    K.sound('sound:whoosh');
    for (const f of face) { f.style.opacity = ''; K.anim(f, [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: K.D('morph'), easing: K.E('out') }); }
    const gap = Math.max(K.D('typeGap'), Math.min(K.D('beat'), 900 / Math.max(lines.length, 1)));
    for (const l of lines) { l.style.opacity = ''; K.anim(l, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') }); await K.wait(gap); }
    for (const d of dots) { d.style.opacity = ''; K.anim(d, [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.3, offset: 0.6 }, { opacity: 1, scale: 1 }], { duration: K.D('enter'), easing: K.E('out') }); }
    await K.wait(K.D('enter'));
    for (const w of words) w.style.opacity = '';
    await K.typeIn(words);
  }
  /** walk (polygons): each side lights in turn, then each corner; then "n sides" and "n corners" are written. */
  async function walk({ at = 0 } = {}) {
    const K = kit(ctx);
    const g = fig(at);
    if (!K.reduced && g) {
      const svg = ctx.el.querySelector('svg');
      for (const sd of kids(g, '[data-part="side"] .fr-ln')) {
        const lit = ctx.s('line', { class: 'fr-lit', x1: sd.getAttribute('x1'), y1: sd.getAttribute('y1'), x2: sd.getAttribute('x2'), y2: sd.getAttribute('y2') });
        svg.append(lit); K.sound('sound:tick');
        await K.done(K.anim(lit, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: K.D('beat') * 1.2, easing: K.E('move') }));
        lit.remove();
      }
      for (const c of kids(g, '.fr-dot')) {
        K.sound('sound:tick');
        await K.done(K.anim(c, [{ scale: 1 }, { scale: 2 }, { scale: 1 }], { duration: K.D('beat') * 1.2, easing: K.E('move') }));
      }
    }
    ctx.set({ told: at + 1 });
    if (K.reduced) return;
    K.sound('sound:pop');
    await K.typeIn(kids(fig(at), '[data-part="count"],[data-part="note"]'));
  }
  /** bump (koch): one side of shape at - 1, close up, in the slot of shape at: its middle third lifts into a bump. */
  async function bump({ at = 1 } = {}) {
    const K = kit(ctx);
    ctx.set({ near: at });
    if (K.reduced) return;
    const gp = ctx.el.querySelector('.fr-near');
    if (!gp) return;
    const now = gp.querySelector('.fr-now'), words = [...gp.querySelectorAll('.fr-count')];
    for (const w of words) w.style.opacity = '0';
    K.anim(gp, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') });
    K.sound('sound:whoosh');
    Object.assign(now.style, { transformBox: 'fill-box', transformOrigin: '50% 100%' });
    await K.done(K.anim(now, [{ scale: '1 0', opacity: 0.4 }, { scale: '1 1', opacity: 1 }], { duration: K.D('morph'), delay: K.D('enter'), easing: K.E('move') }));
    for (const w of words) w.style.opacity = '';
    K.sound('sound:pop');
    await K.typeIn(words);
  }
  /** tell: figure `at` is counted into its box: its gold and grey settle into its hue. */
  async function tell({ at = 0 } = {}) {
    const K = kit(ctx);
    const was = fig(at) && fig(at).cloneNode(true);
    ctx.set({ told: at + 1 });
    if (K.reduced || !was || kind === 'polygon-row') return;
    was.removeAttribute('data-part'); was.setAttribute('aria-hidden', 'true');
    for (const n of was.querySelectorAll('[data-part]')) n.removeAttribute('data-part');
    fig(at).after(was);
    await K.done(K.anim(was, [{ opacity: 1 }, { opacity: 0 }], { duration: K.D('enter'), easing: K.E('move'), fill: 'forwards' }));
    was.remove();
  }
  return { draw, walk, bump, tell };
}

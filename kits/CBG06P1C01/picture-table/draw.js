// CBG06P1C01/picture-table - the book's Table 1 (Patterns in Mathematics): one row per number sequence, its
// first `pictures` pictures in columns, each picture's number under it, the sequence's name at the right.
// Pictures: ones (one dot), counting (a row), odd (a short row over a long one), even (two rows), triangular
// (a centred triangle), squares (a square), cubes (a wire cube, its three seen faces). Dots and lines in ink.
// Rows at or past `shown` are drawn out. With `forward`, row `focus` comes forward in its hue (pink) and the
// others grey; its first `grown` pictures are drawn, the last one's earlier part in grey and its new part in gold.
// Parts: row[r] (the row's band), name[r], picture[5r + j] (picture j's earlier dots), grow[5r + j] (its new
// part), number[5r + j]. Own moves: row { row }, forward, grow { k }, settle (packs/motion/kit.js).

import { kit } from '../../../packs/motion/kit.js';

const REST = '[data-state="default"]:not([data-overlay]):not([data-flag])';

export const css = `
.ccr-pt{display:block;overflow:visible;user-select:none;-webkit-user-select:none;font-family:var(--ccr-font)}
.ccr-pt circle{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-pt .ccr-pt-cube polygon{fill:var(--ccr-surface);stroke:var(--p-edge);stroke-linejoin:round}
.ccr-pt .ccr-pt-cube line{stroke:var(--p-edge)}
.ccr-board .ccr-pt :is(.ccr-pt-p,.ccr-pt-g)${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:0}
.ccr-board .ccr-pt [data-pt="dim"]${REST}{--p-fill:var(--ccr-faint);--p-edge:var(--ccr-faint)}
.ccr-board .ccr-pt :is([data-pt="focus"],[data-pt="fresh"])${REST}{--p-fill:var(--h-base);--p-edge:var(--h-base)}
.ccr-pt text{font-weight:var(--ccr-weight-label);font-variant-numeric:tabular-nums}
.ccr-pt text${REST}{fill:var(--ccr-ink)}
.ccr-pt text[data-pt="dim"]${REST}{fill:var(--ccr-muted)}
.ccr-pt text[data-pt="focus"]${REST}{fill:var(--h-text)}
.ccr-pt .ccr-pt-row{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-pt .ccr-pt-row${REST}{--p-fill:var(--ccr-surface);--p-width:0;fill-opacity:0}
`;

export const NAMES = { ones: "All 1's", counting: 'Counting numbers', odd: 'Odd numbers', even: 'Even numbers', triangular: 'Triangular numbers', squares: 'Squares', cubes: 'Cubes' };
export const VALUE = { ones: () => 1, counting: (k) => k, odd: (k) => 2 * k - 1, even: (k) => 2 * k, triangular: (k) => (k * (k + 1)) / 2, squares: (k) => k * k, cubes: (k) => k ** 3 };
const fmt = (n) => +Number(n).toFixed(2);

/** Picture k (from 1) of a sequence: { dots: [{ x, y, fresh }], w, h } in pitch units (x, y: dot centres). */
export function picture(kind, k) {
  const dots = [], add = (x, y, fresh) => dots.push({ x, y, fresh });
  if (kind === 'ones') add(0, 0, true);
  else if (kind === 'counting') for (let i = 0; i < k; i++) add(i, 0, i === k - 1);
  else if (kind === 'odd') { for (let i = 0; i < k - 1; i++) add(i, 0, i === k - 2); for (let i = 0; i < k; i++) add(i, 1, i === k - 1); }
  else if (kind === 'even') for (let i = 0; i < k; i++) { add(i, 0, i === k - 1); add(i, 1, i === k - 1); }
  else if (kind === 'triangular') for (let r = 0; r < k; r++) for (let i = 0; i <= r; i++) add(i - r / 2 + (k - 1) / 2, r, r === k - 1);
  else if (kind === 'squares') for (let r = 0; r < k; r++) for (let i = 0; i < k; i++) add(i, r, r === k - 1 || i === k - 1);
  else if (kind === 'cubes') { const d = k * 0.42; return { cube: k, w: k + d, h: k + d * 0.72 }; }
  if (!dots.length) return { dots, w: 1, h: 1 };
  const w = Math.max(...dots.map((p) => p.x)) + 1, h = Math.max(...dots.map((p) => p.y)) + 1;
  return { dots, w, h };
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const rows = (v.rows && v.rows.length ? v.rows : Object.keys(NAMES)).slice(0, 7), R = rows.length;
  const C = Math.max(3, Math.min(5, v.pictures ?? 5));
  const shown = v.shown === undefined || v.shown < 0 ? R : Math.min(R, v.shown);
  const focus = v.focus ?? -1, fwd = !!v.forward && focus >= 0 && focus < R, grown = Math.max(0, Math.min(C + 1, v.grown ?? 0));
  const W = ctx.box.w, H = ctx.box.h, fs = ctx.modelText ? ctx.modelText() : 18;
  const pics = rows.map((k) => Array.from({ length: C }, (_, j) => picture(k, j + 1)));
  const colW = Array.from({ length: C }, (_, j) => Math.max(...pics.map((r) => r[j].w)));
  const rowH = pics.map((r) => Math.max(...r.map((p) => p.h)));
  const nameW = Math.max(...rows.map((k) => NAMES[k].length)) * fs * 0.56;
  const numH = fs * 1.25, gapY = fs * 0.35, lead = fs * 1.4;
  // the pitch: the largest that fits both ways; the columns share what is left across, the name after a lead
  const gapX = (u) => Math.max(fs * 1.2, (W - nameW - lead - colW.reduce((a, b) => a + b, 0) * u) / C);
  let u = Math.min(fs * 1.5, (W - nameW - lead - fs * 1.2 * C) / colW.reduce((a, b) => a + b, 0));
  while (u > 4 && rowH.reduce((a, h) => a + h * u + numH, 0) + gapY * (R - 1) > H) u -= 0.25;
  const gx = gapX(u), r0 = u * 0.34;
  const th = rowH.reduce((a, h) => a + h * u + numH, 0) + gapY * (R - 1);
  const svg = s('svg', { class: 'ccr-pt', viewBox: `0 0 ${fmt(W)} ${fmt(H)}`, width: '100%', height: '100%', overflow: 'visible', role: 'img',
    'aria-label': `Every sequence has a picture: ${rows.slice(0, shown).map((k) => `${NAMES[k]} ${Array.from({ length: C }, (_, j) => VALUE[k](j + 1)).join(', ')}`).join('; ')}` });
  let y = Math.max(0, (H - th) / 2);
  rows.forEach((kind, r) => {
    const rh = rowH[r] * u + numH, g = s('g', { 'data-row': r });
    const look = fwd ? (r === focus ? 'focus' : 'dim') : null;
    if (look === 'focus') g.dataset.hue = 'pink';
    const band = s('rect', { class: 'ccr-pt-row', x: 0, y: fmt(y - gapY / 2), width: fmt(W), height: fmt(rh + gapY), rx: 12 });
    ctx.part(band, { name: 'row', index: r, kind: 'figure', data: { kind } });
    const nm = s('text', { x: fmt(W - nameW), y: fmt(y + rowH[r] * u / 2 + fs * 0.35), 'font-size': fs, 'data-pt': look }, ctx.text(NAMES[kind]));
    ctx.part(nm, { name: 'name', index: r, kind: 'text' });
    g.append(band, nm);
    let x = gx / 2;
    for (let j = 0; j < C; j++) {
      const p = pics[r][j], cw = colW[j] * u, cx = x + cw / 2, base = y + rowH[r] * u;
      const out = r >= shown || (fwd && r === focus && j >= grown && grown <= C);
      // forward: the picture being grown keeps its earlier part grey and shows its new part in gold
      const now = fwd && r === focus && j === grown - 1;
      const pg = s('g', { class: 'ccr-pt-p', 'data-pt': now ? 'dim' : look }), ng = s('g', { class: 'ccr-pt-g', 'data-pt': now ? 'fresh' : look });
      if (now) ng.dataset.hue = 'gold';
      if (p.cube) ng.append(cube(s, cx - p.w * u / 2, base, p.cube, u));
      else for (const d of p.dots) (d.fresh ? ng : pg).append(s('circle', { cx: fmt(cx + (d.x - (p.w - 1) / 2) * u), cy: fmt(base - (p.h - d.y - 0.5) * u), r: fmt(r0) }));
      ctx.part(pg, { name: 'picture', index: 5 * r + j, kind: 'figure' });
      ctx.part(ng, { name: 'grow', index: 5 * r + j, kind: 'figure' });
      const t = s('text', { x: fmt(cx), y: fmt(base + numH * 0.82), 'text-anchor': 'middle', 'font-size': fs, 'data-pt': look }, ctx.text(String(VALUE[kind](j + 1))));
      ctx.part(t, { name: 'number', index: 5 * r + j, kind: 'text' });
      for (const n of [pg, ng, t]) { n.dataset.pic = String(j); if (out) n.dataset.ccrOut = ''; }
      g.append(pg, ng, t);
      x += cw + gx;
    }
    if (r >= shown) { band.dataset.ccrOut = ''; nm.dataset.ccrOut = ''; }
    svg.append(g);
    y += rh + gapY;
  });
  ctx.el.append(svg);
  return { moves: moves(ctx, rows) };
}

// a wire cube of side k (cells of u): the front face, the top and the right on a slant, each cell drawn
function cube(s, x0, base, k, u) {
  const d = k * 0.42 * u, e = d * 0.72, a = k * u, g = s('g', { class: 'ccr-pt-cube' });
  const top = base - a, sw = Math.max(1, u * 0.09);
  const P = (pts) => s('polygon', { points: pts.map(([px, py]) => `${fmt(px)},${fmt(py)}`).join(' '), 'stroke-width': fmt(sw * 1.4) });
  g.append(P([[x0, top], [x0 + d, top - e], [x0 + a + d, top - e], [x0 + a, top]]), P([[x0 + a, top], [x0 + a + d, top - e], [x0 + a + d, base - e], [x0 + a, base]]), P([[x0, top], [x0 + a, top], [x0 + a, base], [x0, base]]));
  const L = (x1, y1, x2, y2) => g.append(s('line', { x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2), 'stroke-width': fmt(sw) }));
  for (let i = 1; i < k; i++) {
    const f = i / k;
    L(x0 + a * f, top, x0 + a * f, base); L(x0, top + a * f, x0 + a, top + a * f); // front
    L(x0 + a * f, top, x0 + a * f + d, top - e); L(x0 + d * f, top - e * f, x0 + a + d * f, top - e * f); // top
    L(x0 + a + d * f, top - e * f, x0 + a + d * f, base - e * f); L(x0 + a, top + a * f, x0 + a + d, top + a * f - e); // right
  }
  return g;
}

function moves(ctx, rows) {
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const fills = (sel) => new Map(q(sel).map((el, i) => [i, getComputedStyle(el).fill]));
  const repaint = (K, sel, was) => Promise.all(q(sel).map((el, i) => K.recolour(el, was.get(i))));
  const PAINT = '.ccr-pt circle, .ccr-pt text, .ccr-pt polygon, .ccr-pt line';
  // copies of what clears, kept over the redrawn table while they leave (inert: no part, gone at rest)
  const ghosts = (els) => els.map((el) => { const c = el.cloneNode(true); for (const n of [c, ...c.querySelectorAll('*')]) { n.removeAttribute('data-part'); n.removeAttribute('data-ccr-out'); } c.dataset.ccrMotion = ''; c.setAttribute('aria-hidden', 'true'); return c; });

  /** row: the next row comes in, its pictures one after another, then their numbers, then its name. */
  async function row({ row: r = 0 } = {}) {
    const K = kit(ctx);
    ctx.set({ shown: Math.max(r + 1, ctx.values.shown ?? 0) });
    if (K.reduced) return;
    const at = (sel) => q(`[data-row="${r}"] ${sel}`);
    K.sound('sound:tick');
    await K.typeIn(at('.ccr-pt-p, .ccr-pt-g'));
    await K.typeIn(at('text[data-pic]'));
    await K.typeIn(at('text:not([data-pic])'));
  }

  /** forward: the focus row comes forward in its hue, the others grey, and its pictures clear to grow again. */
  async function forward() {
    const K = kit(ctx), f = ctx.values.focus ?? -1;
    const was = fills(PAINT);
    const gone = ghosts(q(`[data-row="${f}"] [data-pic]`));
    ctx.set({ forward: true, grown: 0 });
    if (K.reduced) return;
    const host = ctx.el.querySelector(`[data-row="${f}"]`);
    if (host) host.append(...gone);
    K.sound('sound:whoosh');
    await Promise.all([repaint(K, PAINT, was), K.leave(gone)]);
    gone.forEach((c) => c.remove());
  }

  /** grow: picture k of the focus row: its earlier part grey, the new part in gold; the picture before settles in the hue. */
  async function grow({ k = 1 } = {}) {
    const K = kit(ctx), f = ctx.values.focus ?? -1;
    const prev = `[data-row="${f}"] [data-pic="${k - 2}"]`;
    const was = fills(`${prev} circle, ${prev} line, text${prev}`);
    ctx.set({ forward: true, grown: k });
    if (K.reduced) return;
    const at = (sel) => q(`[data-row="${f}"] ${sel}[data-pic="${k - 1}"]`);
    await Promise.all([repaint(K, `${prev} circle, ${prev} line, text${prev}`, was), K.typeIn(at('.ccr-pt-p'))]);
    K.sound('sound:pop');
    await K.typeIn(at('.ccr-pt-g'));
    await K.typeIn(at('text'));
    const n = at('text')[0];
    if (n) await K.bounce(n);
  }

  /** settle: the last grown picture settles in the row's hue (its new part no longer gold). */
  async function settle() {
    const K = kit(ctx), f = ctx.values.focus ?? -1;
    const sel = `[data-row="${f}"] circle, [data-row="${f}"] text`;
    const was = fills(sel);
    ctx.set({ grown: 6 });
    if (K.reduced) return;
    await repaint(K, sel, was);
  }

  return { row, forward, grow, settle };
}

// figure - a cube of unit cubes seen from its corner, a hexagon of dots, or both at one pitch.
// Drawn 1:1 in its slot. Isometric directions from the near corner C: e30 (up-right), e150 (up-left),
// e270 (down). The cube's three visible faces are top (e30, e150), left (e150, e270), right (e270, e30);
// each is side x side facelets. A facelet (a, b) on a face (a, b from 1) belongs to:
//   corner  a = b = 1;   edge  exactly one of a, b = 1;   face  a, b >= 2.
// The hexagon puts the same cubes on dots: corner -> centre, edge k -> spoke dot k - 1, face (a, b) ->
// (a - 1) e + (b - 1) f; so the shell seen, 1 + 3(n - 1) + 3(n - 1)^2, is the hexagonal number.
// Parts: facelet[i] (figure; data { face, region, a, b }), dot[i] (figure; data { region }), outline,
//        caption[k] (text; kept inside the slot, so never past the board foot: V9).
// Rest looks: facelets in three stops of the cube's hue (lit top, darker sides); a lit region takes its
// own hue (corner azure, edges orange, faces teal); an unfilled hexagon dot is a muted slot.
// Every non-default state paints from --p-*.
// corner with board: true is the whole cube-to-hexagon board (spec 2.7, corner view): the two pictures across the
// top at one pitch (about half the board's height), the sum line under them (sum: items as hued chips, shown when
// given), and the strip of cubes 1, 8, 27, ... with the hexagonal steps on its arcs (the sequence strip, drawn
// here; parts term, blank, arc). Its last box (side^3) waits blank until the close enters it.
// peeled: the hexagon's dots rest in one hue, the shell's number (the 37 chip).

import { draw as drawStrip, css as stripCss } from '../sequence/draw.js';
import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-fig{width:100%;height:100%;overflow:visible}
.ccr-fig .ccr-fig-f{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-fig .ccr-fig-f[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-ink);stroke-width:1.25}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-room)}
.ccr-fig .ccr-fig-f[data-face="top"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-fill2)}
.ccr-fig .ccr-fig-f[data-face="left"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base)}
.ccr-fig .ccr-fig-f[data-face="right"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-edge)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="top"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="left"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-edge)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="right"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-fill2)}
.ccr-fig .ccr-fig-dot{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-fig .ccr-fig-dot[data-state="default"]:not([data-overlay]):not([data-flag]){fill:none;stroke:var(--ccr-faint);stroke-width:1.5}
.ccr-fig .ccr-fig-dot[data-filled][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base);stroke:none}
.ccr-fig .ccr-fig-outline{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-fig .ccr-fig-outline[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-base);stroke-width:2.5;stroke-dasharray:none}
.ccr-fig-board{position:relative;width:100%;height:100%}
.ccr-fig-board>.ccr-fig{position:absolute;left:0;top:0}
.ccr-fig-sum{position:absolute;left:0;width:100%;display:flex;justify-content:center;align-items:center;gap:0.45em;white-space:nowrap;
  font-family:var(--ccr-font);font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);line-height:1.2;font-variant-numeric:tabular-nums;color:var(--ccr-ink)}
.ccr-fig-sum[data-state="default"]:not([data-overlay]):not([data-flag]){background:none}
.ccr-fig-chip{display:inline-flex;align-items:center;justify-content:center;min-width:1.6em;--p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);
  padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x)}
.ccr-fig-strip{position:absolute;left:0;width:100%}
.ccr-fig .ccr-fig-cap{fill:var(--ccr-body);stroke:none;font-family:var(--ccr-font);font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
` + stripCss;

const HUE = { corner: 'azure', edge: 'orange', face: 'teal' };
const SHELL = 'pink'; // the hexagonal number as one thing (the shell taken away, its chip)
const SUM_H = 56, STRIP_H = 126;
const CAP_H = 34;
const r3 = Math.sqrt(3) / 2;

const regionOf = (a, b) => (a === 1 && b === 1 ? 'corner' : a === 1 || b === 1 ? 'edge' : 'face');

export function draw(ctx) {
  const v = ctx.values;
  const W = ctx.box.w, H = ctx.box.h;
  const s = ctx.s;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-fig');
  svg.setAttribute('role', 'img');
  const n = v.side || 4;
  const variant = ctx.variant;
  const lit = new Set(v.lit || []);
  const filled = new Set(v.filled || []);
  const caps = v.captions || [];
  const pics = variant === 'corner' ? 2 : 1;
  const whole = variant === 'corner' && !!v.board;
  const picH = whole ? H - SUM_H - STRIP_H : H;
  const room = picH - (caps.length ? CAP_H : 0) - 12;
  // one unit for both pictures: the cube's outline radius is n units; a picture is 2 n units tall, 2 n r3 wide
  const colW = (W - (pics - 1) * 40) / pics;
  const u = Math.min(132 / n, (room - 8) / (2 * n), (colW - 16) / (2 * n * r3));
  const cy = 6 + room / 2;
  const centres = pics === 2 ? [W / 2 - (colW + 40) / 2, W / 2 + (colW + 40) / 2] : [W / 2];
  if (whole) { centres[0] = W * 0.26; centres[1] = W * 0.74; } // the status-quo pitch: cube left, hexagon right
  const P = (c, i, j, k) => [c[0] + (i - j) * r3 * u, c[1] - (i + j) * 0.5 * u + k * u]; // i e30 + j e150 + k e270
  const pts = (list) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  let fi = 0, di = 0;

  function cube(c, side) {
    const g = s('g', { 'aria-hidden': 'true' });
    // face: [axis1, axis2] as (i, j, k) unit steps
    const faces = { top: [[1, 0, 0], [0, 1, 0]], left: [[0, 1, 0], [0, 0, 1]], right: [[0, 0, 1], [1, 0, 0]] };
    for (const [face, [A, B]] of Object.entries(faces)) {
      for (let a = 1; a <= side; a++) for (let b = 1; b <= side; b++) {
        const at = (p, q) => P(c, A[0] * p + B[0] * q, A[1] * p + B[1] * q, A[2] * p + B[2] * q);
        const region = regionOf(a, b);
        const poly = s('polygon', { class: 'ccr-fig-f', points: pts([at(a - 1, b - 1), at(a, b - 1), at(a, b), at(a - 1, b)]), 'data-face': face, 'data-region': region, 'data-a': a, 'data-b': b });
        if (lit.has(region) && side === n) poly.dataset.hue = HUE[region];
        ctx.part(poly, { name: 'facelet', index: fi++, kind: 'figure', data: { face, region, a, b } });
        g.append(poly);
      }
    }
    return g;
  }

  function hexagon(c) {
    const g = s('g', {});
    // each dot keeps the facelet its cube shows on that face (face, a, b): the travel starts from it
    const spots = [{ i: 0, j: 0, k: 0, region: 'corner', face: 'top', a: 1, b: 1 }];
    const dirs = [['top', [1, 0, 0], [0, 1, 0]], ['left', [0, 1, 0], [0, 0, 1]], ['right', [0, 0, 1], [1, 0, 0]]];
    for (const [face, A, B] of dirs) {
      for (let p = 1; p < n; p++) spots.push({ i: A[0] * p, j: A[1] * p, k: A[2] * p, region: 'edge', face, a: p + 1, b: 1 });
      for (let p = 1; p < n; p++) for (let q = 1; q < n; q++) spots.push({ i: A[0] * p + B[0] * q, j: A[1] * p + B[1] * q, k: A[2] * p + B[2] * q, region: 'face', face, a: p + 1, b: q + 1 });
    }
    if (v.outline) {
      const R = (n - 1) * u + u * 0.6;
      const corners = [90, 30, -30, -90, -150, 150].map((d) => [c[0] + R * Math.cos((d * Math.PI) / 180), c[1] - R * Math.sin((d * Math.PI) / 180)]);
      const o = s('polygon', { class: 'ccr-fig-outline', points: pts(corners) });
      ctx.part(o, { name: 'outline', index: 0, kind: 'figure' });
      g.append(o);
    }
    for (const d of spots) {
      const [x, y] = P(c, d.i, d.j, d.k);
      const dot = s('circle', { class: 'ccr-fig-dot', cx: x.toFixed(2), cy: y.toFixed(2), r: (0.28 * u).toFixed(2), 'data-region': d.region, 'data-face': d.face, 'data-a': d.a, 'data-b': d.b });
      if (filled.has(d.region)) { dot.dataset.filled = ''; dot.dataset.hue = v.peeled ? SHELL : HUE[d.region]; }
      ctx.part(dot, { name: 'dot', index: di++, kind: 'figure', data: { region: d.region } });
      g.append(dot);
    }
    return g;
  }

  const side = v.peeled ? Math.max(1, n - 1) : n;
  if (variant === 'cubes' || variant === 'corner') svg.append(cube([centres[0], cy], side));
  if (variant === 'hexagon') svg.append(hexagon([centres[0], cy]));
  if (variant === 'corner') svg.append(hexagon([centres[1], cy]));
  caps.slice(0, pics).forEach((t, k) => {
    // under its picture, never below the slot (V9)
    const y = Math.min(cy + n * u + 26, picH - 8);
    const cap = s('text', { class: 'ccr-fig-cap', x: centres[k].toFixed(2), y: y.toFixed(2), 'text-anchor': 'middle' }, ctx.text(t));
    ctx.part(cap, { name: 'caption', index: k, kind: 'text' });
    svg.append(cap);
  });
  const hex = 3 * n * (n - 1) + 1;
  svg.setAttribute('aria-label', variant === 'hexagon' ? `A hexagon of ${hex} dots`
    : `A ${side} by ${side} by ${side} cube seen from its corner${variant === 'corner' ? `, and a hexagon of ${hex} dots in the same colours` : ''}`);
  if (!whole) { ctx.el.append(svg); return {}; }

  // ---- the whole board: pictures, the sum line, the strip of cubes ----
  svg.setAttribute('viewBox', `0 0 ${W} ${picH}`);
  svg.setAttribute('height', String(picH));
  svg.style.height = `${picH}px`;
  const host = ctx.h('div', { class: 'ccr-fig-board' });
  host.append(svg);
  // the shell's sum (1 + 9 + 27 = 37): each number in its part's hue; the close (64 = 27 + 37): the cubes in the
  // cube's own hue, the hexagonal number in the shell's (so 27 reads as the cube left, never as the faces)
  const closing = Number((v.sum || []).find((t) => /^\d+$/.test(String(t).trim()))) === n ** 3;
  const hueOf = (t) => {
    const x = Number(t);
    if (closing) return x === hex ? SHELL : null;
    if (x === 1) return HUE.corner;
    if (x === 3 * (n - 1)) return HUE.edge;
    if (x === 3 * (n - 1) * (n - 1)) return HUE.face;
    if (x === hex) return SHELL;
    return null; // a cube (64, 27): the cube's own hue
  };
  const sum = v.sum || [];
  if (sum.length) {
    const line = ctx.h('div', { class: 'ccr-fig-sum', role: 'math', 'aria-label': sum.join(' ') });
    line.style.top = `${picH + 6}px`;
    line.style.height = `${SUM_H - 12}px`;
    for (const raw of sum) {
      const t = ctx.text(String(raw).trim());
      if (/^[=+−×]$/.test(t)) { line.append(ctx.h('span', {}, t)); continue; }
      const c = ctx.h('span', { class: 'ccr-fig-chip', 'data-hue': hueOf(t) }, t);
      ctx.part(c, { name: 'sum-term', kind: 'surface', look: 'group', data: { value: t } });
      line.append(c);
    }
    ctx.part(line, { name: 'sum', index: 0, kind: 'text' });
    host.append(line);
  }
  const strip = ctx.h('div', { class: 'ccr-fig-strip' });
  strip.style.top = `${picH + SUM_H}px`;
  strip.style.height = `${STRIP_H}px`;
  host.append(strip);
  ctx.el.append(host);
  const terms = Array.from({ length: n }, (_, i) => (i + 1) ** 3);
  drawStrip({ ...ctx, el: strip, box: { w: W, h: STRIP_H }, variant: 'strip',
    values: { terms, shown: n - 1, blanks: 1, arcs: -1, op: '+' } });
  return { moves: boardMoves(ctx, v, n, hex) };
}

// ---- the board's own moves (ported from the status quo's cube-to-hexagon acts; ruling M1) ----
// Each sets the step's end values (drawn at once: the rest state) and animates the way there. Reduced motion: the
// end values only. Phases and timings follow the old acts (canvas.js CH_ACTS: lightShell, sumShell, toHexagon,
// peelShell, closeShell); every timing is a motion token.
const SHELL_ORDER = ['corner', 'edge', 'face'];

function boardMoves(ctx, v, n, hex) {
  const m = n - 1;
  const count = { corner: '1', edge: String(3 * m), face: String(3 * m * m) };
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const fig = () => ctx.el.querySelector('svg.ccr-fig');
  const line = () => ctx.el.querySelector('.ccr-fig-sum');
  const facelets = () => q('.ccr-fig-f');
  const centre = (poly) => {
    const p = poly.getAttribute('points').split(' ').map((x) => x.split(',').map(Number));
    return [p.reduce((s, x) => s + x[0], 0) / p.length, p.reduce((s, x) => s + x[1], 0) / p.length];
  };
  // the board scale (fit and the frame), so a copy laid in the host sits where the original was
  const scale = (host) => { const r = host.getBoundingClientRect(); return host.offsetWidth ? r.width / host.offsetWidth : 1; };
  // a copy of drawn nodes for motion only: no part, no hit, gone at rest (moves.clear removes any left)
  const inert = (copy) => { for (const e of [copy, ...copy.querySelectorAll('*')]) { e.removeAttribute('data-part'); e.removeAttribute('data-comp'); e.removeAttribute('data-ccr-hit'); } copy.dataset.ccrMotion = ''; copy.setAttribute('aria-hidden', 'true'); copy.style.pointerEvents = 'none'; return copy; };
  const lay = (copy, over) => { // a copy laid exactly over an element of the host
    const host = ctx.el.querySelector('.ccr-fig-board'), sc = scale(host), hb = host.getBoundingClientRect(), r = over.getBoundingClientRect();
    Object.assign(copy.style, { position: 'absolute', left: `${(r.left - hb.left) / sc}px`, top: `${(r.top - hb.top) / sc}px`, width: `${r.width / sc}px`, height: `${r.height / sc}px`, margin: '0' });
    host.append(copy);
    return copy;
  };

  /** light: one part of the shell lights and is counted on the sum line (the rest steps back meanwhile). */
  async function light({ part = 'corner' } = {}) {
    const K = kit(ctx);
    const lit = SHELL_ORDER.slice(0, SHELL_ORDER.indexOf(part) + 1);
    const sum = lit.flatMap((r, i) => (i ? ['+', count[r]] : [count[r]]));
    const was = facelets().map((f) => getComputedStyle(f).fill);
    const had = line() ? line().children.length : 0;
    ctx.set({ lit, sum });
    if (K.reduced) return;
    const fs = facelets(), mine = fs.filter((f) => f.dataset.region === part);
    const rest = fs.filter((f) => !mine.includes(f));
    const toks = [...line().children].slice(had);
    K.sound('sound:tick');
    const total = K.D('enter') + toks.length * K.D('typeGap') + K.D('enter') + K.D('swell') + K.D('beat');
    await Promise.all([
      K.dim(rest, total),
      Promise.all(mine.map((f) => K.recolour(f, was[fs.indexOf(f)]))),
      (async () => {
        await K.typeIn(toks, { delay: K.D('enter') });
        await K.bounce(toks[toks.length - 1]);
      })(),
    ]);
  }

  /** sum: the counts are added: = and the shell's number are written, and it lands stressed. */
  async function sumUp() {
    const K = kit(ctx);
    const had = line() ? line().children.length : 0;
    ctx.set({ sum: [count.corner, '+', count.edge, '+', count.face, '=', String(hex)] });
    if (K.reduced) return;
    const toks = [...line().children].slice(had);
    await K.typeIn(toks);
    K.sound('sound:pop');
    await K.bounce(toks[toks.length - 1], true);
    await K.wait(K.D('beat'));
  }

  /** travel: each cube of the shell sends its colour to its own dot: the corner to the centre, the edges to the spokes,
   * the faces to the diamonds, one part after another while the rest of the shell steps back. */
  async function travel() {
    const K = kit(ctx);
    ctx.set({ filled: [...SHELL_ORDER], outline: true });
    if (K.reduced) return;
    const svg = fig(), fs = facelets(), dots = q('.ccr-fig-dot');
    const at = (face, a, b) => fs.find((f) => f.dataset.face === face && +f.dataset.a === a && +f.dataset.b === b);
    // the empty places wait under the dots until each lands
    const ghosts = dots.map((d) => { const g = inert(d.cloneNode()); delete g.dataset.filled; delete g.dataset.hue; g.dataset.state = 'default'; d.before(g); return g; });
    // every dot and the outline wait unseen until their turn (each dot's hold ends as it leaves its cube)
    const hide = (el) => K.anim(el, [{ opacity: 0 }, { opacity: 0 }], { duration: 1e5, fill: 'none' });
    const outline = svg.querySelector('.ccr-fig-outline');
    const hold = outline && hide(outline);
    const holds = new Map(dots.map((d) => [d, hide(d)]));
    for (const region of SHELL_ORDER) {
      const mine = dots.filter((d) => d.dataset.region === region);
      const from = mine.map((d) => {
        const src = region === 'corner' ? ['top', 'left', 'right'].map((f) => centre(at(f, 1, 1))).reduce((s, c) => [s[0] + c[0] / 3, s[1] + c[1] / 3], [0, 0])
          : centre(at(d.dataset.face, +d.dataset.a, +d.dataset.b));
        return [src[0] - +d.getAttribute('cx'), src[1] - +d.getAttribute('cy')];
      });
      const shown = fs.filter((f) => f.dataset.region === region);
      const gap = K.D('stagger') / 2, flight = K.D('draw') + mine.length * gap;
      for (const d of mine) { const h = holds.get(d); if (h) h.cancel(); }
      K.sound('sound:whoosh');
      await Promise.all([
        K.dim(fs.filter((f) => !shown.includes(f)), flight + K.D('beat')),
        ...mine.map((d, i) => K.arrive(d, from[i][0], from[i][1], { delay: i * gap }).then(() => ghosts[dots.indexOf(d)].remove())),
      ]);
      K.sound('sound:drop');
      await K.wait(K.D('beat'));
    }
    ghosts.forEach((g) => g.remove());
    if (hold) hold.cancel();
    if (outline) await K.done(K.anim(outline, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') }));
  }

  /** peel: the shell is taken away: the cube fades out and the cube before it is left in its place. */
  async function peel({ captions } = {}) {
    const K = kit(ctx);
    const copy = fig() && fig().cloneNode(true);
    ctx.set({ peeled: true, lit: [], ...(captions ? { captions } : {}) });
    if (K.reduced || !copy) return;
    inert(copy);
    fig().after(copy);
    const fresh = fig();
    K.sound('sound:lift');
    await Promise.all([K.fadeOver(copy), K.done(K.anim(fresh, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), delay: K.D('enter') / 2, easing: K.E('out') }))]);
    await K.wait(K.D('beat'));
  }

  /** close: the sum line goes; n^3 = (n - 1)^3 + the hexagonal number is written; n^3 travels to the strip's last box. */
  async function close() {
    const K = kit(ctx);
    const old = line() && line().cloneNode(true);
    ctx.set({ sum: [String(n ** 3), '=', String(m ** 3), '+', String(hex)] });
    if (K.reduced) return;
    const now = line(), toks = [...now.children];
    if (old) {
      inert(old);
      now.after(old);
      toks.forEach((t) => K.anim(t, [{ opacity: 0 }, { opacity: 0 }], { duration: K.D('enter') }));
      await K.leave([...old.children]);
      old.remove();
    }
    await K.typeIn(toks);
    // the cube's number travels down into the strip's last box
    const big = toks[0], blank = q('[data-part="blank"]').pop();
    if (big && blank) {
      const cs = getComputedStyle(big);
      const fly = lay(inert(big.cloneNode(true)), big);
      Object.assign(fly.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight, color: cs.color, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: '2' });
      const host = ctx.el.querySelector('.ccr-fig-board'), sc = scale(host);
      const a = big.getBoundingClientRect(), b = blank.getBoundingClientRect();
      const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / sc, dy = (b.top + b.height / 2 - (a.top + a.height / 2)) / sc;
      K.sound('sound:whoosh');
      await K.go(fly, dx, dy, { lift: K.X('arcLift') / 2 });
      K.sound('sound:drop');
      // it rests in the box while the box takes it (the step's enter), then goes
      K.done(K.anim(fly, [{ opacity: 1 }, { opacity: 0 }], { duration: K.D('enter'), delay: K.D('fast'), fill: 'forwards' })).then(() => fly.remove());
    }
  }

  return { light, sum: sumUp, travel, peel, close };
}

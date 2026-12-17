// Materials pack (D18, V2): a food or paper picture drawn as the face of every part of a whole.
// A model draws the material once for the whole and clips it to each part, so the picture
// runs on across the cuts. Colour comes only from hue ladders: the material hues (cocoa, apple)
// in ./hues.json, read here and set as --h-* locals under [data-hue="<hue>"], or base tokens.
//
//   material(name)            -> { hue, draw(s, shape) } or null (no picture: the model draws plain)
//   ensureMaterialCss(doc)    -> injects the material hue locals and pattern css once per document
//   shape: { kind: 'circle', cx, cy, r } | { kind: 'rect', x, y, w, h }
//   s(tag, attrs, ...kids)    -> the SVG helper from the draw ctx

import { HUE_STOPS } from '../../runtime/style.js';

let HUES = {};
try {
  HUES = await fetch(new URL('./hues.json', import.meta.url)).then((r) => r.json()).then((j) => j.hues || {});
} catch { HUES = {}; }

function hueCss() {
  let css = '';
  for (const [hue, lad] of Object.entries(HUES)) {
    const locals = (theme) => Object.entries(lad[theme] || {})
      .filter(([k]) => HUE_STOPS[k]).map(([k, v]) => `--h-${HUE_STOPS[k]}:${v};`).join('') + `--h-tint:${(lad[theme] || {}).fill};`;
    css += `.ccr-board [data-hue="${hue}"]{${locals('light')}}\n`;
    css += `.ccr-board[data-theme="dark"] [data-hue="${hue}"]{${locals('dark')}}\n`;
  }
  return css;
}

// Pattern paint: steps of the material's hue only.
const PATTERN_CSS = `
.ccr-mat{pointer-events:none}
.ccr-mat-face{fill:var(--h-fill)}
.ccr-mat-rim{fill:var(--h-fill2)}
.ccr-mat-spot{fill:var(--h-base);opacity:.32}
.ccr-mat-spot[data-deep]{opacity:.5}
.ccr-board[data-theme="dark"] .ccr-mat-face{fill:var(--h-part)}
.ccr-board[data-theme="dark"] .ccr-mat-rim{fill:var(--h-fill2)}
.ccr-board[data-theme="dark"] .ccr-mat-spot{fill:var(--h-base);opacity:.4}
.ccr-mat-paper{fill:var(--ccr-surface)}
.ccr-mat-fibre{fill:none;stroke:var(--ccr-line2);stroke-width:1;opacity:.7}
`;

const done = new WeakSet();
export function ensureMaterialCss(doc = globalThis.document) {
  if (!doc || done.has(doc)) return;
  done.add(doc);
  const el = doc.createElement('style');
  el.dataset.ccrPack = 'materials';
  el.textContent = hueCss() + PATTERN_CSS;
  doc.head.appendChild(el);
}

// A fixed scatter (no randomness: every draw is the same picture).
function scatter(n, seed = 7) {
  const out = [];
  let a = seed;
  const rnd = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  for (let i = 0; i < n; i++) out.push([rnd(), rnd(), rnd(), rnd()]);
  return out;
}

// Roti (chapati): a round flatbread, cream face, a toasted rim, tawa spots.
function roti(s, shape) {
  const g = s('g', { class: 'ccr-mat', 'data-hue': 'cocoa', 'aria-hidden': 'true' });
  if (shape.kind === 'circle') {
    const { cx, cy, r } = shape;
    g.append(s('circle', { class: 'ccr-mat-rim', cx, cy, r }));
    g.append(s('circle', { class: 'ccr-mat-face', cx, cy, r: r * 0.9 }));
    for (const [u, v, w, k] of scatter(22)) {
      const ang = u * Math.PI * 2, rad = Math.sqrt(v) * r * 0.8;
      const rx = r * (0.035 + w * 0.05), ry = rx * (0.55 + k * 0.3);
      g.append(s('ellipse', { class: 'ccr-mat-spot', 'data-deep': k > 0.7 ? '' : null, cx: cx + Math.cos(ang) * rad, cy: cy + Math.sin(ang) * rad, rx, ry, transform: `rotate(${Math.round(w * 180)} ${cx + Math.cos(ang) * rad} ${cy + Math.sin(ang) * rad})` }));
    }
  } else {
    const { x, y, w, h } = shape;
    const m = Math.min(w, h) * 0.08;
    g.append(s('rect', { class: 'ccr-mat-rim', x, y, width: w, height: h }));
    g.append(s('rect', { class: 'ccr-mat-face', x: x + m, y: y + m, width: w - 2 * m, height: h - 2 * m }));
    const n = Math.max(6, Math.round((w * h) / 900));
    for (const [u, v, ww, k] of scatter(Math.min(n, 40))) {
      const rx = Math.min(w, h) * (0.03 + ww * 0.05), ry = rx * (0.55 + k * 0.3);
      g.append(s('ellipse', { class: 'ccr-mat-spot', 'data-deep': k > 0.7 ? '' : null, cx: x + m + u * (w - 2 * m), cy: y + m + v * (h - 2 * m), rx, ry }));
    }
  }
  return g;
}

// Paper: a plain sheet with a few soft fibres.
function paper(s, shape) {
  const g = s('g', { class: 'ccr-mat', 'aria-hidden': 'true' });
  const b = shape.kind === 'circle' ? { x: shape.cx - shape.r, y: shape.cy - shape.r, w: shape.r * 2, h: shape.r * 2 } : shape;
  g.append(shape.kind === 'circle' ? s('circle', { class: 'ccr-mat-paper', cx: shape.cx, cy: shape.cy, r: shape.r }) : s('rect', { class: 'ccr-mat-paper', x: b.x, y: b.y, width: b.w, height: b.h }));
  for (const [u, v, w] of scatter(6, 3)) {
    const x = b.x + u * b.w, y = b.y + v * b.h, l = 10 + w * 20;
    g.append(s('path', { class: 'ccr-mat-fibre', d: `M${x} ${y}q${l / 2} ${-3 - w * 3} ${l} 0` }));
  }
  return g;
}

const MATERIALS = { roti: { hue: 'cocoa', draw: roti }, chapati: { hue: 'cocoa', draw: roti }, paper: { hue: null, draw: paper } };

/** material(name) -> { hue, draw } or null. A name with no drawing here draws plain. */
export function material(name) {
  return MATERIALS[name] || null;
}

export const materialNames = Object.keys(MATERIALS);

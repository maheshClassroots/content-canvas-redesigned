// fraction - equal parts of a whole (component reference 2.1). Drawn in a 440 x 280 model space,
// scaled whole into the slot. Parts: whole (the outline that carries a verdict), piece (one equal
// part, numbered whole by whole from the left), score (cut lines), label (stacked maths text),
// grid adds rule (tenth lines), share (legend swatch) and readout.
//
// Paint: every part is a figure part (look "part") painted by the state matrix through --p-*.
// The matrix has one rest look for a model part; the css below only says how a part rests by its
// value (shaded or not, cut or not, a material face) - never a state.
// Verbs: shade (a tap toggles a piece; judged once the count reaches the asked count), pick.
// Moves: split (an uncut whole is cut, and its parts may stand apart), merge (the parts close up).

import { material, ensureMaterialCss } from '../../packs/materials/index.js';

const W = 440, H = 280;

export const css = `
.ccr-frac{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-frac .ccr-fw,.ccr-frac .ccr-fs,.ccr-frac .ccr-fr{fill:none;pointer-events:none}
.ccr-frac .ccr-fbw{fill:none;pointer-events:none;stroke:var(--h-base);stroke-width:2.5}
.ccr-frac[data-v="circle"] .ccr-fw{--p-radius:50%}
/* a ruled grid draws each cell line once (two cells' own edges on one line read heavier); a cell in a state keeps its edge */
.ccr-board .ccr-frac[data-lines] .ccr-fp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-width:0}
.ccr-frac .ccr-fgl{fill:none;stroke:var(--h-base);stroke-width:1.5;pointer-events:none}
.ccr-frac .ccr-fgl[data-on]{stroke:var(--ccr-surface)}
.ccr-frac[data-tap] .ccr-fp{cursor:pointer}
.ccr-frac[data-tap] .ccr-fp:not([data-ccr-judged]):not([data-state="disabled"]){pointer-events:visible}
.ccr-frac .ccr-ft{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-frac .ccr-ft[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-frac .ccr-fbar{stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.ccr-board .ccr-frac .ccr-fp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
.ccr-board .ccr-frac .ccr-fp[data-shaded="0"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface)}
.ccr-board .ccr-frac[data-mat] .ccr-fp[data-shaded="0"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:none;--p-edge:var(--ccr-body)}
.ccr-board .ccr-frac[data-v="grid"] .ccr-fp[data-shaded="1"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-surface)}
/* uncut or unruled: parts take their own face as a hairline edge, so no seam shows between them */
.ccr-board .ccr-frac:is([data-cut="0"],[data-ruled="0"]) .ccr-fp[data-shaded][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--p-fill);--p-width:.8}
.ccr-board .ccr-frac .ccr-fw[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:2.5}
.ccr-board .ccr-frac[data-v="grid"] .ccr-fw[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-body);--p-width:3}
.ccr-board .ccr-frac[data-quiet] .ccr-fw[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-width:0}
.ccr-board .ccr-frac .ccr-fs[data-state="default"]:not([data-flag]),.ccr-board .ccr-frac .ccr-fr[data-state="default"]:not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
.ccr-frac:is([data-cut="0"],[data-parted="1"]) .ccr-fs,.ccr-frac[data-parted="1"] .ccr-under{opacity:0}
.ccr-frac[data-cut="0"] .ccr-fpg > .ccr-mat{visibility:hidden}
.ccr-board .ccr-frac .ccr-fsw[data-state="default"]:not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
`;

// ---------- helpers ----------

const FRAC = /^([−-])?(\d+)\/(\d+)$/;

/** Stacked maths text (V12): top over bottom with a true bar; other text is written flat. */
function mathsText(ctx, x, top, str, fs, big = false) {
  const g = ctx.s('g', { class: 'ccr-ft', 'data-big': big || null });
  const m = FRAC.exec(String(str).trim());
  const lh = fs * 1.08;
  if (m) {
    const w = Math.max(m[2].length, m[3].length) * fs * 0.6 + 6;
    const sign = m[1] ? fs * 0.7 : 0;
    const cx = x + sign / 2;
    g.append(ctx.s('text', { x: cx, y: top + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, m[2]));
    g.append(ctx.s('line', { class: 'ccr-fbar', x1: cx - w / 2, x2: cx + w / 2, y1: top + lh + 2, y2: top + lh + 2 }));
    g.append(ctx.s('text', { x: cx, y: top + lh + 4 + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, m[3]));
    if (m[1]) g.append(ctx.s('text', { x: cx - w / 2 - sign * 0.55, y: top + lh + 2 + fs * 0.32, 'text-anchor': 'middle', 'font-size': fs }, '−'));
    return { g, h: 2 * lh + 6 };
  }
  g.append(ctx.s('text', { x, y: top + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(str)));
  return { g, h: lh };
}

const sector = (cx, cy, r, a0, a1) => {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const p = (a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M${cx} ${cy}L${p(a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}Z`;
};
const rectPath = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;

function gridShape(n) {
  if (n === 100) return [10, 10];
  let rows = 1;
  for (let r = 1; r * r <= n; r++) if (n % r === 0) rows = r;
  return [rows, n / rows];
}

/** layout(variant, values) -> { pieces: [{ d, cx, cy, off: [dx, dy], q }], wholes: [{ d, shape }], scores: [d], rules: [d], under } */
function layout(variant, v, fs) {
  const n = v.denominator, nw = v.wholes || 1;
  const out = { pieces: [], wholes: [], scores: [], rules: [], under: 0 };
  if (variant === 'bar') {
    const len = Math.min(v.unit || 400, 400);
    const row = v.lay === 'row' && nw > 1;
    const gap = n > 1 ? Math.min(12, 40 / (n - 1)) : 0;
    const ww = row ? (len - 12 * (nw - 1)) / nw : len;
    const hh = row ? 80 : nw === 1 ? Math.max(40, len / 5) : ({ 2: 80, 3: 58, 4: 41 }[nw] || 41); // one whole keeps a 5:1 strip
    // before: up to 2 bars as they were, kept over one whole by group { keep } (an end value, not a menu entry; CC fraction.bar before)
    const kept = nw === 1 && Array.isArray(v.before) ? v.before.slice(-2) : [];
    const pitch = hh + 20;
    const total = (row ? hh : nw * hh + (nw - 1) * 8) + kept.length * pitch;
    const y0 = 135 - total / 2; // one whole: 400 x 80 at (20, 95); the label below
    out.before = kept.map((b, j) => ({ x: 220 - len / 2, y: y0 + j * pitch, w: len, h: hh, n: b.denominator || 1, on: new Set(Array.isArray(b.shaded) ? b.shaded : [...Array(b.numerator || 0).keys()]) }));
    out.pitch = pitch;
    for (let q = 0; q < nw; q++) {
      const x = 220 - (row ? len : ww) / 2 + (row ? q * (ww + 12) : 0);
      const y = (row ? y0 : y0 + q * (hh + 8)) + kept.length * pitch;
      const pw = ww / n;
      out.wholes.push({ d: rectPath(x, y, ww, hh), shape: { kind: 'rect', x, y, w: ww, h: hh } });
      for (let i = 0; i < n; i++) {
        out.pieces.push({ d: rectPath(x + i * pw, y, pw, hh), cx: x + (i + 0.5) * pw, cy: y + hh / 2, off: [(i - (n - 1) / 2) * gap, 0], q, w: pw });
        if (i) out.scores.push(`M${x + i * pw} ${y}v${hh}`);
      }
    }
    out.under = y0 + total + (v.parted ? 0 : 0);
    out.box = { x: 220 - len / 2, y: y0, w: len, h: total };
  } else if (variant === 'circle') {
    // up to 4 wholes in one row; past 4 they stand in rows of 4, every circle the same size (CC: 52 quarters, 13 wholes)
    const per = Math.min(nw, 4), rows = Math.ceil(nw / per);
    const r = nw > 1 ? Math.min(92, (W - 20 - 12 * (per - 1)) / (2 * per)) : 96;
    const pitchY = 2 * r + 12 + (v.parted ? 16 : 0);
    const cy0 = (nw > 1 ? 108 : 116) - ((rows - 1) * pitchY) / 2;
    for (let q = 0; q < nw; q++) {
      const row = Math.floor(q / per), inRow = row < rows - 1 ? per : nw - row * per, col = q - row * per;
      const cx = 220 + (col - (inRow - 1) / 2) * (2 * r + 12), cy = cy0 + row * pitchY;
      out.wholes.push({ d: sector(cx, cy, r + (v.parted ? 8 : 0), 0, Math.PI * 2), shape: { kind: 'circle', cx, cy, r } });
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n, am = (a0 + a1) / 2;
        const k = n > 1 ? 8 : 0;
        out.pieces.push({ d: sector(cx, cy, r, a0, a1), cx: cx + Math.cos(am) * r * (n > 1 ? 0.6 : 0), cy: cy + Math.sin(am) * r * (n > 1 ? 0.6 : 0), off: [Math.cos(am) * k, Math.sin(am) * k], q, w: (2 * Math.PI * r) / n * 0.6 });
        if (n > 1) out.scores.push(`M${cx} ${cy}L${(cx + r * Math.cos(a0)).toFixed(2)} ${(cy + r * Math.sin(a0)).toFixed(2)}`);
      }
    }
    const cyN = cy0 + (rows - 1) * pitchY;
    out.under = cyN + r + (v.parted ? 8 : 0);
    const cw = per * 2 * r + (per - 1) * 12;
    out.box = { x: 220 - cw / 2, y: cy0 - r, w: cw, h: cyN - cy0 + 2 * r };
  } else if (variant === 'set') {
    const per = n <= 6 ? n : Math.ceil(n / 2), rows = Math.ceil(n / per);
    const rr = 26, pitch = 70;
    const y0 = 120 - ((rows - 1) * pitch) / 2;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per), inRow = row === rows - 1 ? n - per * (rows - 1) : per;
      const cx = 220 + ((i % per) - (inRow - 1) / 2) * pitch, cy = y0 + row * pitch;
      out.pieces.push({ d: sector(cx, cy, rr, 0, Math.PI * 2), cx, cy, off: [0, 0], q: 0, w: rr * 2 });
    }
    const bw = per * pitch, bh = rows * pitch;
    out.wholes.push({ d: `M${220 - bw / 2} ${y0 - pitch / 2}h${bw}v${bh}h${-bw}Z` });
    out.under = y0 + (rows - 0.5) * pitch;
    out.box = { x: 220 - bw / 2, y: y0 - pitch / 2, w: bw, h: bh };
  } else if (variant === 'grid') {
    const [rows, cols] = gridShape(n);
    const side = n === 100 ? 24 : Math.min(400 / cols, 240 / rows, 64);
    const gw = cols * side, gh = rows * side;
    const x0 = v.readout || (v.shares || []).some((s) => s && s.label) ? 30 : 220 - gw / 2, y0 = (H - gh) / 2;
    for (let k = 0; k < n; k++) {
      const c = Math.floor(k / rows), r = k % rows; // counted by column, from the top
      out.pieces.push({ d: rectPath(x0 + c * side, y0 + r * side, side, side), cx: x0 + (c + 0.5) * side, cy: y0 + (r + 0.5) * side, off: [0, 0], q: 0, w: side });
    }
    for (let c = 1; c < cols; c++) out.rules.push(`M${x0 + c * side} ${y0}v${gh}`);
    out.wholes.push({ d: rectPath(x0, y0, gw, gh) });
    out.grid = { x0, y0, gw, gh };
    out.under = y0 + gh;
  } else {
    (v.paths || []).forEach((d) => out.pieces.push({ d, cx: 0, cy: 0, off: [0, 0], q: 0, w: 60 }));
    out.wholes.push({ d: (v.paths || []).join(' ') });
    out.under = H - 2 * fs * 1.08 - 30;
  }
  return out;
}

function shadedSet(v, total) {
  const list = Array.isArray(v.shaded) ? v.shaded : Array.from({ length: Math.min(v.numerator || 0, total) }, (_, i) => i);
  return new Set(list.filter((i) => Number.isInteger(i) && i >= 0 && i < total));
}

function wanted(expect) {
  const a = expect && expect.answer;
  if (typeof a === 'number') return a;
  if (a && typeof a === 'object') {
    if (Array.isArray(a.shaded)) return a.shaded.length;
    if (typeof a.count === 'number') return a.count;
  }
  return null;
}

// ---------- draw ----------

export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant;
  let sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const MT = ctx.modelText ? ctx.modelText() : 13; // model words land at the label step after the scale
  // the label under a bar names the whole: the numeral step (ruling 17 Dec: ~24 px at 988), not the label step
  const NT = variant === 'bar' && ctx.numeralText ? ctx.numeralText() : MT;
  let fs = Math.max(16, Math.ceil(MT / sc));
  let fsL = Math.max(16, Math.ceil(NT / sc));
  const L = layout(variant, v, fs);
  // a focus model fills its slot: the view is the drawing (and room for a stacked label under it, which may
  // arrive later, so the size never changes), widened to the slot's shape - not the model space's empty margins
  let view = null;
  if (L.box) {
    const padX = 14 + (v.parted ? 22 : 0), padY = 14 + (v.parted ? 8 : 0);
    for (let i = 0; i < 3; i++) {
      const lab = 14 + 2 * fsL * 1.08 + 6;
      const left = L.box.x - padX, right = L.box.x + L.box.w + padX;
      const top = L.box.y - padY, bottom = Math.max(L.box.y + L.box.h + padY, L.under + lab + 6);
      let vw = right - left, vh = bottom - top;
      const ar = ctx.box.w / ctx.box.h;
      if (vw / vh < ar) vw = vh * ar; else vh = vw / ar;
      // the drawing keeps the centre of the slot when there is height to spare; the label room hangs under it
      const y0 = Math.min(top, Math.max(bottom - vh, L.box.y + L.box.h / 2 - vh / 2));
      view = [(left + right) / 2 - vw / 2, y0, vw, vh];
      sc = ctx.box.w / vw;
      fs = Math.max(12 / sc, MT / sc);
      fsL = Math.max(12 / sc, NT / sc);
    }
  }
  const total = L.pieces.length;
  const mat = variant === 'bar' || variant === 'circle' ? material(v.material) : null;
  if (mat) ensureMaterialCss(ctx.el.ownerDocument);
  const tap = v.shadeable ? 'shade' : v.pickParts ? 'pick' : null;
  const cut = v.cut !== false;
  const parted = !!v.parted && cut;
  const svg = ctx.svg(W, H);
  if (view) svg.setAttribute('viewBox', view.map((n) => +n.toFixed(2)).join(' '));
  svg.setAttribute('class', 'ccr-frac');
  Object.assign(svg.dataset, { v: variant, cut: cut ? '1' : '0', parted: parted ? '1' : '0' });
  if (mat) svg.dataset.mat = v.material;
  if (tap) svg.dataset.tap = tap;
  if (variant === 'grid' && v.denominator === 100) svg.dataset.ruled = v.ruled === 'hundredths' ? '1' : '0';
  if (variant === 'set' || variant === 'shape' || (variant === 'circle' && parted)) svg.dataset.quiet = '';
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const shaded = shadedSet(v, total);
  svg.setAttribute('aria-label', `${variant === 'grid' ? 'a grid' : `a ${variant}`} in ${v.denominator} equal parts, ${shaded.size} shaded`);

  // shares: runs of grid cells in their own hues, after the plainly shaded ones
  const shareOf = new Map();
  if (variant === 'grid' && Array.isArray(v.shares)) {
    let at = shaded.size ? Math.max(...shaded) + 1 : 0;
    v.shares.forEach((sh, k) => { for (let i = 0; i < ((sh && sh.n) || 0) && at < total; i++, at++) shareOf.set(at, k); });
  }

  const pieceEls = [];
  const groups = [];
  const clipBase = `ccr-frac-${Math.random().toString(36).slice(2, 8)}`;
  const defs = ctx.s('defs');
  if (mat) svg.append(defs);
  if (mat) L.wholes.forEach((w) => { const u = mat.draw(ctx.s, w.shape); u.classList.add('ccr-under'); svg.append(u); });
  // the kept bars paint as the bar does: their parts are figure parts named before (index: bar * 100 + part)
  (L.before || []).forEach((b, j) => {
    const g = ctx.s('g', { class: 'ccr-fbefore' }), pw = b.w / b.n;
    for (let i = 0; i < b.n; i++) {
      const el = ctx.s('path', { class: 'ccr-fp', d: rectPath(b.x + i * pw, b.y, pw, b.h), 'data-shaded': b.on.has(i) ? '1' : '0' });
      ctx.part(el, { name: 'before', index: j * 100 + i, kind: 'figure' });
      g.append(el);
    }
    const edge = ctx.s('path', { class: 'ccr-fbw', d: rectPath(b.x, b.y, b.w, b.h) });
    g.append(edge);
    svg.append(g);
  });
  L.pieces.forEach((p, i) => {
    const g = ctx.s('g', { class: 'ccr-fpg' });
    if (parted) g.style.transform = `translate(${p.off[0]}px, ${p.off[1]}px)`;
    if (mat) {
      const id = `${clipBase}-${i}`;
      defs.append(ctx.s('clipPath', { id }, ctx.s('path', { d: p.d })));
      const pic = mat.draw(ctx.s, L.wholes[p.q].shape);
      pic.setAttribute('clip-path', `url(#${id})`);
      g.append(pic);
    }
    const on = shaded.has(i) || shareOf.has(i);
    const el = ctx.s('path', { class: 'ccr-fp', d: p.d, 'data-shaded': on ? '1' : '0' });
    if (shareOf.has(i)) { const sh = v.shares[shareOf.get(i)]; if (sh.hue) el.dataset.hue = sh.hue; }
    if (tap) el.addEventListener('click', () => ctx.act(tap, { index: i }));
    ctx.part(el, { name: 'piece', index: i, kind: 'figure', hit: !!tap, data: { index: i, whole: p.q, shaded: on, ...(shareOf.has(i) ? { share: shareOf.get(i) } : {}) } });
    g.append(el);
    if (v.labels && variant !== 'grid' && p.w * sc >= 30) {
      const t = mathsText(ctx, p.cx, p.cy - fs * 1.1, `1/${v.denominator}`, fs);
      t.g.style.pointerEvents = 'none';
      g.append(t.g);
    }
    svg.append(g);
    groups.push(g);
    pieceEls.push(el);
  });

  L.scores.forEach((d, i) => {
    const el = ctx.s('path', { class: 'ccr-fs', d, pathLength: 1 });
    ctx.part(el, { name: 'score', index: i, kind: 'figure' });
    svg.append(el);
  });
  // grid lines, once each: white between two shaded cells, the hue's base where either is not
  const lines = variant === 'grid' && L.grid && !(v.denominator === 100 && v.ruled !== 'hundredths') ? [ctx.s('path', { class: 'ccr-fgl' }), ctx.s('path', { class: 'ccr-fgl', 'data-on': '' })] : null;
  const drawLines = () => {
    if (!lines) return;
    const [rows, cols] = gridShape(total), side = L.grid.gw / cols, { x0, y0 } = L.grid;
    const on = (c, r) => pieceEls[c * rows + r].dataset.shaded === '1';
    const d = ['', ''];
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      if (r > 0) d[on(c, r) && on(c, r - 1) ? 1 : 0] += `M${x0 + c * side} ${y0 + r * side}h${side}`;
      if (c > 0) d[on(c, r) && on(c - 1, r) ? 1 : 0] += `M${x0 + c * side} ${y0 + r * side}v${side}`;
    }
    lines.forEach((el, i) => el.setAttribute('d', d[i] || 'M0 0'));
  };
  if (lines) { svg.dataset.lines = ''; svg.append(...lines); drawLines(); }
  if (variant === 'grid' && v.denominator === 100 && v.ruled === 'tenths') {
    L.rules.forEach((d, i) => {
      const el = ctx.s('path', { class: 'ccr-fr', d });
      ctx.part(el, { name: 'rule', index: i, kind: 'figure' });
      svg.append(el);
    });
  }
  L.wholes.forEach((w, q) => {
    const el = ctx.s('path', { class: 'ccr-fw', d: w.d });
    ctx.part(el, { name: 'whole', index: q, kind: 'figure', data: { index: q } });
    svg.append(el);
  });

  // words: the label under the whole; the grid's readout and legend beside it
  if (v.label && variant !== 'grid') {
    const t = mathsText(ctx, 220, L.under + 14, v.label, fsL);
    ctx.part(t.g, { name: 'label', index: 0, kind: 'text' });
    svg.append(t.g);
  }
  if (variant === 'grid' && L.grid) {
    const gx = L.grid.x0 + L.grid.gw;
    const cx = gx + (W - gx) / 2;
    let y = L.grid.y0 + 6;
    if (v.readout) {
      const big = Math.max(fs, 26);
      const t = mathsText(ctx, cx, y, v.readout, big, true);
      ctx.part(t.g, { name: 'readout', index: 0, kind: 'text' });
      svg.append(t.g);
      y += t.h + 24;
    }
    (v.shares || []).forEach((sh, k) => {
      if (!sh || !sh.label) return;
      const sw = ctx.s('rect', { class: 'ccr-fp ccr-fsw', x: gx + 26, y, width: 24, height: 24, 'data-shaded': '1', 'data-hue': sh.hue || null });
      ctx.part(sw, { name: 'share', index: k, kind: 'figure', data: { share: k } });
      svg.append(sw);
      const t = mathsText(ctx, gx + 26 + 24 + 12 + 40, y + 12 - fs * 0.54, sh.label, fs);
      svg.append(t.g);
      y += 40;
    });
  }
  ctx.el.append(svg);

  // ---------- state of the values ----------
  const setShaded = (set) => {
    pieceEls.forEach((el, i) => {
      const on = set.has(i) || shareOf.has(i);
      if ((el.dataset.shaded === '1') !== on && on && !ctx.reducedMotion && el.animate) {
        el.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: dur('enter'), easing: 'ease' });
      }
      el.dataset.shaded = on ? '1' : '0';
    });
    v.shaded = [...set].sort((a, b) => a - b);
    v.numerator = v.shaded.length;
    drawLines();
  };
  const dur = (k) => (((ctx.tokens.motion || {}).durations || {})[k] || 340) / (ctx.pacing || 1);
  const ease = () => ((ctx.tokens.motion || {}).easings || {}).move || 'ease-in-out';
  const valueOf = () => ({ count: shaded.size, shaded: [...shaded].sort((a, b) => a - b), value: `${shaded.size}/${total}` });

  async function part(open) {
    const anims = [];
    groups.forEach((g, i) => {
      const off = L.pieces[i].off;
      const to = open ? `translate(${off[0]}px, ${off[1]}px)` : 'translate(0px, 0px)';
      if (!ctx.reducedMotion && g.animate) anims.push(g.animate([{ transform: g.style.transform || 'translate(0px, 0px)' }, { transform: to }], { duration: dur('morph'), easing: ease() }).finished.catch(() => {}));
      g.style.transform = to;
    });
    await Promise.all(anims);
  }

  // a parted circle's whole outline stands round its parts
  const reshapeWholes = (open) => {
    if (variant !== 'circle') return;
    [...svg.querySelectorAll('.ccr-fw')].forEach((el, q) => {
      const sh = L.wholes[q].shape;
      el.setAttribute('d', sector(sh.cx, sh.cy, sh.r + (open ? 8 : 0), 0, Math.PI * 2));
    });
  };

  // Interaction hint (base/hints.json): the hand taps the pieces named (args.index, a number or a list; default the
  // first two) in turn, and each shades ghost grey as it is pressed: more than one tap is wanted.
  const hint = (args = {}, g) => {
    const all = [...ctx.el.querySelectorAll('[data-part="piece"]')];
    const at = [].concat(args.index ?? [0, 1]).map((i) => all[i]).filter(Boolean);
    return at.length ? g.gesture('taps', at[0], { then: at.slice(1) }) : null;
  };

  return {
    hint,
    verbs: {
      shade(detail = {}, { expect } = {}) {
        if (Array.isArray(detail.shaded)) { shaded.clear(); detail.shaded.forEach((i) => shaded.add(i)); }
        else if (typeof detail.count === 'number' && detail.index === undefined) { shaded.clear(); for (let i = 0; i < Math.min(detail.count, total); i++) shaded.add(i); }
        else if (Number.isInteger(detail.index)) { if (shaded.has(detail.index)) shaded.delete(detail.index); else shaded.add(detail.index); }
        setShaded(shaded);
        const value = valueOf();
        const need = wanted(expect);
        if (need !== null && Number.isInteger(detail.index) && value.count < need) return { wait: true, value };
        return { value, target: { part: 'whole', index: 0 } };
      },
      pick({ index } = {}) {
        return { value: { index, value: `1/${v.denominator}`, shaded: shaded.has(index) }, target: { part: 'piece', index } };
      },
    },
    candidates(verb, ans) {
      verb = String(verb).replace(/^.*:/, '');
      if (verb === 'pick' || (ans && typeof ans === 'object' && ans.index !== undefined)) {
        const right = typeof ans === 'object' ? ans.index : ans;
        return [{ index: right }, ...[...Array(total).keys()].filter((i) => i !== right).slice(0, 3).map((index) => ({ index }))];
      }
      if (ans && Array.isArray(ans.shaded)) return [{ shaded: ans.shaded }, { count: Math.max(0, ans.shaded.length - 1) }];
      const n = typeof ans === 'number' ? ans : (ans && ans.count) || 0;
      const wrong = [n + 1, n - 1, n + 2].filter((k) => k >= 0 && k <= total && k !== n).slice(0, 2);
      return [{ count: n }, ...wrong.map((count) => ({ count }))];
    },
    reveal(answer) {
      if (answer && typeof answer === 'object' && answer.index !== undefined) return [{ part: 'piece', index: answer.index }];
      const list = answer && Array.isArray(answer.shaded) ? answer.shaded : [...Array(typeof answer === 'number' ? answer : (answer && answer.count) || 0).keys()];
      shaded.clear(); list.forEach((i) => shaded.add(i));
      setShaded(shaded);
      return [{ part: 'whole', index: 0 }];
    },
    moves: {
      // split: the whole is cut along its score lines; parts may stand apart (default: a circle opens, a bar stays joined).
      async split(args = {}) {
        if (args.into && args.into !== v.denominator) { ctx.set({ denominator: args.into, cut: true, parted: args.parted ?? variant === 'circle' }); return; }
        const open = args.parted ?? (variant === 'circle' || !!v.parted);
        const scores = [...svg.querySelectorAll('.ccr-fs')];
        if (!cut && !ctx.reducedMotion && scores.length && scores[0].animate) {
          // the cut is drawn along each score line, one after another
          await Promise.all(scores.map((el, i) => el.animate(
            [{ opacity: 1, strokeDasharray: '1 1', strokeDashoffset: 1 }, { opacity: 1, strokeDasharray: '1 1', strokeDashoffset: 0 }],
            { duration: dur('knife'), delay: i * dur('stagger'), easing: ease(), fill: 'backwards' }).finished.catch(() => {})));
        }
        v.cut = true; svg.dataset.cut = '1';
        if (open) {
          v.parted = true;
          svg.dataset.parted = '1';
          if (variant === 'circle') { svg.dataset.quiet = ''; reshapeWholes(true); }
          await part(true);
        }
      },
      // group: every few parts join into one, the shaded amount unmoved (2/6 in twos is 1/3); keep: the bar as it was
      // rises to stand over it (CC fraction.bar group, Books G5 M02: two names for one strip).
      async group(args = {}) {
        const n = v.denominator, by = args.by | 0;
        if (variant !== 'bar' || by < 2 || n % by) return;
        const now = new Set(shaded), shadedNext = [...new Set([...now].map((i) => Math.floor((i % n) / by)))].filter((j) => [...Array(by).keys()].every((k) => now.has(j * by + k)));
        const anim = [];
        if (!ctx.reducedMotion && svg.animate) {
          [...svg.querySelectorAll('.ccr-fs')].forEach((el, k) => { if (((k % (n - 1)) + 1) % by) anim.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur('morph'), easing: ease(), fill: 'forwards' }).finished.catch(() => {})); });
          if (args.keep) {
            const copy = ctx.s('g', { class: 'ccr-fbefore', 'aria-hidden': 'true' });
            groups.forEach((g) => copy.append(g.cloneNode(true)));
            svg.querySelectorAll('.ccr-fs, .ccr-fw').forEach((el) => copy.append(el.cloneNode(true)));
            svg.insertBefore(copy, svg.firstChild);
            anim.push(copy.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-L.pitch}px)` }], { duration: dur('morph'), easing: ease(), fill: 'forwards' }).finished.catch(() => {}));
          }
        }
        await Promise.all(anim);
        const before = args.keep ? [...(v.before || []), { denominator: n, shaded: [...now] }].slice(-2) : v.before;
        ctx.set({ denominator: n / by, numerator: shadedNext.length, shaded: shadedNext, before });
      },
      // merge: the parts close up into one uncut whole.
      async merge() {
        await part(false);
        v.parted = false; v.cut = false;
        Object.assign(svg.dataset, { parted: '0', cut: '0' });
        if (variant === 'circle') { delete svg.dataset.quiet; reshapeWholes(false); }
      },
    },
  };
}

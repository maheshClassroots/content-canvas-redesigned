// venn - sets drawn as closed shapes inside a frame (the whole), with items placed in their regions.
// overlap: two or three circles that cross; disjoint: circles apart; nested: rectangles one inside another.
// Drawn in a 640-wide model space, scaled whole into the slot; set names at the label step, items at the numeral
// step (ctx.typeSize), so both land on the ladder after the scale.
//
// Regions are numbered by the sets they are inside: overlap, the sum of 2^set (0 outside every set, 3 = in
// sets 0 and 1); disjoint, 0 outside and k+1 inside set k; nested, 0 outside and k+1 inside set k (and so in
// every set around it). An item names its sets with `in` (a list or one index); the region follows.
// Parts (paint from the matrix through --p-*; never a state here):
//   region[r] a region's own fill (figure), cut to its shape; its box is the region's box, so a ring fits it
//   set[k]    a set's outline (figure); label[k] its name (text); whole[0] the frame (figure)
//   item[i]   an item (figure: a chip in the tray, a word or number in its region)
// Verbs: pick { index } a region (with a tray item waiting, right writes it there); place { index } puts the held tray item into a region.
// Move (own): sort { item } - the waiting items (or the one named; keep N leaves the last N waiting) travel from the tray into their regions.

import { kit } from '../../packs/motion/kit.js';

const W = 640, PAD = 10, STEP = 6;
let uid = 0;

export const css = `
.ccr-vn{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-vn .ccr-vnr{fill:var(--p-fill);stroke:none}
.ccr-board .ccr-vn .ccr-vnr[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-fill)}
.ccr-board .ccr-vn .ccr-vnr[data-deep][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-fill2)}
.ccr-board .ccr-vn .ccr-vnr[data-out][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface)}
.ccr-vn .ccr-vnx{fill:var(--h-fill);pointer-events:none}
.ccr-vn .ccr-vnr:is(:not([data-state="default"]),[data-overlay~="emphasis"],[data-flag]) ~ .ccr-vnx{display:none}
.ccr-vn .ccr-vns{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-vn .ccr-vns[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-vn .ccr-vnw[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-muted);--p-width:2}
.ccr-vn text{fill:currentColor;stroke:none;font-family:var(--ccr-font)}
.ccr-vn .ccr-vnl{font-weight:var(--ccr-weight-label)}
.ccr-board .ccr-vn .ccr-vnl[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--h-text)}
.ccr-vn .ccr-vni{font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-board .ccr-vn .ccr-vni[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){color:var(--ccr-ink);--p-fill:var(--ccr-surface);--p-edge:var(--h-base);--p-width:2}
.ccr-vn .ccr-vni rect{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-vn .ccr-vni[data-placed] rect{fill-opacity:0;stroke-opacity:0}
.ccr-vn .ccr-vni[data-held] rect{stroke-width:4}
.ccr-vn .ccr-vnh{fill:var(--ccr-surface);fill-opacity:0;stroke:none;cursor:pointer}
`;

const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
const list = (x) => (Array.isArray(x) ? x : Number.isInteger(x) ? [x] : []);

/** The shapes of the sets and the frame, in model units. */
function shapes(variant, n, top, fs) {
  const S = [];
  if (variant === 'nested') {
    const dx = 52, dy = fs * 1.6 + 14, w0 = W - 2 * PAD - 24, h0 = 120 + n * (dy + 12);
    for (let k = 0; k < n; k++) S.push({ t: 'r', x: PAD + 12 + k * dx, y: top + k * dy, w: w0 - k * (dx + 30), h: h0 - k * (dy + 12), lx: PAD + 24 + k * dx, ly: top + k * dy + fs * 1.15 });
    return { S, H: top + h0 + 12 };
  }
  if (variant === 'disjoint') {
    const r = Math.min(126, (W - 2 * PAD - 24 - (n - 1) * 30) / n / 2), gap = (W - 2 * r * n) / (n + 1);
    for (let k = 0; k < n; k++) S.push({ t: 'c', cx: gap + r + k * (2 * r + gap), cy: top + fs * 1.4 + r, r, lx: gap + r + k * (2 * r + gap), ly: top + fs });
    return { S, H: top + fs * 1.4 + 2 * r + 16 };
  }
  if (n === 3) {
    const r = 112, cy = top + fs * 1.4 + r;
    S.push({ t: 'c', cx: W / 2 - 68, cy, r, lx: W / 2 - 68 - r * 0.7, ly: top + fs, a: 'end' });
    S.push({ t: 'c', cx: W / 2 + 68, cy, r, lx: W / 2 + 68 + r * 0.7, ly: top + fs, a: 'start' });
    S.push({ t: 'c', cx: W / 2, cy: cy + 116, r, lx: W / 2 + r + 8, ly: cy + 116 + r * 0.8, a: 'start' });
    return { S, H: cy + 116 + r + 12 };
  }
  const r = 132, cy = top + fs * 1.4 + r;
  S.push({ t: 'c', cx: W / 2 - 92, cy, r, lx: W / 2 - 92 - r * 0.45, ly: top + fs });
  S.push({ t: 'c', cx: W / 2 + 92, cy, r, lx: W / 2 + 92 + r * 0.45, ly: top + fs });
  return { S, H: cy + r + 14 };
}

const inside = (s, x, y) => (s.t === 'c' ? Math.hypot(x - s.cx, y - s.cy) < s.r : x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
const edge = (s, x, y) => (s.t === 'c' ? Math.abs(Math.hypot(x - s.cx, y - s.cy) - s.r) : Math.min(Math.abs(x - s.x), Math.abs(x - s.x - s.w), Math.abs(y - s.y), Math.abs(y - s.y - s.h)));

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant || 'overlap';
  const max = variant === 'nested' ? 4 : 3;
  const sets = (Array.isArray(v.sets) ? v.sets : ['A', 'B']).slice(0, max).map((s) => (s && typeof s === 'object' ? s : { name: s }));
  const n = Math.max(variant === 'overlap' ? 2 : 1, sets.length);
  while (sets.length < n) sets.push({ name: '' });
  const nr = variant === 'overlap' ? 2 ** n : n + 1;
  const regionOf = (ins) => {
    const k = ins.filter((i) => i >= 0 && i < n);
    if (variant === 'overlap') return k.reduce((a, i) => a | (1 << i), 0);
    return k.length ? Math.max(...k) + 1 : 0;
  };
  const items = (Array.isArray(v.items) ? v.items : []).slice(0, 16).map((it) => (it && typeof it === 'object' ? it : { label: it }))
    .map((it) => ({ label: String(it.label ?? ''), r: Number.isInteger(it.region) ? int(it.region, 0, nr - 1, 0) : regionOf(list(it.in)), placed: it.placed !== false }));
  const tray = !!v.tray || items.some((it) => !it.placed);
  const LAB = ctx.typeSize ? ctx.typeSize('label') : 16, NUM = ctx.numeralText ? ctx.numeralText() : 24;
  let sc = 1, fs = 16, ns = 24, L = null, H = 300;
  for (let pass = 0; pass < 3; pass++) {
    const top = PAD + (v.whole ? fs * 1.3 : 0) + 8;
    L = shapes(variant, n, top, fs);
    H = L.H + PAD + (tray ? ns * 2.4 + 10 : 0);
    sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
    fs = Math.max(13, LAB / sc); ns = Math.max(14, NUM / sc);
  }
  const S = L.S, UH = L.H;
  const regionAt = (x, y) => {
    let m = 0;
    S.forEach((s, k) => { if (inside(s, x, y)) m |= 1 << k; });
    if (variant === 'overlap') return m;
    if (variant === 'disjoint') return m ? Math.log2(m) + 1 : 0;
    let d = 0; while (m & (1 << d)) d++; return d;
  };
  const clear = (x, y) => Math.min(x - PAD, W - PAD - x, y - PAD, UH - y, ...S.map((s) => edge(s, x, y)));
  // every region's sample points (for its box and for placing items)
  const pts = Array.from({ length: nr }, () => []);
  for (let y = PAD + STEP; y < UH; y += STEP) for (let x = PAD + STEP; x < W - PAD; x += STEP) pts[regionAt(x, y)].push([x, y]);
  const labBox = S.map((s, k) => {
    const w = String(sets[k].name || '').length * fs * 0.6;
    const x0 = s.a === 'end' ? s.lx - w : s.a === 'start' ? s.lx : s.t === 'r' ? s.lx : s.lx - w / 2;
    return [x0 - 6, s.ly - fs - 4, x0 + w + 6, s.ly + 6];
  });
  if (v.whole) labBox.push([PAD, PAD, PAD + 16 + String(v.whole).length * fs * 0.6, PAD + fs * 1.4 + 4]);

  const id = `ccr-vn${++uid}`;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-vn');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `a Venn diagram of ${sets.map((s) => s.name).join(', ')}`);
  const defs = ctx.s('defs');
  S.forEach((s, k) => {
    const sh = () => (s.t === 'c' ? ctx.s('circle', { cx: s.cx, cy: s.cy, r: s.r }) : ctx.s('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 18 }));
    defs.append(ctx.s('clipPath', { id: `${id}c${k}` }, sh()));
    const m = ctx.s('mask', { id: `${id}m${k}`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, ctx.s('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }));
    const cut = sh(); cut.setAttribute('fill', '#000'); m.append(cut);
    defs.append(m);
  });
  svg.append(defs);
  const frame = ctx.s('rect', { class: 'ccr-vns ccr-vnw', x: PAD, y: PAD, width: W - 2 * PAD, height: UH - PAD, rx: 14 });
  // regions: a rect over the region's box, clipped by the sets it is in and masked by the rest
  for (let r = 0; r < nr; r++) {
    const P = pts[r];
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    const box = P.length ? [Math.min(...xs) - STEP, Math.min(...ys) - STEP, Math.max(...xs) + STEP, Math.max(...ys) + STEP] : [PAD, PAD, PAD + 1, PAD + 1];
    const ins = [], outs = [];
    S.forEach((_, k) => {
      const on = variant === 'overlap' ? !!(r & (1 << k)) : variant === 'disjoint' ? r === k + 1 : k < r;
      (on ? ins : outs).push(k);
    });
    if (variant === 'nested' && r < n) outs.splice(0, outs.length, r);
    let el = ctx.s('rect', { class: 'ccr-vnr', x: Math.max(PAD, box[0]), y: Math.max(PAD, box[1]), width: Math.min(W - PAD, box[2]) - Math.max(PAD, box[0]), height: Math.min(UH, box[3]) - Math.max(PAD, box[1]) });
    if (!ins.length) el.dataset.out = '';
    if (ins.length > 1 && variant === 'overlap') el.dataset.deep = '';
    if (variant === 'nested' && r % 2 === 0 && r) el.dataset.deep = '';
    // an overlap takes its first set's hue, then a veil of each other set's hue: every overlap its own tint
    const mix = variant === 'overlap' && ins.length > 1 && ins.every((k) => sets[k].hue);
    const one = ins.length === 1 || mix ? sets[ins[0]].hue : variant === 'nested' && r ? sets[r - 1].hue : null;
    if (one) el.dataset.hue = one;
    ctx.part(el, { name: 'region', index: r, kind: 'figure', data: { region: r, sets: ins } });
    let g = el;
    if (mix) {
      g = ctx.s('g'); g.append(el);
      ins.slice(1).forEach((k, j) => g.append(ctx.s('rect', { class: 'ccr-vnx', 'data-hue': sets[k].hue, 'fill-opacity': (1 / (j + 2)).toFixed(2), 'aria-hidden': 'true', x: el.getAttribute('x'), y: el.getAttribute('y'), width: el.getAttribute('width'), height: el.getAttribute('height') })));
    }
    for (const k of outs) { const w = ctx.s('g', { mask: `url(#${id}m${k})` }); w.append(g); g = w; }
    for (const k of ins) { const w = ctx.s('g', { 'clip-path': `url(#${id}c${k})` }); w.append(g); g = w; }
    svg.append(g);
  }
  ctx.part(frame, { name: 'whole', index: 0, kind: 'figure' });
  svg.append(frame);
  if (v.whole) svg.append(ctx.s('text', { class: 'ccr-vnl', x: PAD + 12, y: PAD + fs * 1.15, 'font-size': fs }, ctx.text(v.whole)));
  S.forEach((s, k) => {
    const el = s.t === 'c' ? ctx.s('circle', { class: 'ccr-vns', cx: s.cx, cy: s.cy, r: s.r }) : ctx.s('rect', { class: 'ccr-vns', x: s.x, y: s.y, width: s.w, height: s.h, rx: 18 });
    if (sets[k].hue) el.dataset.hue = sets[k].hue;
    ctx.part(el, { name: 'set', index: k, kind: 'figure' });
    const t = ctx.s('text', { class: 'ccr-vnl', x: s.lx, y: s.ly, 'font-size': fs, 'text-anchor': s.a || (s.t === 'r' ? 'start' : 'middle') }, ctx.text(sets[k].name || ''));
    if (sets[k].hue) t.dataset.hue = sets[k].hue;
    ctx.part(t, { name: 'label', index: k, kind: 'text' });
    svg.append(el, t);
  });

  // items: each placed one at the clearest free point of its region; the rest wait in the tray
  const ih = ns * 1.25, iw = (s) => s.length * ns * 0.6 + ns * 0.7;
  const used = [];
  const free = (x, y, w) => !used.some(([a, b, c]) => Math.abs(a - x) < (c + w) / 2 + 6 && Math.abs(b - y) < ih + 4)
    && !labBox.some(([x0, y0, x1, y1]) => x + w / 2 > x0 && x - w / 2 < x1 && y + ih / 2 > y0 && y - ih / 2 < y1);
  const fits = (r, x, y, w) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => { const px = x + a * w / 2, py = y + b * ih / 2; return regionAt(px, py) === r && clear(px, py) > 3; });
  const spot = (r, w) => {
    const c = pts[r].map(([x, y]) => [x, y, clear(x, y)]).sort((a, b) => b[2] - a[2]);
    const hit = c.find(([x, y]) => fits(r, x, y, w) && free(x, y, w)) || c.find(([x, y]) => free(x, y, w)) || c[0] || [W / 2, UH / 2];
    used.push([hit[0], hit[1], w]);
    return hit;
  };
  const waiting = items.map((it, i) => (it.placed ? -1 : i)).filter((i) => i >= 0);
  const trayW = waiting.reduce((a, i) => a + iw(items[i].label) + 14, -14);
  let tx = W / 2 - trayW / 2;
  // spots are found region by region, then given out top down in item order
  const at = [];
  for (let r = 0; r < nr; r++) {
    const mine = items.map((it, i) => (it.placed && it.r === r ? i : -1)).filter((i) => i >= 0);
    const got = mine.map((i) => spot(r, iw(items[i].label))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    mine.forEach((i, j) => { at[i] = got[j]; });
  }
  let held = waiting.length ? waiting[0] : -1;
  const els = items.map((it, i) => {
    const w = iw(it.label);
    let x, y;
    if (it.placed) [x, y] = at[i];
    else { x = tx + w / 2; y = UH + PAD + 6 + ns * 1.2; tx += w + 14; }
    const g = ctx.s('g', { class: 'ccr-vni', 'data-x': x, 'data-y': y });
    if (it.placed) g.dataset.placed = '';
    g.append(ctx.s('rect', { x: x - w / 2, y: y - ih / 2 - 4, width: w, height: ih + 8, rx: 10 }),
      ctx.s('text', { x, y: y + ns * 0.36, 'font-size': ns, 'text-anchor': 'middle' }, ctx.text(it.label)));
    ctx.part(g, { name: 'item', index: i, kind: 'figure', data: { region: it.r, placed: it.placed } });
    if (!it.placed) g.addEventListener('click', (e) => { e.stopPropagation(); held = i; mark(); });
    svg.append(g);
    return g;
  });
  const mark = () => els.forEach((g, i) => { if (i === held) g.dataset.held = ''; else delete g.dataset.held; });
  if (ctx.asked.includes('place')) mark();

  // a tap anywhere in the frame names the region under it
  const hit = ctx.s('rect', { class: 'ccr-vnh', x: PAD, y: PAD, width: W - 2 * PAD, height: UH - PAD, 'data-ccr-hit': '', role: 'button', tabindex: '0', 'aria-label': 'the regions' });
  hit.addEventListener('click', (e) => {
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const r = regionAt(p.x, p.y);
    const verb = ctx.asked.includes('place') && held >= 0 ? 'place' : 'pick';
    if (ctx.act(verb, { index: r }) === null && verb === 'place') put(held);
  });
  svg.insertBefore(hit, els[0] || null);
  ctx.el.append(svg);

  const keep = (fn) => ctx.set({ tray: true, items: (Array.isArray(v.items) ? v.items : []).map((it, i) => (fn(i) ? { ...(it && typeof it === 'object' ? it : { label: it }), placed: true } : it)) });
  const put = (i) => { if (i >= 0) keep((j) => j === i); };
  let last = null;

  return {
    verbs: {
      // a pick with an item waiting in the tray names where that item goes; right, it is written there
      pick({ index } = {}) { last = held >= 0 ? held : null; return { value: { index }, target: { part: 'region', index } }; },
      place({ index } = {}) { last = held; return { value: { index, item: held }, target: { part: 'region', index } }; },
    },
    judged({ right }) { if (right && last != null) put(last); },
    candidates(verb, ans) {
      const right = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: right }, ...Array.from({ length: nr }, (_, i) => i).filter((i) => i !== right).slice(0, 3).map((index) => ({ index }))];
    },
    reveal(ans) {
      const i = ans && typeof ans === 'object' ? ans.index : ans;
      put(held);
      return Number.isInteger(i) ? [{ part: 'region', index: i }] : [];
    },
    moves: {
      // sort: the waiting items (or the one named) travel from the tray into their regions.
      async sort(args = {}) {
        const K = kit(ctx);
        const go = Number.isInteger(args.item) ? [args.item] : waiting.slice(0, waiting.length - int(args.keep, 0, 16, 0));
        const from = go.map((i) => els[i] && [i, +els[i].dataset.x, +els[i].dataset.y]).filter(Boolean);
        keep((i) => go.includes(i));
        if (K.reduced) return;
        await Promise.all(from.map(([i, x, y], j) => {
          const el = ctx.el.querySelector(`[data-part="item"][data-index="${i}"]`);
          return el ? K.arrive(el, x - el.dataset.x, y - el.dataset.y, { delay: j * K.D('stagger'), appear: false }) : null;
        }));
      },
    },
  };
}

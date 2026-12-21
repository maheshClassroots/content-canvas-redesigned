import { kit } from '../../packs/motion/kit.js';

// dot-field - countable dots. Drawn 1:1 in its slot (viewBox = the slot box).
//   square:   n x n dots on a pitch planned for `plan`; dot data { col, row, ring } counted from the
//             bottom-left (ring k = the k-th L: col == k or row == k).
//   triangle: triangles side by side, rows left-aligned, bottoms on one line; dot data { triangle, row, col }.
//   growing:  stages 1..terms of a shape in a row, bottoms on one line, one pitch for all;
//             dot data { stage, new } (new: not in the stage before). label[k], note[k] and count[k] under each stage.
//             The last `blank` stages are empty dashed boxes (look target) for the learner.
//             view "one": only stage `at` (0: none yet), centred, on a pitch planned for the last stage; dots
//             ordered by the stage they came in (index i is the same dot at every stage); count[at - 1] is the
//             new part's size, under it. Own moves: grow { stage } (the picture recentres, the new part comes
//             in dot by dot, its count is written) and row { labels, notes } (every stage in a row, one by one).
// Parts: dot[i] (figure), stage[k] (growing: the stage's group, with a hit area; the tap target for pick),
//        label[k], note[k], count[k] (text; count hidden unless counts: true).
// Rest looks only: a dot at rest is the hue's base; every other state paints from --p-* (muted: an empty
// grey ring for the old part). Gold comes from moves (highlight, flash), never from here.

export const css = `
.ccr-df{width:100%;height:100%;overflow:visible}
.ccr-df .ccr-df-dot{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-df .ccr-df-dot[data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base);stroke:none}
.ccr-df .ccr-df-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-df [data-part="stage"]:not([data-state="default"]) > .ccr-df-hit,.ccr-df [data-part="stage"][data-overlay] > .ccr-df-hit{fill:var(--p-fill);fill-opacity:1;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-df [data-part="stage"]{cursor:pointer}
.ccr-df [data-part="stage"] .ccr-df-dot[data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base);stroke:none}
.ccr-df .ccr-df-label{fill:var(--ccr-ink-numeral);stroke:none;font-family:var(--ccr-font);font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-df .ccr-df-note{fill:var(--ccr-ink);stroke:none;font-family:var(--ccr-font);font-weight:var(--ccr-w-destination);font-variant-numeric:tabular-nums}
.ccr-df .ccr-df-blank{cursor:pointer}
.ccr-board .ccr-df .ccr-df-blank[data-state="default"]:not([data-overlay]):not([data-flag]){fill:none;stroke-width:var(--ccr-stroke-emphasis);stroke-dasharray:var(--ccr-dash-ghost)}
.ccr-df .ccr-df-count{fill:var(--h-text);stroke:none;font-family:var(--ccr-font);font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);font-variant-numeric:tabular-nums}
`;

const COUNT_H = 34; // one count line

/** The dots of stage k (1-based) of a shape: [{ col, row, new }], col from the left, row from the bottom. */
export function stageDots(shape, k) {
  const out = [];
  if (shape === 'triangle') {
    // rows from the top: 1, 2, ..., k dots, centred; the new part is the bottom row
    for (let r = 0; r < k; r++) for (let c = 0; c <= r; c++) out.push({ col: c + (k - 1 - r) / 2, row: k - 1 - r, new: r === k - 1, born: r + 1 });
  } else if (shape === 'odd') {
    // 2k - 1 dots in two columns, filled row by row from the top; the new part is the last two
    for (let i = 0; i < 2 * k - 1; i++) out.push({ col: i % 2, row: -Math.floor(i / 2), new: k > 1 && i >= 2 * k - 3, born: i ? Math.floor((i - 1) / 2) + 2 : 1 });
  } else if (shape === 'two-rows') {
    for (let c = 0; c < k; c++) for (let r = 0; r < 2; r++) out.push({ col: c, row: r, new: c === k - 1, born: c + 1 });
  } else {
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) out.push({ col: c, row: r, new: c === k - 1 || r === k - 1, born: Math.max(c, r) + 1 });
  }
  return out;
}
const sizeOf = (shape, k) => (shape === 'two-rows' ? [k, 2] : shape === 'odd' ? [Math.min(2, 2 * k - 1), k] : [k, k]);

export function draw(ctx) {
  const v = ctx.values;
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  // stage labels and notes name a stage: drawn 1:1 in board units at the numeral step (ctx.numeralText(), 22;
  // ruling 17 Dec: the status quo's 24 px bold at 988), never the small label step
  const MT = ctx.numeralText ? ctx.numeralText() : ctx.modelText ? ctx.modelText() : 22;
  const LABEL_H = Math.max(30, Math.ceil(MT * 1.6)); // one label line
  const s = ctx.s;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-df');
  svg.setAttribute('role', 'img');
  const variant = ctx.variant;
  let dotIndex = 0;
  const dot = (x, y, r, data) => {
    const c = s('circle', { class: 'ccr-df-dot', cx: +x.toFixed(2), cy: +y.toFixed(2), r: +r.toFixed(2) });
    ctx.part(c, { name: 'dot', index: dotIndex++, kind: 'figure', data });
    return c;
  };
  const text = (cls, x, y, str, part, k, hidden, size) => {
    const t = s('text', { class: cls, x: +x.toFixed(2), y: +y.toFixed(2), 'text-anchor': 'middle', ...(size ? { 'font-size': size } : {}) }, ctx.text(str));
    if (part) ctx.part(t, { name: part, index: k, kind: 'text' });
    if (hidden) t.dataset.ccrOut = '';
    return t;
  };

  // growing: the vertical room each view takes ([top, bottom], board units). Both views reserve the union with an
  // unpainted box, so the stage keeps one size from the first picture to the row at the close.
  const oneSpan = () => {
    const [fw, fh] = sizeOf(v.shape || 'square', v.terms || 4), room = H - COUNT_H - 12;
    const p = Math.min(64, (W - 16) / (fw + 1), room / fh), cy = room / 2 + 6;
    return [cy - (fh * p) / 2, cy + (fh * p) / 2 + 34, fw * p];
  };
  const rowSpan = () => {
    const shape = v.shape || 'square', T = v.terms || 4, labels = v.labels || [], notes = v.notes || [];
    const sizes = Array.from({ length: T }, (_, i) => sizeOf(shape, i + 1));
    const OFF = Math.max(22, Math.ceil(MT * 1.375));
    const under = OFF + ((labels.length ? 1 : 0) + (notes.length ? 1 : 0)) * LABEL_H + (labels.length ? 0 : 4) + 14;
    const widthDots = sizes.reduce((a, [w]) => a + w, 0) + 1.6 * (T - 1), tallest = Math.max(...sizes.map(([, hh]) => hh));
    const cols = labels.length || notes.length, colW = (W - 16) / T, widest = Math.max(...sizes.map(([w]) => w));
    const p = Math.min(56, cols ? (colW * 0.8) / widest : (W - 16) / widthDots, (H - under - 8) / tallest);
    const yb = (H - under + tallest * p) / 2 - p / 2, yt = yb - (tallest - 1) * p;
    return [shape === 'odd' ? yt - p / 2 : yb + p / 2 - Math.max(tallest * p, hit), yb + p / 2 + under];
  };
  const planBox = () => {
    const [a, b, w] = oneSpan(), [c, d] = rowSpan(), top = Math.max(0, Math.min(a, c)), bot = Math.min(H, Math.max(b, d));
    return s('rect', { class: 'ccr-df-plan', x: +(W / 2 - w / 2).toFixed(2), y: +top.toFixed(2), width: +w.toFixed(2), height: +(bot - top).toFixed(2), fill: 'none', stroke: 'none', 'aria-hidden': 'true' });
  };

  if (variant === 'square') {
    const n = v.n || 0, side = Math.max(v.plan || 0, n, 1);
    const room = H - COUNT_H - 8;
    const p = Math.min(48, (W - 16) / side, room / side);
    const r = p * 0.3;
    const x0 = W / 2 - ((side - 1) * p) / 2, yb = (room + side * p) / 2 - p / 2 + 4; // bottom row centre
    const xs = (c) => x0 + c * p + ((side - n) * p) / 2, ys = (row) => yb - row * p - ((side - n) * p) / 2;
    for (let row = 0; row < n; row++) for (let c = 0; c < n; c++) svg.append(dot(xs(c), ys(row), r, { col: c, row, ring: Math.max(c, row) }));
    svg.append(text('ccr-df-count', W / 2, yb + p / 2 + 26, String(n * n), 'count', 0, !v.counts));
    svg.setAttribute('aria-label', `Dot square, ${n} by ${n}, ${n * n} dots`);
  } else if (variant === 'triangle') {
    const rows = v.rows || [4];
    const widest = rows.reduce((a, b) => a + b, 0) + (rows.length - 1) * 1.5;
    const tallest = Math.max(...rows);
    const room = H - COUNT_H - 8;
    const p = Math.min(48, (W - 16) / widest, room / tallest);
    const r = p * 0.3;
    let x = W / 2 - (widest * p) / 2 + p / 2;
    const yb = (room + tallest * p) / 2 - p / 2 + 4;
    rows.forEach((n, t) => {
      for (let row = 0; row < n; row++) for (let c = 0; c <= row; c++) svg.append(dot(x + c * p, yb - (n - 1 - row) * p, r, { triangle: t, row, col: c }));
      svg.append(text('ccr-df-count', x + ((n - 1) * p) / 2, yb + p / 2 + 26, String((n * (n + 1)) / 2), 'count', t, !v.counts));
      x += (n + 1.5) * p;
    });
    svg.setAttribute('aria-label', `Triangles of dots with ${rows.join(', ')} rows`);
  } else if (v.view === 'one') {
    // one picture, stage `at`, centred; the pitch is planned for the last stage so nothing shrinks
    const shape = v.shape || 'square', T = v.terms || 4, at = Math.max(0, Math.min(T, v.at || 0));
    const [fw, fh] = sizeOf(shape, T);
    const room = H - COUNT_H - 12;
    const p = Math.min(64, (W - 16) / (fw + 1), room / fh), r = p * 0.32;
    const pts = at ? stageDots(shape, at).map((d, i) => ({ ...d, i })).sort((a, b) => a.born - b.born || a.i - b.i) : [];
    const xs = pts.map((d) => d.col * p), ys = pts.map((d) => -d.row * p);
    const mx = pts.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, my = pts.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0;
    const ox = W / 2 - mx, oy = room / 2 + 6 - my;
    svg.append(planBox());
    for (const d of pts) svg.append(dot(ox + d.col * p, oy - d.row * p, r, { stage: d.born - 1, new: d.born === at }));
    if (at) {
      const fresh = pts.filter((d) => d.born === at);
      const cxNew = ox + Math.max(...fresh.map((d) => d.col)) * p, yb = oy + Math.max(...ys) + p / 2 + 26;
      svg.append(text('ccr-df-count', cxNew, yb, String(fresh.length), 'count', at - 1, false));
    }
    svg.setAttribute('aria-label', at ? `Picture ${at} of ${T}: ${pts.length} dots, ${pts.filter((d) => d.born === at).length} new` : 'A growing picture, not yet drawn');
  } else {
    const shape = v.shape || 'square', T = v.terms || 4;
    const labels = v.labels || [], notes = v.notes || [], blanks = v.blank || 0;
    const sizes = Array.from({ length: T }, (_, i) => sizeOf(shape, i + 1));
    // the words under a stage, as drawn below: first line OFF under the dots, a line per labels/notes, then the
    // count line (drawn hidden when counts is off, a step may enter it), so the drawing fits its box unscaled
    const OFF = Math.max(22, Math.ceil(MT * 1.375));
    const under = OFF + ((labels.length ? 1 : 0) + (notes.length ? 1 : 0)) * LABEL_H + (labels.length ? 0 : 4) + 14;
    const gapDots = 1.6;
    const widthDots = sizes.reduce((a, [w]) => a + w, 0) + gapDots * (T - 1);
    const tallest = Math.max(...sizes.map(([, hh]) => hh));
    // with words under the stages, each stage gets an equal column (its words fit); else they pack by width
    const cols = labels.length || notes.length;
    const colW = (W - 16) / T, widest = Math.max(...sizes.map(([w]) => w));
    const p = Math.min(56, cols ? (colW * 0.8) / widest : (W - 16) / widthDots, (H - under - 8) / tallest);
    const r = p * 0.32;
    const yb = (H - under + tallest * p) / 2 - p / 2; // bottom dot row centre
    const yt = yb - (tallest - 1) * p; // top dot row centre (odd hangs from the top)
    if (v.view === 'row') svg.append(planBox()); // a row that a picture grew into keeps the picture's room too
    let x = W / 2 - (widthDots * p) / 2;
    for (let k = 1; k <= T; k++) {
      const [sw, sh] = sizes[k - 1];
      const g = s('g', {});
      const hw = Math.max(sw * p, hit), hh = Math.max(sh * p, hit);
      if (cols) x = 8 + colW * (k - 0.5) - (sw * p) / 2;
      const mid = x + (sw * p) / 2;
      const top = shape === 'odd' ? yt - p / 2 : yb + p / 2 - hh;
      const data = { index: k - 1, dots: stageDots(shape, k).length };
      if (k > T - blanks) {
        // the learner's stage: an empty dashed box the size of the stage (figure look target)
        const box = s('rect', { class: 'ccr-df-blank', x: +(mid - hw / 2).toFixed(2), y: +top.toFixed(2), width: +hw.toFixed(2), height: +hh.toFixed(2) });
        ctx.part(box, { name: 'stage', index: k - 1, kind: 'figure', look: 'target', hit: true, data: { ...data, blank: true } });
        box.addEventListener('click', () => ctx.act('pick', { index: k - 1 }));
        svg.append(box);
      } else {
        g.append(s('rect', { class: 'ccr-df-hit', x: +(mid - hw / 2).toFixed(2), y: +top.toFixed(2), width: +hw.toFixed(2), height: +hh.toFixed(2), rx: 12 }));
        for (const d of stageDots(shape, k)) g.append(dot(x + p / 2 + d.col * p, shape === 'odd' ? yt - d.row * p : yb - d.row * p, r, { stage: k - 1, new: d.new }));
        g.addEventListener('click', () => ctx.act('pick', { index: k - 1 }));
        ctx.part(g, { name: 'stage', index: k - 1, kind: 'figure', hit: true, data });
        svg.append(g);
      }
      let ty = yb + p / 2 + OFF;
      // a numeral names its stage at MT; words shrink to their column, never under the label step
      const fitSize = (str) => Math.max(ctx.modelText ? ctx.modelText() : 16, Math.min(MT, Math.floor((colW - 8) / (Math.max(1, String(str).length) * 0.58))));
      if (labels.length) { svg.append(text('ccr-df-label', mid, ty, labels[k - 1] || '', 'label', k - 1, !labels[k - 1], fitSize(labels[k - 1] || ''))); ty += LABEL_H; }
      if (notes.length) { svg.append(text('ccr-df-note', mid, ty, notes[k - 1] || '', 'note', k - 1, !notes[k - 1], fitSize(notes[k - 1] || ''))); ty += LABEL_H; }
      svg.append(text('ccr-df-count', mid, ty + (labels.length ? 0 : 4), String(stageDots(shape, k).length), 'count', k - 1, !v.counts));
      x += (sw + gapDots) * p;
    }
    svg.setAttribute('aria-label', `A growing picture: ${T} stages of ${shape} dots`);
  }
  ctx.el.append(svg);

  return {
    ...(variant === 'growing' ? { moves: growMoves(ctx) } : {}),
    verbs: { pick: ({ index } = {}) => ({ value: { index }, target: { part: 'stage', index } }) },
    candidates: (verb, answer) => {
      const want = typeof answer === 'object' && answer ? answer.index : answer;
      const T = v.terms || 4;
      return [{ index: want }, ...[...Array(T).keys()].filter((i) => i !== want).slice(0, 2).map((i) => ({ index: i }))];
    },
  };
}

// ---- own moves (growing): the picture grows in place, then the stages stand in a row ----
function growMoves(ctx) {
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const dots = () => q('.ccr-df-dot');
  /** grow: picture `stage + 1` stands; the dots there glide to the new centre, the new part comes in dot by dot, its count is written. */
  async function grow({ stage = 0 } = {}) {
    const K = kit(ctx);
    const was = dots().map((d) => [+d.getAttribute('cx'), +d.getAttribute('cy')]);
    ctx.set({ view: 'one', at: stage + 1 });
    if (K.reduced) return;
    const now = dots(), fresh = now.slice(was.length); // dots are ordered by the stage they came in
    const count = q('.ccr-df-count').filter((t) => !t.hasAttribute('data-ccr-out'));
    for (const d of fresh) d.style.opacity = '0';
    for (const c of count) c.style.opacity = '0';
    if (was.length) K.sound('sound:whoosh');
    await Promise.all(now.slice(0, was.length).map((d, i) => K.done(K.anim(d, [{ translate: `${(was[i][0] - +d.getAttribute('cx')).toFixed(2)}px ${(was[i][1] - +d.getAttribute('cy')).toFixed(2)}px` }, { translate: '0 0' }],
      { duration: K.D('morph'), easing: K.E('move') }))));
    for (let i = 0; i < fresh.length; i++) {
      const d = fresh[i];
      d.style.opacity = '';
      K.sound('sound:tick');
      Object.assign(d.style, { transformBox: 'fill-box', transformOrigin: 'center' });
      K.anim(d, [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.25, offset: 0.6 }, { opacity: 1, scale: 1 }], { duration: K.D('enter'), easing: K.E('out') });
      await K.wait(Math.max(K.D('typeGap'), Math.min(K.D('deal') / 2, 900 / fresh.length)));
    }
    await K.wait(K.D('enter'));
    for (const c of count) c.style.opacity = '';
    K.sound('sound:pop');
    await K.typeIn(count);
  }
  /** row: the picture gives way to every stage in a row, named, coming in one at a time. */
  async function row({ labels, notes } = {}) {
    const K = kit(ctx);
    const old = ctx.el.querySelector('svg') && ctx.el.querySelector('svg').cloneNode(true);
    ctx.set({ view: 'row', ...(labels ? { labels } : {}), ...(notes ? { notes } : {}) });
    if (K.reduced) return;
    const stages = q('[data-part="stage"]'), words = (k) => q(`.ccr-df-label[data-index="${k}"],.ccr-df-note[data-index="${k}"]`);
    if (old) {
      for (const e of [old, ...old.querySelectorAll('*')]) { e.removeAttribute('data-part'); e.removeAttribute('data-comp'); }
      Object.assign(old.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none' });
      old.dataset.ccrMotion = ''; old.setAttribute('aria-hidden', 'true');
      ctx.el.append(old);
    }
    for (const g of stages) g.style.opacity = '0';
    for (const w of q('.ccr-df-label,.ccr-df-note')) w.style.opacity = '0';
    await K.fadeOver(old);
    for (let k = 0; k < stages.length; k++) {
      stages[k].style.opacity = '';
      for (const w of words(k)) w.style.opacity = '';
      K.sound('sound:pop');
      K.anim(stages[k], [{ opacity: 0, translate: `0 ${K.X('rise')}px` }, { opacity: 1, translate: '0 0' }], { duration: K.D('enter'), easing: K.E('out') });
      K.typeIn(words(k), { delay: K.D('fast') });
      await K.wait(K.D('enter') + K.D('fast'));
    }
    await K.wait(K.D('enter'));
  }
  return { grow, row };
}

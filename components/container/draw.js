// container - liquid in a container scored into equal parts (a fraction or a capacity of a whole).
// Bottle, jug or glass; one to four containers in a row, so 5/4 is one full and one quarter.
// Parts: whole (the container's outline, carries a verdict), piece (one equal part of liquid, numbered
// container by container from the bottom), score (the line between two parts), label (stacked maths text).
// Paint: figure parts (look "part") painted by the state matrix; the css only says how a part rests by its
// value (filled or empty), never a state. Verbs: shade (a tap fills to that score), pick (a level).
// Moves: fill (the level rises or falls), pour (liquid leaves one container and rises in another).

import { kit } from '../../packs/motion/kit.js';

const BW = 96, GAP = 44, R = 14;

export const css = `
.ccr-cont{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-cont .ccr-cb{fill:var(--ccr-surface);pointer-events:none}
.ccr-cont .ccr-cw,.ccr-cont .ccr-cs,.ccr-cont .ccr-ch{fill:none;pointer-events:none}
.ccr-cont .ccr-cfull{stroke:var(--h-base);stroke-width:1.5}
.ccr-cont .ccr-ch{stroke:var(--ccr-body);stroke-width:3;stroke-linecap:round}
.ccr-cont .ccr-cp{transform-box:fill-box;transform-origin:50% 100%}
.ccr-cont[data-tap] .ccr-cp{cursor:pointer}
.ccr-cont[data-tap] .ccr-cp:not([data-ccr-judged]):not([data-state="disabled"]){pointer-events:visible}
.ccr-cont .ccr-ct{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-cont .ccr-ct[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-cont .ccr-cbar{stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.ccr-board .ccr-cont .ccr-cp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--p-fill);--p-width:.8}
.ccr-board .ccr-cont .ccr-cp[data-filled="0"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface);--p-edge:var(--ccr-surface);--p-width:0}
.ccr-board .ccr-cont .ccr-cw[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-body);--p-width:3}
.ccr-board .ccr-cont .ccr-cs[data-state="default"]:not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
`;

const FRAC = /^(\d+)\/(\d+)$/;

/** Stacked maths text: top over bottom with a true bar; other text flat through ctx.text. */
function mathsText(ctx, x, top, str, fs, big = false) {
  const g = ctx.s('g', { class: 'ccr-ct', 'data-big': big || null });
  const m = FRAC.exec(String(str).trim());
  const lh = fs * 1.08;
  if (m) {
    const w = Math.max(m[1].length, m[2].length) * fs * 0.6 + 6;
    g.append(ctx.s('text', { x, y: top + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, m[1]));
    g.append(ctx.s('line', { class: 'ccr-cbar', x1: x - w / 2, x2: x + w / 2, y1: top + lh + 2, y2: top + lh + 2 }));
    g.append(ctx.s('text', { x, y: top + lh + 4 + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, m[2]));
    return { g, h: 2 * lh + 6 };
  }
  g.append(ctx.s('text', { x, y: top + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(str)));
  return { g, h: lh };
}

/** The outline of one container round a body at x0..x0+BW, 0..BH (the top score is full). */
function outline(variant, x0, BH) {
  const x1 = x0 + BW;
  const sides = `L${x0} ${BH - R}Q${x0} ${BH} ${x0 + R} ${BH}H${x1 - R}Q${x1} ${BH} ${x1} ${BH - R}`;
  if (variant === 'bottle') {
    const nl = x0 + BW / 2 - 20, nr = x0 + BW / 2 + 20;
    return { d: `M${nl} -52V-30Q${x0} -24 ${x0} 0${sides}L${x1} 0Q${x1} -24 ${nr} -30V-52`, top: -52, right: x1 };
  }
  if (variant === 'jug') {
    return { d: `M${x0 - 10} -22L${x0} -8${sides}L${x1} -22`, top: -22, right: x1 + 30,
      handle: `M${x1} ${BH * 0.1}C${x1 + 38} ${BH * 0.1} ${x1 + 38} ${BH * 0.62} ${x1} ${BH * 0.62}` };
  }
  return { d: `M${x0 - 4} -18L${x0} 0${sides}L${x1 + 4} -18`, top: -18, right: x1 + 4 };
}

/** levels(values) -> parts filled in each container: levels if given, else numerator filled in order. */
function levelsOf(v) {
  const n = v.denominator || 1, nw = v.wholes || 1;
  if (Array.isArray(v.levels) && v.levels.length) return [...Array(nw).keys()].map((q) => Math.max(0, Math.min(n, v.levels[q] | 0)));
  let left = v.numerator | 0;
  return [...Array(nw).keys()].map(() => { const k = Math.max(0, Math.min(n, left)); left -= k; return k; });
}

const inOrder = (total, n, nw) => [...Array(nw).keys()].map((q) => Math.max(0, Math.min(n, total - q * n)));
const say = (k, n) => (k === n ? '1' : k === 0 ? '0' : `${k}/${n}`);

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant;
  const n = Math.max(1, v.denominator || 1), nw = Math.max(1, Math.min(4, v.wholes || 1));
  const total = n * nw;
  let BH = 180;
  let lv = levelsOf(v);
  const tap = v.shadeable ? 'shade' : v.pickParts ? 'pick' : null;
  const MT = ctx.modelText ? ctx.modelText() : 16, NT = ctx.numeralText ? ctx.numeralText() : 22;

  // the view: the containers, the marks to the left, the level and label rows under them; widened to the slot
  const xs = [...Array(nw).keys()].map((q) => q * (BW + GAP));
  let shapes = xs.map((x) => outline(variant, x, BH));
  let sc = 1, fs = 16, fsN = 22, view, spare = 0;
  const hitU = ctx.hitUnits ? ctx.hitUnits() : 44;
  const frame = () => {
    shapes = xs.map((x) => outline(variant, x, BH));
    const markW = v.marks ? 3.2 * fs + 10 : 0;
    const left = -14 - markW, right = shapes[nw - 1].right + 14;
    const top = shapes[0].top - 14;
    let bottom = BH + 10;
    if (v.labels) bottom += 12 + 2 * fsN * 1.08 + 6;
    if (v.label) bottom += 14 + 2 * fsN * 1.08 + 6;
    bottom += 8;
    let vw = right - left, vh = bottom - top;
    const ar = ctx.box.w / ctx.box.h;
    if (vw / vh < ar) vw = vh * ar; else vh = vw / ar;
    spare = vh - (bottom - top);
    view = [(left + right) / 2 - vw / 2, (top + bottom) / 2 - vh / 2, vw, vh];
    sc = ctx.box.w / vw;
    fs = Math.max(12, MT) / sc;
    fsN = Math.max(12, NT) / sc;
  };
  for (let i = 0; i < 4; i++) {
    frame();
    // the bodies take the height the slot has to spare (tall, not squat), and a tapped part is a full hit high
    let want = Math.min(BH + spare, 2.4 * BW);
    if (tap) want = Math.max(want, (n * hitU * 1.02) / sc);
    BH = Math.max(180, want);
  }
  frame();
  const ph = BH / n;

  const svg = ctx.svg(view[2], view[3]);
  svg.setAttribute('viewBox', view.map((x) => +x.toFixed(2)).join(' '));
  svg.setAttribute('class', 'ccr-cont');
  svg.dataset.v = variant;
  if (tap) svg.dataset.tap = tap;
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const describe = () => svg.setAttribute('aria-label', `${nw} ${variant}${nw > 1 ? 's' : ''} in ${n} equal parts, ${lv.reduce((a, b) => a + b, 0)} parts filled`);
  describe();

  const uid = `ccr-cont-${Math.random().toString(36).slice(2, 8)}`;
  const defs = ctx.s('defs');
  svg.append(defs);
  const bodyD = (x0) => `M${x0} 0L${x0} ${BH - R}Q${x0} ${BH} ${x0 + R} ${BH}H${x0 + BW - R}Q${x0 + BW} ${BH} ${x0 + BW} ${BH - R}L${x0 + BW} 0Z`;
  const pieces = [], levelEls = [], recs = [];
  shapes.forEach((sh) => svg.append(ctx.s('path', { class: 'ccr-cb', d: `${sh.d}Z` })));
  xs.forEach((x0, q) => {
    const id = `${uid}-${q}`;
    defs.append(ctx.s('clipPath', { id }, ctx.s('path', { d: bodyD(x0) })));
    const g = ctx.s('g', { 'clip-path': `url(#${id})` });
    g.append(ctx.s('path', { class: 'ccr-cb', d: bodyD(x0) }));
    for (let i = 0; i < n; i++) {
      const k = q * n + i;
      const el = ctx.s('rect', { class: 'ccr-cp', x: x0, y: BH - (i + 1) * ph, width: BW, height: ph, 'data-filled': i < lv[q] ? '1' : '0' });
      if (tap) el.addEventListener('click', () => ctx.act(tap, { index: k }));
      const rec = ctx.part(el, { name: 'piece', index: k, kind: 'figure', hit: !!tap, data: { index: k, whole: q, filled: i < lv[q] } });
      g.append(el);
      pieces.push(el);
      recs.push(rec && rec.data ? rec.data : {});
    }
    svg.append(g);
  });
  // scores across each body, then the outline over them
  let si = 0;
  xs.forEach((x0) => {
    for (let i = 1; i < n; i++) {
      const el = ctx.s('path', { class: 'ccr-cs', d: `M${x0} ${BH - i * ph}h${BW}` });
      ctx.part(el, { name: 'score', index: si++, kind: 'figure' });
      svg.append(el);
    }
  });
  // the brim of an open container: the full line, so the last part reads as a part
  if (variant !== 'bottle') xs.forEach((x0) => svg.append(ctx.s('path', { class: 'ccr-cs ccr-cfull', d: `M${x0} 0h${BW}` })));
  shapes.forEach((s, q) => {
    if (s.handle) svg.append(ctx.s('path', { class: 'ccr-ch', d: s.handle }));
    const el = ctx.s('path', { class: 'ccr-cw', d: s.d });
    ctx.part(el, { name: 'whole', index: q, kind: 'figure', data: { index: q } });
    svg.append(el);
  });

  // marks: each score named k/d beside the first container (every other one when the parts are thin)
  if (v.marks) {
    const every = ph >= 2 * fs * 1.08 + 10 ? 1 : ph * 2 >= 2 * fs * 1.08 + 10 ? 2 : n;
    for (let i = every; i <= n; i += every) {
      const yy = BH - i * ph, w = say(i, n), t = mathsText(ctx, -14 - 1.6 * fs, w.includes('/') ? yy - fs * 1.08 - 2 : yy - fs * 0.52, w, fs);
      t.g.setAttribute('aria-hidden', 'true');
      svg.append(t.g);
      svg.append(ctx.s('path', { class: 'ccr-ch', d: `M-12 ${BH - i * ph}h8`, style: 'stroke-width:2' }));
    }
  }
  const y0Levels = BH + 10;
  let y = y0Levels;
  if (v.labels) {
    xs.forEach((x0, q) => {
      const t = mathsText(ctx, x0 + BW / 2, y + 12, say(lv[q], n), fsN);
      ctx.part(t.g, { name: 'label', index: q + 1, kind: 'text' });
      svg.append(t.g);
      levelEls.push(t.g);
    });
    y += 12 + 2 * fsN * 1.08 + 6;
  }
  if (v.label) {
    const t = mathsText(ctx, (shapes[nw - 1].right - 0) / 2 - (variant === 'jug' ? 15 : 0), y + 14, v.label, fsN, true);
    ctx.part(t.g, { name: 'label', index: 0, kind: 'text' });
    svg.append(t.g);
  }
  ctx.el.append(svg);

  // ---------- the level, changed in place ----------
  const K = kit(ctx);
  /** Go to new levels: what drains falls top-down, what fills rises bottom-up; the end state is drawn at once. */
  async function go(next, { order = null } = {}) {
    const per = Math.min(K.D('step'), (K.D('draw') * 2) / Math.max(1, total));
    const drains = [], rises = [];
    next.forEach((k, q) => {
      for (let i = lv[q] - 1; i >= k; i--) drains.push(q * n + i);
      for (let i = lv[q]; i < k; i++) rises.push(q * n + i);
    });
    const runs = [];
    let t = 0;
    const drainAt = order === 'rise-first' ? per * rises.length : 0;
    drains.forEach((k, j) => {
      const el = pieces[k];
      el.dataset.filled = '0';
      if (K.reduced) return;
      const copy = el.cloneNode(false);
      for (const a of ['data-part', 'data-index', 'data-comp', 'data-ccr-hit']) copy.removeAttribute(a);
      copy.dataset.filled = '1';
      copy.setAttribute('data-ccr-motion', '');
      copy.setAttribute('aria-hidden', 'true');
      copy.style.pointerEvents = 'none';
      el.after(copy);
      runs.push(K.done(K.anim(copy, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: per, delay: drainAt + j * per, easing: K.E('move'), fill: 'forwards' })).then(() => copy.remove()));
    });
    t = order === 'rise-first' ? 0 : per * drains.length * (order === 'together' ? 0.5 : 1);
    rises.forEach((k, j) => {
      const el = pieces[k];
      el.dataset.filled = '1';
      runs.push(K.done(K.anim(el, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: per, delay: t + j * per, easing: K.E('move') })));
    });
    lv = next;
    recs.forEach((d, k) => { d.filled = k % n < lv[Math.floor(k / n)]; });
    levelEls.forEach((g, q) => {
      const t2 = mathsText(ctx, xs[q] + BW / 2, y0Levels + 12, say(lv[q], n), fsN);
      g.replaceChildren(...t2.g.childNodes);
      if (!K.reduced) runs.push(K.bounce(g));
    });
    v.levels = [...lv];
    v.numerator = lv.reduce((a, b) => a + b, 0);
    describe();
    await Promise.all(runs);
  }
  const sum = () => lv.reduce((a, b) => a + b, 0);
  const valueOf = () => ({ count: sum(), value: `${sum()}/${n}` });
  const setValues = () => ctx.set({ levels: [...lv], numerator: sum() });

  const hint = (args = {}, g) => {
    const all = [...ctx.el.querySelectorAll('[data-part="piece"]')];
    const at = all[args.index ?? Math.min(1, all.length - 1)];
    return at ? g.gesture('taps', at, {}) : null;
  };

  return {
    hint,
    verbs: {
      shade(detail = {}) {
        let to = sum();
        if (Number.isInteger(detail.index)) to = to === detail.index + 1 ? detail.index : detail.index + 1;
        else if (typeof detail.count === 'number') to = detail.count;
        go(inOrder(Math.max(0, Math.min(total, to)), n, nw));
        return { value: valueOf(), target: { part: 'whole', index: Math.max(0, Math.min(nw - 1, Math.floor((Math.max(1, to) - 1) / n))) } };
      },
      pick({ index } = {}) {
        return { value: { index, value: `${(index % n) + 1}/${n}` }, target: { part: 'piece', index } };
      },
    },
    candidates(verb, ans) {
      verb = String(verb).replace(/^.*:/, '');
      if (verb === 'pick') {
        const right = typeof ans === 'object' ? ans.index : ans;
        return [{ index: right }, ...[...Array(total).keys()].filter((i) => i !== right).slice(0, 3).map((index) => ({ index }))];
      }
      const c = typeof ans === 'number' ? ans : (ans && ans.count) || 0;
      return [{ count: c }, ...[c + 1, c - 1].filter((k) => k >= 1 && k <= total).map((count) => ({ count }))];
    },
    reveal(answer) {
      if (answer && typeof answer === 'object' && answer.index !== undefined) return [{ part: 'piece', index: answer.index }];
      const c = typeof answer === 'number' ? answer : (answer && answer.count) || 0;
      go(inOrder(c, n, nw));
      return [{ part: 'whole', index: Math.max(0, Math.floor((Math.max(1, c) - 1) / n)) }];
    },
    moves: {
      // fill: to parts in one container (in), or to parts across all of them in order; the level rises or falls
      async fill(args = {}) {
        const to = Math.max(0, args.to | 0);
        const next = Number.isInteger(args.in) && args.in < nw ? lv.map((k, q) => (q === args.in ? Math.min(n, to) : k)) : inOrder(Math.min(total, to), n, nw);
        await go(next);
        setValues();
      },
      // pour: liquid leaves from (top down) and rises in into (bottom up) at the same time; the total is kept
      async pour(args = {}) {
        const a = args.from | 0, b = args.into | 0;
        if (a === b || a >= nw || b >= nw) return;
        const room = n - lv[b], amt = Math.max(0, Math.min(lv[a], room, args.parts ?? n));
        if (!amt) return;
        const next = lv.map((k, q) => (q === a ? k - amt : q === b ? k + amt : k));
        await go(next, { order: 'together' });
        setValues();
      },
    },
  };
}

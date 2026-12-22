// number-line - numbers placed on a line (component reference 2.2).
// Frames: figure 440 x 300 (point, parts: axis x 30 to 410 at y 150) and wide 760 x 180 (the line
// alone, drawn 1:1 in a question's model slot: axis x 30 to 730). Marks carry the hue; ticks and
// numbers stay neutral, except the part ticks, which are drawn in the hue's base.
// Parts: axis, tick[i] (every tick, left to right), tick-label[i], token[k] (a point), token-label[k],
// trail[k] (a hop arc), trail-label[k].
// Ticks (parts, wide): fraction 3/4, decimal 0.75 or mixed 1 3/4; min and max may be decimals (3.4 to 3.5).
// Verbs: place (tap or drag the point; it snaps to the nearest tick), pick (tap a tick).
// Move: hop { from, to, by, label } - the point hops along arcs, one per step, with a count badge.
// A tap lands on an HTML strip over the line, at least the band's hit size high (--ccr-hit).

const FRAMES = { figure: [440, 300, 150, 30], wide: [760, 180, 100, 30] };

export const css = `
.ccr-nl{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-nl .ccr-ft{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-nl .ccr-ft[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-nl .ccr-fbar{stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.ccr-nl :is(.ccr-na,.ccr-nk,.ccr-nh){fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.ccr-board .ccr-nl .ccr-na[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-body);--p-width:calc(2 * var(--ccr-nl-u, 1))}
.ccr-board .ccr-nl .ccr-nk[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-muted);--p-width:calc(1.5 * var(--ccr-nl-u, 1))}
.ccr-board .ccr-nl .ccr-nk[data-zero][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--ccr-body);--p-width:calc(2.5 * var(--ccr-nl-u, 1))}
.ccr-board .ccr-nl .ccr-np[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-base);--p-width:0}
.ccr-board .ccr-nl .ccr-nh[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:calc(2.5 * var(--ccr-nl-u, 1))}
.ccr-nl .ccr-na line{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:butt}
.ccr-nl .ccr-na path{fill:var(--p-edge);stroke:none}
.ccr-nl .ccr-np[data-ghost]{opacity:0}
.ccr-nl .ccr-nb{fill:var(--h-base)}
.ccr-nl .ccr-nbt{fill:var(--ccr-on-base);font-family:var(--ccr-font);font-weight:var(--ccr-w-destination)}
.ccr-nl-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const FRAC = /^([−-])?(\d+)\/(\d+)$/;
const MIXED = /^([−-]?\d+) (\d+\/\d+)$/;

/** k/d as an exact decimal, at most 3 places (no floating-point noise), minus as U+2212. */
function dec(k, d) {
  const t = String(Number((Math.abs(k) / d).toFixed(3)));
  return k < 0 ? `−${t}` : t;
}

function mathsText(ctx, x, top, str, fs, big = false) {
  const g = ctx.s('g', { class: 'ccr-ft', 'data-big': big || null });
  const mx = MIXED.exec(String(str).trim());
  if (mx) {
    // a mixed number: the whole, then the fraction to its right, centred together on x
    const fw = Math.max(...mx[2].split("/").map((p) => p.length)) * fs * 0.6 + 6;
    const ww = mx[1].length * fs * 0.6;
    const f = mathsText(ctx, x + (ww + 4) / 2, top, mx[2], fs, big);
    f.g.prepend(ctx.s("text", { x: x - (fw + 4) / 2, y: top + fs * 1.08 + 3 + fs * 0.32, "text-anchor": "middle", "font-size": fs }, mx[1].replace("-", "−")));
    f.g.setAttribute("class", "ccr-ft");
    return f;
  }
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

/** A value as written in a spec: 3, -2, "3/4", "−1/7", "2" -> a number. */
export function num(x) {
  if (typeof x === 'number') return x;
  const s = String(x).trim().replace('−', '-');
  const m = /^(-)?(\d+)\/(\d+)$/.exec(s);
  if (m) return (m[1] ? -1 : 1) * Number(m[2]) / Number(m[3]);
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}


export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant;
  const [W, H, Y, X0] = FRAMES[variant === 'wide' ? 'wide' : 'figure'];
  const X1 = W - X0;
  const min = v.min ?? 0, max = v.max ?? (variant === 'point' ? 10 : 1);
  const d = variant === 'point' ? 0 : v.denominator || 0;
  const step = v.step || 1;
  const fmt = v.ticks || "fraction";
  const MT = ctx.modelText ? ctx.modelText() : 13; // model words land at the label step after the scale
  // room: the board's one focus line (point, parts) draws to its slot - the view is the drawing, widened to the
  // slot's shape; tick numbers land at the numeral step, ticks and point grow so the line fills the room
  const room = variant !== 'wide' && !!(ctx.el && ctx.el.hasAttribute && ctx.el.hasAttribute('data-focus')) && ctx.box.w > 0 && ctx.box.h > 0;
  const wholesAbove = v.wholes === 'above';
  let sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  // the look (Content Canvas 2.5.0 as drawn): ticks 14 board units each side of the line (a part tick 10), labels
  // 18/700 in ink, a point r 10, axis 2 and ticks 1.5 - all in board units, whatever the model's scale. A line
  // with the room (the focus) keeps the old strokes but grows its ticks, labels (numeral size) and point to fill it.
  const LT = 18, TT = 14, TP = 10, PR = 10, NT = ctx.numeralText ? ctx.numeralText() : 24;
  let view = [0, 0, W, H], T = 14, Tp = 8, fsR = 0, hopMax = 60;
  if (room) {
      const hasPts = Array.isArray(v.points) && v.points.length > 0;
    sc = ctx.box.w / W;
    for (let i = 0; i < 3; i++) {
      fsR = NT / sc;
      const lh = fsR * 1.08;
      const above = wholesAbove && Math.floor(max + 1e-9) >= Math.ceil(min - 1e-9) ? 8 + lh : 0;
      const below = 8 + (d > 0 && fmt !== 'decimal' ? 2 * lh + 6 : lh);
      // ticks keep their length (wholes a little longer); hops may rise with the room (half the slot's height)
      T = 18; Tp = 10;
      hopMax = hasPts ? Math.max(60, Math.min(0.3 * W, 0.5 * ctx.box.h / sc - 6 - (MT / sc) * 1.08)) : 60;
      const hop = hasPts ? hopMax + 6 + (MT / sc) * 1.08 : 0;
      const top = Y - Math.max(T + above, hop) - 6, bottom = Y + T + below + 6;
      let vw = W, vh = bottom - top;
      const ar = ctx.box.w / ctx.box.h;
      if (vw / vh < ar) vw = vh * ar; else vh = vw / ar;
      view = [W / 2 - vw / 2, (top + bottom) / 2 - vh / 2, vw, vh];
      sc = Math.min(ctx.box.w / vw, ctx.box.h / vh);
    }
  }
  const u = 1 / sc; // model units per board unit
  if (!room) { T = TT * u; Tp = TP * u; }
  const fs = room ? fsR : LT * u;
  const fsWhole = fs;
  const fsHop = Math.max(15, Math.ceil(MT / sc));
  const R = room ? 12 : PR * u;
  const arrows = variant === 'point'; // an integer line runs on past its ends (arrowheads); a fraction line stops at them
  // a part named in the chosen form: 3/4, 0.75 or 1 3/4 (a range need not start at 0)
  const partName = (k) => fmt === "decimal" ? dec(k, d) : fmt === "mixed" && Math.abs(k) > d ? `${k < 0 ? "−" : ""}${Math.trunc(Math.abs(k) / d)} ${Math.abs(k) % d}/${d}` : `${k < 0 ? "−" : ""}${Math.abs(k)}/${d}`;
  const X = (val) => X0 + ((val - min) / (max - min)) * (X1 - X0);

  // ticks: { at (number), whole, label }
  const ticks = [];
  if (d > 0) {
    for (let k = Math.ceil(min * d - 1e-6); k <= Math.floor(max * d + 1e-6); k++) {
      const whole = k % d === 0;
      ticks.push({ at: k / d, whole, label: whole ? String(k / d) : partName(k), value: whole ? k / d : fmt === "decimal" ? Number((k / d).toFixed(6)) : `${k}/${d}` });
    }
  } else {
    const n = Math.floor((max - min) / step + 1e-9);
    for (let i = 0; i <= n; i++) {
      const at = Math.round((min + i * step) * 1e6) / 1e6;
      ticks.push({ at, whole: true, label: String(Number(at.toFixed(3))), value: at });
    }
  }
  const nearest = (val) => ticks.reduce((b, t, i) => (Math.abs(t.at - val) < Math.abs(ticks[b].at - val) ? i : b), 0);

  const svg = ctx.svg(W, H);
  if (room) svg.setAttribute('viewBox', view.map((n) => +n.toFixed(2)).join(' '));
  svg.setAttribute('class', 'ccr-nl');
  svg.style.setProperty('--ccr-nl-u', String(+u.toFixed(4)));
  svg.dataset.v = variant;
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', d > 0 ? `Number line from ${min} to ${max}, each whole in ${d} equal parts` : `Number line from ${min} to ${max}`);

  // the axis: a line (on past each end, with an arrowhead, on an integer line)
  const ext = arrows ? 16 * u : 0, ah = 6 * u, aw = 4 * u;
  const axis = ctx.s('g', { class: 'ccr-na' }, ctx.s('line', { x1: X0 - ext, x2: X1 + ext, y1: Y, y2: Y }));
  if (arrows) {
    axis.append(ctx.s('path', { d: `M${X0 - ext - ah} ${Y}l${ah} ${-aw}v${2 * aw}z` }));
    axis.append(ctx.s('path', { d: `M${X1 + ext + ah} ${Y}l${-ah} ${-aw}v${2 * aw}z` }));
  }
  ctx.part(axis, { name: 'axis', index: 0, kind: 'figure' });
  svg.append(axis);

  const trailLayer = ctx.s('g', {});
  svg.append(trailLayer);

  const named = (i, t) => v.labels === 'none' ? false : v.labels === 'ends' ? i === 0 || i === ticks.length - 1 : v.labels === 'wholes' ? t.whole : true;
  ticks.forEach((t, i) => {
    const x = X(t.at);
    // a major tick: a whole, or (a decimal line in hundredths or finer) a tenth
    const major = t.whole || (room && fmt === "decimal" && d >= 100 && Math.round(t.at * d) % (d / 10) === 0);
    const half = major ? T : Tp;
    const tk = ctx.s('line', { class: 'ccr-nk', x1: x, x2: x, y1: Y - half, y2: Y + half, 'data-whole': t.whole ? '' : null, 'data-zero': t.at === 0 && min < 0 && max > 0 ? '' : null });
    ctx.part(tk, { name: 'tick', index: i, kind: 'figure', data: { index: i, value: t.value } });
    svg.append(tk);
    if (!named(i, t)) return;
    let lab;
    // labels: below the line, a gap of 6 under the long tick (a whole above it when wholes are above)
    if (t.whole && wholesAbove) lab = mathsText(ctx, x, Y - T - 6 * u - fs * 1.08, ctx.text(t.label), fs);
    else lab = mathsText(ctx, x, Y + T + 6 * u, ctx.text(t.label), fs);
    ctx.part(lab.g, { name: 'tick-label', index: i, kind: 'text', data: { index: i, value: t.value } });
    svg.append(lab.g);
  });

  // hops already made (values.hops), then points on top
  const hopLabel = (a, b) => {
    const diff = b - a;
    const sign = diff < 0 ? '−' : '+';
    if (d > 0) {
      // named in the line's own parts (2 eighths is −2/8, not −1/4), a whole number of wholes as a whole
      const n = Math.round(Math.abs(diff) * d);
      if (fmt === "decimal") return `${sign}${dec(n, d)}`;
      return n % d === 0 ? `${sign}${n / d}` : `${sign}${n}/${d}`;
    }
    return `${sign}${Math.round(Math.abs(diff) * 1e6) / 1e6}`;
  };
  const arcPath = (xa, xb, lift) => {
    const xm = (xa + xb) / 2, cy = Y - 2 * lift;
    // arrowhead at the landing: along the curve's end tangent (from the control point to the end)
    const tx = xb - xm, ty = Y - cy, tl = Math.hypot(tx, ty) || 1;
    const ux = tx / tl, uy = ty / tl, L = 7.5, Hw = 5;
    const bx = xb - ux * L, by = Y - uy * L;
    const p1 = [bx - uy * Hw, by + ux * Hw], p2 = [bx + uy * Hw, by - ux * Hw];
    return `M${xa} ${Y}Q${xm} ${cy} ${xb} ${Y}M${p1[0].toFixed(2)} ${p1[1].toFixed(2)}L${xb} ${Y}L${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  };
  const liftOf = (xa, xb) => {
    const span = Math.abs(xb - xa);
    const unit = d > 0 ? (X1 - X0) / ((max - min) * d) : (X1 - X0) / ((max - min) / step);
    if (room) return Math.max(28, Math.min(hopMax, span * 0.6));
    return span > unit * 1.01 ? Math.max(48, Math.min(60, span * 0.35)) : Math.max(28, Math.min(60, span / 2));
  };
  const trails = [];
  function addTrail(h, k) {
    const a = num(h.from), b = num(h.to);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    const xa = X(a), xb = X(b), lift = liftOf(xa, xb);
    const p = ctx.s('path', { class: 'ccr-nh', d: arcPath(xa, xb, lift) });
    ctx.part(p, { name: 'trail', index: k, kind: 'figure', data: { index: k, from: h.from, to: h.to } });
    trailLayer.append(p);
    const lab = mathsText(ctx, (xa + xb) / 2, Y - lift - 6 - (FRAC.test(h.label ?? hopLabel(a, b)) ? 2 * fsHop * 1.08 + 6 : fsHop * 1.08), h.label ?? hopLabel(a, b), fsHop);
    ctx.part(lab.g, { name: 'trail-label', index: k, kind: 'text', data: { index: k } });
    trailLayer.append(lab.g);
    trails.push(p);
    return { p, lab: lab.g, xa, xb, lift };
  }
  (v.hops || []).forEach((h, k) => h && addTrail(h, k));

  const points = Array.isArray(v.points) ? v.points.slice() : [];
  const tokens = [];
  const tokenLabels = [];
  const ghost = !points.length && v.tap === 'place';
  (ghost ? [min] : points).forEach((p, k) => {
    const at = num(p);
    const c = ctx.s('circle', { class: 'ccr-np', cx: X(at), cy: Y, r: R, 'data-ghost': ghost ? '' : null });
    ctx.part(c, { name: 'token', index: k, kind: 'figure', data: { index: k, value: p } });
    svg.append(c);
    tokens.push(c);
    if (v.pointLabels && !ghost) {
      const t = mathsText(ctx, X(at), Y - T - 6 * u - (FRAC.test(String(p)) ? 2 * fs * 1.08 + 6 : fs * 1.08), ctx.text(String(p)), fs);
      ctx.part(t.g, { name: 'token-label', index: k, kind: 'text', data: { index: k } });
      svg.append(t.g);
      tokenLabels.push(t.g);
    }
  });
  ctx.el.append(svg);

  // the tap strip (HTML, so the hit size follows --ccr-hit in board units)
  const toModel = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(m.inverse());
  };
  const moveToken = (k, val, shown = true) => {
    const c = tokens[k];
    if (!c) return;
    c.setAttribute('cx', X(val));
    if (shown) delete c.dataset.ghost;
  };
  if (v.tap === 'place' || v.tap === 'pick') {
    const ox = (ctx.box.w - view[2] * sc) / 2 - view[0] * sc, oy = (ctx.box.h - view[3] * sc) / 2 - view[1] * sc;
    const pad = 16;
    const strip = ctx.h('div', { class: 'ccr-nl-hit', role: 'slider', tabindex: '0', 'aria-label': svg.getAttribute('aria-label'), 'data-ccr-hit': '' });
    Object.assign(strip.style, {
      left: `${ox + (X0 - pad) * sc}px`, width: `${(X1 - X0 + 2 * pad) * sc}px`,
      top: `calc(${oy + Y * sc}px - max(var(--ccr-hit), ${28 * sc}px) / 2)`, height: `max(var(--ccr-hit), ${28 * sc}px)`,
    });
    let drag = false;
    strip.addEventListener('pointerdown', (e) => {
      drag = true;
      try { strip.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ }
    });
    strip.addEventListener('pointermove', (e) => {
      if (!drag || v.tap !== 'place') return;
      const p = toModel(e);
      if (p) { const c = tokens[0]; if (c) { c.setAttribute('cx', Math.max(X0, Math.min(X1, p.x))); delete c.dataset.ghost; } }
    });
    const end = (e) => {
      if (!drag) return;
      drag = false;
      const p = toModel(e);
      if (!p) return;
      const at = min + ((Math.max(X0, Math.min(X1, p.x)) - X0) / (X1 - X0)) * (max - min);
      const i = nearest(at);
      if (v.tap === 'place') moveToken(0, ticks[i].at);
      ctx.act(v.tap, { index: i });
    };
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', () => { drag = false; });
    strip.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      const cur = tokens[0] ? nearest(min + ((Number(tokens[0].getAttribute('cx')) - X0) / (X1 - X0)) * (max - min)) : 0;
      if (e.key === 'Enter' || e.key === ' ') { ctx.act(v.tap, { index: cur }); return; }
      const i = Math.max(0, Math.min(ticks.length - 1, cur + (e.key === 'ArrowRight' ? 1 : -1)));
      if (v.tap === 'place') moveToken(0, ticks[i].at);
    });
    ctx.el.append(strip);
  }

  const indexOf = (detail = {}) => {
    if (Number.isInteger(detail.index)) return detail.index;
    if (detail.value !== undefined) return nearest(num(detail.value));
    return 0;
  };
  const tickValue = (i) => ({ index: i, value: ticks[i].value, at: ticks[i].at });
  const dur = (k) => (((ctx.tokens.motion || {}).durations || {})[k] || 340) / (ctx.pacing || 1);
  const ease = ((ctx.tokens.motion || {}).easings || {}).move || 'ease-in-out';

  return {
    verbs: {
      place(detail) {
        const i = indexOf(detail);
        moveToken(0, ticks[i].at);
        v.points = [ticks[i].value, ...((v.points || []).slice(1))];
        return { value: tickValue(i), target: { part: 'token', index: 0 } };
      },
      pick(detail) {
        const i = indexOf(detail);
        return { value: tickValue(i), target: { part: 'tick', index: i } };
      },
    },
    candidates(verb, ans) {
      const right = ans && typeof ans === 'object' ? (ans.index !== undefined ? ans.index : nearest(num(ans.value))) : nearest(num(ans));
      const wrong = [right - 1, right + 1, right - 2, right + 2].filter((i) => i >= 0 && i < ticks.length).slice(0, 2);
      return [{ index: right }, ...wrong.map((index) => ({ index }))];
    },
    reveal(answer) {
      const i = answer && typeof answer === 'object' ? (answer.index !== undefined ? answer.index : nearest(num(answer.value))) : nearest(num(answer));
      return [{ part: 'tick', index: i }];
    },
    // Interaction hint (base/hints.json), place: the hand taps just off a mark; a grey point appears where it
    // tapped and slides onto the mark, so the learner sees they need not be exact. args.index or args.value names
    // the mark (never the answer); pick: the hand taps the mark.
    hint(args, g) {
      if (v.tap !== 'place' && v.tap !== 'pick') return null;
      const i = Number.isInteger(args.index) ? args.index : args.value !== undefined ? nearest(num(args.value)) : Math.min(1, ticks.length - 1);
      if (!ticks[i]) return null;
      const x1 = X(ticks[i].at), gap = ticks.length > 1 ? Math.abs(X(ticks[1].at) - X(ticks[0].at)) : 40;
      const x0 = x1 + (i === ticks.length - 1 ? -1 : 1) * Math.min(18, gap * 0.35);
      const dot = ctx.s('circle', { cx: x0, cy: Y, r: R });
      svg.append(dot);
      g.own(dot, { look: 'solid' });
      if (v.tap === 'pick') { dot.setAttribute('cx', x1); return { path: [{ at: dot }] }; }
      return { path: [{ at: dot }], at: (p) => dot.setAttribute('cx', x0 + (x1 - x0) * p) };
    },
    moves: {
      // hop: the point travels from `from` to `to` in arcs, one per `by` (or one leap), leaving each trail drawn.
      async hop(args = {}) {
        const k = Number.isInteger(args.token) ? args.token : 0;
        const from = num(args.from ?? (v.points || [])[k] ?? min);
        const to = num(args.to);
        if (!Number.isFinite(from) || !Number.isFinite(to)) return;
        const by = args.by !== undefined ? Math.abs(num(args.by)) : Math.abs(to - from);
        const n = by > 0 ? Math.max(1, Math.round(Math.abs(to - from) / by)) : 1;
        const dir = Math.sign(to - from) || 1;
        const write = (x) => (d > 0 && fmt === "decimal" ? Number(x.toFixed(6)) : d > 0 ? (Math.abs(x * d - Math.round(x * d)) < 1e-6 && Math.round(x * d) % d === 0 ? x : `${Math.round(x * d)}/${d}`) : x);
        const badges = [];
        v.hops = Array.isArray(v.hops) ? v.hops : [];
        for (let i = 0; i < n; i++) {
          const a = from + dir * by * i, b = i === n - 1 ? to : from + dir * by * (i + 1);
          const h = { from: write(a), to: write(b), ...(args.label ? { label: args.label } : {}) };
          v.hops.push(h);
          const t = addTrail(h, v.hops.length - 1);
          if (!t) continue;
          if (!ctx.reducedMotion && t.p.animate) {
            const ms = dur('enter') * 1.3;
            const fade = [{ opacity: 0 }, { opacity: 1 }];
            const anims = [t.p.animate(fade, { duration: ms, easing: 'ease-out' }), t.lab.animate(fade, { duration: ms, easing: 'ease-out' })];
            const c = tokens[k];
            if (c) {
              const frames = [];
              for (let j = 0; j <= 12; j++) {
                const u = j / 12, xm = (t.xa + t.xb) / 2, cy = Y - 2 * t.lift;
                const x = (1 - u) * (1 - u) * t.xa + 2 * u * (1 - u) * xm + u * u * t.xb;
                const y = (1 - u) * (1 - u) * Y + 2 * u * (1 - u) * cy + u * u * Y;
                frames.push({ transform: `translate(${x - t.xa}px, ${y - Y}px)` });
              }
              c.setAttribute('cx', t.xa);
              anims.push(c.animate(frames, { duration: ms, easing: ease }));
            }
            // count badge: the hop's number over its landing
            const bx = t.xb, byy = Y - 30;
            const badge = ctx.s('g', { 'aria-hidden': 'true' }, ctx.s('circle', { class: 'ccr-nb', cx: bx, cy: byy, r: 12 }), ctx.s('text', { class: 'ccr-nbt', x: bx, y: byy + 5, 'text-anchor': 'middle', 'font-size': 14 }, String(i + 1)));
            svg.append(badge);
            badges.push(badge);
            anims.push(badge.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur('fast'), easing: 'ease-out' }));
            await Promise.all(anims.map((a) => a.finished.catch(() => {})));
          }
          moveToken(k, b);
        }
        if (badges.length) {
          await new Promise((r) => setTimeout(r, dur('beat')));
          await Promise.all(badges.map((b) => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur('enter'), easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
          badges.forEach((b) => b.remove());
        }
        const pts = Array.isArray(v.points) ? v.points.slice() : [];
        pts[k] = write(to);
        v.points = pts;
        if (tokenLabels[k]) tokenLabels[k].style.transform = `translate(${X(to) - X(num(points[k] ?? to))}px, 0px)`;
      },
    },
  };
}

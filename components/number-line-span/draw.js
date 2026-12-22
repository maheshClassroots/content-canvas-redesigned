// number-line-span - lines that are not one row of equal steps.
// power (frame 440 wide, height by rungs): the powers of one base as equal rungs up a vertical line, the lowest
//   at the bottom; each rung has its power on the left (10 with a raised 3) and its value on the right (1000);
//   an arc on the far left joins each rung to the one below it, named "× 10". Rungs at or past `shown` are
//   drawn out (data-ccr-out) and keep their room, so a step brings each in with enter at one pitch.
//   Parts: axis, rung[i], power[i], value[i], arc[i] (i from 1: from rung i - 1 to rung i).
// region (frame 760 x 180): a line from min to max, ticks every step; the interval from `from` to `to` is a
//   band on the axis, each end a dot (filled: in, open: left out); run right or left makes a ray with an
//   arrowhead past the line's end. Parts: axis, tick[i], tick-label[i], band, end[0] (left), end[1] (right).
// Verb: pick (tap: a rung, or the nearest tick). Move (region): spread { from, to, run } - the end values are
// set first, then the end dots drop in and the band runs out from its first end.
import { kit } from '../../packs/motion/kit.js';

const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-nls{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-nls .ccr-nls-t{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label);font-variant-numeric:tabular-nums}
.ccr-nls .ccr-nls-v{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label);font-variant-numeric:tabular-nums}
.ccr-nls :is(.ccr-nls-a,.ccr-nls-k,.ccr-nls-r,.ccr-nls-c,.ccr-nls-b){fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
/* the look of Content Canvas 2.5.0 as drawn; widths in board units (--ccr-nls-u: model units per board unit) */
.ccr-board .ccr-nls .ccr-nls-a${REST}{--p-edge:var(--ccr-body);--p-width:calc(2 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls[data-v="power"] .ccr-nls-a${REST}{--p-edge:var(--ccr-ink);--p-width:calc(2.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-k${REST}{--p-edge:var(--ccr-muted);--p-width:calc(1.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-k[data-zero]${REST}{--p-edge:var(--ccr-body);--p-width:calc(2.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-r${REST}{--p-edge:var(--ccr-ink);--p-width:calc(2.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-c${REST}{--p-edge:var(--h-base);--p-width:calc(2.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-b${REST}{--p-edge:var(--ccr-highlight);--p-width:calc(13 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-e${REST}{--p-fill:var(--h-base);--p-edge:var(--h-base);--p-width:calc(2.5 * var(--ccr-nls-u, 1))}
.ccr-board .ccr-nls .ccr-nls-e[data-open]${REST}{--p-fill:var(--ccr-room)}
.ccr-nls g.ccr-nls-a line{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:butt}
.ccr-nls g.ccr-nls-a path{fill:var(--p-edge);stroke:none}
.ccr-nls .ccr-nls-b line{stroke-linecap:butt}
.ccr-nls .ccr-nls-ct{stroke:none;fill:var(--h-text);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label)}
.ccr-nls .ccr-nls-hd{fill:var(--p-edge,var(--h-base));stroke:none}
.ccr-nls .ccr-nls-room{fill:var(--ccr-surface);fill-opacity:0;pointer-events:none}
.ccr-nls-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const num = (x) => Number(String(x).replace('−', '-'));
const fmt = (x) => { const n = Number(Number(x).toFixed(3)); return n < 0 ? `−${-n}` : String(n); };

export function draw(ctx) {
  const v = ctx.values;
  return ctx.variant === 'region' ? region(ctx, v) : power(ctx, v);
}

// a tap strip (HTML, so the hit size follows --ccr-hit in board units) over a box of the svg
function strip(ctx, svg, sc, W, H, box, label, onAt) {
  const ox = (ctx.box.w - W * sc) / 2, oy = (ctx.box.h - H * sc) / 2;
  const el = ctx.h('div', { class: 'ccr-nls-hit', role: 'slider', tabindex: '0', 'aria-label': label, 'data-ccr-hit': '' });
  const [x, y, w, h] = box;
  Object.assign(el.style, {
    left: `calc(${ox + (x + w / 2) * sc}px - max(var(--ccr-hit), ${w * sc}px) / 2)`, width: `max(var(--ccr-hit), ${w * sc}px)`,
    top: `calc(${oy + (y + h / 2) * sc}px - max(var(--ccr-hit), ${h * sc}px) / 2)`, height: `max(var(--ccr-hit), ${h * sc}px)`,
  });
  el.addEventListener('pointerup', (e) => {
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    onAt(p.matrixTransform(m.inverse()));
  });
  ctx.el.append(el);
  return el;
}

function keys(el, n, act) {
  let cur = 0;
  el.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) { e.preventDefault(); cur = Math.max(0, Math.min(n - 1, cur + step)); el.setAttribute('aria-valuenow', cur); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(cur); }
  });
}

function power(ctx, v) {
  const b = v.base ?? 10, lo = Math.round(v.from ?? 0), hi = Math.max(lo, Math.round(v.to ?? 3));
  const R = Math.min(7, hi - lo + 1);
  const shown = v.shown === undefined || v.shown < 0 ? R : Math.min(R, v.shown);
  // the look (Content Canvas 2.5.0 as drawn), in board units: a compact ladder, rungs 34 apart, each rung a
  // short ink tick across an ink line, the power (16/700, its exponent 12/700) left and the value right
  const W = 440, AX = 220;
  const s0 = ctx.box.w > 0 ? Math.min(ctx.box.w / W, 2) : 1, u = 1 / s0;
  // the rungs stretch (up to 114) to fill a slot taller than the ladder, so a focus line uses its room
  const tall = ctx.box.w > 0 && ctx.box.h > 0 ? (ctx.box.h / ctx.box.w) * W : 0, M = 30 * u;
  const P = R > 1 ? Math.max(34 * u, Math.min(114, (tall - 2 * M) / (R - 1))) : 34 * u;
  const H = 2 * M + (R - 1) * P;
  const Y = (i) => H - M - i * P;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const k = Math.max(u, 1 / sc); // text keeps its board size when the slot's height sets the scale
  const fs = 16 * k, ns = 16 * k;
  const AR = AX - 22 * u - ns * 0.62 * (String(b).length + 1.2) - 10 * u; // the arcs' x, just left of the powers
  const val = (e) => (e >= 0 ? String(b ** e) : `1/${b ** -e}`);

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-nls');
  svg.dataset.v = 'power';
  svg.style.setProperty('--ccr-nls-u', String(+k.toFixed(4)));
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Powers of ${b} on a line, equally spaced: ${Array.from({ length: R }, (_, i) => val(lo + i)).join(', ')}`);
  svg.append(ctx.s('rect', { class: 'ccr-nls-room', x: 0, y: 0, width: W, height: H, 'aria-hidden': 'true' }));
  const axis = ctx.s('line', { class: 'ccr-nls-a', x1: AX, x2: AX, y1: Y(0) + P * 0.5, y2: Y(R - 1) - P * 0.5 });
  ctx.part(axis, { name: 'axis', index: 0, kind: 'figure' });
  svg.append(axis);
  const out = (n, i) => { if (i >= shown) n.dataset.ccrOut = ''; return n; };
  for (let i = 0; i < R; i++) {
    const e = lo + i, y = Y(i);
    const r = ctx.s('line', { class: 'ccr-nls-r', x1: AX - 10 * u, x2: AX + 10 * u, y1: y, y2: y });
    ctx.part(r, { name: 'rung', index: i, kind: 'figure', data: { power: e, value: val(e) } });
    svg.append(out(r, i));
    if (v.names !== 'values') {
      const t = ctx.s('text', { class: 'ccr-nls-v', x: AX - 18 * u, y: y + ns * 0.36, 'text-anchor': 'end', 'font-size': ns }, String(b));
      t.append(ctx.s('tspan', { dy: -ns * 0.42, 'font-size': 14 * k }, ctx.text(String(e))));
      ctx.part(t, { name: 'power', index: i, kind: 'text' });
      svg.append(out(t, i));
    }
    if (v.names !== 'powers') {
      const t = ctx.s('text', { class: 'ccr-nls-v', x: AX + 18 * u, y: y + ns * 0.36, 'font-size': ns }, ctx.text(val(e)));
      ctx.part(t, { name: 'value', index: i, kind: 'text' });
      svg.append(out(t, i));
    }
    if (i > 0 && v.arcs !== false) {
      const y0 = Y(i - 1) - 4 * u, y1 = y + 4 * u, lift = Math.min(36 * u, P * 0.4), ym = (y0 + y1) / 2;
      const g = ctx.s('g', { class: 'ccr-nls-c' });
      g.append(ctx.s('path', { d: `M${AR} ${y0} Q${AR - 2 * lift} ${ym} ${AR} ${y1}`, fill: 'none', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }));
      const hl = 8 * u, ang = Math.atan2(y1 - ym, lift * 2), hx = (r, a) => `${AR - hl * Math.cos(ang) + r * Math.cos(a)} ${y1 - hl * Math.sin(ang) + r * Math.sin(a)}`;
      g.append(ctx.s('path', { class: 'ccr-nls-hd', d: `M${AR} ${y1} L${hx(4.5 * u, ang + Math.PI / 2)} L${hx(4.5 * u, ang - Math.PI / 2)} Z` }));
      g.append(ctx.s('text', { class: 'ccr-nls-ct', x: AR - lift - 6 * u, y: ym + fs * 0.36, 'text-anchor': 'end', 'font-size': fs }, ctx.text(`× ${b}`)));
      ctx.part(g, { name: 'arc', index: i, kind: 'figure' });
      svg.append(out(g, i));
    }
  }
  ctx.el.append(svg);

  const rungOf = (y) => Math.max(0, Math.min(R - 1, Math.round((Y(0) - y) / P)));
  if (v.tap === 'pick') {
    const el = strip(ctx, svg, sc, W, H, [AX - 200, Y(R - 1) - P / 2, 400, (R - 1) * P + P], svg.getAttribute('aria-label'), (p) => ctx.act('pick', { index: rungOf(p.y) }));
    keys(el, R, (i) => ctx.act('pick', { index: i }));
  }
  const idx = (d) => (d && typeof d === 'object' ? (Number.isInteger(d.index) ? d.index : d.value !== undefined ? rungOfValue(d.value) : 0) : Number(d) || 0);
  const rungOfValue = (x) => { for (let i = 0; i < R; i++) if (Math.abs(num(val(lo + i).includes('/') ? 1 / b ** -(lo + i) : val(lo + i)) - num(x)) < 1e-9) return i; return 0; };
  return {
    verbs: { pick: (d) => { const i = idx(d); return { value: { index: i, value: val(lo + i) }, target: { part: 'rung', index: i } }; } },
    candidates(verb, ans) {
      const i = idx(ans);
      return [i, i + 1, i - 1].filter((x) => x >= 0 && x < R).slice(0, 3).map((index) => ({ index }));
    },
    reveal: (ans) => [{ part: 'rung', index: idx(ans) }],
  };
}

function region(ctx, v) {
  const W = 760, H = 180, X0 = 50, X1 = 710, AY = 92;
  const min = num(v.min ?? 0), max = num(v.max ?? 10), step = num(v.step ?? 1);
  const n = Math.max(1, Math.min(20, Math.round((max - min) / step)));
  const X = (x) => X0 + ((x - min) / (max - min)) * (X1 - X0);
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  // the look (Content Canvas 2.5.0 as drawn), in board units: axis 2 with an arrowhead at each end, ticks 1.5
  // muted 14 each side (0 at 2.5 in the axis grey), labels 18/700 ink, end dots r 8, the interval a yellow stretch
  const u = 1 / sc, fs = 18 * u, TK = 14 * u;
  const run = v.run || 'between';
  const a = num(v.from ?? min), z = num(v.to ?? max);
  const open = v.open || [false, false];

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-nls');
  svg.dataset.v = 'region';
  svg.style.setProperty('--ccr-nls-u', String(+u.toFixed(4)));
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const say = run === 'right' ? `${open[0] ? 'more than' : 'at least'} ${fmt(a)}` : run === 'left' ? `${open[1] ? 'less than' : 'at most'} ${fmt(z)}` : `from ${fmt(a)}${open[0] ? ' (left out)' : ''} to ${fmt(z)}${open[1] ? ' (left out)' : ''}`;
  svg.setAttribute('aria-label', ctx.text(`A line from ${fmt(min)} to ${fmt(max)}, the numbers ${say} marked`));
  svg.append(ctx.s('rect', { class: 'ccr-nls-room', x: 0, y: 0, width: W, height: H, 'aria-hidden': 'true' }));
  // the interval's stretch lies under the line (drawn first; its end dots come last, over it)
  const under = ctx.s('g', { 'data-ccr-band-under': '' });
  svg.append(under);
  const ext = 26, ah = 6 * u, aw = 4 * u;
  const axis = ctx.s('g', { class: 'ccr-nls-a' }, ctx.s('line', { x1: X0 - ext, x2: X1 + ext, y1: AY, y2: AY }),
    ctx.s('path', { d: `M${X0 - ext - ah} ${AY}l${ah} ${-aw}v${2 * aw}z` }), ctx.s('path', { d: `M${X1 + ext + ah} ${AY}l${-ah} ${-aw}v${2 * aw}z` }));
  ctx.part(axis, { name: 'axis', index: 0, kind: 'figure' });
  svg.append(axis);
  for (let i = 0; i <= n; i++) {
    const x = X(min + i * step);
    const at = min + i * step;
    const k = ctx.s('line', { class: 'ccr-nls-k', x1: x, x2: x, y1: AY - TK, y2: AY + TK, 'data-zero': Math.abs(at) < 1e-9 && min < 0 && max > 0 ? '' : null });
    ctx.part(k, { name: 'tick', index: i, kind: 'figure', data: { value: at } });
    const t = ctx.s('text', { class: 'ccr-nls-t', x, y: AY + TK + 6 * u + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(fmt(at)));
    ctx.part(t, { name: 'tick-label', index: i, kind: 'text' });
    svg.append(k, t);
  }
  // the band (with an arrowhead past the end for a ray) and the two end dots; a ray's far end is not drawn
  const xa = run === 'left' ? X0 - ext : X(a), xb = run === 'right' ? X1 + ext : X(z);
  const band = ctx.s('g', { class: 'ccr-nls-b', 'data-run': run });
  band.append(ctx.s('line', { x1: xa, x2: xb, y1: AY, y2: AY, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }));
  ctx.part(band, { name: 'band', index: 0, kind: 'figure' });
  under.append(band);
  // each drawn end: a dot (filled: in; open: left out) and its bracket over it, [ or ( on the left, ] or ) on the right
  const ends = [], marks = [];
  [[a, open[0], run !== 'left'], [z, open[1], run !== 'right']].forEach(([x, o, on], k) => {
    const c = ctx.s('circle', { class: 'ccr-nls-e', cx: X(x), cy: AY, r: 8 * u, 'data-open': o ? '' : null, 'data-ghost': on ? null : '' });
    ctx.part(c, { name: 'end', index: k, kind: 'figure', data: { value: x, open: !!o, radius: '50%' } });
    if (!on) c.style.display = 'none';
    ends.push(c);
    if (!on) return;
    const word = k === 0 ? `${o ? '(' : '['}${fmt(x)}` : `${fmt(x)}${o ? ')' : ']'}`;
    const t = ctx.s('text', { class: 'ccr-nls-t', x: X(x), y: AY - TK - 6 * u, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(word));
    ctx.part(t, { name: 'end-label', index: k, kind: 'text' });
    marks.push(t);
  });
  const gb = ctx.s('g', { 'data-ccr-band': '' });
  gb.append(...ends, ...marks);
  if (v.band === false) { gb.dataset.ccrOut = ''; under.dataset.ccrOut = ''; }
  svg.append(gb);
  ctx.el.append(svg);

  const nearest = (x) => Math.max(0, Math.min(n, Math.round((x - min) / step)));
  const idx = (d) => (d && typeof d === 'object' ? (Number.isInteger(d.index) ? d.index : nearest(num(d.value))) : nearest(num(d)));
  if (v.tap === 'pick') {
    const el = strip(ctx, svg, sc, W, H, [X0 - 20, AY - 15, X1 - X0 + 40, 30], svg.getAttribute('aria-label'), (p) => ctx.act('pick', { index: nearest(min + ((p.x - X0) / (X1 - X0)) * (max - min)) }));
    keys(el, n + 1, (i) => ctx.act('pick', { index: i }));
  }
  return {
    verbs: { pick: (d) => { const i = idx(d); return { value: { index: i, value: Number((min + i * step).toFixed(3)) }, target: { part: 'tick', index: i } }; } },
    candidates(verb, ans) {
      const i = idx(ans);
      return [i, i + 1, i - 1].filter((x) => x >= 0 && x <= n).slice(0, 3).map((index) => ({ index }));
    },
    reveal: (ans) => [{ part: 'tick', index: idx(ans) }],
    moves: {
      // spread: the end values are set first (a redraw gives the same picture), then the way there plays
      async spread(args = {}) {
        const next = {};
        for (const k of ['from', 'to', 'run']) if (args[k] !== undefined) next[k] = args[k];
        ctx.set({ ...next, band: true });
        const K = kit(ctx);
        if (K.reduced) return;
        const g = ctx.el.querySelector('[data-ccr-band]');
        if (!g) return;
        const dots = [...g.querySelectorAll('.ccr-nls-e')].filter((c) => !c.hasAttribute('data-ghost'));
        const bd = ctx.el.querySelector('.ccr-nls-b');
        const r = (v.run || 'between');
        const ln = bd && bd.querySelector('line');
        const ox = ln ? Number(ln.getAttribute(r === 'left' ? 'x2' : 'x1')) : 0;
        if (bd) { bd.style.opacity = '0'; Object.assign(bd.style, { transformBox: 'view-box', transformOrigin: `${ox}px ${AY}px` }); }
        K.sound('sound:pop');
        await Promise.all(dots.map((c) => K.done(K.anim(c, [{ opacity: 0, translate: `0 ${-K.X('drop')}px` }, { opacity: 1, translate: '0 0' }], { duration: K.D('enter'), easing: K.E('out') }))));
        if (!bd) return;
        bd.style.opacity = '';
        K.sound('sound:whoosh');
        await K.done(K.anim(bd, [{ scale: '0 1' }, { scale: '1 1' }], { duration: K.D('morph'), easing: K.E('move') }));
      },
    },
  };
}

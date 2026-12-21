// geo-tool - a geometry tool at work.
// Frames (model space, scaled whole into the slot): protractor 700 x 440, compass 700 x 630, set-square 700 x 460.
// Protractor: tick[i] is the direction i * 5 degrees from the right, counter-clockwise (37 ticks). The inner scale
// has 0 on the right, the outer 0 on the left (as on a real protractor). The scale in use is the one whose 0 lies on
// the base arm (arm right: inner, arm left: outer); with lit it is drawn in the hue and the other recedes. A tick's
// value is its reading on the scale in use. Parts body, tick, outer-label, inner-label (index = tick), arm[0 base, 1 turned], vertex.
// Compass: body (the compass), arc, centre, radius (the opening, dashed down to the ruler), tick[i] (every half cm), tick-label.
// Set-square: body, line (the given line), point (P), drawn (the line through P), tick, tick-label.
// Verbs: pick (a tick), place (compass: the opening goes to the tick; set-square: the set-square slides to it).
// Moves (packs/motion/kit.js): lay (protractor), swing { to } (compass), slide { to } (set-square).
// Each move writes its end values with ctx.set first, then plays the way there from the old pose.

import { kit } from '../../packs/motion/kit.js';

const FRAMES = { protractor: [700, 440], compass: [700, 630], 'set-square': [700, 460] };
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';
const OFF = { dx: 60, dy: -30, deg: -18 }; // the protractor's pose before it is laid

export const css = `
.ccr-gt{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-gt .ccr-gtt{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-gt .ccr-gtt[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-gt .ccr-gtt[data-lit]{color:var(--h-text);font-weight:var(--ccr-w-destination)}
.ccr-gt .ccr-gtt[data-dim]{color:var(--ccr-muted)}
.ccr-gt :is(.ccr-gtk,.ccr-gtg){fill:none;stroke-linecap:round;pointer-events:none}
.ccr-gt :is(.ccr-gtb,.ccr-gta,.ccr-gtl,.ccr-gtc,.ccr-gtp,.ccr-gtd){stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.ccr-gt :is(.ccr-gta,.ccr-gtl,.ccr-gtd){fill:none}
.ccr-board .ccr-gt .ccr-gtb${REST}{--p-fill:var(--ccr-surface);--p-edge:var(--ccr-body);--p-width:2}
.ccr-board .ccr-gt .ccr-gtb[data-sq]${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-base);--p-width:2.5}
.ccr-board .ccr-gt .ccr-gtb[data-leg]${REST}{--p-edge:var(--ccr-ink);--p-width:7}
.ccr-gt .ccr-gtb[data-leg]{fill:none}
.ccr-board .ccr-gt .ccr-gtk${REST}{--p-edge:var(--ccr-body);--p-width:1.5}
.ccr-board .ccr-gt .ccr-gtk[data-major]${REST}{--p-edge:var(--ccr-ink);--p-width:2.5}
.ccr-board .ccr-gt .ccr-gtl${REST}{--p-edge:var(--ccr-ink);--p-width:3}
.ccr-board .ccr-gt .ccr-gta${REST}{--p-edge:var(--h-base);--p-width:4}
.ccr-board .ccr-gt .ccr-gtd${REST}{--p-edge:var(--h-base);--p-width:4}
.ccr-board .ccr-gt .ccr-gtc${REST}{--p-fill:var(--ccr-ink);--p-edge:var(--ccr-ink);--p-width:2}
.ccr-board .ccr-gt .ccr-gtp${REST}{--p-fill:var(--h-base);--p-edge:var(--h-edge);--p-width:2}
.ccr-gt .ccr-gtg{stroke:var(--ccr-body);stroke-width:1.5;stroke-dasharray:5 5}
.ccr-gt .ccr-gtband{fill:var(--h-tint);stroke:none;pointer-events:none}
.ccr-gt .ccr-gtmove{transform-box:view-box}
.ccr-gt-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const n1 = (x) => String(Number(Number(x).toFixed(3)));
const pt = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
const clampN = (x, lo, hi, d) => { const n = Number(x); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant in FRAMES ? ctx.variant : 'protractor';
  const [W, H] = FRAMES[variant];
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const MT = ctx.modelText ? ctx.modelText() : 16;
  const fs = Math.max(16, Math.ceil(MT / sc));
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-gt');
  svg.dataset.v = variant;
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const S = (tag, a, ...k) => ctx.s(tag, a, ...k);
  const P = { fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' };
  const part = (el, name, index, kind, data, host = svg) => { ctx.part(el, { name, index, kind, ...(data ? { data } : {}) }); host.append(el); return el; };
  const label = (x, y, str, { anchor = 'middle', size = fs, big = false, lit = false, dim = false } = {}) =>
    S('text', { class: 'ccr-gtt', x, y, 'text-anchor': anchor, 'font-size': size, 'data-big': big ? '' : null, 'data-lit': lit ? '' : null, 'data-dim': dim ? '' : null }, ctx.text(str));

  const ticks = [];
  let near = () => 0, hitBox = null, aria = '', onPlace = null;

  // a cm ruler along y = top from x0, u model units a cm, ticks every half cm
  const ruler = (L, x0, u, top) => {
    part(S('rect', { class: 'ccr-gtb', x: x0 - 22, y: top, width: L * u + 44, height: 78, rx: 8, ...P }), 'body', 1, 'figure');
    for (let i = 0; i <= L * 2; i++) {
      const cm = i / 2, major = i % 2 === 0, x = x0 + cm * u;
      ticks.push({ x, y: top, value: cm });
      part(S('line', { class: 'ccr-gtk', x1: x, x2: x, y1: top, y2: top + (major ? 26 : 15), ...P, 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value: cm });
      if (major) part(label(x, top + 32 + fs * 0.8, n1(cm), { big: cm === 0 }), 'tick-label', i, 'text', { index: i });
    }
    near = (p) => Math.max(0, Math.min(L * 2, Math.round(((p.x - x0) / u) * 2)));
    hitBox = [x0 - 16, top - 30, L * u + 32, 70];
  };

  if (variant === 'protractor') {
    const cx = 350, cy = 340, R = 290, ang = clampN(v.angle, 0, 180, 60), left = v.arm === 'left', lit = v.lit !== false;
    const turned = left ? 180 - ang : ang;
    aria = `Protractor on an angle of ${ang} degrees, base arm on the ${left ? 'left' : 'right'}, read on the ${left ? 'outer' : 'inner'} scale`;
    const mover = S('g', { class: 'ccr-gtmove ccr-gtpro', style: `transform-origin:${cx}px ${cy}px` });
    const pose = S('g', { transform: v.laid === false ? `translate(${OFF.dx} ${OFF.dy}) rotate(${OFF.deg} ${cx} ${cy})` : null });
    mover.append(pose); svg.append(mover);
    part(S('path', { class: 'ccr-gtb', d: `M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}Z`, ...P, 'fill-opacity': 0.82 }), 'body', 0, 'figure', null, pose);
    // the band of the scale in use
    if (lit) {
      const r1 = left ? R - 22 : R - 64, r2 = left ? R - 60 : R - 100;
      pose.append(S('path', { class: 'ccr-gtband', d: `M${cx - r1} ${cy}A${r1} ${r1} 0 0 1 ${cx + r1} ${cy}H${cx + r2}A${r2} ${r2} 0 0 0 ${cx - r2} ${cy}Z`, 'fill-opacity': 0.7 }));
    }
    for (let i = 0; i <= 36; i++) {
      const th = i * 5, major = i % 2 === 0, value = left ? 180 - th : th;
      const [x1, y1] = pt(cx, cy, R, th), [x2, y2] = pt(cx, cy, R - (major ? 20 : 11), th);
      ticks.push({ x: x1, y: y1, value });
      part(S('line', { class: 'ccr-gtk', x1, y1, x2, y2, ...P, 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value }, pose);
      if (major) {
        const [ox, oy] = pt(cx, cy, R - 22 - fs * 0.75, th), [ix, iy] = pt(cx, cy, R - 64 - fs * 0.75, th);
        part(label(ox, oy + fs * 0.34, String(180 - th), { size: fs, lit: lit && left, dim: lit && !left }), 'outer-label', i, 'text', { index: i }, pose);
        part(label(ix, iy + fs * 0.34, String(th), { size: fs, lit: lit && !left, dim: lit && left }), 'inner-label', i, 'text', { index: i }, pose);
      }
    }
    pose.append(S('line', { class: 'ccr-gtg', x1: cx, y1: cy, x2: cx, y2: cy - R + 110 }));
    // the angle: arms over the protractor so they read through it
    part(S('line', { class: 'ccr-gtl', x1: cx, y1: cy, x2: left ? 20 : 680, y2: cy, ...P }), 'arm', 0, 'figure');
    const [ax, ay] = pt(cx, cy, 330, turned);
    part(S('line', { class: 'ccr-gtl', x1: cx, y1: cy, x2: ax, y2: ay, ...P }), 'arm', 1, 'figure');
    part(S('circle', { class: 'ccr-gtc', cx, cy, r: 7, ...P }), 'vertex', 0, 'figure');
    near = (p) => { let a = (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI; a = a < -90 ? 180 : Math.max(0, Math.min(180, a)); return Math.round(a / 5); };
    hitBox = [cx - R, cy - R, 2 * R, R + 10];
  } else if (variant === 'compass') {
    const L = Math.round(clampN(v.length, 5, 10, 8)), u = 44, ox = 236, oy = 280, top = 540;
    const r = clampN(v.radius, 0.5, Math.min(5, L), 3), sw = Math.round(clampN(v.sweep, 0, 360, 360)), R = r * u;
    aria = `Compass opened to ${r} cm, ${sw >= 360 ? 'a whole circle' : `an arc of ${sw} degrees`} drawn round the centre`;
    ruler(L, ox, u, top);
    // the opening: dashed down from the centre and the pencil's start to the ruler
    const guide = S('g', {});
    guide.append(S('line', { class: 'ccr-gtg', x1: ox, y1: oy, x2: ox, y2: top }), S('line', { class: 'ccr-gtg', x1: ox + R, y1: oy, x2: ox + R, y2: top }));
    svg.append(guide);
    part(S('line', { class: 'ccr-gtd', x1: ox, y1: oy, x2: ox + R, y2: oy, ...P, 'stroke-dasharray': '10 8' }), 'radius', 0, 'figure', { value: r });
    if (sw > 0) {
      const [ex, ey] = pt(ox, oy, R, sw);
      const d = sw >= 360 ? `M${ox + R} ${oy}A${R} ${R} 0 1 0 ${ox - R} ${oy}A${R} ${R} 0 1 0 ${ox + R} ${oy}` : `M${ox + R} ${oy}A${R} ${R} 0 ${sw > 180 ? 1 : 0} 0 ${ex} ${ey}`;
      part(S('path', { class: 'ccr-gta', d, ...P, pathLength: sw }), 'arc', 0, 'figure', { sweep: sw });
    }
    part(S('circle', { class: 'ccr-gtc', cx: ox, cy: oy, r: 6, ...P }), 'centre', 0, 'figure');
    // the compass, drawn at rest along the opening, turned to the end of the arc
    const mover = S('g', { class: 'ccr-gtmove ccr-gtspin', style: `transform-origin:${ox}px ${oy}px` });
    const pose = S('g', { transform: `rotate(${-(sw % 360)} ${ox} ${oy})` });
    const hx = ox + R / 2, hy = oy - 170;
    const body = S('path', { class: 'ccr-gtb', 'data-leg': '', d: `M${ox} ${oy}L${ox + 6} ${oy - 22}L${hx - 6} ${hy + 10}M${hx + 6} ${hy + 10}L${ox + R - 8} ${oy - 24}L${ox + R} ${oy}`, ...P });
    pose.append(S('path', { class: 'ccr-gtc', d: `M${hx - 4} ${hy - 4}V${hy - 46}H${hx + 4}V${hy - 4}Z`, fill: 'var(--ccr-ink)' }), S('circle', { class: 'ccr-gtc', cx: hx, cy: hy + 4, r: 12, fill: 'var(--ccr-surface)', stroke: 'var(--ccr-ink)', 'stroke-width': 3 }));
    part(body, 'body', 0, 'figure', null, pose);
    pose.append(S('circle', { class: 'ccr-gtband', cx: ox + R, cy: oy, r: 6, style: 'fill:var(--h-base)' }));
    mover.append(pose); svg.append(mover);
    onPlace = (i) => ctx.set({ radius: Math.max(0.5, ticks[i].value) });
  } else {
    const L = Math.round(clampN(v.length, 5, 10, 8)), x0 = 50, u = 440 / L, base = 330, par = v.task === 'parallel';
    const X = (cm) => x0 + cm * u, at = clampN(v.at, 0, L, 1), p = clampN(v.point, 0, L, 5);
    aria = `Set-square on a ruler at ${at} cm, to draw a ${par ? 'parallel' : 'perpendicular'} line through P at ${p} cm`;
    // a line at 45 degrees up from (x, base), or upright, cut to the frame
    const line = (x) => (par ? [x - 20, base + 20, Math.min(690, x + 300), base - Math.min(690 - x, 300)] : [x, base, x, 36]);
    if (par) { const [x1, y1, x2, y2] = line(X(0)); part(S('line', { class: 'ccr-gtl', x1, y1, x2, y2, ...P }), 'line', 0, 'figure'); }
    else part(S('line', { class: 'ccr-gtl', x1: 16, y1: base, x2: 684, y2: base, ...P }), 'line', 0, 'figure');
    ruler(L, x0, u, base + 6);
    const px = par ? X(p) + 120 : X(p), py = par ? base - 120 : 120;
    if (v.drawn) { const [x1, y1, x2, y2] = line(X(p)); part(S('line', { class: 'ccr-gtd', x1, y1, x2, y2, ...P }), 'drawn', 0, 'figure'); }
    const mover = S('g', { class: 'ccr-gtmove ccr-gtsq' }), x = X(at);
    const tri = par ? `M${x} ${base}H${x + 200}V${base - 200}Z M${x + 150} ${base - 24}H${x + 176}V${base - 50}` : `M${x} ${base}H${x + 170}L${x} ${base - 250}Z M${x + 24} ${base - 24}V${base - 50}H${x + 50}`;
    part(S('path', { class: 'ccr-gtb', 'data-sq': '', d: tri, ...P, 'fill-opacity': 0.85 }), 'body', 0, 'figure', { value: at }, mover);
    svg.append(mover);
    part(S('circle', { class: 'ccr-gtp', cx: px, cy: py, r: 9, ...P }), 'point', 0, 'figure', { value: p });
    svg.append(label(px - 18, py - 10, 'P', { anchor: 'end', big: true }));
    onPlace = (i) => ctx.set({ at: ticks[i].value });
  }
  svg.setAttribute('aria-label', aria);
  ctx.el.append(svg);

  const toModel = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const q = svg.createSVGPoint();
    q.x = e.clientX; q.y = e.clientY;
    return q.matrixTransform(m.inverse());
  };
  const tapVerb = v.tap === 'pick' || (v.tap === 'place' && onPlace) ? v.tap : null;
  if (tapVerb && hitBox) {
    const offx = (ctx.box.w - W * sc) / 2, offy = (ctx.box.h - H * sc) / 2, [hx, hy, hw, hh] = hitBox;
    const area = ctx.h('div', { class: 'ccr-gt-hit', role: 'slider', tabindex: '0', 'aria-label': aria, 'data-ccr-hit': '' });
    Object.assign(area.style, {
      left: `${offx + hx * sc}px`, width: `max(var(--ccr-hit), ${hw * sc}px)`,
      top: `calc(${offy + (hy + hh / 2) * sc}px - max(var(--ccr-hit), ${hh * sc}px) / 2)`, height: `max(var(--ccr-hit), ${hh * sc}px)`,
    });
    let cur = 0, down = false;
    area.addEventListener('pointerdown', (e) => { down = true; try { area.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    area.addEventListener('pointerup', (e) => {
      if (!down) return;
      down = false;
      const q = toModel(e);
      if (!q) return;
      cur = near(q);
      ctx.act(tapVerb, { index: cur });
    });
    area.addEventListener('pointercancel', () => { down = false; });
    area.addEventListener('keydown', (e) => {
      const fwd = ['ArrowRight', 'ArrowUp'].includes(e.key), back = ['ArrowLeft', 'ArrowDown'].includes(e.key);
      if (!fwd && !back && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!fwd && !back) { ctx.act(tapVerb, { index: cur }); return; }
      cur = Math.max(0, Math.min(ticks.length - 1, cur + (fwd ? 1 : -1)));
    });
    ctx.el.append(area);
  }

  const nearValue = (val) => ticks.reduce((b, t, i) => (Math.abs(t.value - val) < Math.abs(ticks[b].value - val) ? i : b), 0);
  const indexOf = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index : nearValue(Number(a.value))) : nearValue(Number(a)));
  const tick = (i) => ({ index: i, value: ticks[i].value });
  const K = () => kit(ctx);
  const sel = (c) => ctx.el.querySelector(`.ccr-gt ${c}`);

  return {
    verbs: {
      pick(detail = {}) {
        const i = indexOf(detail);
        return { value: tick(i), target: { part: 'tick', index: i } };
      },
      place(detail = {}) {
        const i = indexOf(detail);
        if (onPlace) onPlace(i);
        return { value: tick(i), target: { part: 'tick', index: i } };
      },
    },
    candidates(verb, ans) {
      const right = indexOf(ans);
      const gap = (a, b) => Math.hypot(ticks[a].x - ticks[b].x, ticks[a].y - ticks[b].y);
      const far = [];
      // on a protractor the classic wrong try is the other scale's reading (180 - the angle)
      if (variant === 'protractor' && ticks.length - 1 - right !== right) far.push(ticks.length - 1 - right);
      for (let o = 1; o < ticks.length && far.length < 2; o++) for (const k of [right + o, right - o]) if (k >= 0 && k < ticks.length && far.length < 2 && !far.includes(k) && gap(k, right) >= 34 && far.every((f) => gap(k, f) >= 34)) far.push(k);
      return [{ index: right }, ...far.map((index) => ({ index }))];
    },
    reveal(answer) {
      return [{ part: 'tick', index: indexOf(answer) }];
    },
    moves: {
      // lay: the protractor slides and turns from beside the angle onto its vertex and base arm
      async lay() {
        if (variant !== 'protractor' || v.laid !== false) return;
        const k = K();
        ctx.set({ laid: true });
        if (k.reduced) return;
        const el = sel('.ccr-gtpro');
        if (!el) return;
        k.sound('sound:whoosh');
        await k.done(k.anim(el, [{ translate: `${OFF.dx}px ${OFF.dy}px`, rotate: `${OFF.deg}deg` }, { translate: '0px 0px', rotate: '0deg' }], { duration: k.D('draw'), easing: k.E('move') }));
      },
      // swing: the compass turns round its needle and the pencil draws the arc on to `to` degrees
      async swing(args = {}) {
        if (variant !== 'compass') return;
        const to = Math.round(Number(args.to));
        if (!Number.isFinite(to)) return;
        const end = Math.max(0, Math.min(360, to)), from = Math.round(clampN(v.sweep, 0, 360, 360)), k = K();
        const start = from >= end ? 0 : from;
        ctx.set({ sweep: end });
        if (k.reduced || start === end) return;
        const ms = k.D('draw') * Math.min(3, 1 + (end - start) / 180);
        const arc = sel('.ccr-gta'), spin = sel('.ccr-gtspin');
        k.sound('sound:whoosh');
        await Promise.all([
          arc ? k.done(k.anim(arc, [{ strokeDasharray: `${start} 360` }, { strokeDasharray: `${end} 0` }], { duration: ms, easing: k.E('move') })) : null,
          spin ? k.done(k.anim(spin, [{ rotate: `${end - start}deg` }, { rotate: '0deg' }], { duration: ms, easing: k.E('move') })) : null,
        ]);
      },
      // slide: the set-square slides along the ruler to `to` cm
      async slide(args = {}) {
        if (variant !== 'set-square') return;
        const L = Math.round(clampN(v.length, 5, 10, 8)), to = clampN(args.to, 0, L, NaN);
        if (!Number.isFinite(to)) return;
        const from = clampN(v.at, 0, L, 1), k = K();
        ctx.set({ at: to });
        if (k.reduced || from === to) return;
        const el = sel('.ccr-gtsq');
        if (!el) return;
        await k.done(k.anim(el, [{ translate: `${((from - to) * 440) / L}px 0px` }, { translate: '0px 0px' }], { duration: k.D('draw'), easing: k.E('move') }));
      },
    },
  };
}

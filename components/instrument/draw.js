// instrument - a measuring instrument the learner reads.
// Frames (model space, scaled whole into the slot): ruler 700 x 270, jug 440 x 340, scale 440 x 340, clock 340 x 340.
// Parts: body, tick[i] (every tick in reading order), tick-label[i] (index = its tick), and per variant
// object, mark (ruler), liquid (jug), pointer (scale), hand[0 hour, 1 minute] (clock), unit (the unit word).
// Verbs: place (ruler: the mark goes to the nearest tick), pick (a tick). Taps land on an HTML hit area
// (data-ccr-hit, at least the band's hit size) and snap to the nearest tick.
// Moves (packs/motion/kit.js): fill { to } (jug), swing { to } (scale), turn { hour, minute } (clock, forward).
// Each move writes its end values with ctx.set first, then plays the way there from the old pose.

import { kit } from '../../packs/motion/kit.js';

const FRAMES = { ruler: [700, 270], jug: [440, 340], scale: [440, 340], clock: [340, 340] };
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-in{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-in .ccr-int{fill:currentColor;color:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-in .ccr-int[data-big]{font-weight:var(--ccr-w-destination)}
.ccr-in :is(.ccr-ink,.ccr-ing){fill:none;stroke-linecap:round;pointer-events:none}
.ccr-in .ccr-inb,.ccr-in .ccr-inl,.ccr-in .ccr-ino,.ccr-in .ccr-inm,.ccr-in .ccr-inp,.ccr-in .ccr-inh{stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.ccr-in .ccr-inp,.ccr-in .ccr-inh{fill:none}
.ccr-board .ccr-in .ccr-inb${REST}{--p-fill:var(--ccr-surface);--p-edge:var(--ccr-body);--p-width:2}
.ccr-board .ccr-in .ccr-ink${REST}{--p-edge:var(--ccr-body);--p-width:1.5}
.ccr-board .ccr-in .ccr-ink[data-major]${REST}{--p-edge:var(--ccr-ink);--p-width:2.5}
.ccr-board .ccr-in .ccr-inl${REST}{--p-fill:var(--h-tint);--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-in .ccr-ino${REST}{--p-fill:var(--h-base);--p-edge:var(--h-edge);--p-width:2}
.ccr-board .ccr-in .ccr-inm${REST}{--p-fill:var(--h-base);--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-in .ccr-inp${REST}{--p-edge:var(--h-base);--p-width:5}
.ccr-board .ccr-in .ccr-inh${REST}{--p-edge:var(--ccr-ink);--p-width:9}
.ccr-board .ccr-in .ccr-inh[data-min]${REST}{--p-edge:var(--h-base);--p-width:5}
.ccr-in .ccr-inm[data-ghost]{opacity:0}
.ccr-in .ccr-ing{stroke:var(--ccr-body);stroke-width:1.5;stroke-dasharray:4 4}
.ccr-in .ccr-inhub{fill:var(--ccr-ink)}
.ccr-in .ccr-inspin{transform-box:view-box}
.ccr-in-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const n1 = (x) => String(Number(Number(x).toFixed(3)));
const polar = (cx, cy, r, deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];

export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant in FRAMES ? ctx.variant : 'ruler';
  const [W, H] = FRAMES[variant];
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const MT = ctx.modelText ? ctx.modelText() : 16;
  const fs = Math.max(16, Math.ceil(MT / sc));
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-in');
  svg.dataset.v = variant;
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  const S = (tag, a, ...k) => ctx.s(tag, a, ...k);
  const add = (el, name, index, kind, data) => { ctx.part(el, { name, index, kind, ...(data ? { data } : {}) }); svg.append(el); return el; };
  const label = (x, y, str, { anchor = 'middle', size = fs, big = false } = {}) =>
    S('text', { class: 'ccr-int', x, y, 'text-anchor': anchor, 'font-size': size, 'data-big': big ? '' : null }, ctx.text(str));

  // ticks: { at (model point), value } in reading order; near(p) -> nearest tick index for a model point
  const ticks = [];
  let near = () => 0, hitBox = null, aria = '';
  let markEl = null, moveMark = () => {};

  if (variant === 'ruler') {
    const L = v.length ?? 10, per = v.mm === false ? 1 : 10, X0 = 40, X1 = 660, top = 128;
    const X = (cm) => X0 + (cm / L) * (X1 - X0);
    aria = `Ruler from 0 to ${L} cm`;
    add(S('rect', { class: 'ccr-inb', x: 16, y: top, width: 668, height: 112, rx: 8, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }), 'body', 0, 'figure');
    const ob = Array.isArray(v.object) && v.object.length === 2 ? v.object.map(Number) : null;
    if (ob && ob.every(Number.isFinite)) {
      const [a, b] = [Math.min(...ob), Math.max(...ob)].map((c) => Math.max(0, Math.min(L, c)));
      const xa = X(a), xb = X(b), tip = Math.min(26, (xb - xa) / 3);
      add(S('path', { class: 'ccr-ino', d: `M${xa} 62H${xb - tip}L${xb} 86L${xb - tip} 110H${xa}Z`, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }), 'object', 0, 'figure', { from: a, to: b });
      for (const x of [xa, xb]) svg.append(S('line', { class: 'ccr-ing', x1: x, x2: x, y1: 110, y2: top }));
    }
    for (let i = 0; i <= L * per; i++) {
      const cm = i / per, major = i % per === 0, half = per === 10 && i % 5 === 0 && !major;
      const x = X(cm), len = major ? 34 : half ? 22 : 13;
      ticks.push({ x, y: top, value: Number(cm.toFixed(1)) });
      add(S('line', { class: 'ccr-ink', x1: x, x2: x, y1: top, y2: top + len, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value: ticks[i].value });
      if (major) add(label(x, top + 40 + fs * 0.86, n1(cm), { big: cm === 0 }), 'tick-label', i, 'text', { index: i });
    }
    add(label(676, top + 100, 'cm', { anchor: 'end' }), 'unit', 0, 'text');
    const mk = Number(v.mark ?? -1), ghost = !(mk >= 0) && v.tap === 'place';
    if (mk >= 0 || ghost) {
      const m0 = ghost ? 0 : mk;
      markEl = add(S('path', { class: 'ccr-inm', d: 'M-11 -20H11L0 0Z', transform: `translate(${X(m0)} ${top})`, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-ghost': ghost ? '' : null }), 'mark', 0, 'figure', { value: m0 });
      moveMark = (cm) => { markEl.setAttribute('transform', `translate(${X(cm)} ${top})`); delete markEl.dataset.ghost; };
    }
    near = (p) => Math.max(0, Math.min(ticks.length - 1, Math.round(((p.x - X0) / (X1 - X0)) * L * per)));
    hitBox = [X0 - 16, top - 30, X1 - X0 + 32, 70];
  } else if (variant === 'jug') {
    const cap = v.capacity ?? 1000, step = v.step ?? 100, every = v.every ?? 2, lt = !!v.litres;
    const B = 304, T = 74, Y = (ml) => B - (ml / cap) * (B - T), n = Math.round(cap / step);
    aria = `Measuring jug to ${cap} ml, filled to ${v.level ?? 0} ml`;
    const clipId = `ccr-in-${Math.random().toString(36).slice(2, 9)}`;
    svg.append(S('defs', {}, S('clipPath', { id: clipId }, S('path', { d: `M150 40V${B + 4}Q150 316 164 316H316Q330 316 330 ${B + 4}V40Z` }))));
    add(S('path', { class: 'ccr-inb', d: `M150 40V${B + 4}Q150 316 164 316H316Q330 316 330 ${B + 4}V40Z`, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }), 'body', 0, 'figure');
    svg.append(S('path', { d: 'M330 40L346 26M150 40L140 32M330 92C384 92 384 224 330 228', fill: 'none', stroke: 'var(--ccr-body)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    const lv = Math.max(0, Math.min(cap, Number(v.level ?? 0)));
    const liq = S('rect', { class: 'ccr-inl', x: 150, y: T, width: 180, height: 250, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', transform: `translate(0 ${Y(lv) - T})` });
    ctx.part(liq, { name: 'liquid', index: 0, kind: 'figure', data: { value: lv } });
    svg.append(S('g', { 'clip-path': `url(#${clipId})` }, liq));
    for (let i = 0; i <= n; i++) {
      const ml = i * step, major = i % every === 0 || i === n, y = Y(ml);
      ticks.push({ x: 150, y, value: ml });
      add(S('line', { class: 'ccr-ink', x1: 150, x2: 150 + (major ? 30 : 16), y1: y, y2: y, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value: ml });
      if (major) add(label(128, y + fs * 0.34, lt ? n1(ml / 1000) : String(ml), { big: ml === 0 }), 'tick-label', i, 'text', { index: i });
    }
    add(label(128, 30 - fs * 0.1, lt ? 'l' : 'ml', { anchor: 'end' }), 'unit', 0, 'text');
    near = (p) => Math.max(0, Math.min(n, Math.round(((B - p.y) / (B - T)) * n)));
    hitBox = [60, T - 24, 140, B - T + 48];
  } else if (variant === 'scale') {
    const M = v.max ?? 5, P = v.parts ?? 5, g = v.unit === 'g', cx = 220, cy = 204, R = 112;
    const A = (val) => -135 + (270 * val) / M;
    const rd = Math.max(0, Math.min(M, Number(v.reading ?? 0)));
    aria = `Dial scale to ${g ? M * 100 : M} ${g ? 'g' : 'kg'}, pointer at ${g ? Math.round(rd * 100) : rd}`;
    add(S('path', { class: 'ccr-inb', d: 'M120 30H320Q330 30 330 40V44Q330 52 320 52H232V62H208V52H120Q110 52 110 44V40Q110 30 120 30ZM90 62H350Q374 62 374 86V310Q374 330 354 330H86Q66 330 66 310V86Q66 62 90 62Z', fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }), 'body', 0, 'figure');
    svg.append(S('circle', { cx, cy, r: R + 8, fill: 'none', stroke: 'var(--ccr-body)', 'stroke-width': 1.5 }));
    for (let i = 0; i <= M * P; i++) {
      const val = i / P, major = i % P === 0, half = P % 2 === 0 && i % (P / 2) === 0 && !major;
      const [x1, y1] = polar(cx, cy, R, A(val)), [x2, y2] = polar(cx, cy, R - (major ? 20 : half ? 14 : 8), A(val));
      ticks.push({ x: x1, y: y1, value: g ? Math.round(val * 100) : Number(val.toFixed(3)) });
      add(S('line', { class: 'ccr-ink', x1, y1, x2, y2, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value: ticks[i].value });
      if (major) { const [lx, ly] = polar(cx, cy, R - 20 - fs * 0.95, A(val)); add(label(lx, ly + fs * 0.34, g ? String(val * 100) : String(val), { big: val === 0 }), 'tick-label', i, 'text', { index: i }); }
    }
    add(label(cx, cy + R * 0.6 + fs * 0.34, g ? 'g' : 'kg', { big: true }), 'unit', 0, 'text');
    const [px, py] = polar(cx, cy, R - 10, 0);
    const spin = S('g', { class: 'ccr-inspin', style: `transform-origin:${cx}px ${cy}px` }), turned = S('g', { transform: `rotate(${A(rd)} ${cx} ${cy})` });
    spin.append(turned);
    const ptr = S('path', { class: 'ccr-inp', d: `M${cx} ${cy + 18}L${px} ${py}`, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' });
    ctx.part(ptr, { name: 'pointer', index: 0, kind: 'figure', data: { value: rd } });
    turned.append(ptr);
    svg.append(spin, S('circle', { class: 'ccr-inhub', cx, cy, r: 9 }));
    near = (p) => { let a = (Math.atan2(p.x - cx, cy - p.y) * 180) / Math.PI; a = Math.max(-135, Math.min(135, a)); return Math.round(((a + 135) / 270) * M * P); };
    hitBox = [cx - R - 10, cy - R - 10, 2 * R + 20, 2 * R + 20];
  } else {
    const cx = 170, cy = 170, R = 150, h = ((v.hour ?? 3) - 1) % 12 + 1, m = v.minute ?? 0;
    aria = `Clock showing ${h}:${String(m).padStart(2, '0')}`;
    add(S('circle', { class: 'ccr-inb', cx, cy, r: R, fill: 'var(--p-fill)', stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)' }), 'body', 0, 'figure');
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0, [x1, y1] = polar(cx, cy, R - 8, i * 6), [x2, y2] = polar(cx, cy, R - (major ? 24 : 15), i * 6);
      ticks.push({ x: x1, y: y1, value: i });
      add(S('line', { class: 'ccr-ink', x1, y1, x2, y2, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-major': major ? '' : null }), 'tick', i, 'figure', { index: i, value: i });
      if (major) { const nf = Math.max(fs, 22), [lx, ly] = polar(cx, cy, R - 30 - nf * 0.7, i * 6); add(label(lx, ly + nf * 0.36, String(i / 5 || 12), { size: nf, big: true }), 'tick-label', i, 'text', { index: i }); }
    }
    const hand = (k, deg, len) => {
      const g = S('g', { class: 'ccr-inspin', style: `transform-origin:${cx}px ${cy}px` }), t = S('g', { transform: `rotate(${deg} ${cx} ${cy})` });
      const p = S('path', { class: 'ccr-inh', d: `M${cx} ${cy + 14}V${cy - len}`, stroke: 'var(--p-edge)', 'stroke-width': 'var(--p-width)', 'data-min': k ? '' : null });
      ctx.part(p, { name: 'hand', index: k, kind: 'figure' });
      t.append(p); g.append(t); svg.append(g);
    };
    hand(0, ((h % 12) + m / 60) * 30, 60);
    hand(1, m * 6, 90);
    svg.append(S('circle', { class: 'ccr-inhub', cx, cy, r: 9 }));
    near = (p) => ((Math.round((((Math.atan2(p.x - cx, cy - p.y) * 180) / Math.PI + 360) % 360) / 6) % 60) + 60) % 60;
    hitBox = [cx - R, cy - R, 2 * R, 2 * R];
  }
  svg.setAttribute('aria-label', aria);
  ctx.el.append(svg);

  // the tap area (HTML, so the hit size follows --ccr-hit in board units)
  const toModel = (e) => {
    const mtx = svg.getScreenCTM();
    if (!mtx) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(mtx.inverse());
  };
  const tapVerb = (v.tap === 'place' && variant === 'ruler') || v.tap === 'pick' ? v.tap : null;
  if (tapVerb && hitBox) {
    const ox = (ctx.box.w - W * sc) / 2, oy = (ctx.box.h - H * sc) / 2, [hx, hy, hw, hh] = hitBox;
    const area = ctx.h('div', { class: 'ccr-in-hit', role: 'slider', tabindex: '0', 'aria-label': aria, 'data-ccr-hit': '' });
    Object.assign(area.style, {
      left: `${ox + hx * sc}px`, width: `max(var(--ccr-hit), ${hw * sc}px)`,
      top: `calc(${oy + (hy + hh / 2) * sc}px - max(var(--ccr-hit), ${hh * sc}px) / 2)`, height: `max(var(--ccr-hit), ${hh * sc}px)`,
    });
    let cur = 0, down = false;
    area.addEventListener('pointerdown', (e) => { down = true; try { area.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    area.addEventListener('pointermove', (e) => { if (down && tapVerb === 'place') { const p = toModel(e); if (p) moveMark(ticks[near(p)].value); } });
    area.addEventListener('pointerup', (e) => {
      if (!down) return;
      down = false;
      const p = toModel(e);
      if (!p) return;
      cur = near(p);
      if (tapVerb === 'place') moveMark(ticks[cur].value);
      ctx.act(tapVerb, { index: cur });
    });
    area.addEventListener('pointercancel', () => { down = false; });
    area.addEventListener('keydown', (e) => {
      const fwd = ['ArrowRight', 'ArrowUp'].includes(e.key), back = ['ArrowLeft', 'ArrowDown'].includes(e.key);
      if (!fwd && !back && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!fwd && !back) { ctx.act(tapVerb, { index: cur }); return; }
      cur = Math.max(0, Math.min(ticks.length - 1, cur + (fwd ? 1 : -1)));
      if (tapVerb === 'place') moveMark(ticks[cur].value);
    });
    ctx.el.append(area);
  }

  const nearValue = (val) => ticks.reduce((b, t, i) => (Math.abs(t.value - val) < Math.abs(ticks[b].value - val) ? i : b), 0);
  const indexOf = (a) => {
    if (a && typeof a === 'object') return Number.isInteger(a.index) ? a.index : nearValue(Number(a.value));
    return nearValue(Number(a));
  };
  const tick = (i) => ({ index: i, value: ticks[i].value });
  const K = () => kit(ctx);
  // play a turn of the redrawn element at sel: from `deg` back to where it is drawn, round its centre
  const spinFrom = (k, sel, deg, cx, cy, ms) => {
    const el = ctx.el.querySelectorAll(sel)[0];
    if (!el || !deg) return Promise.resolve();
    return k.done(k.anim(el, [{ rotate: `${deg}deg` }, { rotate: '0deg' }], { duration: ms, easing: k.E('move') }));
  };

  return {
    verbs: {
      place(detail = {}) {
        const i = indexOf(detail);
        moveMark(ticks[i].value);
        v.mark = ticks[i].value;
        return { value: tick(i), target: { part: markEl ? 'mark' : 'tick', index: markEl ? 0 : i } };
      },
      pick(detail = {}) {
        const i = indexOf(detail);
        return { value: tick(i), target: { part: 'tick', index: i } };
      },
    },
    candidates(verb, ans) {
      const right = indexOf(ans);
      // wrong tries far enough apart that their marks do not touch (34 model units at least)
      const gap = (k) => Math.hypot(ticks[k].x - ticks[right].x, ticks[k].y - ticks[right].y);
      const far = [];
      for (let o = 1; o < ticks.length && far.length < 2; o++) for (const k of [right + o, right - o]) if (k >= 0 && k < ticks.length && far.length < 2 && gap(k) >= 34 && far.every((f) => Math.hypot(ticks[k].x - ticks[f].x, ticks[k].y - ticks[f].y) >= 34)) far.push(k);
      const wrong = far;
      return [{ index: right }, ...wrong.map((index) => ({ index }))];
    },
    reveal(answer) {
      return [{ part: 'tick', index: indexOf(answer) }];
    },
    moves: {
      // fill: the liquid rises or falls to `to` ml
      async fill(args = {}) {
        if (variant !== 'jug') return;
        const cap = v.capacity ?? 1000, to = Math.max(0, Math.min(cap, Number(args.to)));
        if (!Number.isFinite(to)) return;
        const from = Math.max(0, Math.min(cap, Number(v.level ?? 0))), k = K();
        ctx.set({ level: to });
        if (k.reduced || from === to) return;
        const el = ctx.el.querySelector('.ccr-inl');
        const dy = ((to - from) / cap) * 230;
        k.sound('sound:whoosh');
        await k.done(k.anim(el, [{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: k.D('draw'), easing: k.E('move') }));
      },
      // swing: the pointer swings round the dial to `to`
      async swing(args = {}) {
        if (variant !== 'scale') return;
        const M = v.max ?? 5, to = Math.max(0, Math.min(M, Number(args.to)));
        if (!Number.isFinite(to)) return;
        const from = Math.max(0, Math.min(M, Number(v.reading ?? 0))), k = K();
        ctx.set({ reading: to });
        if (k.reduced) return;
        await spinFrom(k, '.ccr-in .ccr-inspin', (-270 * (to - from)) / M, 220, 204, k.D('draw'));
      },
      // turn: both hands turn forward (clockwise) to the new time, the hour hand at a twelfth of the minute hand
      async turn(args = {}) {
        if (variant !== 'clock') return;
        const h = Number(args.hour), m = Number(args.minute ?? 0);
        if (!Number.isInteger(h) || !Number.isInteger(m)) return;
        const was = (((v.hour ?? 3) % 12) * 60) + (v.minute ?? 0), now = ((h % 12) * 60) + m;
        const dm = (((now - was) % 720) + 720) % 720, k = K();
        ctx.set({ hour: h, minute: m });
        if (k.reduced || !dm) return;
        const ms = k.D('draw') * Math.min(3, 1 + dm / 120);
        const g = ctx.el.querySelectorAll('.ccr-in .ccr-inspin');
        await Promise.all([[g[0], dm * 0.5], [g[1], dm * 6]].map(([el, deg]) => {
          if (!el) return null;
          return k.done(k.anim(el, [{ rotate: `${-deg}deg` }, { rotate: '0deg' }], { duration: ms, easing: k.E('move') }));
        }));
      },
    },
  };
}

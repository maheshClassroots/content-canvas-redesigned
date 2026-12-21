// zoom-line - a line in ten parts; a part opens onto a line below, in ten again (up to four lines).
// Frame: 760 wide; the height follows the planned lines (a number band on top when `number` is given).
// Exact labels: every value is kept in whole thousandths (integers), so 3.4 + 7 x 0.01 is 3.47, never 3.4699.
// Parts: line[r] (axis), tick[11r + k], tick-label[11r + k], piece[10r + k], join[2r + side], glass[r] (the round
// button on an opened part), point, leader, mark (the point's pill), number, digit (the lit one).
// Rest look by value only: the opened part keeps its hue, earlier lines rest in the muted ink (rungs).
// Verbs: pick (tap a part of the last line), place (tap snaps the point to the nearest tick of the last line).
// Move: zoom { part, tap } - the part lights, the glass lifts out of its button, the joins draw in, the new line
// rises in under it and the line above fades. It writes its end values (ctx.set) first.
import { kit } from '../../packs/motion/kit.js';

const W = 760, X0 = 60, X1 = 700, RH = 150, NUM = 70, ABOVE = 74, BELOW = 54;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-zl{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-zl .ccr-zl-t{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label)}
.ccr-zl [data-far] .ccr-zl-t{fill:var(--ccr-muted)}
.ccr-zl .ccr-zl-n{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-numeral)}
.ccr-zl .ccr-zl-n .ccr-zl-lit{fill:var(--h-text)}
.ccr-zl :is(.ccr-zl-a,.ccr-zl-k,.ccr-zl-j,.ccr-zl-l){fill:none;stroke-linecap:round;pointer-events:none}
.ccr-board .ccr-zl .ccr-zl-a${REST}{--p-edge:var(--ccr-body);--p-width:2.5}
.ccr-board .ccr-zl .ccr-zl-k${REST}{--p-edge:var(--ccr-body);--p-width:2}
.ccr-board .ccr-zl [data-far] :is(.ccr-zl-a,.ccr-zl-k)${REST}{--p-edge:var(--ccr-muted)}
.ccr-board .ccr-zl .ccr-zl-p${REST}{--p-fill:var(--ccr-surface);--p-width:0;fill-opacity:0}
.ccr-board .ccr-zl .ccr-zl-p[data-open]${REST}{--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:2;fill-opacity:1}
.ccr-board .ccr-zl .ccr-zl-j${REST}{--p-edge:var(--h-base);--p-width:2}
.ccr-zl .ccr-zl-j,.ccr-zl .ccr-zl-l{stroke-dasharray:7 6}
.ccr-board .ccr-zl .ccr-zl-g${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-zl .ccr-zl-gi{fill:none;stroke:var(--ccr-on-base);stroke-width:2.5;stroke-linecap:round;pointer-events:none}
.ccr-board .ccr-zl .ccr-zl-d${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-board .ccr-zl .ccr-zl-l${REST}{--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-zl .ccr-zl-m${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-zl .ccr-zl-mt{fill:var(--ccr-on-base);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label);pointer-events:none}
.ccr-zl [data-ghost]{opacity:0}
.ccr-zl .ccr-zl-room{fill:var(--ccr-surface);fill-opacity:0;pointer-events:none}
.ccr-zl-u{fill:var(--h-base)}
.ccr-zl-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

/** milli (whole thousandths) -> "3.47" at `places` places, minus as U+2212. */
export function fmtMilli(m, places) {
  const a = Math.abs(m), w = Math.floor(a / 1000), f = String(a % 1000).padStart(3, '0').slice(0, places);
  return `${m < 0 ? '−' : ''}${w}${places > 0 ? `.${f}` : ''}`;
}
const milli = (x) => Math.round(Number(String(x).replace('−', '-')) * 1000);
const placesOf = (step) => (step >= 1000 ? 0 : step >= 100 ? 1 : step >= 10 ? 2 : 3);

/** The lines: [{ lo, step (milli), open (part opened or -1) }]. */
export function linesOf(v) {
  const lo0 = milli(v.min ?? 3), span = milli(v.max ?? 4) - lo0;
  const out = [{ lo: lo0, step: Math.max(1, Math.round(span / 10)), open: -1 }];
  for (const k of (v.opened || []).slice(0, 3)) {
    const p = out[out.length - 1];
    if (p.step < 10) break;
    p.open = k;
    out.push({ lo: p.lo + k * p.step, step: p.step / 10, open: -1 });
  }
  return out;
}

export function draw(ctx) {
  const v = ctx.values;
  const lines = linesOf(v);
  const R = Math.max(lines.length, Math.min(4, v.plan || 0));
  const top = v.number ? NUM : 0;
  // the rows stretch (up to 1.6 x) to fill a slot taller than the frame, so a focus line uses its room
  const tall = ctx.box.w > 0 && ctx.box.h > 0 ? (ctx.box.h / ctx.box.w) * W : 0;
  const rh = R > 1 ? Math.max(RH, Math.min(RH * 1.6, (tall - top - ABOVE - BELOW) / (R - 1))) : RH;
  const H = top + ABOVE + (R - 1) * rh + BELOW;
  const Y = (r) => top + ABOVE + r * rh;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc);
  const ns = Math.ceil((ctx.numeralText ? ctx.numeralText() : 24) / sc);
  const X = (k) => X0 + (k / 10) * (X1 - X0);
  const last = lines.length - 1, L = lines[last];

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-zl');
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Zoom line: ${lines.map((l) => `${fmtMilli(l.lo, placesOf(l.step))} to ${fmtMilli(l.lo + 10 * l.step, placesOf(l.step))}`).join(', then ')}, each in ten equal parts`);

  // the planned room, held by a clear box, so the board lays out the lines it will reach and nothing moves later
  svg.append(ctx.s('rect', { class: 'ccr-zl-room', x: 0, y: 0, width: W, height: H, 'aria-hidden': 'true' }));
  let litFix = null;
  if (v.number) {
    const str = ctx.text(String(v.number));
    const t = ctx.s('text', { class: 'ccr-zl-n', x: W / 2, y: NUM / 2 + ns * 0.36, 'text-anchor': 'middle', 'font-size': ns });
    const dot = str.indexOf('.') < 0 ? str.length : str.indexOf('.');
    const at = Number.isInteger(v.lit) ? (v.lit >= 0 ? dot - 1 - v.lit : dot - v.lit) : -1;
    [...str].forEach((ch, i) => {
      const sp = ctx.s('tspan', i === at ? { class: 'ccr-zl-lit' } : {}, ch);
      if (i === at) ctx.part(sp, { name: 'digit', index: 0, kind: 'text' });
      t.append(sp);
    });
    ctx.part(t, { name: 'number', index: 0, kind: 'text' });
    svg.append(t);
    if (at >= 0 && at < str.length) {
      // an underline under the lit digit, placed on the drawn glyph once the svg is in the page
      const u = ctx.s('rect', { class: 'ccr-zl-u', x: W / 2, y: NUM / 2 + ns * 0.52, width: ns * 0.5, height: 4, rx: 2, 'aria-hidden': 'true' });
      svg.append(u);
      // measured from the lit digit's own box (not a char index into the whole string), and again once the
      // web font has loaded, since a fallback face measured first leaves the bar off the digit
      const lit = t.childNodes[at];
      const fix = () => { try { const b = lit.getBBox(); if (b && b.width) { u.setAttribute('x', b.x + b.width * 0.1); u.setAttribute('width', b.width * 0.8); } } catch { /* not laid out */ } };
      litFix = () => { fix(); if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(fix); };
    }
  }

  lines.forEach((l, r) => {
    const y = Y(r), pl = placesOf(l.step);
    const g = ctx.s('g', { 'data-row': r, 'data-far': r < last ? '' : null });
    const axis = ctx.s('line', { class: 'ccr-zl-a', x1: X0, x2: X1, y1: y, y2: y });
    ctx.part(axis, { name: 'line', index: r, kind: 'figure' });
    for (let k = 0; k < 10; k++) {
      const p = ctx.s('rect', { class: 'ccr-zl-p', x: X(k), y: y - 13, width: X(k + 1) - X(k), height: 26, rx: 4, 'data-open': k === l.open ? '' : null });
      ctx.part(p, { name: 'piece', index: 10 * r + k, kind: 'figure', data: { line: r, k } });
      g.append(p);
    }
    g.append(axis);
    for (let k = 0; k <= 10; k++) {
      const end = k === 0 || k === 10, x = X(k);
      const tk = ctx.s('line', { class: 'ccr-zl-k', x1: x, x2: x, y1: y - (end ? 16 : 10), y2: y + (end ? 16 : 10) });
      ctx.part(tk, { name: 'tick', index: 11 * r + k, kind: 'figure', data: { line: r, k } });
      g.append(tk);
      const t = ctx.s('text', { class: 'ccr-zl-t', x, y: y + 22 + fs * 0.86, 'text-anchor': 'middle', 'font-size': fs }, fmtMilli(l.lo + k * l.step, pl));
      ctx.part(t, { name: 'tick-label', index: 11 * r + k, kind: 'text' });
      g.append(t);
    }
    svg.append(g);
    if (r < last) {
      // the joins: from the opened part's ends (under its labels) to the next line's ends
      const xa = X(l.open), xb = X(l.open + 1), y0 = y + 26 + fs * 1.1, y1 = Y(r + 1) - 20;
      [[xa, X0], [xb, X1]].forEach(([a, b], s) => {
        const j = ctx.s('line', { class: 'ccr-zl-j', x1: a, y1: y0, x2: b, y2: y1, 'data-of': r });
        ctx.part(j, { name: 'join', index: 2 * r + s, kind: 'figure' });
        svg.append(j);
      });
      // the round button the glass lifts out of, between the joins
      const cx = (xa + xb) / 2, cy = y0 + 24; // just under the opened part, clear of the next line's pill
      const b = ctx.s('g', { 'data-of': r });
      const c = ctx.s('circle', { class: 'ccr-zl-g', cx, cy, r: 18 });
      ctx.part(c, { name: 'glass', index: r, kind: 'figure' });
      b.append(c, ctx.s('g', { class: 'ccr-zl-gi', 'aria-hidden': 'true' }, ctx.s('circle', { cx: cx - 2.5, cy: cy - 2.5, r: 7 }), ctx.s('line', { x1: cx + 2.5, y1: cy + 2.5, x2: cx + 9, y2: cy + 9 })));
      svg.append(b);
    }
  });

  // the point on the last line: a dot, a dashed leader up to a pill with its value
  const y = Y(last), pl = placesOf(L.step);
  const pm = v.point !== undefined && v.point !== null && v.point !== '' ? milli(v.point) : null;
  const inLine = (m) => m !== null && m >= L.lo && m <= L.lo + 10 * L.step;
  const xOf = (m) => X0 + ((m - L.lo) / (10 * L.step)) * (X1 - X0);
  const pg = ctx.s('g', { 'data-ghost': inLine(pm) ? null : '' });
  const px = inLine(pm) ? xOf(pm) : X0;
  const mh = fs * 1.5, mw = fs * 0.62 * 6 + 16;
  const leader = ctx.s('line', { class: 'ccr-zl-l', x1: px, x2: px, y1: y - 10, y2: y - 26 });
  const mark = ctx.s('rect', { class: 'ccr-zl-m', x: px - mw / 2, y: y - 26 - mh, width: mw, height: mh, rx: mh / 2 });
  const mt = ctx.s('text', { class: 'ccr-zl-mt', x: px, y: y - 26 - mh / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs }, inLine(pm) ? fmtMilli(pm, Math.max(pl, String(v.point).split('.')[1]?.length || 0)) : '');
  const dot = ctx.s('circle', { class: 'ccr-zl-d', cx: px, cy: y, r: 9 });
  ctx.part(leader, { name: 'leader', index: 0, kind: 'figure' });
  ctx.part(mark, { name: 'mark', index: 0, kind: 'figure', data: { radius: '50%' } });
  ctx.part(dot, { name: 'point', index: 0, kind: 'figure' });
  pg.append(leader, mark, mt, dot);
  svg.append(pg);
  const showPoint = (m) => {
    const x = xOf(m);
    leader.setAttribute('x1', x); leader.setAttribute('x2', x);
    mark.setAttribute('x', x - mw / 2); mt.setAttribute('x', x); dot.setAttribute('cx', x);
    mt.textContent = fmtMilli(m, pl);
    const was = pg.hasAttribute('data-ghost') ? null : Number(dot.getAttribute('data-x') ?? x);
    dot.setAttribute('data-x', x);
    delete pg.dataset.ghost;
    // the point glides from where it stood, or drops in on its leader the first time
    const K = kit(ctx);
    if (was === null) K.anim(pg, [{ opacity: 0, translate: `0 ${-K.X('drop')}px` }, { opacity: 1, translate: '0 0' }], { duration: K.D('enter'), easing: K.E('out') });
    else if (was !== x) K.anim(pg, [{ translate: `${was - x}px 0` }, { translate: '0 0' }], { duration: K.D('enter'), easing: K.E('move') });
  };
  dot.setAttribute('data-x', px);
  ctx.el.append(svg);
  if (litFix) litFix();

  // ticks and parts of the last line, as values
  const tickAt = (k) => ({ index: 11 * last + k, value: (L.lo + k * L.step) / 1000 });
  const nearestK = (m) => Math.max(0, Math.min(10, Math.round((m - L.lo) / L.step)));
  const kOf = (detail = {}) => {
    if (detail.value !== undefined) return nearestK(milli(detail.value));
    if (Number.isInteger(detail.index)) return detail.index - 11 * last;
    return 0;
  };

  // the tap strip over the last line (HTML, so the hit size follows --ccr-hit in board units)
  if (v.tap === 'pick' || v.tap === 'place') {
    const ox = (ctx.box.w - W * sc) / 2, oy = (ctx.box.h - H * sc) / 2;
    const strip = ctx.h('div', { class: 'ccr-zl-hit', role: 'slider', tabindex: '0', 'aria-label': svg.getAttribute('aria-label'), 'data-ccr-hit': '' });
    Object.assign(strip.style, {
      left: `${ox + (X0 - 16) * sc}px`, width: `${(X1 - X0 + 32) * sc}px`,
      top: `calc(${oy + y * sc}px - max(var(--ccr-hit), ${30 * sc}px) / 2)`, height: `max(var(--ccr-hit), ${30 * sc}px)`,
    });
    const at = (e) => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      return (Math.max(X0, Math.min(X1, p.matrixTransform(m.inverse()).x)) - X0) / (X1 - X0) * 10;
    };
    strip.addEventListener('pointerup', (e) => {
      const u = at(e);
      if (u === null) return;
      if (v.tap === 'pick') ctx.act('pick', { index: 10 * last + Math.min(9, Math.floor(u)) });
      else { const k = Math.round(u); showPoint(L.lo + k * L.step); ctx.act('place', { index: 11 * last + k }); }
    });
    let cur = 0;
    strip.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      const n = v.tap === 'pick' ? 9 : 10;
      if (e.key === 'Enter' || e.key === ' ') { ctx.act(v.tap, { index: (v.tap === 'pick' ? 10 : 11) * last + cur }); return; }
      cur = Math.max(0, Math.min(n, cur + (e.key === 'ArrowRight' ? 1 : -1)));
      if (v.tap === 'place') showPoint(L.lo + cur * L.step);
    });
    ctx.el.append(strip);
  }

  return {
    verbs: {
      pick(detail = {}) {
        const k = Number.isInteger(detail.index) ? detail.index - 10 * last : Math.min(9, Math.floor((milli(detail.value) - L.lo) / L.step));
        return { value: { index: 10 * last + k, value: (L.lo + k * L.step) / 1000 }, target: { part: 'piece', index: 10 * last + k } };
      },
      place(detail = {}) {
        const k = kOf(detail), t = tickAt(k);
        showPoint(L.lo + k * L.step);
        v.point = t.value;
        return { value: t, target: { part: 'point', index: 0 } };
      },
    },
    candidates(verb, ans) {
      if (verb === 'pick') {
        const i = typeof ans === 'object' && ans ? ans.index : ans;
        return [i, i + 1, i - 1].filter((x) => x >= 10 * last && x < 10 * last + 10).map((index) => ({ index }));
      }
      const k = nearestK(milli(typeof ans === 'object' && ans ? ans.value : ans));
      return [k, k - 1, k + 1].filter((x) => x >= 0 && x <= 10).map((x) => ({ value: tickAt(x).value }));
    },
    reveal(answer) {
      const a = typeof answer === 'object' && answer ? answer : { value: answer };
      if (a.value === undefined && Number.isInteger(a.index) && a.index < 11 * last) return [{ part: 'piece', index: a.index }];
      return [{ part: 'tick', index: 11 * last + kOf(a) }];
    },
    moves: {
      // zoom: the end values are set first (a redraw gives the same picture), then the way there plays.
      async zoom(args = {}) {
        const part = Number(args.part);
        if (!Number.isInteger(part) || part < 0 || part > 9 || lines.length > 3 || L.step < 10) return;
        const K = kit(ctx);
        const old = ctx.el.querySelector('svg.ccr-zl');
        const copy = old && !K.reduced ? old.cloneNode(true) : null;
        ctx.set({ opened: [...(v.opened || []), part], ...(args.tap ? { tap: args.tap } : {}) });
        if (K.reduced) return;
        const q = (sel) => [...ctx.el.querySelectorAll(sel)];
        const r = lines.length - 1;
        const lit = q(`.ccr-zl [data-row="${r}"] .ccr-zl-p[data-open]`);
        const joins = q(`.ccr-zl-j[data-of="${r}"]`), button = q(`.ccr-zl g[data-of="${r}"]`);
        const row = q(`.ccr-zl [data-row="${r + 1}"]`), pt = q('.ccr-zl-l').map((e) => e.parentNode).filter((g) => !g.hasAttribute('data-ghost'));
        const later = [...joins, ...button, ...row, ...pt];
        for (const e of [...lit, ...later]) e.style.opacity = '0';
        if (copy) {
          for (const e of [copy, ...copy.querySelectorAll('*')]) { e.removeAttribute('data-part'); e.removeAttribute('data-comp'); }
          Object.assign(copy.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none' });
          ctx.el.append(copy);
        }
        // 1. the part lights while the line above fades into a rung
        for (const e of lit) e.style.opacity = '';
        K.sound('sound:pop');
        await Promise.all([K.fadeOver(copy), ...lit.map((e) => K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') })))]);
        // 2. the round button comes in, the glass lifts out of it
        for (const e of button) e.style.opacity = '';
        await Promise.all(button.map((e) => K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') }))));
        const glass = button.map((b) => b.querySelector('.ccr-zl-gi')).filter(Boolean);
        await Promise.all(glass.map((e) => K.bounce(e, true)));
        // 3. the joins draw in from the part's ends, the new line rises in under them
        K.sound('sound:whoosh');
        const grow = joins.map((j) => {
          j.style.opacity = '';
          Object.assign(j.style, { transformBox: 'view-box', transformOrigin: `${j.getAttribute('x1')}px ${j.getAttribute('y1')}px` });
          return K.done(K.anim(j, [{ scale: '0' }, { scale: '1' }], { duration: K.D('morph'), easing: K.E('move') }));
        });
        await Promise.all(grow);
        for (const e of row) e.style.opacity = '';
        await K.typeIn(row);
        for (const e of pt) e.style.opacity = '';
        await K.typeIn(pt);
      },
    },
  };
}

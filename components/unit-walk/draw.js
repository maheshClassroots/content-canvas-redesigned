// unit-walk - counting on in unit fractions: hops (line) or unit pieces (strip) of 1/d laid from 0, each landing named.
// Frame: 760 wide; the height follows the words' size after the scale (labels never shrink under the label step).
// Parts: axis, tick[k] (k = 0 .. max * d), tick-label[k] (the landing name k/d, or a mixed number past one),
// whole[w] (the whole numbers under the line), hop[i] (arc or piece i, from i/d to (i + 1)/d), hop-label[i] (piece: 1/d),
// token (the walker, at walked/d).
// Rest look by value: walked hops and pieces carry the hue; the rest stays neutral. Every other state is the matrix's.
// Verb: pick (tap a tick: snaps to the nearest). Move: walk { to } - ctx.set first, then the walker hops one unit at a time.
import { kit } from '../../packs/motion/kit.js';

const W = 760, X0 = 40, X1 = 720;
const REST = '[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])';

export const css = `
.ccr-uw{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-uw .ccr-mt{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label)}
.ccr-uw .ccr-mt[data-num]{font-weight:var(--ccr-weight-numeral)}
.ccr-uw .ccr-uw-c .ccr-mt{font-weight:var(--ccr-weight-figure)}
.ccr-uw .ccr-uw-c .ccr-mt-bar{stroke-width:3}
.ccr-uw .ccr-mt-bar{stroke:var(--ccr-ink);stroke-width:1.5;stroke-linecap:round}
.ccr-uw :is(.ccr-uw-a,.ccr-uw-k,.ccr-uw-h){fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.ccr-board .ccr-uw .ccr-uw-a${REST}{--p-edge:var(--ccr-body);--p-width:2.5}
.ccr-board .ccr-uw .ccr-uw-k${REST}{--p-edge:var(--ccr-body);--p-width:2}
.ccr-board .ccr-uw .ccr-uw-h${REST}{--p-edge:var(--h-base);--p-width:2.5}
.ccr-board .ccr-uw .ccr-uw-p${REST}{--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:2}
.ccr-board .ccr-uw .ccr-uw-d${REST}{--p-fill:var(--h-base);--p-width:0}
.ccr-uw .ccr-uw-pg .ccr-mt{fill:var(--h-text)}
.ccr-uw-hit{position:absolute;cursor:pointer;touch-action:none;background:none;border:0;margin:0;padding:0}
`;

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a) || 1);
/** "3/4", "-1/8", "1 1/4", 2 -> { n, d } (exact). */
export function ratio(x) {
  const s = String(x ?? 0).trim().replace('−', '-');
  let m = /^(-)?(\d+) (\d+)\/(\d+)$/.exec(s);
  if (m) return { n: (m[1] ? -1 : 1) * (Number(m[2]) * Number(m[4]) + Number(m[3])), d: Number(m[4]) };
  m = /^(-)?(\d+)\/(\d+)$/.exec(s);
  if (m) return { n: (m[1] ? -1 : 1) * Number(m[2]), d: Number(m[3]) || 1 };
  const v = Number(s);
  return Number.isInteger(v) ? { n: v, d: 1 } : Number.isFinite(v) ? { n: Math.round(v * 1000), d: 1000 } : { n: 0, d: 1 };
}
/** n/d named: "5/4", or mixed "1 1/4" (a whole as a whole); sign: '+' or '−' in front when asked. */
export function nameOf(n, d, mixed = false, sign = false) {
  const s = n < 0 ? '−' : sign ? '+' : '', a = Math.abs(n);
  if (a % d === 0 && (mixed || a === 0 || d === 1)) return `${s}${a / d}`;
  if (mixed && a > d) return `${s}${Math.floor(a / d)} ${a % d}/${d}`;
  return `${s}${a}/${d}`;
}

/** Maths text in SVG: a stacked fraction (with a sign or a whole before it) or a plain number, centred on x from top. */
export function mathsSvg(ctx, x, top, str, fs, { num = false, cls = 'ccr-mt' } = {}) {
  const g = ctx.s('g', {});
  const m = /^([+−-])?(?:(\d+) )?(\d+)\/(\d+)$/.exec(String(str).trim());
  const lh = fs * 1.08;
  const T = (tx, ty, t) => ctx.s('text', { class: cls, x: tx, y: ty, 'text-anchor': 'middle', 'font-size': fs, 'data-num': num ? '' : null }, t);
  if (!m) {
    g.append(T(x, top + fs * 0.86, ctx.text(String(str))));
    return { g, h: lh, w: String(str).length * fs * 0.6 };
  }
  const fw = Math.max(m[3].length, m[4].length) * fs * 0.6 + 6;
  const pre = (m[1] ? fs * 0.9 + 4 : 0) + (m[2] ? m[2].length * fs * 0.6 + 4 : 0);
  const w = pre + fw, cx = x - w / 2 + pre + fw / 2, mid = top + fs + 2;
  g.append(T(cx, top + fs * 0.86, m[3]));
  g.append(ctx.s('line', { class: 'ccr-mt-bar', x1: cx - fw / 2, x2: cx + fw / 2, y1: mid, y2: mid }));
  g.append(T(cx, mid + 4 + fs * 0.86, m[4]));
  if (pre) g.append(T(x - w / 2 + pre / 2, mid + fs * 0.34, ctx.text(`${m[1] || ''}${m[2] || ''}`)));
  return { g, h: 2 * lh + 6, w };
}

export function draw(ctx) {
  const v = ctx.values;
  const strip = ctx.variant === 'strip';
  const d = Math.max(1, v.denominator || 4), wholes = Math.max(1, v.max || 1), N = wholes * d;
  const walked = Math.max(0, Math.min(N, v.walked ?? 0));
  const mixed = v.names === 'mixed';
  const shown = (k) => v.labels === 'all' || (v.labels !== 'none' && k <= walked && k > 0);
  // the size: words land at the label step after the scale, so the height follows the scale (two passes)
  const counted = v.count !== false;
  const lay = (sc, big = true) => {
    const fs = Math.max(16, Math.ceil((ctx.modelText ? ctx.modelText() : 16) / sc));
    const ns = Math.max(20, Math.ceil((ctx.numeralText ? ctx.numeralText() : 24) / sc));
    const cs = counted ? Math.ceil((ctx.typeSize ? ctx.typeSize(big ? 'figure' : 'numeral') : big ? 44 : 24) / sc) : 0;
    const fh = 2 * fs * 1.08 + 6, ch = counted ? 2 * cs * 1.08 + 10 + 24 : 0;
    const above = strip ? fh + 24 : Math.min(80, (X1 - X0) / N * 0.55) + 14;
    const top = 16 + ch + above, below = 18 + fh + 16 + ns * 1.1 + 8;
    return { fs, ns, cs, fh, ch, Y: top, H: top + below };
  };
  let L = lay(ctx.box.w / W || 1);
  if (counted && L.H * (ctx.box.w / W) > ctx.box.h) L = lay(ctx.box.w / W || 1, false);
  const big = L.cs * (ctx.box.w / W) > 30;
  let sc = Math.min(ctx.box.w / W, ctx.box.h / L.H) || 1;
  L = lay(sc, big);
  for (let i = 0; i < 8 && L.H * sc > ctx.box.h + 0.5; i++) { sc = Math.min(sc, ctx.box.h / L.H) || sc; L = lay(sc, big); }
  const { fs, ns, cs, fh, Y, H } = L;
  const X = (k) => X0 + (k / N) * (X1 - X0), unit = (X1 - X0) / N;

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-uw');
  if (v.hue) svg.dataset.hue = v.hue;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Counting on in ${d === 2 ? 'halves' : `steps of 1/${d}`} from 0 to ${wholes}: ${walked} ${strip ? 'pieces' : 'hops'}, at ${nameOf(walked, d, mixed)}`);

  const hops = ctx.s('g', {});
  svg.append(hops);
  for (let i = 0; i < walked; i++) {
    const xa = X(i), xb = X(i + 1);
    if (strip) {
      const p = ctx.s('rect', { class: 'ccr-uw-p', x: xa, y: Y - fh - 20, width: xb - xa, height: fh + 20, 'data-hop': i });
      ctx.part(p, { name: 'hop', index: i, kind: 'figure', data: { index: i } });
      const g = ctx.s('g', { class: 'ccr-uw-pg', 'data-hop': i });
      g.append(p);
      const t = mathsSvg(ctx, (xa + xb) / 2, Y - fh - 10, `1/${d}`, fs);
      ctx.part(t.g, { name: 'hop-label', index: i, kind: 'text' });
      g.append(t.g);
      hops.append(g);
    } else {
      const lift = Math.min(80, unit * 0.55), xm = (xa + xb) / 2, cy = Y - 2 * lift;
      const tl = Math.hypot(xb - xm, Y - cy) || 1, ux = (xb - xm) / tl, uy = (Y - cy) / tl, bx = xb - ux * 8, by = Y - uy * 8;
      const p = ctx.s('path', { class: 'ccr-uw-h', 'data-hop': i, d: `M${xa} ${Y}Q${xm} ${cy} ${xb} ${Y}M${(bx - uy * 5).toFixed(1)} ${(by + ux * 5).toFixed(1)}L${xb} ${Y}L${(bx + uy * 5).toFixed(1)} ${(by - ux * 5).toFixed(1)}` });
      ctx.part(p, { name: 'hop', index: i, kind: 'figure', data: { index: i } });
      hops.append(p);
    }
  }
  const axis = ctx.s('line', { class: 'ccr-uw-a', x1: X0, x2: X1, y1: Y, y2: Y });
  ctx.part(axis, { name: 'axis', index: 0, kind: 'figure' });
  svg.append(axis);
  for (let k = 0; k <= N; k++) {
    const whole = k % d === 0, x = X(k);
    const tk = ctx.s('line', { class: 'ccr-uw-k', x1: x, x2: x, y1: Y - (whole ? 14 : 8), y2: Y + (whole ? 14 : 8) });
    ctx.part(tk, { name: 'tick', index: k, kind: 'figure', data: { index: k } });
    svg.append(tk);
    if (shown(k)) {
      const t = mathsSvg(ctx, x, Y + 18, whole ? `${k}/${d}` : nameOf(k, d, mixed), fs);
      t.g.dataset.k = k;
      ctx.part(t.g, { name: 'tick-label', index: k, kind: 'text', data: { index: k } });
      svg.append(t.g);
    }
    if (whole) {
      const t = mathsSvg(ctx, x, Y + 18 + fh + 16, String(k / d), ns, { num: true });
      ctx.part(t.g, { name: 'whole', index: k / d, kind: 'text' });
      svg.append(t.g);
    }
  }
  if (counted) {
    // the count so far, over the walk: 7/4, and = 1 3/4 (or = 1 at a whole) when the names are mixed
    const g = ctx.s('g', { class: 'ccr-uw-c', 'aria-label': `count ${nameOf(walked, d, mixed)}` });
    const bits = [`${walked}/${d}`];
    if (walked > 0 && walked % d === 0) bits.push('=', String(walked / d));
    else if (mixed && walked > d) bits.push('=', nameOf(walked, d, true));
    const made = bits.map((b) => mathsSvg(ctx, 0, 16 + (b.includes('/') ? 0 : cs * 1.08 * 0.5 + 3), b, cs, { num: true }));
    const gap = cs * 0.4, tw = made.reduce((a, m) => a + m.w, 0) + gap * (made.length - 1);
    let x = W / 2 - tw / 2;
    made.forEach((m) => { m.g.setAttribute('transform', `translate(${(x + m.w / 2).toFixed(1)} 0)`); x += m.w + gap; g.append(m.g); });
    ctx.part(g, { name: 'count', index: 0, kind: 'text' });
    svg.append(g);
  }
  const dot = ctx.s('circle', { class: 'ccr-uw-d', cx: X(walked), cy: Y, r: 10 });
  ctx.part(dot, { name: 'token', index: 0, kind: 'figure', data: { radius: '50%' } });
  svg.append(dot);
  ctx.el.append(svg);

  const nearest = (u) => Math.max(0, Math.min(N, Math.round(u)));
  if (v.tap === 'pick') {
    const ox = (ctx.box.w - W * sc) / 2, oy = (ctx.box.h - H * sc) / 2;
    const hit = ctx.h('div', { class: 'ccr-uw-hit', role: 'slider', tabindex: '0', 'aria-label': svg.getAttribute('aria-label'), 'data-ccr-hit': '' });
    Object.assign(hit.style, {
      left: `${ox + (X0 - 16) * sc}px`, width: `${(X1 - X0 + 32) * sc}px`,
      top: `calc(${oy + Y * sc}px - max(var(--ccr-hit), ${30 * sc}px) / 2)`, height: `max(var(--ccr-hit), ${30 * sc}px)`,
    });
    hit.addEventListener('pointerup', (e) => {
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      ctx.act('pick', { index: nearest((p.matrixTransform(m.inverse()).x - X0) / unit) });
    });
    let cur = walked;
    hit.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Enter' || e.key === ' ') { ctx.act('pick', { index: cur }); return; }
      cur = nearest(cur + (e.key === 'ArrowRight' ? 1 : -1));
      dot.setAttribute('cx', X(cur));
    });
    ctx.el.append(hit);
  }

  const kOf = (a) => (a && typeof a === 'object' ? (Number.isInteger(a.index) ? a.index : Math.round((ratio(a.value).n * d) / ratio(a.value).d)) : Number(a));
  return {
    verbs: {
      pick(detail = {}) {
        const k = nearest(kOf(detail));
        return { value: { index: k, value: `${k}/${d}` }, target: { part: 'tick', index: k } };
      },
    },
    candidates(verb, ans) {
      const k = kOf(ans);
      return [k, k + 1, k - 1].filter((x) => x >= 0 && x <= N).map((index) => ({ index }));
    },
    reveal(answer) {
      return [{ part: 'tick', index: nearest(kOf(answer)) }];
    },
    moves: {
      // walk: the end values first (a redraw rests the same), then the walker hops one unit at a time.
      async walk(args = {}) {
        const to = Math.max(0, Math.min(N, Math.round(Number(args.to))));
        if (!Number.isFinite(to)) return;
        const from = walked;
        const K = kit(ctx);
        ctx.set({ walked: to });
        if (K.reduced || to === from) return;
        const q = (s) => [...ctx.el.querySelectorAll(s)];
        const tk = K.D('morph');
        const dir = Math.sign(to - from), n = Math.abs(to - from);
        const tok = q('.ccr-uw-d')[0];
        const fr = [];
        if (tok) {
          // one path for the walker: an arc per unit, offsets from where it is drawn (at `to`)
          const lift = strip ? 0 : Math.min(80, unit * 0.55);
          for (let i = 0; i < n; i++) {
            for (let j = 0; j <= 8; j++) {
              const u = j / 8, k = from + dir * (i + u);
              fr.push({ translate: `${((k - to) * unit).toFixed(2)}px ${(-4 * u * (1 - u) * lift * (strip ? 0 : 1)).toFixed(2)}px`, offset: (i + u) / n });
            }
          }
          const clean = fr.filter((f, i) => i === 0 || f.offset > fr[i - 1].offset);
          K.anim(tok, clean, { duration: tk * n, easing: 'linear' });
        }
        K.sound('sound:pop');
        const lo = Math.min(from, to), all = [];
        for (let i = lo; i < Math.max(from, to); i++) {
          const step = dir > 0 ? i - from : from - 1 - i;
          const hop = q(`.ccr-uw [data-hop="${i}"]`).filter((e) => !e.parentNode.closest('[data-hop]'));
          const lab = q(`.ccr-uw [data-k="${i + 1}"]`);
          hop.forEach((e) => all.push(K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: tk * 0.8, delay: step * tk, easing: K.E('out') }))));
          lab.forEach((e) => all.push(K.done(K.anim(e, [{ opacity: 0, translate: `0 ${K.X('rise')}px` }, { opacity: 1, translate: '0 0' }], { duration: K.D('enter'), delay: (step + 0.8) * tk, easing: K.E('out') }))));
        }
        q('.ccr-uw-c').forEach((e) => all.push(K.done(K.anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), delay: n * tk, easing: K.E('out') }))));
        await Promise.all(all);
      },
    },
  };
}

// hint.js - interaction hints (base/hints.json): the system plays the act as a ghost.
// The system owns the hand, the tap ripple, the ghost look and the clock; a component owns only its ghost:
//   draw() returns hint(args, g) -> { path: [{ at: Element, fx, fy, dx, dy, press }], at(p, g) }
// move:point plays it once (in, press, move, hold) and rests on the end frame until the first touch on the board.
// Reduced motion builds the same end frame at once. Forms: act (default), sweep (one press per target, nothing
// left), reveal (the show-it rung). Installed by moves-more.js with moves.js's helpers.

let H = null; // base/hints.json
async function hintsJson(r) {
  if (r.ctx.base && r.ctx.base.hints) return r.ctx.base.hints;
  if (H) return H;
  const url = new URL('../base/hints.json', import.meta.url);
  H = typeof window === 'undefined' ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8')) : await (await fetch(url)).json();
  return H;
}

// cubic-bezier(x1, y1, x2, y2) as a function of 0..1 (for driving a component's at(p))
function bezier(css) {
  const m = /cubic-bezier\(([^)]+)\)/.exec(css || '');
  if (!m) return (u) => u;
  const [x1, y1, x2, y2] = m[1].split(',').map(Number);
  const c = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (u) => {
    let lo = 0, hi = 1, t = u;
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (c(x1, x2, t) < u) lo = t; else hi = t; }
    return c(y1, y2, t);
  };
}

export function pointMove(h) {
  const { J, D, an, wait, snd, pt, fm, mk, lay, bx, cen, place, rad, isS } = h;  const T = () => J.T.hint;
  const form = (a) => (a.form === 'sweep' || a.form === 'reveal' ? a.form : 'act');
  const size = (a) => a.size || T()[a.profile === 'practice' ? 'practice' : 'learn'];
  const pressMs = () => 2 * D('hint-press');
  const sel = '[data-ccr-motion^="hint-"]';
  const unhint = (r) => r.board.querySelectorAll(sel).forEach((n) => n.remove());

  // ---- the system's pieces
  function hand(r, a, p, G) {
    const s = size(a), [tx, ty] = G.hand.tip, k = s / 24;
    const n = mk('div', place({ x: p.x - tx * k, y: p.y - ty * k, w: s, h: s }, `transform-origin:${fm(tx * k)}px ${fm(ty * k)}px;filter:drop-shadow(0 2px 3px ${pt(r, 'hand-shadow')})`), { 'data-ccr-motion': 'hint-hand', 'aria-hidden': 'true' });
    n.innerHTML = `<svg viewBox="${G.hand.viewBox}" width="100%" height="100%" style="overflow:visible;display:block"><path d="${G.hand.path}" fill="${pt(r, 'hint-hand')}"/><g fill="none" stroke="${pt(r, 'hint-edge')}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${G.hand.lines.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`;
    lay(r).o.append(n);
    return n;
  }
  const at = (n, p, a, G) => { const k = size(a) / 24; n.style.left = `${fm(p.x - G.hand.tip[0] * k)}px`; n.style.top = `${fm(p.y - G.hand.tip[1] * k)}px`; };
  function ripple(r, a, p) {
    const R = T().ripple.r * size(a);
    const n = mk('div', place({ x: p.x - R, y: p.y - R, w: 2 * R, h: 2 * R }, `border-radius:50%;box-sizing:border-box;border:2px solid ${pt(r, 'ghost-edge')};opacity:0`), { 'data-ccr-motion': 'hint-ripple', 'aria-hidden': 'true' });
    lay(r).o.append(n);
    const { from, to, peak } = T().ripple;
    return an(r, n, [{ opacity: peak, scale: String(from) }, { opacity: 0, scale: String(to) }], D('hint-ripple'), 'ease-out').then(() => n.remove());
  }
  const press = (r, a, n, p) => {
    ripple(r, a, p); // not waited on
    return an(r, n, [{ scale: '1' }, { scale: String(T().pressScale), offset: 0.45 }, { scale: '1' }], pressMs(), 'ease-in-out');
  };

  // ---- the ghost helpers handed to a component's hint(args, g)
  function ghosts(r) {
    const made = [];
    const look = (n, kind = 'outline') => {
      n.setAttribute('data-ccr-motion', 'hint-ghost'); n.setAttribute('aria-hidden', 'true');
      for (const x of [n, ...n.querySelectorAll('*')]) ['data-part', 'data-index', 'id', 'data-state', 'data-overlay', 'data-flag', 'data-ccr-hit', 'data-cc-kind', 'data-look', 'data-hit', 'role', 'tabindex', 'onclick'].forEach((k) => x.removeAttribute(k));
      n.style.pointerEvents = 'none';
      const fill = pt(r, kind === 'solid' ? 'ghost-solid' : 'ghost-fill'), edge = pt(r, 'ghost-edge');
      if (isS(n)) {
        const w = kind === 'line' ? T().lineWidth : 2;
        for (const x of [n, ...n.querySelectorAll('*')]) {
          if (x.tagName === 'text' || x.tagName === 'tspan') { x.style.fill = edge; x.style.stroke = 'none'; continue; }
          Object.assign(x.style, { fill: kind === 'line' ? 'none' : fill, stroke: edge, strokeWidth: `${w}px`, strokeDasharray: kind === 'outline' ? T().dash : 'none', strokeLinecap: 'round', filter: 'none' });
        }
      } else {
        Object.assign(n.style, { background: fill, color: edge, boxShadow: 'none', border: '0', outline: `2px dashed ${edge}`, outlineOffset: '-2px', whiteSpace: 'nowrap', overflow: 'visible' });
        n.querySelectorAll('*').forEach((x) => { x.style.color = edge; x.style.background = 'transparent'; x.style.borderColor = edge; });
      }
      return n;
    };
    const g = {
      made,
      board: (el) => bx(r, el),
      own(n, o = {}) { look(n, o.look); made.push({ n, when: o.when || 'start', k: o.k || 1 }); return n; },
      copy(el, o = {}) {
        let n, k = 1;
        if (isS(el)) {
          n = el.cloneNode(true); el.after(n);
          const b = el.getBBox ? el.getBBox() : { width: 0, height: 0 }, B = bx(r, el);
          k = b.width ? B.w / b.width : b.height ? B.h / b.height : 1;
        } else {
          const b = bx(r, el), cs = getComputedStyle(el);
          n = el.cloneNode(true);
          n.style.cssText = place(b, `margin:0;max-width:none;min-width:0;max-height:none;border-radius:${cs.borderRadius};display:${cs.display === 'inline' ? 'inline-block' : cs.display};align-items:center;justify-content:center;font:${cs.font};padding:${cs.padding}`);
          lay(r).o.append(n);
        }
        look(n, o.look);
        made.push({ n, when: o.when || 'start', ride: !!o.ride, k });
        return n;
      },
      outline(el, o = {}) {
        const b = bx(r, el), p = o.pad ?? 4;
        const n = mk('div', place({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }, `box-sizing:border-box;border-radius:${fm(rad(el, b) + p)}px;border:2px dashed ${pt(r, 'ghost-edge')}`), { 'data-ccr-motion': 'hint-ghost', 'aria-hidden': 'true' });
        lay(r).o.append(n);
        made.push({ n, when: o.when || 'start' });
        return n;
      },
    };
    return g;
  }

  // a path step -> a point in board units
  const pointOf = (r, s) => { const b = bx(r, s.at); return { x: b.x + b.w * (s.fx ?? 0.5) + (s.dx || 0), y: b.y + b.h * (s.fy ?? 0.5) + (s.dy || 0) }; };
  function plan(t, a, r, g) {
    const own = typeof a.hint === 'function' ? a.hint(g) : null;
    const path = (own && Array.isArray(own.path) && own.path.length ? own.path : [{ at: t[0] }]).filter((s) => s && s.at instanceof Element);
    if (!path.length) path.push({ at: t[0] });
    return { path: path.map((s, i) => ({ ...s, press: i === 0 || !!s.press, p: pointOf(r, s) })), at: own && typeof own.at === 'function' ? own.at : null };
  }
  const ride = (m, d) => {
    if (!m.ride) return;
    const x = d.x / m.k, y = d.y / m.k;
    if (isS(m.n)) m.n.setAttribute('transform', `translate(${fm(x)} ${fm(y)})`); else m.n.style.translate = `${fm(x)}px ${fm(y)}px`;
  };
  // run fn(eased progress) every frame for ms; obeys pacing, pause and finish through r.anims
  function drive(r, ms, ease, fn) {
    const d = Math.max(1, ms / r.pacing), x = r.board.animate([], { duration: d, fill: 'both' }), e = bezier(J.E[ease] || ease);
    r.anims.add(x);
    if (r.fast) x.finish(); else if (r.paused) x.pause();
    return new Promise((res) => {
      let done = false;
      const end = () => { if (done) return; done = true; fn(1); res(); };
      const tick = () => { if (done) return; const u = Math.min(1, (x.currentTime || 0) / d); if (u >= 1) return end(); fn(e(u)); requestAnimationFrame(tick); };
      x.finished.then(end, end);
      tick();
    });
  }
  // the first touch anywhere on the board fades the hint
  function onTouch(r) {
    const b = r.board;
    if (b._ccrHintOff) b.removeEventListener('pointerdown', b._ccrHintOff, true);
    b._ccrHintOff = () => {
      b.removeEventListener('pointerdown', b._ccrHintOff, true); b._ccrHintOff = null;
      b.querySelectorAll(sel).forEach((n) => {
        const x = n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { duration: D('hint-fade'), easing: J.E['ease-in'], fill: 'forwards' });
        x.finished.then(() => n.remove(), () => n.remove());
      });
    };
    b.addEventListener('pointerdown', b._ccrHintOff, true);
  }

  // the end frame: hand at the end of the path, the ghost on its result
  function endFrame(t, a, r, G) {
    unhint(r);
    if (form(a) === 'sweep') return;
    const g = ghosts(r), P = plan(t, a, r, g), last = P.path[P.path.length - 1].p, first = P.path[0].p;
    for (const m of g.made) { if (m.when === 'move') m.n.remove(); else { m.n.style.opacity = '1'; ride(m, { x: last.x - first.x, y: last.y - first.y }); } }
    if (P.at) P.at(1, g);
    hand(r, a, last, G);
    onTouch(r);
  }

  return {
    ms: (a, n = 1) => {
      if (form(a) === 'sweep') return D('hint-in') + n * pressMs() + (n - 1) * D('morph') + D('hint-fade');
      return D('hint-in') + pressMs() + D('hint-move') + D('hint-hold');
    },
    s: (t, a) => (a.silent ? null : 'sound:hint'),
    async p(t, a, r) {
      const G = (await hintsJson(r)).system;
      unhint(r);
      snd(r, a.silent ? null : 'sound:hint');
      const s = size(a), k = s / 36, f = form(a), [ix, iy] = T().inFrom;
      if (f === 'sweep') {
        const pts = t.map((el) => cen(bx(r, el)));
        const n = hand(r, a, pts[0], G);
        await an(r, n, [{ opacity: 0, translate: `${fm(ix * k)}px ${fm(iy * k)}px` }, { opacity: 1, offset: 0.4 }, { opacity: 1, translate: '0px 0px' }], D('hint-in'), 'ease-out');
        for (let i = 0; i < pts.length; i++) {
          if (i) { const d = { x: pts[i - 1].x - pts[i].x, y: pts[i - 1].y - pts[i].y }; at(n, pts[i], a, G); await an(r, n, [{ translate: `${fm(d.x)}px ${fm(d.y)}px` }, { translate: '0px 0px' }], D('morph'), 'ease-move'); }
          await press(r, a, n, pts[i]);
        }
        return an(r, n, [{ opacity: 1 }, { opacity: 0 }], D('hint-fade'), 'ease-in');
      }
      const g = ghosts(r), P = plan(t, a, r, g), path = P.path, p0 = path[0].p;
      for (const m of g.made) m.n.style.opacity = '0';
      if (P.at) P.at(0, g);
      const n = hand(r, a, p0, G);
      await an(r, n, [{ opacity: 0, translate: `${fm(ix * k)}px ${fm(iy * k)}px` }, { opacity: 1, offset: 0.4 }, { opacity: 1, translate: '0px 0px' }], D('hint-in'), 'ease-out');
      const show = (when, on = true) => g.made.filter((m) => m.when === when).forEach((m) => an(r, m.n, [{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], D('fast'), on ? 'ease-out' : 'ease-in'));
      show('start'); show('move');
      await press(r, a, n, p0);
      // the move: the hand travels the path (or stays, for a one-step act) while the ghost follows at(p)
      const legs = Math.max(1, path.length - 1), slice = D('hint-move') / legs;
      for (let i = 1; i <= legs; i++) {
        const from = path[i - 1].p, to = path[Math.min(i, path.length - 1)].p, step = path[Math.min(i, path.length - 1)];
        const go = step.press && path.length > 1 ? slice - pressMs() : slice;
        if (path.length > 1) at(n, to, a, G);
        await Promise.all([
          path.length > 1 ? an(r, n, [{ translate: `${fm(from.x - to.x)}px ${fm(from.y - to.y)}px` }, { translate: '0px 0px' }], go, 'ease-move') : null,
          drive(r, go, 'ease-move', (u) => {
            const q = { x: from.x + (to.x - from.x) * u - p0.x, y: from.y + (to.y - from.y) * u - p0.y };
            g.made.forEach((m) => ride(m, q));
            if (P.at) P.at((i - 1 + u) / legs, g);
          }),
        ]);
        if (step.press && path.length > 1) await press(r, a, n, to);
      }
      show('move', false); show('end');
      await wait(r, D('hint-hold'));
    },
    async e(t, a, r) {
      const G = (await hintsJson(r)).system;
      endFrame(t, a, r, G);
    },
    unhint,
  };
}

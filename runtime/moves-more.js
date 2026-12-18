// moves-more.js - replace, transform, make-room, draw, count and the system moves (judge, frame, shade, annotate,
// drag, recentre, point, carry).
// Loaded by moves.js the first time one of them plays; it shares moves.js's helpers through install().
let J, D, an, wait, at, snd, pt, col, memo, fm, tr, gT, gR, op, isS, show, hide, full, add, cen, isRel, org, mk, lay, ink, bx, loc, toward, tied, tiedAll, rad, place, arc, K, spec, flash, flashT, stag, hopMs, strike, dashIn, shakeOf;
const M = {};
const uni = (bs) => { const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y)); return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }; };
const list = (x) => [].concat(x || []).filter((n) => n instanceof Element);
export function install(core, h) {
  ({ J, D, an, wait, at, snd, pt, col, memo, fm, tr, gT, gR, op, isS, show, hide, full, add, cen, isRel, org, mk, lay, ink, bx, loc, toward, tied, tiedAll, rad, place, arc, K, spec, flash, flashT, stag, hopMs, strike, dashIn, shakeOf } = h);
  Object.assign(core, M);
  M.rest = core.rest;
}
// Move's rarer forms: line-up, copy, and per-node turn, hop and send
M.lineUp = (t, a, r) => {
  const bs = t.map((el) => bx(r, el)), s = a.at || bs[0];
  let x = s.x;
  return bs.map((b) => { const d = { x: x - b.x, y: s.y - b.y }; x += b.w + (a.gap || 0); return d; });
};
M.copies = (t, r) => memo(r, 'copies', () => t.map((el) => {
  const c = el.cloneNode(true);
  c.setAttribute('data-part', 'copy'); c.setAttribute('data-copy-of', el.getAttribute('data-part') || ''); c.removeAttribute('data-index'); c.removeAttribute('id');
  if (!isS(el)) Object.assign(c.style, { position: 'absolute', left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px`, margin: '0', boxSizing: 'border-box' });
  el.after(c); return c;
}));
M.moveForm = async (el, b, L, e, d, a, r) => {
  if (a.form === 'turn') {
    org(r, el);
    const deg = a.deg ?? 90, k = Math.floor(Math.abs(deg) / 15);
    snd(r, 'sound:whoosh', { ms: 2 * D('morph') });
    for (let j = 1; j <= k; j++) at(r, (2 * D('morph') * j) / (k + 1), () => snd(r, 'sound:tick'));
    return an(r, el, [{ rotate: `${gR(el)}deg` }, { rotate: `${gR(el) + deg}deg` }], 2 * D('morph'), 'ease-move');
  }
  if (a.form === 'hop') {
    const n = Math.max(1, Math.min(12, a.steps || 1)), up = loc(r, el, 0, -J.X['hop-lift']).y;
    for (let s = 0; s < n; s++) {
      const p0 = add(b, { x: (L.x * s) / n, y: (L.y * s) / n }), p1 = add(b, { x: (L.x * (s + 1)) / n, y: (L.y * (s + 1)) / n });
      snd(r, 'sound:tick');
      await an(r, el, arc(p0, p1, Math.min(p0.y, p1.y) + up, 8), hopMs(), 'ease-move');
    }
    return;
  }
  // send: back-step, a bowed arc, one overshoot
  const dist = Math.hypot(d.x, d.y), k = J.X.anticipate / (dist || 1), bk = { x: b.x - L.x * k, y: b.y - L.y * k }, os = J.X.overshoot;
  await an(r, el, [{ translate: tr(b) }, { translate: tr(bk) }], D('anticipate-time'), 'ease-out');
  const f = arc(bk, e, Math.min(bk.y, e.y) - J.X.bow * Math.hypot(L.x, L.y)).map((q) => ({ ...q, offset: q.offset * 0.85 }));
  f.push({ translate: tr(e.x + ((e.x - bk.x) * os) / 2, e.y + ((e.y - bk.y) * os) / 2), offset: 0.92 }, { translate: tr(e), offset: 1 });
  await an(r, el, f, dist > 300 ? D('draw') : D('morph'), 'ease-move');
  snd(r, 'sound:drop');
};
// make-room and recentre: the targets glide by one delta (recentre also scrolls lines off, or staggers)
const glide = (t, a, r, by) => memo(r, 'g', () => t.map((el, i) => { const d = a.shifts ? a.shifts[i] || {} : by, b = gT(el); return { b, e: add(b, loc(r, el, d.x || 0, d.y || 0)), out: a.form === 'scroll' && bx(r, el).y + (d.y || 0) < (a.top ?? 0) }; }));
const byOf = (a) => { const b = a.form === 'scroll' ? { x: 0, y: -(a.pitch || 0) } : typeof a.by === 'number' ? { x: a.by, y: 0 } : a.by || { x: 0, y: 0 }; return Math.abs(b.x || 0) + Math.abs(b.y || 0) < 0.5 && !a.shifts ? null : b; };
M['make-room'] = {
  ms: () => D('morph'),
  p: (t, a, r) => Promise.all(glide(t, a, r, byOf(a) || {}).map((g, i) => an(r, t[i], [{ translate: tr(g.b) }, ...(a.stressed ? [{ translate: tr(add(g.e, { x: (g.e.x - g.b.x) * J.X.overshoot, y: (g.e.y - g.b.y) * J.X.overshoot })), offset: 0.85 }] : []), { translate: tr(g.e) }], D('morph'), 'ease-move'))),
  e: (t, a, r) => glide(t, a, r, byOf(a) || {}).forEach((g, i) => { t[i].style.translate = tr(g.e); }),
};
M.recentre = {
  ms: (a, n) => (a.form === 'stagger' ? stag(n) + D('enter') : byOf(a) ? D('morph') : 0),
  s: (t, a) => (a.form !== 'stagger' && byOf(a) ? 'sound:whoosh' : null),
  async p(t, a, r) {
    if (a.form === 'stagger') return Promise.all(t.map((el, i) => (show(el), K(r, el, J.by.enter.forms.fade.play, { delay: i * D('stagger') }))));
    if (!byOf(a)) return; // nothing needs to move: nothing moves, no sound
    snd(r, 'sound:whoosh', { ms: D('morph') });
    await Promise.all(glide(t, a, r, byOf(a)).map((g, i) => an(r, t[i], [{ translate: tr(g.b), opacity: op(t[i]) }, { translate: tr(g.e), opacity: g.out ? 0 : op(t[i]) }], D('morph'), 'ease-move')));
  },
  e(t, a, r) { if (a.form === 'stagger') return t.forEach(full); if (byOf(a)) glide(t, a, r, byOf(a)).forEach((g, i) => { t[i].style.translate = tr(g.e); if (g.out) hide(t[i]); }); },
};
M.replace = {
  ms: (a) => (a.form === 'swap' ? D('fast') : a.form === 'turn' ? D('morph') : D('enter')) + (a.stressed ? flashT({}).total : 0),
  s: (t, a) => (a.form === 'swap' ? null : a.form === 'turn' ? 'sound:whoosh' : 'sound:tick'),
  async p(t, a, r) {
    const [o, n] = t, txt = () => { if (a.text != null) o.textContent = a.text; };
    if (a.form === 'turn') {
      snd(r, 'sound:whoosh', { ms: D('morph') }); org(r, o);
      const r0 = gR(o), j = [an(r, o, [{ rotate: `${r0}deg`, opacity: 1 }, { opacity: 1, offset: 0.5 }, { rotate: `${r0 + 180}deg`, opacity: n ? 0 : 1 }], D('morph'), 'ease-move')];
      if (n) { org(r, n); show(n); j.push(an(r, n, [{ rotate: `${r0 - 180}deg`, opacity: 0 }, { opacity: 0, offset: 0.5 }, { rotate: `${r0}deg`, opacity: 1 }], D('morph'), 'ease-move')); }
      await Promise.all(j);
    } else if (a.form === 'swap') {
      if (!n) { at(r, D('fast') / 2, txt); await an(r, o, [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], D('fast')); }
      else { show(n); await Promise.all([an(r, o, [{ opacity: 1 }, { opacity: 0 }], D('fast')), an(r, n, [{ opacity: 0 }, { opacity: 1 }], D('fast'))]); }
    } else {
      const ri = (el) => loc(r, el, 0, J.X.rise).y, b = gT(o);
      if (!n) {
        at(r, D('enter') / 2, () => { txt(); snd(r, 'sound:tick'); });
        await an(r, o, [{ opacity: 1, translate: tr(b), easing: J.E['ease-in'] }, { opacity: 0, translate: tr(b.x, b.y - ri(o)), offset: 0.5 }, { opacity: 0, translate: tr(b.x, b.y + ri(o)), offset: 0.5, easing: J.E['ease-out'] }, { opacity: 1, translate: tr(b) }], D('enter'));
      } else {
        show(n); snd(r, 'sound:tick');
        const c = gT(n);
        await Promise.all([an(r, o, [{ opacity: 1, translate: tr(b) }, { opacity: 0, translate: tr(b.x, b.y - ri(o)) }], D('enter'), 'ease-out'), an(r, n, [{ opacity: 0, translate: tr(c.x, c.y + ri(n)) }, { opacity: 1, translate: tr(c) }], D('enter'), 'ease-out')]);
      }
    }
    if (a.stressed) { M.replace.e(t, a, r); await flash([n || o], {}, r); }
  },
  e(t, a, r) {
    const [o, n] = t;
    if (!n) { if (a.text != null) o.textContent = a.text; return full(o); }
    hide(o); full(n);
    if (a.form === 'turn') { org(r, n); n.style.rotate = `${fm(gR(o))}deg`; }
  },
};
M.transform = {
  ms: (a) => (a.form === 'part' && a.bump ? 2 * D('morph') + D('fast') : a.form === 'notation' ? D('enter') + D('morph') : D('morph') + (a.stressed ? flashT({}).total : 0)),
  s: (t, a) => (a.form === 'part' ? null : a.form === 'merge' ? 'sound:drop' : 'sound:pop'),
  plan: (t, a, r) => memo(r, 'plan', () => {
    const f = a.form || 'split', toC = (el, c) => { const p = cen(bx(r, el)); return loc(r, el, c.x - p.x, c.y - p.y); };
    if (f === 'split') { const c = cen(bx(r, t[0])); return t.slice(1).map((el) => toC(el, c)); }
    if (f === 'merge') { const c = cen(bx(r, t.at(-1))); return t.slice(0, -1).map((el) => toC(el, c)); }
    if (f === 'notation') { const b = gT(t[0]), d = toward(r, t[0], a); return { b, e: add(b, loc(r, t[0], d.x, d.y)) }; }
    const g = J.X['part-gap'], n = t.length;
    return t.map((el, i) => {
      const w = (el.getAttribute('data-gap') || '0 0').split(' ').map(Number), b = gT(el), h = { x: b.x - w[0], y: b.y - w[1] };
      const k = (i - (n - 1) / 2) * g, open = add(h, loc(r, el, a.axis === 'y' ? 0 : k, a.axis === 'y' ? k : 0));
      return { b, h, open, e: a.back || a.bump ? h : open };
    });
  }),
  async p(t, a, r) {
    const f = a.form || 'split', P = M.transform.plan(t, a, r), mo = D('morph');
    if (f === 'split' || f === 'merge') {
      snd(r, 'sound:pop');
      const split = f === 'split', one = split ? t[0] : t.at(-1), parts = split ? t.slice(1) : t.slice(0, -1), fa = J.L['fade-at'];
      show(one);
      await Promise.all([
        an(r, one, split ? [{ opacity: op(one) }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: fa }, { opacity: 1 }], mo, 'ease-move'),
        ...parts.map((el, i) => { show(el); const b = gT(el), c = tr(add(b, P[i])); return an(r, el, split ? [{ opacity: 0, translate: c }, { opacity: 1, translate: tr(b) }] : [{ opacity: 1, translate: tr(b) }, { opacity: 1, offset: fa }, { opacity: 0, translate: c }], mo, 'ease-move'); }),
      ]);
      if (!split) snd(r, 'sound:drop');
      if (a.stressed) { M.transform.e(t, a, r); await flash(split ? parts : [one], {}, r); }
    } else if (f === 'part') {
      const T = 2 * mo + D('fast');
      await Promise.all(t.map((el, i) => an(r, el, a.bump ? [{ translate: tr(P[i].b) }, { translate: tr(P[i].open), offset: mo / T }, { translate: tr(P[i].open), offset: (mo + D('fast')) / T }, { translate: tr(P[i].e) }] : [{ translate: tr(P[i].b) }, { translate: tr(P[i].e) }], a.bump ? T : mo, 'ease-move')));
    } else {
      await Promise.all(list(a.out).map((el) => an(r, el, [{ opacity: op(el) }, { opacity: 0 }], D('enter'), 'ease-in')));
      snd(r, 'sound:pop'); list(a.in).forEach(show);
      await Promise.all([an(r, t[0], [{ translate: tr(P.b) }, { translate: tr(P.e) }], mo, 'ease-move'), ...list(a.in).map((el) => an(r, el, [{ opacity: 0 }, { opacity: 1 }], mo, 'ease-out'))]);
    }
  },
  e(t, a, r) {
    const f = a.form || 'split', P = M.transform.plan(t, a, r);
    if (f === 'split') { hide(t[0]); t.slice(1).forEach(full); }
    else if (f === 'merge') { t.slice(0, -1).forEach(hide); full(t.at(-1)); }
    else if (f === 'notation') { t[0].style.translate = tr(P.e); list(a.out).forEach(hide); list(a.in).forEach(full); }
    else t.forEach((el, i) => { const p = P[i], g = { x: p.e.x - p.h.x, y: p.e.y - p.h.y }; el.style.translate = tr(p.e); Math.abs(g.x) + Math.abs(g.y) > 0.01 ? el.setAttribute('data-gap', `${fm(g.x)} ${fm(g.y)}`) : el.removeAttribute('data-gap'); });
  },
};
// Draw: a stroke draws from its start through a mask (its own dashes kept); strike and reach draw ink overlays
async function drawIn(el, ms, ease, r) {
  const svg = el.ownerSVGElement, b = el.getBBox(), id = `ccr-d${Math.random().toString(36).slice(2, 8)}`;
  const defs = svg.querySelector(':scope>defs[data-ccr-motion]') || svg.insertBefore(mk('defs', '', { 'data-ccr-motion': 'defs' }, 1), svg.firstChild);
  const m = defs.appendChild(mk('mask', '', { id, maskUnits: 'userSpaceOnUse', x: b.x - 50, y: b.y - 50, width: b.width + 100, height: b.height + 100 }, 1));
  const c = m.appendChild(el.cloneNode(false));
  for (const k of ['data-part', 'data-index', 'data-cc-kind', 'data-ccr-motion', 'id', 'class', 'style', 'transform']) c.removeAttribute(k);
  let L; try { L = el.getTotalLength(); } catch { L = b.width + b.height; }
  Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-dasharray': `${L} ${L}` }).forEach(([k, v]) => c.setAttribute(k, v));
  el.setAttribute('mask', `url(#${id})`);
  await an(r, c, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], ms, ease);
  el.removeAttribute('mask'); m.remove(); if (!defs.children.length) defs.remove();
}
const reach = (t, r) => memo(r, 'reach', () => {
  const b0 = bx(r, t[0]), x0 = b0.x + b0.w / 2;
  return t.slice(1).map((el) => {
    const b = bx(r, el), x = b.x + b.w / 2, ap = Math.min(b0.y, b.y) - J.X['arc-lift'] * 0.6;
    const p = ink(r).appendChild(mk('path', `stroke:${pt(r, 'muted')};stroke-width:2.5;stroke-dasharray:2 6;stroke-linecap:round;fill:none`, { 'data-ccr-motion': 'reach', d: `M${fm(x0)} ${fm(b0.y)} Q${fm((x0 + x) / 2)} ${fm(2 * ap - (b0.y + b.y) / 2)} ${fm(x)} ${fm(b.y)}` }, 1));
    p._for = [t[0], el]; return p;
  });
});
M.draw = {
  ms: (a) => (a.form === 'strike' ? 2 * D('enter') : a.form === 'reach' ? D('morph') : a.short ? D('enter') : D('draw')),
  s: () => 'sound:scratch',
  async p(t, a, r) {
    if (a.form === 'strike') { await strike(t, r); return Promise.all(t.map((el) => K(r, el, J.by.exit.forms.fade.play))); }
    const re = a.form === 'reach', ms = re ? D('morph') : a.short ? D('enter') : D('draw');
    snd(r, 'sound:scratch', { ms });
    if (re) return Promise.all(reach(t, r).map((p) => drawIn(p, ms, 'ease-out', r)));
    await Promise.all(t.map((el) => { full(el); if (a.stressed) el.style.strokeWidth = '3px'; return isS(el) ? drawIn(el, ms, 'ease-move', r) : an(r, el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], ms, 'ease-move'); }));
  },
  e(t, a, r) {
    if (a.form === 'strike') { t.forEach(hide); return tiedAll(ink(r), 'strike', t).forEach((n) => n.remove()); }
    if (a.form === 'reach') return reach(t, r).forEach((p) => { p.style.opacity = '1'; });
    for (const el of t) { full(el); el.setAttribute('data-drawn', 1); if (a.stressed) el.style.strokeWidth = '3px'; }
  },
};
const gap = (a) => (a.pace === 'quick' ? D('beat-quick') : D('beat'));
const label = (t, a, r) => memo(r, 'label', () => {
  const u = uni(t.map((el) => bx(r, el))), B = J.T.badge;
  const n = lay(r).o.appendChild(mk('div', `position:absolute;left:${fm(u.x + u.w / 2)}px;top:${fm(u.y + u.h + B.gap)}px;transform:translateX(-50%);white-space:nowrap;color:${pt(r, 'ink')};font:600 20px/${B.size}px var(--ccr-font,system-ui,sans-serif);opacity:0`, { 'data-ccr-motion': 'count-label' }));
  n.textContent = String(a.label ?? t.length); n._for = t.slice(); return n;
});
M.count = {
  ms: (a, n) => Math.max(n * gap(a), (n - 1) * gap(a) + D('fast')) + D('enter'),
  s: () => 'sound:tick',
  async p(t, a, r) {
    const g = gap(a), B = J.T.badge, s = B.size, j = [];
    t.forEach((el, i) => {
      const b = bx(r, el), sd = a.side, x = sd === 'right' ? b.x + b.w + B.gap : b.x + b.w / 2 - s / 2, y = sd === 'right' || sd === 'inside' ? b.y + b.h / 2 - s / 2 : b.y + b.h + B.gap;
      const n = lay(r).o.appendChild(mk('div', `position:absolute;left:${fm(x)}px;top:${fm(y)}px;width:${s}px;height:${s}px;border-radius:50%;box-sizing:border-box;background:${pt(r, 'surface')};border:2px solid ${pt(r, 'ink')};color:${pt(r, 'ink')};font:700 ${B.glyph}px/1 var(--ccr-font,system-ui,sans-serif);display:flex;align-items:center;justify-content:center;opacity:0`, { 'data-ccr-motion': 'count-badge' }));
      n.textContent = i + 1; n._for = el;
      at(r, i * g, () => snd(r, 'sound:tick'));
      j.push(an(r, n, [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], D('fast'), 'ease-out', { delay: i * g }));
      if (a.stressed) { const p = gT(el); j.push(an(r, el, [{ translate: tr(p) }, { translate: tr(add(p, loc(r, el, 0, -J.X['hop-lift']))), offset: 0.5 }, { translate: tr(p) }], Math.min(g, hopMs()), 'ease-move', { delay: i * g })); }
    });
    await Promise.all([...j, wait(r, M.count.ms(a, t.length) - D('enter'))]);
    const bs = tiedAll(lay(r).o, 'count-badge', t);
    await Promise.all([...bs.map((b) => an(r, b, [{ opacity: 1 }, { opacity: 0 }], D('enter'), 'ease-in')), an(r, label(t, a, r), [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], D('enter'), 'ease-out')]);
  },
  e(t, a, r) { tiedAll(lay(r).o, 'count-badge', t).forEach((n) => n.remove()); label(t, a, r).style.opacity = '1'; },
};
const ctl = (el) => el.getAttribute('data-cc-kind') === 'control';
M.judge = {
  ms: (a, n, i) => { const h = a.hold ?? D('hold'); return a.verdict === 'clear' ? D('enter') : i.control ? Math.max(h, a.verdict === 'correct' ? D('enter') : 0) : Math.max(h, a.verdict === 'correct' ? D('swell') : h ? Math.floor(h / D('wiggle')) * D('wiggle') : 3 * D('wiggle')); },
  s: (t, a) => (a.verdict === 'clear' ? null : a.verdict === 'correct' ? (a.stressed ? 'sound:solved' : 'sound:right') : 'sound:wrong'),
  async p(t, a, r) {
    if (a.verdict === 'clear') return wait(r, D('enter'));
    M.judge.e(t, a, r); snd(r, M.judge.s(t, a));
    const h = a.hold ?? D('hold'), ok = a.verdict === 'correct', j = [wait(r, h)];
    if (ok && a.siblings) j.push(M.rest.p(list(a.siblings), {}, r).then(() => M.rest.e(list(a.siblings), {})));
    for (const el of t) {
      if (ctl(el)) { // a control: right spreads a ring in the correct hue; wrong never flashes (M2)
        if (!ok) continue;
        const b = bx(r, el), n = lay(r).o.appendChild(mk('div', place(b, `border-radius:${fm(rad(el, b))}px`), { 'data-ccr-motion': 'verdict-spread' })), c = col(r, 'correct-mark');
        j.push(an(r, n, [{ boxShadow: `0 0 0 0 ${c}`, opacity: 1 }, { boxShadow: `0 0 0 ${J.T.ring.flashSpread}px ${c}`, opacity: 0 }], D('enter'), 'ease-out').then(() => n.remove()));
      } else j.push(ok ? K(r, el, spec('bounce', a, 'lift')) : shakeOf(el, h ? { form: 'until-hold', hold: h } : {}, r));
    }
    await Promise.all(j);
  },
  e(t, a, r) {
    for (const el of t) {
      if (a.verdict === 'clear') { el.setAttribute('data-state', 'default'); el.removeAttribute('data-verdict'); }
      else { const v = a.verdict === 'correct' ? 'correct' : 'wrong'; el.setAttribute('data-state', v); el.setAttribute('data-verdict', v); }
    }
    if (a.verdict === 'correct' && a.siblings && r.reduced) M.rest.e(list(a.siblings), {});
  },
};
// Frame: a surface behind the focus (in the figure when the targets are SVG siblings); answer: action edge, stays
const frames = (r, k) => [...r.board.querySelectorAll(`[data-ccr-motion=frame][data-form=${k}]`)];
const fbox = (n) => (n.tagName === 'rect' ? ['x', 'y', 'width', 'height'].map((k) => +n.getAttribute(k)) : ['left', 'top', 'width', 'height'].map((k) => parseFloat(n.style[k])));
M.frame = {
  ms: (a, n, i) => (a.form === 'answer' || a.stressed || a.form === 'release' || i.travel ? D('enter') : D('fast')),
  s: (t, a) => (a.form === 'release' || a.quiet ? null : a.form === 'answer' || a.stressed ? 'sound:solved' : 'sound:tick'), // quiet: a shown answer is not solved
  node: (t, a, r) => memo(r, 'n', () => {
    const p = J.T.frame.pad, svg = t.every((el) => isS(el) && el.parentNode === t[0].parentNode), kind = a.form === 'answer' || a.stressed ? 'answer' : 'focus';
    const u = svg ? uni(t.map((el) => el.getBBox()).map((b) => ({ x: b.x, y: b.y, w: b.width, h: b.height }))) : uni(t.map((el) => bx(r, el)));
    const g = [u.x - p, u.y - p, u.w + 2 * p, u.h + 2 * p];
    let n = frames(r, kind)[0], from = null;
    if (n && kind === 'focus' && (n.tagName === 'rect') === svg && (!svg || n.parentNode === t[0].parentNode)) from = fbox(n);
    else {
      if (n && kind === 'focus') n.remove();
      n = mk(svg ? 'rect' : 'div', '', { 'data-ccr-motion': 'frame', 'data-form': kind }, svg);
      svg ? t[0].parentNode.insertBefore(n, t.find((el) => !t.some((o) => o !== el && o.compareDocumentPosition(el) & 2)) || t[0]) : lay(r).u.append(n);
    }
    const F = J.T.frame, fill = pt(r, kind === 'answer' ? 'action-tint' : 'frame-tint'), ed = kind === 'answer' ? pt(r, 'action-edge') : '';
    n._for = t.slice();
    if (svg) { ['x', 'y', 'width', 'height'].forEach((k, i) => n.setAttribute(k, fm(g[i]))); n.setAttribute('rx', F.radius); n.style.cssText = `fill:${fill};pointer-events:none${ed && `;stroke:${ed};stroke-width:${F.answerWidth}px`}`; }
    else n.style.cssText = place({ x: g[0], y: g[1], w: g[2], h: g[3] }, `border-radius:${F.radius}px;background:${fill};box-sizing:border-box;${ed && `border:${F.answerWidth}px solid ${ed}`}`);
    return { n, from, g, kind, svg };
  }),
  async p(t, a, r) {
    if (a.form === 'release') return Promise.all(frames(r, 'focus').map((n) => an(r, n, [{ opacity: 1 }, { opacity: 0 }], D('enter'), 'ease-in')));
    const { n, from, g, kind, svg } = M.frame.node(t, a, r), ks = svg ? ['x', 'y', 'width', 'height'] : ['left', 'top', 'width', 'height'];
    snd(r, M.frame.s(t, a));
    if (from) return an(r, n, [from, g].map((v) => Object.fromEntries(ks.map((k, i) => [k, `${v[i]}px`]))), D('enter'), 'ease-move');
    await an(r, n, [{ opacity: 0 }, { opacity: 1 }], kind === 'answer' ? D('enter') : D('fast'), kind === 'answer' ? 'ease-out' : 'ease-move');
  },
  e(t, a, r) {
    if (a.form === 'release') { frames(r, 'focus').forEach((n) => n.remove()); return t.forEach((el) => el.removeAttribute('data-framed')); }
    const { kind } = M.frame.node(t, a, r);
    t.forEach((el) => el.setAttribute('data-framed', kind));
  },
};
// Shade: the concept fill opens from the part's own edge (SVG: a clipped copy over the part; HTML: a sized background)
const EDGE = { base: ['inset(100% 0% 0% 0%)', 'bottom', '100% 0%'], top: ['inset(0% 0% 100% 0%)', 'top', '100% 0%'], start: ['inset(0% 100% 0% 0%)', 'left', '0% 100%'], end: ['inset(0% 0% 0% 100%)', 'right', '0% 100%'], centre: ['inset(50% 50% 50% 50%)', 'center', '0% 0%'] };
function edge(el, a) {
  let f = a.from || 'auto';
  if (f === 'auto') f = el instanceof SVGCircleElement || el instanceof SVGEllipseElement ? 'centre' : 'base';
  if (getComputedStyle(el).direction === 'rtl') f = { start: 'end', end: 'start' }[f] || f;
  return EDGE[f];
}
function shadeOf(el, r, e) {
  if (!isS(el)) { Object.assign(el.style, { backgroundImage: `linear-gradient(${pt(r, 'shade-fill')},${pt(r, 'shade-fill')})`, backgroundRepeat: 'no-repeat', backgroundPosition: e[1] }); return el; }
  let c = tied(el.parentNode, 'shade', el);
  if (c) return c;
  c = el.cloneNode(true);
  ['data-part', 'data-index', 'data-cc-kind', 'id', 'mask'].forEach((k) => c.removeAttribute(k));
  const cs = getComputedStyle(el);
  c.setAttribute('data-ccr-motion', 'shade');
  Object.assign(c.style, { fill: pt(r, 'shade-fill'), stroke: cs.stroke, strokeWidth: cs.strokeWidth, pointerEvents: 'none', opacity: '1' });
  c._for = el; el.after(c); return c;
}
M.shade = {
  ms: (a) => D('enter') + (a.stressed && !isRel(a) ? flashT({}).total : 0),
  s: (t, a) => (isRel(a) ? null : 'sound:tick'),
  async p(t, a, r) {
    const off = isRel(a);
    snd(r, M.shade.s(t, a));
    await Promise.all(t.map((el) => { const e = edge(el, a), n = shadeOf(el, r, e), k = isS(el) ? [{ clipPath: e[0] }, { clipPath: 'inset(0% 0% 0% 0%)' }] : [{ backgroundSize: e[2] }, { backgroundSize: '100% 100%' }]; return an(r, n, off ? k.reverse() : k, D('enter'), 'ease-out'); }));
    if (a.stressed && !off) { M.shade.e(t, a, r); await flash(t, {}, r); }
  },
  e(t, a, r) {
    const off = isRel(a);
    for (const el of t) {
      if (isS(el)) off ? tied(el.parentNode, 'shade', el)?.remove() : (shadeOf(el, r, edge(el, a)).style.clipPath = 'none');
      else if (off) Object.assign(el.style, { backgroundImage: '', backgroundSize: '', backgroundRepeat: '', backgroundPosition: '' });
      else shadeOf(el, r, edge(el, a)).style.backgroundSize = '100% 100%';
      off ? el.removeAttribute('data-shaded') : el.setAttribute('data-shaded', 1);
    }
  },
};
// Annotate: ink placed on parts (notes, braces, outlines, guides, end lines, underlines), or hue and role
const drawn = (a) => a.form === 'underline' || (a.form === 'guide' && a.solid);
const marks = (t, a, r) => memo(r, 'marks', () => {
  const f = a.form || 'note', u = uni(t.map((el) => bx(r, el))), out = [], s = ink(r), m = pt(r, 'muted');
  const tag = (n) => (n.setAttribute('data-ccr-motion', 'annotate'), n.setAttribute('data-form', f), (n._for = t.slice()), out.push(n), n);
  const st = (c, w = 2, more = '') => `stroke:${c};stroke-width:${w};fill:none;stroke-linecap:round;stroke-linejoin:round;${more}`;
  const line = (x1, y1, x2, y2, css) => s.appendChild(tag(mk('line', css, { x1: fm(x1), y1: fm(y1), x2: fm(x2), y2: fm(y2) }, 1)));
  if (f === 'note' || (f === 'brace' && a.text != null)) {
    const g = f === 'brace' ? 26 : 8, P = { over: [u.x + u.w / 2, u.y - g, '-50%,-100%'], beside: [u.x + u.w + g, u.y + u.h / 2, '0,-50%'], before: [u.x - g, u.y + u.h / 2, '-100%,-50%'], inside: [u.x + u.w / 2, u.y + u.h / 2, '-50%,-50%'] }[a.side] || [u.x + u.w / 2, u.y + u.h + g, '-50%,0'];
    lay(r).o.appendChild(tag(mk('div', `position:absolute;left:${fm(P[0])}px;top:${fm(P[1])}px;transform:translate(${P[2]});white-space:nowrap;color:${pt(r, a.role === 'verdict' ? 'ink' : 'body')};font:600 18px/1.2 var(--ccr-font,system-ui,sans-serif)`))).textContent = a.text ?? '';
  }
  if (f === 'brace') { const d = a.side === 'over' ? -1 : 1, y = d < 0 ? u.y - 6 : u.y + u.h + 6, h = 5, xm = u.x + u.w / 2; s.appendChild(tag(mk('path', st(pt(r, 'body')), { d: `M${fm(u.x)} ${fm(y)}q0 ${d * h} ${h} ${d * h}H${fm(xm - h)}q${h} 0 ${h} ${d * h}q0 ${-d * h} ${h} ${-d * h}H${fm(u.x + u.w - h)}q${h} 0 ${h} ${-d * h}` }, 1))); }
  if (f === 'outline') s.appendChild(tag(mk('rect', a.kind === 'reference' ? st(m, 2, 'stroke-dasharray:6 4') : st(pt(r, 'action-edge'), 3), { x: fm(u.x - 6), y: fm(u.y - 6), width: fm(u.w + 12), height: fm(u.h + 12), rx: 10 }, 1)));
  if (f === 'guide') { const A = a.from || cen(bx(r, t[0])), B = a.to && !(a.to instanceof Element) ? a.to : cen(bx(r, a.to || t.at(-1))); line(A.x, A.y, B.x, B.y, st(m, 2, a.solid ? '' : 'stroke-dasharray:6 4')); }
  if (f === 'end-line') a.axis === 'y' ? line(u.x - 12, u.y + u.h, u.x + u.w + 12, u.y + u.h, st(m, 2, 'stroke-dasharray:2 6')) : line(u.x + u.w, u.y - 12, u.x + u.w, u.y + u.h + 12, st(m, 2, 'stroke-dasharray:2 6'));
  if (f === 'underline') line(u.x, u.y + u.h + 4, u.x + u.w, u.y + u.h + 4, st(a.hue ? `var(--ccr-${a.hue}-base,${pt(r, 'ink')})` : pt(r, 'ink'), 3));
  return out;
});
M.annotate = {
  ms: () => D('enter'),
  s: (t, a) => ({ note: a.role === 'verdict' && 'sound:tick', brace: 'sound:tick', outline: 'sound:tick', 'end-line': 'sound:tick', underline: 'sound:scratch', guide: a.solid && 'sound:scratch' })[a.form || 'note'] || null,
  async p(t, a, r) {
    if (a.form === 'hue' || a.form === 'role') return M.annotate.e(t, a), wait(r, D('enter'));
    if (a.form === 'clear') return Promise.all(tiedAll(r.board, 'annotate', t).map((n) => an(r, n, [{ opacity: 1 }, { opacity: 0 }], D('enter'), 'ease-in')));
    snd(r, M.annotate.s(t, a), { ms: D('enter') });
    await Promise.all(marks(t, a, r).map((n) => (drawn(a) && n.tagName === 'line' ? dashIn(r, n, Math.hypot(n.x2.baseVal.value - n.x1.baseVal.value, n.y2.baseVal.value - n.y1.baseVal.value), D('enter'), 'ease-move') : an(r, n, [{ opacity: 0 }, { opacity: 1 }], D('enter'), 'ease-out'))));
  },
  e(t, a, r) {
    if (a.form === 'hue' || a.form === 'role') return t.forEach((el) => el.setAttribute(`data-${a.form}`, a[a.form]));
    if (a.form === 'clear') return tiedAll(r.board, 'annotate', t).forEach((n) => n.remove());
    marks(t, a, r).forEach((n) => { n.style.opacity = '1'; });
  },
};
// Drag: lift (rise, tilt, held shadow), seat on the target, land with one overshoot, or go home
const held = (c) => `drop-shadow(0 10px 22px ${c})`, NONE = 'drop-shadow(0 0px 0px transparent)';
M.drag = {
  ms: (a) => ({ lift: D('fast'), seat: D('fast'), land: D('enter'), home: D('morph') * (a.marked === false ? 1 : 2) })[a.form] ?? D('fast') + D('morph') + D('enter') + (a.stressed ? D('swell') : 0),
  s: (t, a) => ({ lift: 'sound:lift', seat: 'sound:tick', home: 'sound:whoosh' })[a.form] || 'sound:drop',
  plan: (t, a, r) => memo(r, 'plan', () => t.map((el) => {
    const f = a.form || 'drop', b = gT(el), up = el.hasAttribute('data-ccr-lift'), L = loc(r, el, 0, -J.X.lift), h = (el.getAttribute('data-ccr-home') || `${b.x} ${b.y}`).split(' ').map(Number);
    if (f === 'lift') return { b, e: add(b, L), home: b };
    if (f === 'land') return { b, e: up ? { x: b.x - L.x, y: b.y - L.y } : b };
    if (f === 'home') { let e = { x: h[0], y: h[1] }; if (a.home) { const d = toward(r, el, { to: a.home }); e = add(b, loc(r, el, d.x, d.y)); if (up) e = { x: e.x - L.x, y: e.y - L.y }; } return { b, e }; }
    // seat or drop: a lifted thing hovers over its target until it lands
    const d = toward(r, el, a), hv = up || f === 'drop' ? L : { x: 0, y: 0 }, e = add(add(b, loc(r, el, d.x, d.y)), hv);
    return { b, lifted: up ? b : add(b, L), e, land: { x: e.x - hv.x, y: e.y - hv.y } };
  })),
  async p(t, a, r) {
    const f = a.form || 'drop', P = M.drag.plan(t, a, r), sh = held(col(r, 'held-shadow')), tilt = `${J.X.tilt}deg`;
    const land = (el, p0, p1) => an(r, el, [{ translate: tr(p0), rotate: tilt, filter: sh }, { translate: tr(add(p1, loc(r, el, 0, J.X['arc-lift'] * J.X.overshoot))), rotate: '0deg', filter: NONE, offset: 0.6, easing: J.E['ease-out'] }, { translate: tr(p1), rotate: '0deg', filter: NONE }], D('enter'), 'ease-out').then(() => snd(r, 'sound:drop'));
    await Promise.all(t.map(async (el, i) => {
      const p = P[i];
      org(r, el);
      if (f === 'seat') return snd(r, 'sound:tick'), an(r, el, [{ translate: tr(p.b) }, { translate: tr(p.e) }], D('fast'), 'ease-out');
      if (f === 'land') return land(el, p.b, p.e);
      if (f === 'home') {
        if (a.marked !== false) { snd(r, 'sound:wrong'); await K(r, el, J.by.shake.forms.once.play); }
        snd(r, 'sound:whoosh', { ms: D('morph') });
        return an(r, el, [{ translate: tr(p.b), rotate: `${gR(el)}deg`, filter: el.style.filter || NONE }, { translate: tr(p.e), rotate: '0deg', filter: NONE }], D('morph'), 'ease-move');
      }
      snd(r, 'sound:lift');
      await an(r, el, [{ translate: tr(p.b), rotate: `${gR(el)}deg`, filter: NONE }, { translate: tr(f === 'lift' ? p.e : p.lifted), rotate: tilt, filter: sh }], D('fast'), 'ease-out');
      if (f === 'lift') return;
      Object.assign(el.style, { translate: tr(p.lifted), rotate: tilt, filter: sh });
      snd(r, 'sound:whoosh', { ms: D('morph') });
      await an(r, el, [{ translate: tr(p.lifted) }, { translate: tr(p.e) }], D('morph'), 'ease-move');
      el.style.translate = tr(p.e);
      await land(el, p.e, p.land);
      if (a.stressed) { Object.assign(el.style, { translate: tr(p.land), rotate: '0deg', filter: '' }); await K(r, el, spec('bounce', {}, 'lift')); }
    }));
  },
  e(t, a, r) {
    const f = a.form || 'drop', P = M.drag.plan(t, a, r);
    t.forEach((el, i) => {
      const p = P[i];
      org(r, el);
      if (f === 'seat') { el.style.translate = tr(p.e); return; }
      if (f === 'lift') {
        Object.assign(el.style, { translate: tr(p.e), rotate: `${J.X.tilt}deg`, filter: held(pt(r, 'held-shadow')) });
        el.setAttribute('data-held', 1); el.setAttribute('data-ccr-lift', J.X.lift); el.setAttribute('data-ccr-home', `${fm(p.home.x)} ${fm(p.home.y)}`); return;
      }
      Object.assign(el.style, { translate: tr(f === 'drop' ? p.land : p.e), rotate: '0deg', filter: '' });
      ['data-held', 'data-ccr-lift', ...(f === 'home' ? ['data-ccr-home'] : [])].forEach((k) => el.removeAttribute(k));
    });
  },
};
// Point: a white hand pressing on what to act on; sweep visits each option; first cue dims the board round it
const HAND = '<svg viewBox="0 0 40 48" width="100%" height="100%" style="overflow:visible"><path d="M14 2.5c2.2 0 4 1.8 4 4v13.2l1.2-.4c2-.6 4 .5 4.6 2.4l.3 1 .9-.3c2-.6 4.1.5 4.6 2.5l.3 1 .5-.1c2-.4 4 .9 4.4 2.9.8 4 .6 8.1-.8 12l-1.3 3.3c-.6 1.6-2.2 2.7-3.9 2.7H17.4c-1.6 0-3.1-.9-3.8-2.3L5.4 30.1c-1-1.9-.3-4.2 1.6-5.2 1.7-.9 3.8-.4 4.9 1.2l-1.9 0V6.5c0-2.2 1.8-4 4-4Z" fill="var(--hf)" stroke="var(--hi)" stroke-width="2" stroke-linejoin="round"/></svg>';
const pform = (a) => (a.stressed ? 'first-cue' : a.form || 'press');
const loop = () => D('hint-loop');
function hand(a, r, el) {
  const { o } = lay(r), s = a.size || J.T.hint[a.profile === 'practice' ? 'practice' : 'learn'], w = (s * 40) / 48, c = cen(bx(r, el));
  let h = o.querySelector('[data-ccr-motion=hint-hand]');
  if (!h) { h = o.appendChild(mk('div', '', { 'data-ccr-motion': 'hint-hand' })); h.innerHTML = HAND; }
  h.style.cssText = place({ x: c.x - (w * 14) / 40, y: c.y - s / 24, w, h: s }, `--hf:${pt(r, 'hint-hand')};--hi:${pt(r, 'ink')};filter:drop-shadow(0 2px 3px ${pt(r, 'hand-shadow')})`);
  return h;
}
async function press(r, h, el, ms = loop()) {
  const c = cen(bx(r, el)), p = J.T.hint.press;
  const ring = lay(r).o.appendChild(mk('div', place({ x: c.x - 18, y: c.y - 18, w: 36, h: 36 }, `border-radius:50%;box-sizing:border-box;border:2.5px solid ${pt(r, 'ink')};opacity:0`), { 'data-ccr-motion': 'hint-press' }));
  await Promise.all([
    an(r, h, [{ translate: '0 0' }, { translate: `0 ${p}px`, offset: 0.18 }, { translate: `0 ${p}px`, offset: 0.3 }, { translate: '0 0', offset: 0.5 }, { translate: '0 0' }], ms, 'ease-in-out'),
    an(r, ring, [{ opacity: 0, scale: '.4' }, { opacity: 0, scale: '.4', offset: 0.18 }, { opacity: 0.7, scale: '.6', offset: 0.22, easing: J.E['ease-out'] }, { opacity: 0, scale: '1.2', offset: 0.7 }, { opacity: 0, scale: '1.2' }], ms),
  ]);
  ring.remove();
}
const scrim = (t, r) => memo(r, 'scrim', () => { const b = bx(r, t[0]), n = mk('div', place({ x: b.x - 12, y: b.y - 12, w: b.w + 24, h: b.h + 24 }, `border-radius:16px;box-shadow:0 0 0 4000px ${pt(r, 'scrim')};opacity:0`), { 'data-ccr-motion': 'hint-scrim' }); lay(r).o.prepend(n); return n; });
const unhint = (r) => lay(r).o.querySelectorAll('[data-ccr-motion^=hint-]').forEach((n) => n.remove());
M.point = {
  ms: (a, n) => ({ 'first-cue': 2 * D('enter') + D('cue'), sweep: n * loop() + D('enter'), reveal: loop() })[pform(a)] ?? J.T.hint.presses * loop(),
  s: (t, a) => (a.silent ? null : 'sound:hint'),
  hold: (a) => (pform(a) === 'first-cue' ? D('cue') : 0),
  after: (t, a, r) => pform(a) === 'first-cue' && unhint(r),
  async p(t, a, r) {
    const f = pform(a), out = (n) => an(r, n, [{ opacity: 1 }, { opacity: 0 }], D('enter'), 'ease-in');
    snd(r, M.point.s(t, a));
    const h = hand(a, r, t[0]);
    if (f === 'first-cue') {
      const s = scrim(t, r);
      await an(r, s, [{ opacity: 0 }, { opacity: 1 }], D('enter'), 'ease-out');
      let tap = false;
      const tapped = new Promise((res) => t.forEach((el) => el.addEventListener('pointerdown', () => { tap = true; res(); }, { once: true })));
      (async () => { for (let k = 0; k < Math.round(D('cue') / loop()) && !tap; k++) await press(r, h, t[0]); })();
      await Promise.race([wait(r, D('cue')), tapped]);
      return Promise.all([out(s), out(h)]);
    }
    if (f === 'sweep') {
      for (let k = 0; k < t.length; k++) {
        if (!k) { await press(r, h, t[0]); continue; }
        const x0 = parseFloat(h.style.left), y0 = parseFloat(h.style.top);
        hand(a, r, t[k]);
        await an(r, h, [{ translate: `${fm(x0 - parseFloat(h.style.left))}px ${fm(y0 - parseFloat(h.style.top))}px` }, { translate: '0 0' }], loop() / 4, 'ease-move');
        await press(r, h, t[k], (loop() * 3) / 4);
      }
      return out(h);
    }
    await an(r, h, [{ opacity: 0 }, { opacity: 1 }], D('fast'), 'ease-out');
    await press(r, h, t[0], loop() - D('fast'));
    for (let k = 1; k < (f === 'reveal' ? 1 : J.T.hint.presses); k++) await press(r, h, t[0]);
  },
  e(t, a, r) {
    const f = pform(a);
    lay(r).o.querySelectorAll('[data-ccr-motion=hint-press]').forEach((n) => n.remove());
    if (f === 'sweep' || (f === 'first-cue' && !r.reduced)) return unhint(r);
    if (f === 'first-cue') { scrim(t, r).style.opacity = '1'; return hand(a, r, t[0]); }
    const h = hand(a, r, t[0]), off = () => h.remove(); // removed on the learner's tap there
    t.forEach((el) => el.addEventListener('pointerdown', off, { once: true }));
  },
};
// Carry: a copy of the value travels on an arc from its source into its target; the source stays marked
M.carry = {
  ms: (a) => D('morph') + (a.stressed ? flashT({}).total : 0),
  s: (t, a) => (/fill|deposit/.test(a.form || 'fill') ? 'sound:pop' : 'sound:whoosh'),
  val: (t, a) => (a.value != null ? String(a.value) : t[0].textContent.trim()),
  async p(t, a, r) {
    const [src, dst] = t, cs = getComputedStyle(src), s0 = cen(bx(r, src)), s1 = cen(bx(r, dst)), d = { x: s1.x - s0.x, y: s1.y - s0.y };
    const k = isS(src) ? Math.hypot(src.getScreenCTM().a, src.getScreenCTM().b) / r.scale : 1 / loc(r, src, 1, 0).x;
    const c = lay(r).o.appendChild(mk('div', `position:absolute;left:${fm(s0.x)}px;top:${fm(s0.y)}px;transform:translate(-50%,-50%);white-space:nowrap;font:${cs.fontWeight} ${fm(parseFloat(cs.fontSize) * k)}px/1 ${cs.fontFamily};color:${isS(src) ? cs.fill : cs.color};pointer-events:none`, { 'data-ccr-motion': 'carry-copy' }));
    c.textContent = M.carry.val(t, a); r.made.set('copy', c);
    src.setAttribute('data-carried', 'source');
    snd(r, 'sound:whoosh', { ms: D('morph') });
    const ap = Math.max(Math.min(0, d.y) - J.X['arc-lift'] * (a.form === 'extract' ? 0.6 : 1), Math.min(0, d.y, 24 - s0.y)); // peak stays on the board
    await an(r, c, arc({ x: 0, y: 0 }, d, ap), D('morph'), 'ease-move');
    if (/fill|deposit/.test(a.form || 'fill')) snd(r, 'sound:pop');
    if (a.stressed) { M.carry.e(t, a, r); await flash([dst], {}, r); }
  },
  e(t, a, r) {
    const [src, dst] = t, f = a.form || 'fill', now = dst.textContent.trim();
    src.setAttribute('data-carried', 'source');
    if (f === 'fill' || a.value != null || now === '?' || !now) dst.textContent = M.carry.val(t, a);
    full(dst); dst.setAttribute('data-role', f === 'extract' ? 'support' : 'action');
    if (f === 'fill') dst.setAttribute('data-filled', 1);
    r.made.get('copy')?.remove();
  },
};

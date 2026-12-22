// moves.js - the 22 moves of base/moves.json on parts (HTML and SVG), with the Web Animations API.
// run(moveId, targets, args, ctx) -> Promise resolving when the move rests.
// ctx: { board, pacing (a rate), reducedMotion (true|false|null = device), sounds (allowed list|null), play(id, o), scale, moves }
// A move writes one end state (inline styles, data attributes, overlays); reduced motion writes it at once and plays
// the end sound once. Only transforms, opacity, stroke, fill and overlays change. Rarer moves: moves-more.js.
import * as sound from './sound.js';
export { play } from './sound.js';

const NS = 'http://www.w3.org/2000/svg';
const J = {}; // filled by useMoves, one stable object
let ld = null, more = null;
const bare = (id) => String(id).replace(/^[a-z-]+:/, '');
const vals = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.ms ?? v.value]));

/** Use this moves.json object. */
export function useMoves(json) {
  if (J.json === json) return J;
  const T = json.tokens, by = {}, al = {};
  for (const m of json.moves) {
    const id = bare(m.id), z = { id, args: {} };
    by[id] = m; al[id] = al[m.id] = z; al[m.name.toLowerCase()] ??= z;
    for (const a of m.aliases || []) { const y = { id, args: m.aliasArgs?.[a] || {} }; al[a] = y; al[bare(a)] ??= y; }
  }
  return Object.assign(J, { json, D: vals(T.duration), E: vals(T.easing), X: vals(T.distance), L: vals(T.level), T, P: json.paint, by, al });
}
/** The moves data: the board's (useMoves at mount), else base/moves.json and base/sounds.json beside this module. */
export function ready() {
  const s = sound.ready().catch(() => null);
  if (J.json) return s.then(() => J);
  const url = new URL('../base/moves.json', import.meta.url);
  return (ld ||= (async () => {
    const json = typeof window === 'undefined' ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8')) : await (await fetch(url)).json();
    await s;
    return J.json ? J : useMoves(json);
  })().catch((e) => { ld = null; throw e; }));
}
/** 'move:arc' -> { id: 'move', args: { form: 'arc' } }; unknown -> null. */
export const resolve = (id) => (J.al && (J.al[id] || J.al[bare(id)])) || null;

// finish jumps every running move to its end; pause freezes every wait
const RUNS = new WeakMap();
const runs = (b) => RUNS.get(b) || (RUNS.set(b, new Set()), RUNS.get(b));
export function finish(b) { for (const r of runs(b)) { r.fast = 1; r.anims.forEach((a) => a.finish()); } }
export function pause(b) { for (const r of runs(b)) { r.paused = 1; r.anims.forEach((a) => a.pause()); } }
export function resume(b) { for (const r of runs(b)) { r.paused = 0; r.anims.forEach((a) => a.play()); } }
/** Remove every overlay the moves drew. */
export function clear(b) { b.querySelectorAll('[data-ccr-motion]').forEach((n) => n.remove()); }

export async function run(moveId, targets, args = {}, ctx = {}) {
  if (typeof document === 'undefined') return { move: moveId, ms: 0, reduced: true };
  if (ctx.moves) useMoves(ctx.moves);
  if (ctx.base && ctx.base.sounds) sound.useSounds(ctx.base.sounds);
  await ready();
  const hit = resolve(moveId);
  if (!hit) throw new Error(`move "${moveId}" is not defined`);
  const a = { ...hit.args, ...args };
  if (!M[hit.id] || M[hit.id].more?.(a)) await loadMore();
  const m = M[hit.id];
  const t = [].concat(targets || []).filter(Boolean);
  const r = state(ctx, t, hit.id), set = runs(r.board), t0 = performance.now();
  set.add(r);
  try {
    if (r.reduced) {
      await m.e(t, a, r);
      snd(r, m.s?.(t, a));
      if (m.hold) { await wait(r, m.hold(a)); m.after(t, a, r); }
    } else { await m.p(t, a, r); await m.e(t, a, r); }
    for (const [el, [b0, o0]] of r.org) if (!/deg|\d/.test((el.style.rotate || '') + (el.style.scale || ''))) { el.style.transformBox = b0; el.style.transformOrigin = o0; }
  } finally { r.anims.forEach((x) => x.cancel()); set.delete(r); }
  return { move: hit.id, ms: performance.now() - t0, reduced: r.reduced };
}

/** Planned length in ms at pacing 1 (n targets; info: symbols, distance, control, travel). */
export function expectedMs(moveId, args = {}, n = 1, info = {}) {
  const h = resolve(moveId);
  return h && M[h.id] ? M[h.id].ms({ ...h.args, ...args }, n, info) : null;
}
// the rarer moves live in moves-more.js, imported the first time one is played
export function loadMore() {
  return (more ||= import('./moves-more.js').then((x) => x.install(M, { J, D, an, wait, at, snd, pt, col, memo, fm, tr, gT, gR, op, isS, show, hide, full, add, cen, isRel, org, mk, lay, ink, bx, loc, toward, tied, tiedAll, rad, place, arc, K, spec, flash, flashT, stag, hopMs, strike, dashIn, shakeOf })));
}

function state(ctx, t, id) {
  const board = ctx.board || t[0]?.closest?.('.ccr-board') || document.body;
  const th = board.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  return {
    id, board, ctx, th, anims: new Set(), made: new Map(), org: new Map(),
    pacing: ctx.pacing > 0 ? ctx.pacing : 1,
    reduced: ctx.reducedMotion ?? !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    get scale() { return ctx.scale || (board.offsetWidth ? board.getBoundingClientRect().width / board.offsetWidth : 1); },
  };
}

// ---- small helpers
const D = (k) => J.D[k];
function an(r, el, f, ms, ease = 'linear', o = {}) {
  const x = el.animate(f, { duration: Math.max(0, ms / r.pacing), easing: J.E[ease] || ease, fill: 'both', iterations: o.iter || 1, delay: (o.delay || 0) / r.pacing });
  r.anims.add(x);
  if (r.fast) x.finish(); else if (r.paused) x.pause();
  return x.finished.catch(() => null);
}
const wait = (r, ms) => (ms > 0 ? an(r, r.board, [], ms) : Promise.resolve());
const at = (r, ms, fn) => (ms > 0 ? wait(r, ms).then(fn) : fn());
function snd(r, id, o = {}) {
  const ok = r.ctx.sounds;
  if (!id || (Array.isArray(ok) && !ok.some((n) => bare(n) === bare(id)))) return;
  const opts = { ...o, ms: o.ms && o.ms / r.pacing };
  r.ctx.play ? r.ctx.play(id, opts) : sound.play(id, { ...opts, allowed: ok });
}
const pt = (r, k) => `var(${J.P[k].css}, ${J.P[k][r.th]})`;
const col = (r, k) => getComputedStyle(r.board).getPropertyValue(J.P[k].css).trim() || J.P[k][r.th];
const memo = (r, k, fn) => (r.made.has(k) || r.made.set(k, fn()), r.made.get(k));
const fm = (n) => Math.round(n * 100) / 100;
const tr = (x, y) => (typeof x === 'object' ? `${fm(x.x)}px ${fm(x.y)}px` : `${fm(x)}px ${fm(y)}px`);
const gT = (el) => { const p = (el.style.translate || '').split(' ').map(parseFloat); return { x: p[0] || 0, y: p[1] || 0 }; };
const gR = (el) => parseFloat(el.style.rotate) || 0;
const op = (el) => +getComputedStyle(el).opacity;
const isS = (el) => el instanceof SVGGraphicsElement && el.parentNode instanceof SVGElement;
const show = (el) => { el.style.visibility = 'visible'; el.removeAttribute('data-gone'); };
const hide = (el) => { el.style.opacity = '0'; el.style.visibility = 'hidden'; el.setAttribute('data-gone', '1'); };
const full = (el) => { show(el); el.style.opacity = '1'; };
const add = (p, d) => ({ x: p.x + d.x, y: p.y + d.y });
const cen = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const isRel = (a) => a.release || a.form === 'release' || a.form === 'off';

function org(r, el) {
  if (!r.org.has(el)) r.org.set(el, [el.style.transformBox, el.style.transformOrigin]);
  if (isS(el)) el.style.transformBox = 'fill-box';
  el.style.transformOrigin ||= 'center';
}
function mk(tag, css = '', at = {}, svg) {
  const n = svg ? document.createElementNS(NS, tag) : document.createElement(tag);
  if (css) n.style.cssText = css;
  for (const k in at) n.setAttribute(k, at[k]);
  return n;
}
// two layers in the board: under (z -1, frames) and over (z 30, rings, notes, hands)
function lay(r) {
  let o = r.board.querySelector(':scope>[data-ccr-motion=over]');
  if (!o) {
    const l = (z, i) => mk('div', `position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:${i}`, { 'data-ccr-motion': z, 'aria-hidden': 'true' });
    r.board.style.isolation = 'isolate';
    r.board.prepend(l('under', -1)); r.board.append((o = l('over', 30)));
  }
  return { o, u: r.board.querySelector(':scope>[data-ccr-motion=under]') };
}
function ink(r) {
  const { o } = lay(r);
  return o.querySelector(':scope>svg') || o.appendChild(mk('svg', 'position:absolute;left:0;top:0;overflow:visible', { 'data-ccr-motion': 'ink', width: 1, height: 1 }, 1));
}
// a node's box in board units, from the layers' origin
function bx(r, el) {
  // a part can name the box it stands for (a half symbol drawn by clipping a whole one): [data-ccr-box] inside it
  const k = (el.querySelector && el.querySelector(':scope > [data-ccr-box]')) || el;
  const o = lay(r).o.getBoundingClientRect(), b = k.getBoundingClientRect(), s = r.scale;
  return { x: (b.left - o.left) / s, y: (b.top - o.top) / s, w: b.width / s, h: b.height / s };
}
// board units -> the node's own translate units
function loc(r, el, x, y) {
  let s;
  if (isS(el)) { const m = el.parentNode.getScreenCTM(); s = m ? Math.hypot(m.a, m.b) : r.scale; }
  else { const p = el.parentElement || r.board; s = p.offsetWidth ? p.getBoundingClientRect().width / p.offsetWidth : r.scale; }
  const k = r.scale / s;
  return { x: x * k, y: y * k };
}
function toward(r, el, a) {
  const c = cen(bx(r, el)), to = a.to;
  if (to instanceof Element) { const d = cen(bx(r, to)); return { x: d.x - c.x, y: d.y - c.y }; }
  if (to) return { x: (to.x ?? c.x) - c.x, y: (to.y ?? c.y) - c.y };
  return typeof a.by === 'number' ? { x: a.by, y: 0 } : { x: a.by?.x || 0, y: a.by?.y || 0 };
}
const tied = (root, key, t) => [...root.querySelectorAll(`[data-ccr-motion="${key}"]`)].find((n) => n._for === t);
const tiedAll = (root, key, t) => [...root.querySelectorAll(`[data-ccr-motion="${key}"]`)].filter((n) => [].concat(n._for).some((x) => t.includes(x)));
const rad = (el, b) => (el instanceof SVGCircleElement || el instanceof SVGEllipseElement ? Math.max(b.w, b.h) / 2 : el instanceof SVGRectElement ? +el.getAttribute('rx') || 0 : isS(el) ? 6 : parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
const place = (b, more = '') => `position:absolute;left:${fm(b.x)}px;top:${fm(b.y)}px;width:${fm(b.w)}px;height:${fm(b.h)}px;pointer-events:none;${more}`;
function arc(p0, p1, apex, n = 16) {
  const cx = (p0.x + p1.x) / 2, cy = 2 * apex - (p0.y + p1.y) / 2, f = [];
  for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; f.push({ translate: tr(v * v * p0.x + 2 * v * u * cx + u * u * p1.x, v * v * p0.y + 2 * v * u * cy + u * u * p1.y), offset: u }); }
  return f;
}

// ---- the generic keyframe runner: one spec from moves.json (or a list run in turn)
const V = (el, v) => (typeof v !== 'string' ? v : v === 'cur' ? op(el) : (v[0] === '-' ? -1 : 1) * (J.X[v.replace('-', '')] ?? J.L[v.replace('-', '')]));
async function K(r, el, s, o = {}) {
  if (Array.isArray(s)) { for (const x of s) await K(r, el, x, o); return; }
  if (s.wait) return wait(r, D(s.wait));
  const b = gT(el), R = gR(el), k = s.keys, n = Math.max(...Object.values(k).map((v) => v.length)), f = [];
  if (k.rot || k.s) org(r, el);
  for (let j = 0; j < n; j++) {
    const g = (c) => k[c] && V(el, k[c][Math.min(j, k[c].length - 1)]), q = {};
    if (k.x || k.y) q.translate = tr(add(b, loc(r, el, g('x') || 0, g('y') || 0)));
    if (k.o) q.opacity = g('o');
    if (k.rot) q.rotate = `${R + g('rot')}deg`;
    if (k.off) q.outlineOffset = `${g('off')}px`;
    if (k.sw) q.strokeWidth = `${g('sw')}px`;
    if (s.at) q.offset = s.at[j];
    if (s.kease) q.easing = J.E[s.kease];
    f.push(q);
  }
  return an(r, el, f, D(s.dur), s.ease, { iter: o.iter || s.iter, delay: o.delay });
}
const spec = (id, a, def) => (a.stressed && J.by[id].stressed?.play) || J.by[id].forms[a.form || def]?.play || J.by[id].forms[def].play;

// ---- shared pieces: flash tint + pop, the ring, a shake
function flashT(a, st) {
  const times = a.form === 'times' ? Math.max(1, Math.round(a.times || 2)) : 1, one = D('fast') + D('enter');
  const out = Math.max(times * one, D('fast') + D('beat') * (st ? 2 : 1));
  return { times, one, out, total: out + D('enter') };
}
function behind(el, key) {
  let n = tied(el.parentNode, key, el);
  if (!n) {
    const b = el.getBBox(), p = key === 'highlight' ? 4 : 6;
    n = mk('rect', 'pointer-events:none', { 'data-ccr-motion': key, x: b.x - p, y: b.y - p, width: b.width + 2 * p, height: b.height + 2 * p, rx: 6 }, 1);
    if (el.getAttribute('transform')) n.setAttribute('transform', el.getAttribute('transform'));
    n.style.translate = el.style.translate; n._for = el; el.before(n);
  }
  return n;
}
async function flash(t, a, r, st) {
  const T = flashT(a, st), tint = col(r, 'highlight-tint'), pop = J.L['pop-scale'], w = (ms) => ms / T.total, jobs = [];
  for (const el of t) {
    org(r, el);
    const f = [{ scale: '1', offset: 0 }];
    for (let i = 0; i < T.times; i++) f.push({ scale: String(pop), offset: w(i * T.one + D('fast')), easing: J.E['ease-out'] }, { scale: '1', offset: w((i + 1) * T.one), easing: J.E['ease-out'] });
    if (f.at(-1).offset < 1) f.push({ scale: '1', offset: 1 });
    jobs.push(an(r, el, f, T.total));
    const g = (on) => (isS(el) ? { opacity: on } : { backgroundColor: on ? tint : getComputedStyle(el).backgroundColor, boxShadow: `0 0 0 ${on * 6}px ${tint}` });
    const tf = [{ ...g(0), offset: 0 }, { ...g(1), offset: w(D('fast')) }, { ...g(1), offset: w(T.out) }, { ...g(0), offset: 1 }];
    if (isS(el)) { const n = behind(el, 'flash-tint'); n.style.fill = tint; jobs.push(an(r, n, tf, T.total, 'ease').then(() => n.remove())); }
    else jobs.push(an(r, el, tf, T.total, 'ease'));
  }
  if (st) jobs.push(ringOnce(t, r));
  await Promise.all(jobs);
}
function ringOf(r, el, form, key = 'ring') {
  const { o } = lay(r), b = bx(r, el);
  const n = tied(o, key, el) || o.appendChild(mk('div', '', { 'data-ccr-motion': key }));
  n._for = el; n.dataset.form = form;
  n.style.cssText = place(b, `border-radius:${fm(rad(el, b))}px;outline:${J.T.ring.width}px solid ${pt(r, 'attention-ring')};outline-offset:${form === 'control' ? J.T.ring.controlGap : J.T.ring.offset}px`);
  return n;
}
const ringOnce = (t, r) => Promise.all(t.map((el) => { const n = ringOf(r, el, 'object', 'ring-once'); return K(r, n, { ...J.by.ring.forms.object.play, iter: 1 }).then(() => n.remove()); }));
const ringForm = (el, a) => (a.form && a.form !== 'clear' ? a.form : el.getAttribute('data-cc-kind') === 'control' ? 'control' : 'object');
const shakeOf = (el, a, r) => (a.form === 'until-hold' ? K(r, el, J.by.shake.forms.cycles.play, { iter: Math.max(1, Math.floor((a.hold ?? D('hold')) / D('wiggle'))) }) : K(r, el, spec('shake', a, 'cycles')));
const stag = (n) => (n - 1) * D('stagger');

// ---- the moves: ms (planned), s (end sound), p (play), e (end state)
const M = {};
M.enter = {
  ms: (a, n, i) => stag(n) + (a.form === 'full' ? D('morph') : a.stressed ? D('enter') + D('morph') : a.form === 'type' ? ((i.symbols || 1) - 1) * D('type-gap') + D('enter') : D('enter')),
  s: (t, a) => (/fade|offer|full/.test(a.form) || a.stressed ? null : 'sound:tick'),
  async p(t, a, r) {
    await Promise.all(t.map(async (el, i) => {
      const d = i * D('stagger');
      if (a.form !== 'full') show(el);
      if (a.form === 'type' && !el.children.length) {
        const txt = el.textContent, sp = [...txt].map(() => mk(isS(el) ? 'tspan' : 'span', '', {}, isS(el)));
        el.textContent = ''; el.style.opacity = '1';
        sp.forEach((s, j) => { s.textContent = txt[j]; el.append(s); if (/\S/.test(txt[j])) at(r, d + j * D('type-gap'), () => snd(r, 'sound:tick')); });
        await Promise.all(sp.map((s, j) => K(r, s, spec('enter', a, 'write'), { delay: d + j * D('type-gap') })));
        el.textContent = txt; return;
      }
      if (M.enter.s(t, a)) at(r, d, () => snd(r, 'sound:tick'));
      await K(r, el, spec('enter', a, 'write'), { delay: d });
    }));
  },
  e(t, a) { for (const el of t) { full(el); if (a.form === 'offer') { el.style.opacity = J.L.offer; el.setAttribute('data-offer', 1); } else el.removeAttribute('data-offer'); } },
};
M.exit = {
  ms: (a) => D('enter') * (a.stressed ? 2 : 1),
  s: (t, a) => (a.form === 'away' ? 'sound:whoosh' : null),
  async p(t, a, r) { if (a.stressed) await strike(t, r); snd(r, M.exit.s(t, a), { ms: D('enter') }); await Promise.all(t.map((el) => K(r, el, J.by.exit.forms[a.form || 'fade'].play))); },
  e(t, a, r) { t.forEach(hide); tiedAll(ink(r), 'strike', t).forEach((n) => n.remove()); },
};
const isText = (el) => el.getAttribute('data-cc-kind') === 'text';
M.rest = {
  ms: () => D('enter'),
  p: (t, a, r) => Promise.all(t.map((el) => (a.form === 'history' || (isText(el) && !isRel(a)) ? wait(r, D('enter')) : K(r, el, spec('rest', a, 'rest'))))),
  e(t, a) {
    for (const el of t) {
      if (isRel(a)) {
        el.style.opacity = '1';
        if (el.hasAttribute('data-rest-was')) { const w = el.getAttribute('data-rest-was'); w ? el.setAttribute('data-state', w) : el.removeAttribute('data-state'); el.removeAttribute('data-rest-was'); }
        el.removeAttribute('data-rest');
      } else if (a.form === 'history' || isText(el)) {
        if (!el.hasAttribute('data-rest-was')) el.setAttribute('data-rest-was', el.getAttribute('data-state') || '');
        el.setAttribute('data-state', 'muted'); el.setAttribute('data-rest', a.form === 'history' ? 'history' : 'rest');
        if (a.form !== 'history') el.style.opacity = '1';
      } else { el.style.opacity = a.stressed ? J.L.recede : J.L.rest; el.setAttribute('data-rest', a.stressed ? 'recede' : 'rest'); }
    }
  },
};
const hopMs = () => Math.round(D('enter') * 1.3);
M.move = { // straight and arc here; hop, turn, copy, line-up and send (stressed) in moves-more.js
  more: (a) => /hop|turn|copy|line-up/.test(a.form) || a.stressed,
  ms: (a, n, i) => stag(n) + (a.form === 'hop' ? Math.max(1, Math.min(12, a.steps || 1)) * hopMs() : a.form === 'turn' ? 2 * D('morph') : (a.stressed ? D('anticipate-time') : 0) + (a.stressed && i.distance > 300 ? D('draw') : D('morph'))),
  s: (t, a) => (/hop|turn/.test(a.form) ? 'sound:tick' : /arc|copy/.test(a.form) ? 'sound:drop' : 'sound:whoosh'),
  plan: (t, a, r) => memo(r, 'plan', () => (a.form === 'line-up' ? M.lineUp(t, a, r) : t.map((el) => toward(r, el, a)))),
  movers: (t, a, r) => (a.form === 'copy' ? M.copies(t, r) : t),
  async p(t, a, r) {
    const P = M.move.plan(t, a, r);
    if (!/hop|turn/.test(a.form)) snd(r, 'sound:whoosh', { ms: D('morph') });
    await Promise.all(M.move.movers(t, a, r).map(async (el, i) => {
      await wait(r, i * D('stagger'));
      const b = gT(el), L = loc(r, el, P[i].x, P[i].y), e = add(b, L);
      if (/hop|turn/.test(a.form) || a.stressed) return M.moveForm(el, b, L, e, P[i], a, r);
      if (!/arc|copy/.test(a.form)) return an(r, el, [{ translate: tr(b) }, { translate: tr(e) }], D('morph'), 'ease-move');
      await an(r, el, arc(b, e, Math.min(b.y, e.y) + loc(r, el, 0, -J.X['arc-lift'] * (a.lift || 1)).y), D('morph'), 'ease-move');
      snd(r, 'sound:drop');
    }));
  },
  e(t, a, r) {
    const P = M.move.plan(t, a, r);
    M.move.movers(t, a, r).forEach((el, i) => {
      if (a.form === 'turn') { org(r, el); el.style.rotate = `${fm(gR(el) + (a.deg ?? 90))}deg`; }
      else { el.style.translate = tr(add(gT(el), loc(r, el, P[i].x, P[i].y))); if (a.form === 'copy') show(el); }
    });
  },
};
M.flash = {
  ms: (a) => (a.stressed ? Math.max(flashT(a, 1).total, D('pulse')) : flashT(a).total),
  p: (t, a, r) => flash(t, a, r, a.stressed),
  e: (t, a, r) => r.board.querySelectorAll('[data-ccr-motion=flash-tint],[data-ccr-motion=ring-once]').forEach((n) => t.includes(n._for) && n.remove()),
};
// A highlight tints the thing itself. A painted face (a surface, a pill, a card, an option) takes the gold tint
// as its own fill and keeps its border and edge; only words with no face of their own get a tint behind them.
const PAINTED = ':is([data-cc-kind="surface"],[data-cc-kind="control"]):not(svg *)';
const hasFace = (n) => n.matches?.(PAINTED) && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(n).backgroundColor);
function faceOf(el) {
  if (isS(el) || el.matches(PAINTED) || el.matches('[data-cc-kind]')) return el;
  const all = [...el.querySelectorAll(PAINTED)].filter(hasFace);
  const top = all.filter((n) => !all.some((m) => m !== n && m.contains(n)));
  return top.length === 1 ? top[0] : el; // one face: tint it; several (a set of options): tint the whole
}
M.highlight = {
  ms: (a) => (a.stressed && !isRel(a) ? D('pulse') : D('enter')),
  async p(t, a, r) {
    const off = isRel(a), tint = col(r, 'highlight-tint'), j = [];
    t = t.map(faceOf);
    for (const el of t) {
      if (isS(el)) { if (off && !tied(el.parentNode, 'highlight', el)) continue; // releasing what was never lit: nothing to fade
        const n = behind(el, 'highlight'); n.style.fill = tint; j.push(an(r, n, [{ opacity: +off }, { opacity: +!off }], D('enter'), 'ease')); continue; }
      if (off && !el.hasAttribute('data-ccr-was')) continue;
      const cs = getComputedStyle(el), now = { backgroundColor: cs.backgroundColor, boxShadow: cs.boxShadow === 'none' ? '0 0 0 0px transparent' : cs.boxShadow, color: cs.color };
      if (el.matches(PAINTED)) { j.push(an(r, el, [{ backgroundColor: cs.backgroundColor, color: cs.color }, off ? { backgroundColor: el.style.backgroundColor || getComputedStyle(el).getPropertyValue('--p-fill'), color: getComputedStyle(el).getPropertyValue('--p-text') } : { backgroundColor: tint, color: col(r, 'highlight-ink') }], D('enter'), 'ease')); continue; }
      j.push(an(r, el, [now, off ? { backgroundColor: 'transparent', boxShadow: '0 0 0 0px transparent', color: getComputedStyle(el.parentElement).color } : { backgroundColor: tint, boxShadow: `0 0 0 4px ${tint}`, color: col(r, 'highlight-ink') }], D('enter'), 'ease'));
    }
    if (a.stressed && !off) j.push(ringOnce(t, r));
    await Promise.all(j);
  },
  e(t, a, r) {
    const off = isRel(a);
    t = t.map(faceOf);
    for (const el of t) {
      const s = el.style;
      if (isS(el)) {
        const txt = el instanceof SVGTextContentElement;
        if (off) { tied(el.parentNode, 'highlight', el)?.remove(); if (txt) s.fill = el.getAttribute('data-ccr-fill') || ''; el.removeAttribute('data-ccr-fill'); }
        else { const n = behind(el, 'highlight'); n.style.fill = pt(r, 'highlight-tint'); n.style.opacity = '1'; if (txt) { if (!el.hasAttribute('data-ccr-fill')) el.setAttribute('data-ccr-fill', s.fill); s.fill = pt(r, 'highlight-ink'); } }
      } else if (off) {
        const w = JSON.parse(el.getAttribute('data-ccr-was') || '{}');
        Object.assign(s, { backgroundColor: w.bg || '', boxShadow: w.sh || '', color: w.co || '', borderRadius: w.ra || '' }); el.removeAttribute('data-ccr-was');
      } else {
        if (!el.hasAttribute('data-ccr-was')) el.setAttribute('data-ccr-was', JSON.stringify({ bg: s.backgroundColor, sh: s.boxShadow, co: s.color, ra: s.borderRadius }));
        if (el.matches(PAINTED)) Object.assign(s, { backgroundColor: pt(r, 'highlight-tint'), color: pt(r, 'highlight-ink') });
        else Object.assign(s, { backgroundColor: pt(r, 'highlight-tint'), boxShadow: `0 0 0 4px ${pt(r, 'highlight-tint')}`, color: pt(r, 'highlight-ink'), borderRadius: '6px' });
      }
      off ? el.removeAttribute('data-highlight') : el.setAttribute('data-highlight', 'on');
    }
    M.flash.e(t, a, r);
  },
};
const strokeWas = (el) => el.hasAttribute('data-ccr-stroke') || el.setAttribute('data-ccr-stroke', JSON.stringify([el.style.stroke, el.style.strokeWidth]));
M.ring = {
  ms: (a) => (a.form === 'clear' ? D('enter') : 2 * D('pulse') + (a.stressed ? D('morph') : 0)),
  s: (t, a) => (a.form === 'clear' ? null : 'sound:nudge'),
  async p(t, a, r) {
    if (a.form === 'clear') return Promise.all(t.map((el) => { const n = tied(lay(r).o, 'ring', el); return n ? an(r, n, [{ opacity: 1 }, { opacity: 0 }], D('enter'), 'ease-in') : wait(r, D('enter')); }));
    snd(r, 'sound:nudge');
    await Promise.all(t.map(async (el) => {
      const f = ringForm(el, a);
      if (f === 'svg-part') { strokeWas(el); el.style.stroke = pt(r, 'attention-ring'); await K(r, el, J.by.ring.forms[f].play); }
      else await K(r, ringOf(r, el, f), J.by.ring.forms[f].play);
      if (!a.stressed) return;
      // sheen: one white band passes over the ringed thing
      const b = bx(r, el), [s0, s1] = J.T.ring.sheen.band;
      const c = lay(r).o.appendChild(mk('div', place(b, `border-radius:${fm(rad(el, b))}px;overflow:hidden`), { 'data-ccr-motion': 'sheen' }));
      const band = c.appendChild(mk('div', `position:absolute;inset:0;background:linear-gradient(100deg,transparent ${s0 * 100}%,${col(r, 'sheen')} 50%,transparent ${s1 * 100}%)`));
      await an(r, band, [{ translate: '-100% 0' }, { translate: '100% 0' }], D('morph'), 'ease-move');
      c.remove();
    }));
  },
  e(t, a, r) {
    for (const el of t) {
      if (a.form === 'clear') {
        tied(lay(r).o, 'ring', el)?.remove();
        if (el.hasAttribute('data-ccr-stroke')) { [el.style.stroke, el.style.strokeWidth] = JSON.parse(el.getAttribute('data-ccr-stroke')); el.removeAttribute('data-ccr-stroke'); }
        el.removeAttribute('data-ring'); continue;
      }
      const f = ringForm(el, a);
      if (f === 'svg-part') { strokeWas(el); el.style.stroke = pt(r, 'attention-ring'); el.style.strokeWidth = `${J.T.ring.strokeFrom}px`; } else ringOf(r, el, f);
      el.setAttribute('data-ring', f);
    }
  },
};
M.shake = {
  ms: (a) => (a.form === 'once' ? D('morph') : a.form === 'until-hold' ? Math.max(1, Math.floor((a.hold ?? D('hold')) / D('wiggle'))) * D('wiggle') : a.stressed ? 5 * D('wiggle') + D('beat') : 3 * D('wiggle')),
  s: (t, a) => (a.silent ? null : 'sound:wrong'),
  p: (t, a, r) => (snd(r, M.shake.s(t, a)), Promise.all(t.map((el) => shakeOf(el, a, r)))),
  e() {},
};
M.bounce = {
  ms: (a, n) => stag(n) + D('swell'),
  p: (t, a, r) => Promise.all(t.map((el, i) => K(r, el, spec('bounce', a, 'lift'), { delay: i * D('stagger') }))),
  e() {},
};

// strike: a stroke through each target
const dashIn = (r, n, L, ms, ease) => { n.style.strokeDasharray = `${L} ${L}`; return an(r, n, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], ms, ease).then(() => { n.style.strokeDasharray = ''; }); };
async function strike(t, r) {
  snd(r, 'sound:scratch', { ms: D('enter') });
  await Promise.all(t.map((el) => {
    const b = bx(r, el), l = tiedAll(ink(r), 'strike', [el])[0] || ink(r).appendChild(mk('line', `stroke:${pt(r, 'ink')};stroke-width:3;stroke-linecap:round`, { 'data-ccr-motion': 'strike', x1: fm(b.x - 2), y1: fm(b.y + b.h + 2), x2: fm(b.x + b.w + 2), y2: fm(b.y - 2) }, 1));
    l._for = el;
    return dashIn(r, l, Math.hypot(b.w + 4, b.h + 4), D('enter'), 'ease-out');
  }));
}

// base-ten - base-ten blocks for a number, one group per place (thousands, hundreds, tens, ones).
//   places: blocks[i] blocks in place i, highest place first, ones last; a unit is a small cube, a ten a rod
//           of 10 units, a hundred a flat of 10 rods, a thousand a cube of 10 flats (drawn with depth).
// Hues: the place-value hues: thousands teal, hundreds, tens and ones blue (ones blue as counting's ten-frame).
// Parts: thing[n] (figure, one block; numbered across the places, highest first; data { place, power }),
//        group[i] (figure, the place's tray), head[i] (text, the place name), count[i] (text, the blocks in the
//        place, a numeral under the tray, hidden until a step enters it).
// Rest looks: a block is the hue's fill with a base outline and its unit lines; a tray is the hue's tint.
//   Every other state paints from --p-* (the matrix).
// Verbs: pick - tap a block or a tray -> { index: the group, place: its power } (expect.on part group);
//        count - tap each block; each shows the running total of the blocks counted; judged { count } (the
//        blocks) when all are counted, the value carries { total }.
// Moves: exchange { at, down } - ten blocks of place `at` (0: ones) travel together and become one block of the
//   next place up; down: true breaks one block of place `at` into ten of the place below. End values by ctx.set;
//   the blocks that stay glide to their new places (FLIP); reduced motion lands on the end values.

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-bt{width:100%;height:100%;overflow:visible}
.ccr-bt .ccr-bt-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-bt .ccr-bt-line{fill:none;stroke:var(--p-edge);stroke-width:1;pointer-events:none}
.ccr-bt [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-bt-face{fill:var(--h-fill);stroke:var(--h-base);stroke-width:2}
.ccr-bt [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-bt-top{fill:var(--h-group)}
.ccr-bt [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-bt-side{fill:var(--h-fill2)}
.ccr-bt [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-bt-line{stroke:var(--h-base)}
.ccr-bt .ccr-bt-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-bt [data-tap] .ccr-bt-hit,.ccr-bt [data-tap] > .ccr-bt-tray{cursor:pointer}
.ccr-bt .ccr-bt-tray{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-bt [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-bt-tray{fill:var(--h-group);stroke:none}
.ccr-bt .ccr-bt-head{fill:var(--h-text);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);font-family:var(--ccr-font);pointer-events:none}
.ccr-bt .ccr-bt-count{fill:var(--h-text);stroke:none;font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);font-family:var(--ccr-font);font-variant-numeric:tabular-nums}
.ccr-bt .ccr-bt-num{fill:var(--ccr-ink);stroke:var(--ccr-surface);stroke-width:4;paint-order:stroke;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);font-family:var(--ccr-font);pointer-events:none}
`;

const NAMES = ['Ones', 'Tens', 'Hundreds', 'Thousands'];
const ONE = ['one', 'ten', 'hundred', 'thousand'];
const SIZE = [[1, 1], [1, 10], [10, 10], [13.5, 13.5]]; // block box in units (a thousand cube shows its depth)
const GAP = [0.5, 0.6, 1, 1.5]; // between blocks, in units
const PAD = 12, COLGAP = 16;

export const blocksOf = (v) => (Array.isArray(v.blocks) && v.blocks.length ? v.blocks : [1, 2, 3, 4]).slice(0, 4).map((x) => Math.max(0, Math.min(19, x | 0)));
const hueOf = (p) => (p === 3 ? 'teal' : 'blue');
const colsOf = (p, n) => (!n ? 1 : p === 0 ? Math.ceil(n / 5) : p === 1 ? Math.min(n, 10) : Math.ceil(Math.sqrt(n)));

/** Plan (slot units) every tray, block, head and count. Pure. minP: the least pitch of a tapped unit or rod. */
export function plan(B, W, H, { minP = 0, minW = 0, label = 16, numeral = 24, heads = true } = {}) {
  const L = B.length;
  const headH = heads ? Math.round(label * 1.6) : 0, countH = numeral + 14;
  const Hav = H - 4 - headH - countH - 2 * PAD;
  const headW = (i) => (heads ? NAMES[L - 1 - i].length * label * 0.62 : 0);
  const geo = (u) => B.map((n, i) => {
    const p = L - 1 - i, bw = SIZE[p][0] * u, bh = SIZE[p][1] * u, g = GAP[p] * u;
    const px = Math.max(bw + g, p <= 1 ? minP : 0), py = Math.max(bh + g, p === 0 ? minP : 0);
    const c = colsOf(p, n), r = n ? (p === 0 ? Math.min(n, 5) : Math.ceil(n / c)) : 0;
    const cw = n ? (c - 1) * px + bw : 0, ch = r ? (r - 1) * py + bh : 0;
    return { p, n, u, bw, bh, px, py, c, r, cw, ch, w: Math.max(cw + 2 * PAD, headW(i) + 2 * PAD, 3 * u + 2 * PAD, minW) };
  });
  let u = 40, G = geo(u);
  const fits = (G) => G.every((g) => g.ch <= Hav) && G.reduce((s, g) => s + g.w, 0) + COLGAP * (L - 1) <= W - 8;
  while (u > 2 && !fits(G)) { u -= 0.25; G = geo(u); }
  const tw = G.reduce((s, g) => s + g.w, 0) + COLGAP * (L - 1);
  const top = 2, colH = headH + Hav + 2 * PAD;
  let x = (W - tw) / 2;
  const trays = [], things = [];
  G.forEach((g, i) => {
    const t = { i, p: g.p, x, y: top, w: g.w, h: colH, head: { x: x + g.w / 2, y: top + PAD + label * 0.8 }, count: { x: x + g.w / 2, y: top + colH + numeral + 4, text: String(g.n) } };
    trays.push(t);
    const x0 = x + (g.w - g.cw) / 2, y0 = top + PAD + headH + (Hav - g.ch) / 2;
    for (let k = 0; k < g.n; k++) {
      const col = g.p === 0 ? Math.floor(k / 5) : k % g.c, row = g.p === 0 ? k % 5 : Math.floor(k / g.c);
      things.push({ i, k, p: g.p, x: x0 + col * g.px + g.bw / 2, y: y0 + row * g.py + g.bh / 2, bw: g.bw, bh: g.bh, hw: Math.max(g.bw, Math.min(g.px, minP || g.bw)), hh: Math.max(g.bh, Math.min(g.py, minP || g.bh)) });
    }
    x += g.w + COLGAP;
  });
  return { u, trays, things };
}

/** One block's shapes, centred on 0 0. */
function shapes(s, p, u) {
  const f = (n) => +n.toFixed(2);
  const lines = (d) => s('path', { class: 'ccr-bt-line', d });
  if (p === 0) return [s('rect', { class: 'ccr-bt-face', x: f(-u / 2), y: f(-u / 2), width: f(u), height: f(u), rx: f(u * 0.12) })];
  if (p === 1) {
    let d = ''; for (let j = 1; j < 10; j++) d += `M${f(-u / 2)} ${f(-5 * u + j * u)}h${f(u)}`;
    return [s('rect', { class: 'ccr-bt-face', x: f(-u / 2), y: f(-5 * u), width: f(u), height: f(10 * u) }), lines(d)];
  }
  const a = p === 2 ? -5 * u : -6.75 * u, b = p === 2 ? -5 * u : -3.25 * u, e = 10 * u, dp = 3.5 * u;
  let d = '';
  for (let j = 1; j < 10; j++) d += `M${f(a + j * u)} ${f(b)}v${f(e)}M${f(a)} ${f(b + j * u)}h${f(e)}`;
  const out = [];
  if (p === 3) {
    let t = '';
    for (let j = 1; j < 10; j++) t += `M${f(a + j * u)} ${f(b)}l${f(dp)} ${f(-dp)}M${f(a + e)} ${f(b + j * u)}l${f(dp)} ${f(-dp)}`;
    out.push(s('path', { class: 'ccr-bt-face ccr-bt-top', d: `M${f(a)} ${f(b)}l${f(dp)} ${f(-dp)}h${f(e)}l${f(-dp)} ${f(dp)}z` }),
      s('path', { class: 'ccr-bt-face ccr-bt-side', d: `M${f(a + e)} ${f(b)}l${f(dp)} ${f(-dp)}v${f(e)}l${f(-dp)} ${f(dp)}z` }), lines(t));
  }
  out.push(s('rect', { class: 'ccr-bt-face', x: f(a), y: f(b), width: f(e), height: f(e) }), lines(d));
  return out;
}

export function draw(ctx) {
  const v = ctx.values;
  const B = blocksOf(v);
  const L = B.length;
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const asked = Array.isArray(ctx.asked) ? ctx.asked : ['pick', 'count'];
  const askPick = asked.includes('pick'), askCount = asked.includes('count');
  const size = (r, d) => (ctx.typeSize ? ctx.typeSize(r) : d);
  const P = plan(B, W, H, { minP: askCount ? hit + 4 : 0, minW: askPick ? hit + 8 : 0, label: size('label', 16), numeral: size('numeral', 24), heads: v.heads !== false });
  const s = ctx.s;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-bt');
  svg.setAttribute('role', 'img');
  const number = B.reduce((t, n, i) => t + n * 10 ** (L - 1 - i), 0);
  svg.setAttribute('aria-label', `${number} in base-ten blocks: ` + B.map((n, i) => `${n} ${ONE[L - 1 - i]}${n === 1 ? '' : 's'}`).join(', '));
  svg._bt = P;

  const act = (verb, d) => ctx.act(verb, d);
  const trays = P.trays.map((t) => {
    const g = s('g', { 'data-hue': hueOf(t.p), 'data-bt-col': t.i }, s('rect', { class: 'ccr-bt-tray', x: t.x, y: t.y, width: t.w, height: t.h, rx: 12 }));
    g.style.setProperty('--p-radius', '12px');
    if (askPick) { g.dataset.tap = ''; g.addEventListener('click', () => act('pick', { index: t.i })); }
    ctx.part(g, { name: 'group', index: t.i, kind: 'figure', hit: askPick, data: { place: t.p } });
    svg.append(g);
    if (v.heads !== false) {
      const h = s('text', { class: 'ccr-bt-head', x: t.head.x, y: t.head.y, 'text-anchor': 'middle', 'data-hue': hueOf(t.p), 'data-bt-col': t.i }, ctx.text(NAMES[t.p]));
      ctx.part(h, { name: 'head', index: t.i, kind: 'text' });
      svg.append(h);
    }
    return g;
  });
  const things = P.things.map((t, n) => {
    const hw = t.hw, hh = t.hh;
    const g = s('g', { transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`, 'data-hue': hueOf(t.p), 'data-bt-key': `${t.i}:${t.k}` },
      s('rect', { class: 'ccr-bt-hit', x: -hw / 2, y: -hh / 2, width: hw, height: hh }), ...shapes(s, t.p, P.u));
    if (askPick || askCount) g.dataset.tap = '';
    g.addEventListener('click', (e) => { e.stopPropagation(); act('count', { index: n }); act('pick', { index: t.i }); });
    ctx.part(g, { name: 'thing', index: n, kind: 'figure', hit: askCount, data: { place: t.i, power: t.p } });
    svg.append(g);
    return { ...t, index: n, node: g };
  });
  P.trays.forEach((t) => {
    const c = s('text', { class: 'ccr-bt-count', x: t.count.x, y: t.count.y, 'text-anchor': 'middle', 'data-hue': hueOf(t.p), 'data-bt-col': t.i }, t.count.text);
    ctx.part(c, { name: 'count', index: t.i, kind: 'text' });
    c.dataset.ccrOut = '';
    svg.append(c);
  });
  ctx.el.append(svg);

  // ---- learner state ----
  const counted = [];
  let total = 0;
  function countOne(i) {
    const t = things[i];
    if (!t) return { pending: true, value: {} };
    if (!counted.includes(i)) {
      counted.push(i); total += 10 ** t.p;
      t.node.append(s('text', { class: 'ccr-bt-num', x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(total)));
    }
    const value = { count: counted.length, total };
    if (counted.length < things.length) return { pending: true, value };
    return { value, target: { part: 'thing', index: i } };
  }

  return {
    verbs: {
      pick: (d = {}) => {
        const i = Math.max(0, Math.min(L - 1, Number(d.index) || 0));
        return { value: { index: i, place: L - 1 - i }, target: { part: 'group', index: i } };
      },
      count: (d = {}) => {
        if (d.all) { let r; for (const t of things) r = countOne(t.index); return r || { value: { count: 0, total: 0 } }; }
        return countOne(d.index);
      },
    },
    reveal: (answer = {}) => (answer.index !== undefined ? [{ part: 'group', index: answer.index }] : [{}]),
    candidates: (verb, answer = {}) => {
      if (verb === 'pick') { const i = answer.index ?? 0; return L > 1 ? [{ index: i }, { index: (i + 1) % L }] : [{ index: i }]; }
      if (verb === 'count') return [{ all: true }];
      return [];
    },
    moves: {
      // exchange: ten blocks of place `at` become one of the next place up, or (down) one breaks into ten below
      exchange: async (args = {}) => {
        const at = Math.max(0, Math.min(L - 1, Number(args.at ?? 0))), down = args.down === true || args.down === 'true';
        const i = L - 1 - at, end = B.slice();
        if (down) { if (i + 1 >= L || B[i] < 1) return; end[i] -= 1; end[i + 1] += 10; }
        else { if (i < 1 || B[i] < 10) return; end[i] -= 10; end[i - 1] += 1; }
        const K = kit(ctx);
        const old = new Map(things.map((t) => [`${t.i}:${t.k}`, t]));
        const oldCols = P.trays.map((t) => t.x + t.w / 2);
        const goers = down ? things.filter((t) => t.i === i && t.k === B[i] - 1) : things.filter((t) => t.i === i && t.k >= B[i] - 10);
        const ghosts = K.reduced ? [] : goers.map((t) => {
          const c = t.node.cloneNode(true);
          // the copy keeps the block's drawn paint (it leaves the part system, so its state rules no longer reach it)
          const src = t.node.querySelectorAll('.ccr-bt-face,.ccr-bt-line'), dst = c.querySelectorAll('.ccr-bt-face,.ccr-bt-line');
          src.forEach((n, j) => { const cs = getComputedStyle(n); for (const k of ['fill', 'stroke', 'stroke-width']) dst[j].style.setProperty(k, cs.getPropertyValue(k)); });
          for (const a of [...c.attributes]) if (a.name.startsWith('data-') && a.name !== 'data-hue') c.removeAttribute(a.name);
          c.setAttribute('aria-hidden', 'true'); c.style.pointerEvents = 'none';
          c.querySelectorAll('.ccr-bt-num').forEach((n) => n.remove());
          return { node: c, t };
        });
        v.blocks = end;
        ctx.set({ blocks: end });
        if (K.reduced) return;
        const nsvg = ctx.el.querySelector('svg.ccr-bt');
        if (!nsvg || !nsvg._bt) return;
        const NP = nsvg._bt, k = P.u / NP.u;
        const jobs = [];
        K.sound('sound:whoosh');
        // the blocks that stay glide from where they were (FLIP: translate and scale about the view origin)
        for (const t of NP.things) {
          const o = old.get(`${t.i}:${t.k}`);
          const fresh = down ? (t.i === i + 1 && t.k >= B[i + 1]) : (t.i === i - 1 && t.k === B[i - 1]);
          if (!o || fresh || goers.includes(o)) continue;
          const node = nsvg.querySelector(`[data-bt-key="${t.i}:${t.k}"]`);
          const dx = o.x - k * t.x, dy = o.y - k * t.y;
          if (Math.abs(o.x - t.x) < 0.5 && Math.abs(o.y - t.y) < 0.5 && Math.abs(k - 1) < 0.001) continue;
          jobs.push(K.done(K.anim(node, [{ translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: `${k}` }, { translate: '0px 0px', scale: '1' }], { duration: K.D('morph'), easing: K.E('move') })));
        }
        // trays, heads and counts slide sideways to their new places
        nsvg.querySelectorAll('[data-bt-col]').forEach((n) => {
          const c = +n.getAttribute('data-bt-col'), nt = NP.trays[c];
          const dx = oldCols[c] - (nt.x + nt.w / 2);
          if (Math.abs(dx) >= 0.5) jobs.push(K.done(K.anim(n, [{ translate: `${dx.toFixed(1)}px 0px` }, { translate: '0px 0px' }], { duration: K.D('morph'), easing: K.E('move') })));
        });
        if (!down) {
          const nt = NP.things.find((t) => t.i === i - 1 && t.k === B[i - 1]);
          const node = nsvg.querySelector(`[data-bt-key="${nt.i}:${nt.k}"]`);
          ghosts.forEach(({ node: c, t: g0 }, j) => {
            // each of the ten lands on its own tenth of the new block (units into the rod's cells, rods into the flat's columns)
            const t = { x: g0.x - (at === 1 ? (j - 4.5) * NP.u : 0), y: g0.y - (at === 0 ? (j - 4.5) * NP.u : 0) };
            nsvg.append(c);
            jobs.push(K.done(K.anim(c, [{ translate: '0px 0px', opacity: 1 }, { translate: `${(nt.x - t.x).toFixed(1)}px ${(nt.y - t.y).toFixed(1)}px`, opacity: 1, offset: 0.8 }, { translate: `${(nt.x - t.x).toFixed(1)}px ${(nt.y - t.y).toFixed(1)}px`, opacity: 0 }],
              { duration: K.D('draw'), delay: j * K.D('stagger') * 0.5, easing: K.E('move'), fill: 'forwards' })).then(() => c.remove()));
          });
          jobs.push(K.done(K.anim(node, [{ opacity: 0, scale: '1' }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], { duration: K.D('draw') + K.D('enter'), easing: K.E('out') })));
        } else {
          const { node: c, t: o } = ghosts[0];
          nsvg.append(c);
          jobs.push(K.done(K.anim(c, [{ opacity: 1 }, { opacity: 0 }], { duration: K.D('enter'), easing: K.E('in'), fill: 'forwards' })).then(() => c.remove()));
          NP.things.filter((t) => t.i === i + 1 && t.k >= B[i + 1]).forEach((t, j) => {
            const node = nsvg.querySelector(`[data-bt-key="${t.i}:${t.k}"]`);
            jobs.push(K.arrive(node, o.x - t.x + (at === 2 ? (j - 4.5) * P.u : 0), o.y - t.y + (at === 1 ? (j - 4.5) * P.u : 0), { lift: K.X('arcLift') * 0.5, delay: j * K.D('stagger') }));
          });
        }
        await Promise.all(jobs);
        K.sound('sound:drop');
      },
    },
  };
}

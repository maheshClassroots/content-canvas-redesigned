// switches - numbered cards 1 to n, open or closed (the locker puzzle). Person k changes cards k, 2k, 3k, ...
// A card is open when an odd number of persons 1..walked changed it (an odd count of factors up to walked).
// Parts: card[i] (card i + 1, figure; data { n, open }). Open cards are tinted in the ones hue (blue), closed
// cards sit on the surface; `who` outlines the cards that person changes. Every other state from --p-*.
// Drawn 1:1 in its slot, rows of ten (or fewer when that fits better).
// Verb: pick - tap a card (judged { index }).
// Move: walk { to } - persons walked + 1 .. to walk in turn; each one's cards turn edge-on, change, turn back
//       (ctx.set({ walked }) at each person's turn; reduced motion sets walked = to at once).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-sw{width:100%;height:100%;overflow:visible}
.ccr-sw [data-part="card"]{transform-box:fill-box;transform-origin:50% 50%;cursor:pointer}
.ccr-sw .ccr-sw-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-sw [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sw-face{fill:var(--ccr-surface);stroke:var(--ccr-muted);stroke-width:2}
.ccr-sw [data-open][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sw-face{fill:var(--h-fill2);stroke:var(--h-base);stroke-width:3}
.ccr-sw [data-who][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-sw-face{stroke:var(--h-base);stroke-width:4;stroke-dasharray:6 4}
.ccr-sw .ccr-sw-n{fill:var(--ccr-ink);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);font-family:var(--ccr-font);font-variant-numeric:tabular-nums;pointer-events:none}
.ccr-sw[data-big] .ccr-sw-n{font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral)}
`;

/** Is card n open after persons 1..walked? Pure. */
export const isOpen = (n, walked) => { let c = 0; for (let k = 1; k <= Math.min(n, walked); k++) if (n % k === 0) c++; return c % 2 === 1; };

/** Plan (slot units): columns, card size and gap. Pure. */
export function plan(n, W, H, hit, asked) {
  let best = null;
  for (let C = Math.min(n, 10); C >= 1; C--) {
    const R = Math.ceil(n / C);
    const c = Math.min(140, (W - 8) / (C * 1.15), (H - 8) / (R * 1.15));
    if (!best || c > best.c + 0.5 || (c > best.c - 0.5 && n % C === 0 && n % best.C !== 0)) best = { C, R, c };
    if (C <= Math.ceil(n / 10)) break;
  }
  const c = asked ? Math.max(best.c, Math.min(hit, 140)) : best.c, g = c * 0.15;
  const { C, R } = best;
  const x0 = (W - (C * c + (C - 1) * g)) / 2, y0 = Math.max(2, (H - (R * c + (R - 1) * g)) / 2);
  return { c, at: (i) => ({ x: x0 + (i % C) * (c + g) + c / 2, y: y0 + Math.floor(i / C) * (c + g) + c / 2 }) };
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const W = ctx.box.w, H = ctx.box.h;
  const n = Math.max(1, v.cards | 0), walked = Math.min(n, Math.max(0, v.walked | 0)), who = v.who | 0;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const asked = !Array.isArray(ctx.asked) || ctx.asked.includes('pick');
  const P = plan(n, W, H, hit, asked);
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-sw');
  svg.setAttribute('role', 'img');
  const open = Array.from({ length: n }, (_, i) => isOpen(i + 1, walked));
  svg.setAttribute('aria-label', `${n} cards after ${walked} persons; open: ${open.map((o, i) => (o ? i + 1 : null)).filter(Boolean).join(', ') || 'none'}`);
  svg.dataset.hue = 'blue';
  const c = P.c;
  if (c >= 64) svg.dataset.big = '';
  for (let i = 0; i < n; i++) {
    const p = P.at(i);
    const node = s('g', { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`, 'data-n': i + 1 },
      s('rect', { class: 'ccr-sw-face', x: -c / 2, y: -c / 2, width: c, height: c, rx: Math.min(10, c * 0.15) }),
      s('text', { class: 'ccr-sw-n', x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(i + 1)));
    node.style.setProperty('--p-radius', `${Math.min(10, c * 0.15).toFixed(1)}px`);
    if (open[i]) node.dataset.open = '';
    if (who && (i + 1) % who === 0) node.dataset.who = '';
    node.addEventListener('click', () => ctx.act('pick', { index: i }));
    ctx.part(node, { name: 'card', index: i, kind: 'figure', hit: asked, data: { n: i + 1, open: open[i] } });
    svg.append(node);
  }
  ctx.el.append(svg);

  return {
    verbs: {
      pick: (d = {}) => {
        const i = Math.max(0, Math.min(n - 1, d.index | 0));
        return { value: { index: i, open: open[i] }, target: { part: 'card', index: i } };
      },
    },
    candidates: (verb, answer = {}) => {
      if (verb !== 'pick') return [];
      const i = typeof answer === 'object' ? answer.index | 0 : answer | 0;
      return n > 1 ? [{ index: i }, { index: (i + 1) % n }] : [{ index: i }];
    },
    moves: {
      walk: async (args = {}) => {
        const K = kit(ctx);
        const to = Math.min(n, Math.max(walked + 1, args.to == null ? walked + 1 : args.to | 0));
        if (K.reduced) { v.walked = to; ctx.set({ walked: to }); return; }
        for (let k = walked + 1; k <= to; k++) {
          const mine = () => [...ctx.el.querySelectorAll('[data-part="card"]')].filter((el) => Number(el.getAttribute('data-n')) % k === 0);
          K.sound('sound:tick');
          await Promise.all(mine().map((el, j) => K.done(K.anim(el, [{ scale: '1 1' }, { scale: '0 1' }], { duration: K.D('fast'), delay: j * K.D('markGap'), easing: K.E('in'), fill: 'forwards' }))));
          v.walked = k;
          ctx.set({ walked: k });
          await Promise.all(mine().map((el, j) => K.done(K.anim(el, [{ scale: '0 1' }, { scale: '1 1' }], { duration: K.D('fast'), delay: j * K.D('markGap'), easing: K.E('out') }))));
        }
      },
    },
  };
}

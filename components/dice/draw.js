// dice - dice faces 1 to 6 in their fixed dot arrangements, in a row; with sum, a + between them and = their sum.
// Parts: die[i] (the face, figure; data { index, face }), pip[k] (a dot, running across the dice),
//        sign[k] (+ and =, text), total (the sum, hidden until a step enters it).
// Drawn 1:1 in its slot. Faces are surface squares, pips in the ones hue (blue) at rest; states from --p-*.
// Verb: pick - tap a die (judged { index }).
// Move: roll { to } - the dice tumble up and away, the faces change out of sight, and they land on `to`
//       (ctx.set({ faces: to }) between the two halves; reduced motion sets the faces at once).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-dice{width:100%;height:100%;overflow:visible}
.ccr-dice [data-part="die"]{transform-box:fill-box;transform-origin:50% 50%}
.ccr-dice .ccr-dice-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);cursor:pointer}
.ccr-dice [data-part="die"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-dice-face{fill:var(--ccr-surface);stroke:var(--ccr-muted);stroke-width:3}
.ccr-dice .ccr-dice-pip{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);pointer-events:none}
.ccr-dice [data-part="pip"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base);stroke:none}
.ccr-dice .ccr-dice-sign{fill:var(--ccr-muted);stroke:none;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);font-family:var(--ccr-font)}
.ccr-dice .ccr-dice-total{fill:var(--h-base);stroke:none;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);font-family:var(--ccr-font);font-variant-numeric:tabular-nums}
`;

// pip places on a 3 x 3 grid (-1, 0, 1), the fixed arrangement of each face
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};
const face = (f) => Math.max(1, Math.min(6, f | 0));

/** Plan (slot units): die size d and the x of each die, sign and the total. Pure. */
export function plan(faces, sum, W, H, hit) {
  const n = faces.length, signs = sum ? n : 0; // n - 1 pluses and one =
  const units = n + signs * 0.55 + (sum ? 0.9 : 0) + (n - 1 + signs) * 0.3;
  let rows = 1, d = Math.min(220, (W - 16) / units, H - 16);
  if (!sum && n > 3) { const d2 = Math.min(220, (W - 16) / (Math.ceil(n / 2) * 1.3), (H - 40) / 2.3); if (d2 > d) { rows = 2; d = d2; } }
  d = Math.max(d, Math.min(hit, 220));
  const g = 0.3 * d, items = [];
  if (rows === 2) {
    const per = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / per), inRow = r ? n - per : per, c = i % per;
      const w = inRow * d + (inRow - 1) * g;
      items.push({ k: 'die', i, x: (W - w) / 2 + c * (d + g) + d / 2, y: H / 2 + (r - 0.5) * (d + 0.3 * d) });
    }
    return { d, items };
  }
  let x = (W - units * d) / 2;
  const y = H / 2;
  for (let i = 0; i < n; i++) {
    items.push({ k: 'die', i, x: x + d / 2, y }); x += d + g;
    if (sum) { items.push({ k: 'sign', i, text: i < n - 1 ? '+' : '=', x: x + 0.275 * d, y }); x += 0.55 * d + g; }
  }
  if (sum) items.push({ k: 'total', x: x + 0.45 * d, y, text: String(faces.reduce((a, b) => a + b, 0)) });
  return { d, items };
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const W = ctx.box.w, H = ctx.box.h;
  const faces = (Array.isArray(v.faces) && v.faces.length ? v.faces : [5]).map(face);
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const P = plan(faces, !!v.sum, W, H, hit);
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-dice');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `dice showing ${faces.join(', ')}`);
  svg.dataset.hue = 'blue';
  const d = P.d, q = d * 0.27, r = d * 0.09;
  let pip = 0, sign = 0;
  const dice = [];
  for (const it of P.items) {
    if (it.k === 'die') {
      const f = faces[it.i];
      const node = s('g', { transform: `translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})` },
        s('rect', { class: 'ccr-dice-face', x: -d / 2, y: -d / 2, width: d, height: d, rx: d * 0.16 }));
      node.style.setProperty('--p-radius', `${(d * 0.16).toFixed(1)}px`);
      for (const [a, b] of PIPS[f]) {
        const c = s('circle', { class: 'ccr-dice-pip', cx: a * q, cy: b * q, r });
        ctx.part(c, { name: 'pip', index: pip++, kind: 'figure', data: { die: it.i } });
        node.append(c);
      }
      node.addEventListener('click', () => ctx.act('pick', { index: it.i }));
      ctx.part(node, { name: 'die', index: it.i, kind: 'figure', hit: true, data: { index: it.i, face: f } });
      svg.append(node);
      dice.push(node);
    } else {
      const t = s('text', { class: it.k === 'total' ? 'ccr-dice-total' : 'ccr-dice-sign', x: it.x, y: it.y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, ctx.text(it.text));
      if (it.k === 'total') { ctx.part(t, { name: 'total', index: 0, kind: 'text' }); t.dataset.ccrOut = ''; }
      else ctx.part(t, { name: 'sign', index: sign++, kind: 'text' });
      svg.append(t);
    }
  }
  ctx.el.append(svg);

  return {
    verbs: {
      pick: (dt = {}) => {
        const i = Math.max(0, Math.min(faces.length - 1, dt.index | 0));
        return { value: { index: i, face: faces[i] }, target: { part: 'die', index: i } };
      },
    },
    candidates: (verb, answer = {}) => {
      if (verb !== 'pick') return [];
      const i = typeof answer === 'object' ? answer.index | 0 : answer | 0;
      return faces.length > 1 ? [{ index: i }, { index: (i + 1) % faces.length }] : [{ index: i }];
    },
    moves: {
      roll: async (args = {}) => {
        const to = (Array.isArray(args.to) && args.to.length ? args.to : faces).map(face);
        const K = kit(ctx);
        const lift = K.X('lift') * 4;
        if (!K.reduced) {
          K.sound('sound:whoosh');
          await Promise.all(dice.map((n, i) => K.done(K.anim(n, [{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: `0 ${-lift}px`, rotate: `${i % 2 ? -100 : 100}deg`, opacity: 0 }],
            { duration: K.D('morph'), delay: i * K.D('stagger'), easing: K.E('in'), fill: 'forwards' }))));
        }
        v.faces = to;
        ctx.set({ faces: to });
        if (K.reduced) return;
        const fresh = [...ctx.el.querySelectorAll('[data-part="die"]')];
        await Promise.all(fresh.map((n, i) => K.done(K.anim(n, [
          { translate: `0 ${-lift}px`, rotate: `${i % 2 ? 100 : -100}deg`, opacity: 0 },
          { translate: `0 ${K.X('lift') * 0.5}px`, rotate: `${i % 2 ? -6 : 6}deg`, opacity: 1, offset: 0.75 },
          { translate: '0 0', rotate: '0deg', opacity: 1 }],
          { duration: K.D('morph') * 1.4, delay: i * K.D('stagger'), easing: K.E('out') }))));
        K.sound('sound:drop');
      },
    },
  };
}

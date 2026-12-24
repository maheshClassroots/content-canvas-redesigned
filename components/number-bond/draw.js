// number-bond - a whole and its parts in circles joined by lines (the whole on top, the parts under it).
// Parts: whole (the top circle), part[i] (a part's circle), line[i] (whole to part i): all figure.
// One circle may be missing: it shows ? (dashed; solid in the hue while a pad keys into it) and takes the keyed value, so a pad links to it as to a blank
// (pad param blank: this component's id); field() names the missing circle, which carries the verdict.
// Drawn 1:1 in its slot. The whole is tinted, parts on the surface, outlines and numerals in the ones hue (blue).
// Verb: key - a value straight into the missing circle (judged { value }).
// Move: split - the lines grow from the whole and the parts travel out of it to their circles (ctx.set({ split: true })).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-bond{width:100%;height:100%;overflow:visible}
.ccr-bond .ccr-bond-c{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-bond [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-bond-c{fill:var(--ccr-surface);stroke:var(--h-base);stroke-width:4}
.ccr-bond [data-part="whole"][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-bond-c{fill:var(--h-fill2)}
.ccr-bond [data-missing][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-bond-c{fill:var(--ccr-surface);stroke:var(--ccr-muted);stroke-width:3;stroke-dasharray:8 7}
/* the input place: while a pad keys into it, the missing circle takes a solid stroke in the hue (emphasis) */
.ccr-bond [data-missing][data-state="default"][data-overlay~="emphasis"]:not([data-flag]) > .ccr-bond-c{fill:var(--ccr-surface);stroke:var(--h-base);stroke-width:4;stroke-dasharray:none}
.ccr-bond [data-missing][data-state="default"][data-overlay~="emphasis"] > .ccr-bond-n{fill:var(--h-base)}
.ccr-bond [data-missing][data-filled][data-state="default"][data-overlay~="emphasis"] > .ccr-bond-n{fill:var(--ccr-ink)}
.ccr-bond .ccr-bond-n{fill:var(--ccr-ink);stroke:none;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);font-family:var(--ccr-font);font-variant-numeric:tabular-nums;pointer-events:none}
.ccr-bond [data-missing] > .ccr-bond-n{fill:var(--ccr-muted)}
.ccr-bond [data-missing][data-filled] > .ccr-bond-n{fill:var(--ccr-ink)}
.ccr-bond .ccr-bond-l{stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-bond [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-bond-l{stroke:var(--h-base);stroke-width:4}
`;

const MISS = { none: -2, whole: -1, first: 0, second: 1, third: 2 };

/** Plan (slot units): circle radius r, the whole's centre and each part's centre. Pure. */
export function plan(n, W, H) {
  const r = Math.max(36, Math.min(110, (H - 8) / 3.4, (W - 16) / (n * 2 + (n - 1) * 2.6)));
  const top = r + 4, low = Math.max(top + 1.4 * r, H - r - 4);
  const span = Math.min(W - 2 * r - 16, (n - 1) * (n > 2 ? 3.2 : 5) * r);
  const parts = Array.from({ length: n }, (_, i) => ({ x: W / 2 - span / 2 + (n > 1 ? (i * span) / (n - 1) : 0), y: low }));
  return { r, whole: { x: W / 2, y: top }, parts };
}

export function draw(ctx) {
  const v = ctx.values, s = ctx.s;
  const W = ctx.box.w, H = ctx.box.h;
  const parts = Array.isArray(v.parts) && v.parts.length ? v.parts : [6, 4];
  const miss = MISS[v.missing] ?? -2;
  const value = String(v.value ?? '');
  let split = v.split !== false;
  const P = plan(parts.length, W, H);
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-bond');
  svg.setAttribute('role', 'img');
  const say = (k, n) => (k === miss ? (value || 'missing') : String(n));
  svg.setAttribute('aria-label', `number bond: ${say(-1, v.whole)} is ${parts.map((p, i) => say(i, p)).join(' and ')}`);
  svg.dataset.hue = 'blue';

  const lines = P.parts.map((p, i) => {
    const node = s('g', {}, s('line', { class: 'ccr-bond-l', x1: P.whole.x, y1: P.whole.y, x2: p.x, y2: p.y, 'stroke-linecap': 'round' }));
    ctx.part(node, { name: 'line', index: i, kind: 'figure' });
    svg.append(node);
    return node;
  });
  const circle = (c, k, n, name, index) => {
    const missing = k === miss;
    const node = s('g', { transform: `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})` },
      s('circle', { class: 'ccr-bond-c', cx: 0, cy: 0, r: P.r }),
      s('text', { class: 'ccr-bond-n', x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, ctx.text(missing ? value || '?' : String(n))));
    node.style.setProperty('--p-radius', '50%');
    if (missing) { node.dataset.missing = ''; if (value) node.dataset.filled = ''; }
    ctx.part(node, { name, index, kind: 'figure', data: { value: missing ? value : n } });
    svg.append(node);
    return node;
  };
  const partNodes = P.parts.map((c, i) => circle(c, i, parts[i], 'part', i));
  circle(P.whole, -1, v.whole, 'whole', 0);
  const out = (on) => [...lines, ...partNodes].forEach((n) => { if (on) n.dataset.ccrOut = ''; else delete n.dataset.ccrOut; });
  out(!split);
  ctx.el.append(svg);

  const field = () => (miss === -1 ? { part: 'whole', index: 0 } : { part: 'part', index: Math.max(0, miss) });
  const right = () => String(miss === -1 ? v.whole : parts[Math.max(0, miss)]);
  const take = ({ value: x } = {}) => {
    const str = String(x ?? '');
    ctx.set({ value: str });
    const n = Number(str);
    return { value: { value: str !== '' && Number.isFinite(n) ? n : str, label: str }, target: field() };
  };
  return {
    verbs: { key: take },
    field,
    reveal: (ans) => { take({ value: ans && typeof ans === 'object' ? ans.value ?? ans.label : ans ?? right() }); return [field()]; },
    candidates: (verb, ans) => {
      if (verb !== 'key') return [];
      const a = String(ans && typeof ans === 'object' ? ans.value ?? ans.label : ans ?? right());
      return [{ value: a }, { value: String(v.whole) === a ? String(Number(a) + 1) : String(v.whole) }, { value: String(Number(a) + 1) }];
    },
    moves: {
      split: async () => {
        if (split) return;
        const K = kit(ctx);
        out(false);
        if (!K.reduced) {
          K.sound('sound:whoosh');
          await Promise.all([
            ...lines.map((n) => K.done(K.anim(n, [{ opacity: 0 }, { opacity: 1 }], { duration: K.D('enter'), easing: K.E('out') }))),
            ...partNodes.map((n, i) => K.arrive(n, P.whole.x - P.parts[i].x, P.whole.y - P.parts[i].y, { delay: K.D('fast') + i * K.D('stagger') })),
          ]);
        }
        split = true; v.split = true;
        ctx.set({ split: true });
      },
    },
  };
}

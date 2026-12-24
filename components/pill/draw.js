// pill - a word, term or value named on the board. Text pill: read-only tint. Tap pill: a control the learner taps or
// chooses, drawn as a light-tint button (ruling P1): fill2 border, 5 edge in fill2, its chip radius. Chips match it.
// Parts: face (text pill: kind surface, look plain; tap pill: kind control, look pill), label (kind text).
// Fractions in the label stack (V12). The eyebrow form is a small uppercase tag.

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-pill{display:inline-flex;align-items:center;justify-content:center;gap:var(--ccr-space-tight);max-width:100%;margin:0;
  --p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);
  font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);margin-bottom:var(--p-edge-h)}
.ccr-pill[data-eyebrow]{padding:var(--ccr-pad-eyebrow-y) var(--ccr-pad-eyebrow-x);font-size:var(--ccr-type-c-eyebrow);
  font-weight:var(--ccr-weight-c-eyebrow);letter-spacing:var(--ccr-track-c-eyebrow);text-transform:uppercase}
.ccr-pill[data-tap]{appearance:none;-webkit-appearance:none;border:0;font:inherit;--p-radius:var(--ccr-radius-option);font-size:var(--ccr-type-c-chip);
  font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);padding:var(--ccr-pad-tap-pill-y) var(--ccr-pad-tap-pill-x);
  min-width:var(--ccr-hit);min-height:var(--ccr-hit)}
.ccr-pill-label{color:inherit;overflow-wrap:break-word;min-width:0}
` + mathsCss;

export function draw(ctx) {
  const { label = '', eyebrow = false } = ctx.values;
  const tap = ctx.variant === 'tap';
  const face = ctx.h(tap ? 'button' : 'span', {
    class: 'ccr-pill', type: tap ? 'button' : null, 'data-tap': tap || null, 'data-eyebrow': (!tap && eyebrow) || null,
    onclick: tap ? () => ctx.act('tap', {}) : null,
  });
  ctx.part(face, tap ? { name: 'face', kind: 'control', look: 'pill', hit: true, data: { label } } : { name: 'face', kind: 'surface', look: 'plain', data: { label } });
  const words = ctx.h('span', { class: 'ccr-pill-label' }, ...mathsInline(ctx, label));
  ctx.part(words, { name: 'label', kind: 'text' });
  face.append(words);
  ctx.el.append(face);
  const hit = () => ({ value: { value: true, label, tapped: true }, target: { part: 'face', index: 0 } });
  // Interaction hint (base/hints.json): with args.to, the hand drags a ghost copy of this pill there
  // (drag into a blank or an area); with none, the hand taps it.
  const hint = (args, g) => {
    if (!(args.to instanceof Element)) return { path: [{ at: face, fx: 0.6, fy: 0.62 }] };
    g.copy(face, { ride: true });
    return { path: [{ at: face }, { at: args.to }] };
  };
  return tap ? { verbs: { tap: hit, choose: hit }, hint } : { hint };
}

// focus-frame - marks what is being worked on: a tint behind the work (violet tint, or the gold highlight
// where surfaces already group the board), or a ring asked for. The ring is the runtime's attention ring, never drawn here.
// Parts: frame (kind surface; look plain | highlight | bare), content (the words it frames).

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-focus{display:flex;align-items:center;justify-content:center;max-width:100%;max-height:100%;margin:0;
  --p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius);padding:var(--ccr-pad-surface-y) var(--ccr-pad-surface-x);text-align:center}
.ccr-focus[data-fill]{width:100%;height:100%}
.ccr-focus-words{margin:0;color:inherit;font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-statement);
  line-height:var(--ccr-line-statement);letter-spacing:var(--ccr-track-statement)}
` + mathsCss;

const LOOKS = { tint: 'plain', gold: 'highlight', ring: 'bare' };

export function draw(ctx) {
  const { look = 'tint', label = '', fill = false } = ctx.values;
  const frame = ctx.h('div', { class: 'ccr-focus', 'data-fill': fill || null, 'data-look-kind': look });
  ctx.part(frame, { name: 'frame', kind: 'surface', look: LOOKS[look] || 'plain' });
  if (label) {
    const words = ctx.h('p', { class: 'ccr-focus-words' }, ...mathsInline(ctx, label));
    ctx.part(words, { name: 'content', kind: 'text' });
    frame.append(words);
  }
  ctx.el.append(frame);
  // The ring look draws no tint: its ring is the attention overlay a step asks for on part frame
  // ({ "state": "attention" }); the runtime draws and pulses it, one per step.
  return {};
}

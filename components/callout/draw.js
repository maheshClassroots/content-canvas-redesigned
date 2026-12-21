// callout - one short aside beside what it serves.
//   fact: fixed teal tint, a 2 dotted fact-line border, 16/700 (rule:fact-tint-fixed); tappable gives it a 2 fact-edge bottom edge.
//   pointer: a solid base label with a tail pointing down at the part it marks.
//   claim: what someone in the story claims; rests in role:support (orange, V1) with a "?" badge until judged.
// Parts: fact | label, tail | claim, who, badge, words. The runtime's verdict badge replaces the "?" once judged.
// The "?" is the claim's own mark (V1), drawn as generated content so it sits on the corner like a verdict badge.

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-callout{display:inline-flex;align-items:center;gap:0.375em;max-width:100%;margin:0;font:inherit;border:0;
  --p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);font-size:var(--ccr-type-label);line-height:1.35}
.ccr-board .ccr-callout[data-kind="fact"]{outline-style:dotted;padding:0.19em 0.625em;font-weight:var(--ccr-w-control);margin-bottom:var(--p-edge-h)}
.ccr-callout[data-kind="fact"][data-tap]{appearance:none;-webkit-appearance:none;min-height:var(--ccr-hit);min-width:var(--ccr-hit);
  padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);justify-content:center}
.ccr-callout-pointer{display:inline-flex;flex-direction:column;align-items:flex-start;max-width:100%;padding-bottom:var(--ccr-space-tight)}
.ccr-callout[data-kind="pointer"]{position:relative;padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);font-weight:var(--ccr-weight-label);line-height:1.2}
.ccr-callout-tail{position:absolute;left:calc(var(--ccr-space-tight) * 2);top:100%;width:calc(var(--ccr-space-tight) * 1.25);
  height:calc(var(--ccr-space-tight) * 1.25);background:var(--p-fill);transform:translateY(-50%) rotate(45deg);pointer-events:none}
.ccr-callout[data-kind="claim"]{position:relative;flex-direction:column;align-items:flex-start;gap:0.25em;text-align:left;
  --p-radius:var(--ccr-radius-media);padding:var(--ccr-pad-surface-y) var(--ccr-pad-surface-x);font-size:var(--ccr-type-body);
  font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);margin:var(--ccr-space-inner) var(--ccr-space-inner) 0 0}
.ccr-callout-who{font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label);color:var(--ccr-muted)}
.ccr-callout-q{position:absolute;top:var(--ccr-size-badge-at);right:var(--ccr-size-badge-at);width:var(--ccr-size-badge);height:var(--ccr-size-badge);
  border-radius:var(--ccr-radius-circle);background:var(--h-base);color:var(--ccr-on-base);display:flex;align-items:center;justify-content:center;
  font-size:var(--ccr-size-badge-glyph);font-weight:var(--ccr-w-destination);line-height:1}
.ccr-callout-q::before{content:"?"}
.ccr-callout:is([data-state="correct"],[data-state="wrong"],[data-state="muted"],[data-state="disabled"])>.ccr-callout-q{display:none}
` + mathsCss;

export function draw(ctx) {
  const { text = '', who = '', tappable = false } = ctx.values;
  const kind = ctx.variant;
  if (kind === 'fact') {
    const tap = !!tappable;
    const f = ctx.h(tap ? 'button' : 'p', { class: 'ccr-callout', 'data-kind': 'fact', 'data-tap': tap || null, type: tap ? 'button' : null,
      'aria-label': `fact: ${text}`, onclick: tap ? () => ctx.act('tap', {}) : null }, ...mathsInline(ctx, text));
    ctx.part(f, { name: 'fact', kind: tap ? 'control' : 'surface', look: tap ? 'fact-tap' : 'fact', hit: tap });
    ctx.el.append(f);
    return tap ? { verbs: { tap: () => ({ value: { value: true, tapped: true }, target: { part: 'fact', index: 0 } }) } } : {};
  }
  if (kind === 'pointer') {
    const box = ctx.h('div', { class: 'ccr-callout-pointer' });
    const label = ctx.h('span', { class: 'ccr-callout', 'data-kind': 'pointer' }, ...mathsInline(ctx, text));
    ctx.part(label, { name: 'label', kind: 'surface', look: 'pointer' });
    const tail = ctx.h('span', { class: 'ccr-callout-tail', 'aria-hidden': 'true' });
    ctx.part(tail, { name: 'tail', kind: 'text' });
    label.append(tail);
    box.append(label);
    ctx.el.append(box);
    return {};
  }
  // claim: the support role's hue (V1), whatever the board's hue.
  const c = ctx.h('div', { class: 'ccr-callout', 'data-kind': 'claim', 'data-hue': 'orange', role: 'note' });
  ctx.part(c, { name: 'claim', kind: 'surface', look: 'claim' });
  if (who) {
    const w = ctx.h('span', { class: 'ccr-callout-who' }, ctx.text(who));
    ctx.part(w, { name: 'who', kind: 'text' });
    c.append(w);
  }
  const words = ctx.h('span', { class: 'ccr-callout-words' }, ...mathsInline(ctx, text));
  ctx.part(words, { name: 'words', kind: 'text' });
  c.append(words);
  const q = ctx.h('span', { class: 'ccr-callout-q', 'aria-hidden': 'true' });
  ctx.part(q, { name: 'badge', kind: 'text' });
  c.append(q);
  ctx.el.append(c);
  return {};
}

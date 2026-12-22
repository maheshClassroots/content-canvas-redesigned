// text - words at one step of the type ladder. Highlight runs [[like this]] take the gold tint.
// Parts: text (the run), term (eyebrow, definition term, or a quote's source), highlight (each [[ ]] run).
// The old Content Canvas content variants lead (body), quote (statement size at body weight, its source under it in
// the label step and the hue's text), footnote (label step, 600, the hue's text) and the aside warning (gold fill).

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-text{margin:0;max-width:100%;text-align:center;overflow-wrap:break-word;
  font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);color:var(--p-text, var(--ccr-body))}
.ccr-text[data-role="heading"]{font-size:var(--ccr-type-heading);font-weight:var(--ccr-weight-heading);line-height:var(--ccr-line-heading);
  letter-spacing:var(--ccr-track-heading);color:var(--p-text, var(--ccr-ink))}
.ccr-text[data-role="statement"]{font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-statement);line-height:var(--ccr-line-statement);
  letter-spacing:var(--ccr-track-statement)}
.ccr-text:is([data-role="body"],[data-role="lead"]){max-width:var(--ccr-size-prose-max)}
.ccr-text[data-role="quote"]{font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-statement);
  letter-spacing:var(--ccr-track-statement)}
.ccr-text-source{display:block;margin-top:var(--ccr-space-surface);color:var(--h-text);letter-spacing:0;
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label)}
.ccr-text[data-role="footnote"]{font-size:var(--ccr-type-label);font-weight:var(--ccr-w-option);line-height:var(--ccr-line-label);
  color:var(--p-text, var(--h-text))}
.ccr-text[data-role="cue"]{font-size:var(--ccr-type-cue);font-weight:var(--ccr-weight-cue);line-height:var(--ccr-line-cue)}
.ccr-text[data-role="caption"]{font-size:var(--ccr-type-caption);font-weight:var(--ccr-weight-caption);line-height:var(--ccr-line-caption);
  color:var(--p-text, var(--ccr-muted))}
.ccr-text[data-role="numeral"]{font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:var(--ccr-line-figure);
  font-variant-numeric:tabular-nums;color:var(--p-text, var(--ccr-ink))}
.ccr-text[data-role="aside"]{padding:var(--ccr-pad-surface-y) var(--ccr-pad-surface-x);border-radius:var(--ccr-radius-shape);
  background:var(--h-fill2);color:var(--p-text, var(--h-text));box-shadow:inset 0 0 0 var(--ccr-stroke-border) var(--h-base)}
.ccr-text[data-aside="note"]{background:var(--h-fill);box-shadow:none}
.ccr-text[data-aside="warning"]{background:var(--ccr-gold-fill);box-shadow:none;color:var(--p-text, var(--ccr-body))}
.ccr-text[data-aside="definition"]{background:var(--h-fill);box-shadow:inset 0 0 0 var(--ccr-stroke-border) var(--h-fill2)}
.ccr-text-term{display:inline-block;vertical-align:middle;margin-right:var(--ccr-space-tight);padding:var(--ccr-pad-eyebrow-y) var(--ccr-pad-eyebrow-x);
  border-radius:var(--ccr-radius-chip);background:var(--h-fill);color:var(--h-text);font-size:var(--ccr-type-c-eyebrow);
  font-weight:var(--ccr-weight-c-eyebrow);line-height:var(--ccr-line-c-eyebrow);letter-spacing:var(--ccr-track-c-eyebrow);text-transform:uppercase}
.ccr-text[data-aside="definition"] .ccr-text-term{font-size:inherit;letter-spacing:0;text-transform:none;font-weight:var(--ccr-weight-label)}
.ccr-text-anchor{font-weight:var(--ccr-w-destination);color:var(--h-text)}
.ccr-text sup,.ccr-text sub{font-size:calc(1em * var(--ccr-sup-scale));line-height:0}
.ccr-text[data-role="caption"] .ccr-frac{font-size:0.85em}
` + mathsCss; // stacked fractions (V12)

/** Split "a [[b]] c {{d}}" into runs: [{ text, hl, anchor }]. [[ ]] is the gold highlight (now); {{ }} is anchored text. */
export function runs(str) {
  const out = [];
  const re = /\[\[(.+?)\]\]|\{\{(.+?)\}\}/g;
  let at = 0, m;
  while ((m = re.exec(str))) {
    if (m.index > at) out.push({ text: str.slice(at, m.index), hl: false });
    out.push(m[1] !== undefined ? { text: m[1], hl: true } : { text: m[2], hl: false, anchor: true });
    at = m.index + m[0].length;
  }
  if (at < str.length) out.push({ text: str.slice(at), hl: false });
  return out;
}

const STACK = ['statement', 'body', 'caption', 'aside', 'lead', 'quote', 'footnote'];

export function draw(ctx) {
  const { role = 'body', text = '', term, aside = 'key-idea', number = 1 } = ctx.values;
  const p = ctx.h('p', { class: 'ccr-text', 'data-role': role, 'data-aside': role === 'aside' ? aside : null });
  if (term && (role === 'heading' || (role === 'aside' && aside === 'definition'))) {
    const t = ctx.h('span', { class: 'ccr-text-term' }, ctx.text(term));
    ctx.part(t, { name: 'term', kind: 'text' });
    p.append(t);
  }
  if (role === 'numeral') p.append(String(number));
  else {
    let i = 0, k = 0;
    for (const r of runs(String(text))) {
      // V12: "1/3" stacks, except where the row is one line high (heading, cue in a zone).
      // CC text form 2, anchored: the words that name a referent, heavier and in its hue (the component's hue)
      if (r.anchor) {
        const a = ctx.h('span', { class: 'ccr-text-anchor' }, ...(STACK.includes(role) ? mathsInline(ctx, r.text) : [ctx.text(r.text)]));
        ctx.part(a, { name: 'anchor', index: k++, kind: 'text', data: { text: r.text } });
        p.append(a);
        continue;
      }
      if (!r.hl) { p.append(...(STACK.includes(role) ? mathsInline(ctx, r.text) : [ctx.text(r.text)])); continue; }
      const span = ctx.h('span', { class: 'ccr-hl' }, ctx.text(r.text));
      ctx.part(span, { name: 'highlight', index: i++, kind: 'text', data: { text: r.text } });
      p.append(span);
    }
  }
  if (term && role === 'quote') {
    const src = ctx.h('span', { class: 'ccr-text-source' }, ctx.text(term));
    ctx.part(src, { name: 'term', kind: 'text' });
    p.append(src);
  }
  ctx.part(p, { name: 'text', kind: 'text', data: { role } });
  ctx.el.append(p);
  return {};
}

// option - a fair set of answers. Box (default, V7): option cards in one row, one width.
// Raised: wide rows in a 2-column grid. Attention goes on the group, never on one option.
// Parts: group (kind surface, look bare), choice (kind control; the hit target), picture, label, letter.
// pictures: one picture per option (a path or data URI), drawn over its label.

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-options{display:flex;gap:var(--ccr-space-block);width:100%;justify-content:center;align-items:stretch;
  --p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);padding-bottom:var(--ccr-edge-option)}
.ccr-options[data-surface="raised"]{display:grid;grid-template-columns:1fr 1fr;gap:var(--ccr-space-inner)}
.ccr-option{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;position:relative;
  flex:1 1 0;min-width:0;max-width:var(--ccr-size-option-w);min-height:max(var(--ccr-size-option-min-h), var(--ccr-hit));
  padding:var(--ccr-pad-option-y) var(--ccr-pad-option-x);--p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);
  display:flex;align-items:center;justify-content:center;gap:var(--ccr-space-tight);text-align:center}
.ccr-options[data-surface="raised"] .ccr-option{max-width:none;min-height:max(var(--ccr-size-option-raised-min-h), var(--ccr-hit));
  padding:var(--ccr-pad-option-raised-y) var(--ccr-pad-option-raised-x);--p-radius:var(--ccr-radius-control);justify-content:flex-start;text-align:left}
.ccr-option-label{color:inherit;font-size:var(--ccr-type-c-option);font-weight:var(--ccr-weight-c-option);line-height:var(--ccr-line-c-option);
  overflow-wrap:break-word;min-width:0}
.ccr-options[data-surface="raised"] .ccr-option-label{font-size:var(--ccr-type-c-option-raised);font-weight:var(--ccr-weight-c-option-raised);
  line-height:var(--ccr-line-c-option-raised)}
.ccr-option-letter{flex:none;width:var(--ccr-size-letter);height:var(--ccr-size-letter);border-radius:var(--ccr-radius-circle);
  display:inline-flex;align-items:center;justify-content:center;background:var(--ccr-surface2);color:var(--ccr-muted);
  font-size:var(--ccr-type-c-letter);font-weight:var(--ccr-weight-c-letter);line-height:var(--ccr-line-c-letter)}
.ccr-option[data-state="selected"] .ccr-option-letter{background:var(--h-base);color:var(--ccr-on-base)}
.ccr-option:is([data-state="correct"],[data-flag~="revealed"]) .ccr-option-letter{background:var(--ccr-correct-mark);color:var(--ccr-on-base)}
.ccr-option[data-state="wrong"] .ccr-option-letter{background:var(--ccr-wrong-mark);color:var(--ccr-on-base)}
/* an answer set near its question's size (T2): words 600, numerals 700, and it always keeps its box */
.ccr-options[data-near] .ccr-option-label{font-weight:var(--ccr-weight-near)}
.ccr-options[data-near] .ccr-option-label :is(.ccr-frac,.ccr-mt-num,.ccr-mt-digit){font-weight:var(--ccr-weight-near-num)}
.ccr-option[data-picture]{flex-direction:column;justify-content:flex-start;max-width:none}
.ccr-option-picture{display:block;width:100%;height:calc(var(--ccr-hit) * 3);object-fit:contain;border-radius:var(--ccr-radius-media);pointer-events:none}
` + mathsCss; // stacked fractions in labels (V12)

const LETTERS = 'ABCD';

export function draw(ctx) {
  const { options = [], surface = 'box', badge = 'none', near = false, pictures = [] } = ctx.values;
  const group = ctx.h('div', { class: 'ccr-options', role: 'radiogroup', 'data-surface': surface, 'data-near': near ? '' : null });
  ctx.part(group, { name: 'group', kind: 'surface', look: 'bare' });
  options.forEach((label, i) => {
    const choice = ctx.h('button', {
      class: 'ccr-option', type: 'button', role: 'radio', 'aria-checked': 'false',
      onclick: () => ctx.act('choose', { index: i }),
    });
    ctx.part(choice, { name: 'choice', index: i, kind: 'control', look: surface === 'raised' ? 'option-raised' : 'option', hit: true, data: { index: i, label } });
    if (badge === 'letter') {
      const letter = ctx.h('span', { class: 'ccr-option-letter', 'aria-hidden': 'true' }, LETTERS[i]);
      ctx.part(letter, { name: 'letter', index: i, kind: 'text' });
      choice.append(letter);
    }
    // a picture option (CC control.media-option): the picture over its label; the label is what is judged and read
    if (pictures[i]) {
      choice.dataset.picture = '';
      const img = ctx.h('img', { class: 'ccr-option-picture', src: pictures[i], alt: '', draggable: 'false' });
      ctx.part(img, { name: 'picture', index: i, kind: 'text' });
      choice.append(img);
    }
    const words = ctx.h('span', { class: 'ccr-option-label' }, ...mathsInline(ctx, label));
    ctx.part(words, { name: 'label', index: i, kind: 'text' });
    choice.append(words);
    group.append(choice);
  });
  ctx.el.append(group);
  const choices = () => [...group.querySelectorAll('.ccr-option')];
  return {
    verbs: {
      choose: ({ index }) => {
        choices().forEach((c, j) => c.setAttribute('aria-checked', String(j === index)));
        return { value: { index, label: options[index] }, target: { part: 'choice', index } };
      },
    },
    // After a right answer the others step out of play; a kept wrong attempt stays marked.
    judged: ({ right }) => {
      if (!right) return;
      choices().forEach((c, j) => { if (c.dataset.state === 'default') ctx.state({ part: 'choice', index: j }, 'disabled'); });
    },
    reveal: (answer) => [{ part: 'choice', index: typeof answer === 'object' ? answer.index : answer }],
    // Interaction hint (base/hints.json): the hand taps the option named (never the answer) and a grey
    // outline marks it chosen. On the whole group, use move:point form sweep instead.
    hint: (args, g) => {
      const i = [args.ref && args.ref.index, args.index].find(Number.isInteger) ?? 0;
      const c = choices()[i];
      if (!c) return null;
      g.outline(c, { pad: 4 });
      return { path: [{ at: c, fx: 0.62, fy: 0.62 }] };
    },
  };
}

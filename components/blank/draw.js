// blank - the answer slot in a line: empty ("?"), filled, judged on its own.
// Parts: blank (the slot; kind surface, look blank while empty, blank-filled once it holds a value), value, line.
// The rest look of an empty blank is the waiting look (dashed); emphasis says "fill this one now".
// Verbs: key and place give the slot a value (the pad keys into a linked blank through its fill()).

import { css as mathsCss, mathsInline, fraction } from '../maths-text/draw.js';

export const css = `
.ccr-blank-line{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.3em;margin:0;max-width:100%;
  font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);color:var(--ccr-ink)}
.ccr-blank-line[data-size="statement"]{font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-statement);line-height:var(--ccr-line-statement);letter-spacing:var(--ccr-track-statement)}
.ccr-blank-line[data-size="figure"]{font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:1.2;font-variant-numeric:tabular-nums}
.ccr-blank-line .ccr-mt-blank:is([data-form="fraction"],[data-form="mixed"]){padding:0.08em 0.3em}
.ccr-blank-whole{margin-right:0.12em}
.ccr-blank-line .ccr-mt-blank .ccr-frac{font-size:0.8em}
.ccr-blank-line[data-size="figure"] .ccr-mt-blank .ccr-frac{font-size:0.7em}
` + mathsCss;

const OPEN = '?';

export function draw(ctx) {
  const { value = '', lead = '', trail = '', size = 'figure', form = 'whole' } = ctx.values;
  const line = ctx.h('div', { class: 'ccr-blank-line', 'data-size': size });
  ctx.part(line, { name: 'line', kind: 'text' });
  if (lead) line.append(ctx.h('span', {}, ...mathsInline(ctx, lead)));
  const filled = String(value).length > 0;
  const slot = ctx.h('span', { class: 'ccr-mt-blank', 'data-form': form, role: 'textbox', 'aria-readonly': 'true',
    'aria-label': filled ? `blank, filled ${value}` : 'blank' });
  ctx.part(slot, { name: 'blank', kind: 'surface', look: filled ? 'blank-filled' : 'blank', data: { value } });
  if (form === 'fraction' || form === 'mixed') {
    // mixed: "2 3/4" - the whole beside the stacked fraction
    const m = /^\s*(\S*)\s+(.*)$/.exec(String(value));
    const whole = form === 'mixed' ? (m ? m[1] : '') : null;
    const [top = '', bottom = ''] = String(form === 'mixed' ? (m ? m[2] : '') : value).split('/');
    if (whole !== null) slot.append(ctx.h('span', { class: 'ccr-blank-whole' }, whole ? ctx.text(whole) : OPEN));
    slot.append(fraction(ctx, top || OPEN, bottom || OPEN));
  } else {
    const v = ctx.h('span', { class: 'ccr-blank-value' }, filled ? ctx.text(value) : OPEN);
    if (filled) ctx.part(v, { name: 'value', kind: 'text' });
    slot.append(v);
  }
  line.append(slot);
  if (trail) line.append(ctx.h('span', {}, ...mathsInline(ctx, trail)));
  ctx.el.append(line);
  // A value keyed or placed straight into the slot is drawn there (ctx.set redraws this component, states kept).
  const take = ({ value: v }) => {
    const str = String(v ?? '');
    ctx.set({ value: str });
    const n = Number(str);
    return { value: { value: form === 'whole' && str !== '' && Number.isFinite(n) ? n : str, label: str }, target: { part: 'blank', index: 0 } };
  };
  return {
    verbs: { key: take, place: take },
    // field(): the part that carries a verdict when another component (the pad) fills this blank.
    field: () => ({ part: 'blank', index: 0 }),
    // Interaction hint (base/hints.json): drag into the blank. With args.from (the thing to drag), a ghost copy
    // of it rides with the hand from there into the blank; with none, the hand taps the blank.
    hint: (args, g) => {
      if (!(args.from instanceof Element)) return { path: [{ at: slot }] };
      g.copy(args.from, { ride: true });
      return { path: [{ at: args.from }, { at: slot }] };
    },
    reveal: (ans) => { take({ value: ans && typeof ans === 'object' ? ans.value ?? ans.label : ans }); return [{ part: 'blank', index: 0 }]; },
    // Test entries: the right value first, then two near misses.
    candidates: (verb, ans) => {
      const a = String(ans && typeof ans === 'object' ? ans.value ?? ans.label : ans);
      const f = /^(\d+)\/(\d+)$/.exec(a);
      const wrong = f ? [`${f[2]}/${f[1]}`, `${Number(f[1]) + 1}/${f[2]}`] : [String(Number(a) + 1), String(Number(a) * 10)];
      return [{ value: a }, ...wrong.filter((w) => w !== a && w !== 'NaN').map((w) => ({ value: w }))];
    },
  };
}

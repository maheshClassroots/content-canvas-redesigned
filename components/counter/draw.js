// counter - minus, the value, plus. Step keys are secondary buttons (tint face, 5 edge); the value box is a
// tint surface with the figure numeral. A key at its bound is disabled. Attention rings the group.
// Parts: group (surface; bare, or group when held), minus, plus (control, button-secondary), value (surface, plain).
// step: a press towards the answer that does not reach it is held (not a try); a press away is judged.

export const css = `
.ccr-counter{display:inline-flex;align-items:center;gap:var(--ccr-space-inner);--p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius)}
.ccr-counter[data-held]{padding:var(--ccr-space-tight) var(--ccr-space-inner)}
.ccr-counter-key{appearance:none;-webkit-appearance:none;border:0;margin:0;padding:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);margin-bottom:var(--p-edge-h);
  width:max(var(--ccr-size-button-min), var(--ccr-hit));height:max(var(--ccr-size-button-min), var(--ccr-hit))}
.ccr-counter[data-held] .ccr-counter-key[data-state="default"]{--p-fill:var(--ccr-surface)}
.ccr-counter-glyph{position:relative;width:calc(var(--ccr-space-block) * 1.1);height:calc(var(--ccr-stroke-border) * 2);
  border-radius:var(--ccr-stroke-border);background:currentColor}
.ccr-counter-glyph[data-plus]::after{content:"";position:absolute;left:50%;top:50%;width:calc(var(--ccr-stroke-border) * 2);
  height:calc(var(--ccr-space-block) * 1.1);translate:-50% -50%;border-radius:var(--ccr-stroke-border);background:currentColor}
.ccr-counter-value{display:inline-flex;align-items:center;justify-content:center;--p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius);
  min-width:calc(var(--ccr-size-button-min) * 1.5);height:calc(var(--ccr-size-button-min) * 1.125);padding:0 var(--ccr-space-inner);
  font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:var(--ccr-line-figure);font-variant-numeric:tabular-nums}
`;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const want = (a) => (a && typeof a === 'object' ? (a.value ?? a.count) : a);

export function draw(ctx) {
  const { min = 0, max = 20, value: start = 4, held = false, label = 'Count' } = ctx.values;
  let value = clamp(start, min, max);
  const group = ctx.h('div', { class: 'ccr-counter', role: 'group', 'aria-label': ctx.text(label), 'data-held': held || null });
  ctx.part(group, { name: 'group', kind: 'surface', look: held ? 'group' : 'bare' });
  const key = (name, by) => {
    const b = ctx.h('button', { class: 'ccr-counter-key', type: 'button', 'aria-label': by < 0 ? 'one less' : 'one more' },
      ctx.h('span', { class: 'ccr-counter-glyph', 'data-plus': by > 0 || null, 'aria-hidden': 'true' }));
    ctx.part(b, { name, kind: 'control', look: 'button-secondary', hit: true, data: { by } });
    b.addEventListener('click', async () => {
      const r = await ctx.act('step', { by });
      if (r === null) set(value + by); // no question open: the counter still counts
    });
    return b;
  };
  const minus = key('minus', -1);
  const num = ctx.h('span', {}, ctx.text(String(value)));
  const box = ctx.h('output', { class: 'ccr-counter-value', role: 'status', 'aria-live': 'polite' }, num);
  ctx.part(box, { name: 'value', kind: 'surface', look: 'plain', data: { value } });
  const plus = key('plus', 1);
  group.append(minus, box, plus);
  ctx.el.append(group);

  let done = false;
  function bounds() {
    for (const [b, name, at] of [[minus, 'minus', value <= min], [plus, 'plus', value >= max]]) {
      const off = at || done;
      if (off && b.dataset.state !== 'disabled') ctx.state({ part: name, index: 0 }, 'disabled');
      if (!off && b.dataset.state === 'disabled') ctx.state({ part: name, index: 0 }, 'default');
    }
  }
  function set(v) { value = clamp(v, min, max); num.textContent = ctx.text(String(value)); /* the verdict badge is a sibling, kept */ bounds(); }
  bounds();

  const result = () => ({ value: { value, count: value }, target: { part: 'value', index: 0 } });
  return {
    verbs: {
      step: (d = {}, { expect } = {}) => {
        const before = value;
        if (d.value !== undefined) { set(d.value); return result(); } // a set entry (players, checks) is judged at once
        set(value + (d.by || 0));
        const goal = want(expect && expect.answer);
        // a press that moves towards the answer but has not reached it is not a try
        if (typeof goal === 'number' && value !== goal && Math.abs(goal - value) < Math.abs(goal - before)) return { pending: true, value: { value } };
        return result();
      },
    },
    judged: ({ right }) => {
      delete box.dataset.ccrJudged; // the box is not pressed; the keys carry on for the next try
      if (right) { done = true; bounds(); }
    },
    candidates: (verb, answer) => {
      const g = want(answer);
      const wrong = [g - 1, g + 1, min, max].filter((v, i, a) => v >= min && v <= max && v !== g && a.indexOf(v) === i).slice(0, 3);
      return [{ value: g }, ...wrong.map((v) => ({ value: v }))];
    },
    reveal: (answer) => { set(want(answer)); done = true; bounds(); return [{ part: 'value', index: 0 }]; },
  };
}

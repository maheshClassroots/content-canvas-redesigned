// toggle - a switch. The switch is a tap pill (look pill) holding a track, a knob and the words.
// Track: border step when off, base when on; knob: thumb face. The verdict sits on the switch.
// Parts: switch (kind control, look pill; the hit target), label (kind text).

export const css = `
.ccr-toggle{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;
  gap:var(--ccr-space-inner);--p-radius:var(--ccr-radius-pill);border-radius:var(--p-radius);
  min-width:max(var(--ccr-size-button-min), var(--ccr-hit));min-height:var(--ccr-hit);
  padding:var(--ccr-pad-tap-pill-y) var(--ccr-pad-tap-pill-x) var(--ccr-pad-tap-pill-y) var(--ccr-pad-tap-pill-y);
  margin-bottom:var(--p-edge-h);max-width:100%}
.ccr-toggle-track{position:relative;flex:none;width:calc(var(--ccr-size-letter) * 2);height:calc(var(--ccr-space-tight) * 3);
  border-radius:var(--ccr-radius-pill);background:var(--h-fill2);transition:background-color var(--ccr-dur-fast) var(--ccr-ease-move)}
.ccr-toggle[aria-checked="true"] .ccr-toggle-track{background:var(--h-base)}
.ccr-toggle-knob{position:absolute;left:calc(var(--ccr-space-tight) / 4);top:calc(var(--ccr-space-tight) / 4);
  width:var(--ccr-space-block);height:var(--ccr-space-block);border-radius:var(--ccr-radius-circle);
  background:var(--ccr-thumb);box-shadow:0 calc(var(--ccr-space-tight) / 4) 0 0 var(--ccr-thumb-edge);
  transition:translate var(--ccr-dur-fast) var(--ccr-ease-move)}
.ccr-toggle[aria-checked="true"] .ccr-toggle-knob{translate:var(--ccr-space-block) 0}
.ccr-toggle:active .ccr-toggle-knob{box-shadow:none}
.ccr-toggle:is([data-state="disabled"],[data-state="muted"]) .ccr-toggle-track{background:var(--ccr-line2)}
.ccr-toggle[data-state="disabled"] .ccr-toggle-knob{background:var(--ccr-surface2)}
.ccr-toggle-label{color:inherit;font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);
  overflow-wrap:break-word;min-width:0;text-align:left}
`;

const want = (a) => (a && typeof a === 'object' ? (a.checked ?? a.value) : a) === true;

export function draw(ctx) {
  const { label = '', checked: start = false } = ctx.values;
  let checked = !!start;
  const sw = ctx.h('button', { class: 'ccr-toggle', type: 'button', role: 'switch', 'aria-checked': String(checked) });
  ctx.part(sw, { name: 'switch', kind: 'control', look: 'switch', hit: true, data: { checked } });
  const track = ctx.h('span', { class: 'ccr-toggle-track', 'aria-hidden': 'true' }, ctx.h('span', { class: 'ccr-toggle-knob' }));
  const words = ctx.h('span', { class: 'ccr-toggle-label' }, ctx.text(label));
  ctx.part(words, { name: 'label', kind: 'text' });
  sw.append(track, words);
  ctx.el.append(sw);

  const set = (on) => { checked = !!on; sw.setAttribute('aria-checked', String(checked)); };
  sw.addEventListener('click', async () => {
    const next = !checked;
    const r = await ctx.act('toggle', { checked: next });
    if (r === null) set(next); // no question open: the switch still switches
  });

  return {
    verbs: {
      toggle: (d = {}) => {
        set(d.checked === undefined ? !checked : d.checked);
        return { value: { value: checked, checked }, target: { part: 'switch', index: 0 } };
      },
    },
    // a not-yet switch stays live for the next try; its wrong mark stays until it is solved
    judged: ({ right }) => { if (!right) delete sw.dataset.ccrJudged; },
    candidates: (verb, answer) => [{ checked: want(answer) }, { checked: !want(answer) }],
    reveal: (answer) => { set(want(answer)); return [{ part: 'switch', index: 0 }]; },
  };
}

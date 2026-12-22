// input - a typed answer box (the old Content Canvas control.input): a white box, a 2 border in the hue's fill2
// (look box), radius 20, the value at the input step (44/800, tabular), the unit 16/700 in the hue's text after it.
// A native <input> carries typing, the touch keyboard (inputmode) and focus; Enter or leaving the box puts it in.
// Parts: box (control, look box; carries the verdict), unit (text). Verb: key { value }.

export const css = `
.ccr-input-row{display:inline-flex;align-items:center;gap:calc(var(--ccr-space-tight) * 1.75);max-width:100%}
.ccr-input{appearance:none;-webkit-appearance:none;margin:0;font:inherit;outline:none;text-align:center;
  --p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius);padding:0.23em 0.32em;
  min-height:max(1.85em, var(--ccr-hit));
  font-size:var(--ccr-type-c-input);font-weight:var(--ccr-weight-c-input);line-height:var(--ccr-line-c-input);
  font-variant-numeric:tabular-nums;color:var(--p-text)}
.ccr-input:disabled{opacity:1;-webkit-text-fill-color:var(--p-text)}
.ccr-input-unit{color:var(--h-text);white-space:nowrap;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label)}
`;

export function draw(ctx) {
  const { value = '', unit = '', chars = 3, numeric = true, label = 'answer' } = ctx.values;
  const row = ctx.h('div', { class: 'ccr-input-row' });
  const box = ctx.h('input', { class: 'ccr-input', type: 'text', value: String(value), maxlength: String(chars + 1),
    inputmode: numeric ? 'decimal' : 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': ctx.text(label) });
  box.style.width = `${(chars * 0.62 + 0.64).toFixed(2)}em`;
  box.dataset.ccrHit = '';
  ctx.part(box, { name: 'box', kind: 'control', look: 'box', hit: true });
  row.append(box);
  if (unit) {
    const u = ctx.h('span', { class: 'ccr-input-unit' }, ctx.text(unit));
    ctx.part(u, { name: 'unit', kind: 'text' });
    row.append(u);
  }
  ctx.el.append(row);

  let sent = null;
  const put = () => {
    const s = box.value.trim();
    if (!s || s === sent) return;
    sent = s;
    ctx.act('key', { value: s });
  };
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); put(); } });
  box.addEventListener('change', put);

  const take = ({ value: v }) => {
    const str = String(v ?? '');
    box.value = str;
    const n = Number(str);
    return { value: { value: numeric && str !== '' && Number.isFinite(n) ? n : str, label: str }, target: { part: 'box', index: 0 } };
  };
  return {
    verbs: { key: take },
    field: () => ({ part: 'box', index: 0 }),
    judged: ({ right }) => { if (right) box.disabled = true; else sent = null; },
    reveal: (ans) => { take({ value: ans && typeof ans === 'object' ? ans.value ?? ans.label : ans }); box.disabled = true; return [{ part: 'box', index: 0 }]; },
    candidates: (verb, ans) => {
      const a = String(ans && typeof ans === 'object' ? ans.value ?? ans.label : ans);
      const wrong = [String(Number(a) + 1), String(Number(a) * 10)];
      return [{ value: a }, ...wrong.filter((w) => w !== a && w !== 'NaN').map((w) => ({ value: w }))];
    },
  };
}

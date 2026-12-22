// slider - a value on a track. Rail 16 (pill, track tint), fill in base, a 40 thumb (a white face over a 4 lavender
// edge, no outline at rest), notches 2 x 16, stop labels 16/700 under the rail, a readout bubble over the thumb or a
// counter box beside it. The old Content Canvas variants (plain, markers, labels, counter, markers-counter) show the
// label 16/700 in the hue's text left of the track; track shows none (the board names the value).
// A native range input (invisible) carries the hit band, pointer drag, snapping and the arrow keys.
// Parts: thumb (figure, look thumb; carries the verdict), rail, fill, notch[k], stop-label[k], readout, label.
// slide: a let-go value is judged; an arrow press towards the answer that has not reached it is held (not a try).

export const css = `
.ccr-slider-wrap{display:flex;align-items:center;gap:calc(var(--ccr-space-tight) * 1.75);max-width:100%}
.ccr-slider-label{flex:none;color:var(--h-text);white-space:nowrap;
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label)}
.ccr-slider{position:relative;width:100%;max-width:calc(var(--ccr-size-button-min) * 7.5);flex:none}
.ccr-slider-rail,.ccr-slider-fill{position:absolute;height:var(--ccr-space-tight);translate:0 -50%;border-radius:var(--ccr-radius-pill)}
.ccr-slider-rail{background:var(--h-fill);height:calc(var(--ccr-space-tight) * 2)}
.ccr-slider-fill{background:var(--h-base);height:calc(var(--ccr-space-tight) * 2);left:0}
.ccr-slider-notch{position:absolute;width:calc(var(--ccr-stroke-border));height:calc(var(--ccr-space-tight) * 2);translate:-50% -50%;background:var(--h-card-edge)}
.ccr-slider-notch[data-passed]{background:var(--h-fill2)}
.ccr-slider-stop{position:absolute;translate:-50% 0;color:var(--ccr-body);white-space:nowrap;
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label);font-variant-numeric:tabular-nums}
.ccr-slider-thumb-svg{position:absolute;overflow:visible;pointer-events:none;translate:-50% -50%}
.ccr-slider-thumb{--p-radius:50%}
.ccr-slider-thumb .ccr-slider-edge{fill:var(--p-edge);stroke:none}
.ccr-slider-thumb .ccr-slider-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-slider-focus{fill:none;stroke:var(--ccr-ring);stroke-width:var(--ccr-ring-w);visibility:hidden}
.ccr-slider:has(.ccr-slider-input:focus-visible) .ccr-slider-focus{visibility:visible}
.ccr-slider-bubble{position:absolute;translate:-50% -100%;padding:0.375em 0.75em;border-radius:var(--ccr-radius-row);
  background:var(--h-base);color:var(--ccr-on-base);white-space:nowrap;font-variant-numeric:tabular-nums;
  font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-c-key);line-height:1.65}
.ccr-slider-bubble::after{content:"";position:absolute;left:50%;top:100%;width:calc(var(--ccr-space-tight) * 1.2);height:calc(var(--ccr-space-tight) * 1.2);
  translate:-50% -60%;rotate:45deg;background:inherit;border-radius:calc(var(--ccr-stroke-border) / 2)}
.ccr-slider-box{position:absolute;right:0;translate:0 -50%;display:inline-flex;align-items:center;justify-content:center;
  min-width:calc(var(--ccr-size-button-min) * 1.5);height:calc(var(--ccr-size-button-min) * 1.125);padding:0 var(--ccr-space-inner);
  border-radius:var(--ccr-radius-shape);background:var(--h-fill);color:var(--h-text);white-space:nowrap;font-variant-numeric:tabular-nums;
  font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-figure);line-height:var(--ccr-line-figure)}
.ccr-slider-input{position:absolute;left:0;margin:0;padding:0;opacity:0;cursor:pointer;translate:0 -50%;touch-action:none;
  height:max(calc(var(--ccr-size-letter) * 2), var(--ccr-hit));-webkit-appearance:none;appearance:none;background:none}
.ccr-slider-input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:calc(var(--ccr-space-block) * 2);height:calc(var(--ccr-space-block) * 2)}
.ccr-slider-input::-moz-range-thumb{width:calc(var(--ccr-space-block) * 2);height:calc(var(--ccr-space-block) * 2)}
.ccr-slider-input:disabled{cursor:default}
.ccr-slider:has(.ccr-slider-thumb:is([data-state="disabled"],[data-state="muted"])) :is(.ccr-slider-fill,.ccr-slider-bubble){background:var(--ccr-line2);color:var(--ccr-ink)}
.ccr-slider:has(.ccr-slider-thumb[data-state="disabled"]) .ccr-slider-rail{background:var(--ccr-surface2)}
`;

const want = (a) => (a && typeof a === 'object' ? a.value : a);
const fix = (n) => Math.round(n * 1e6) / 1e6;

export function draw(ctx) {
  const v = ctx.values;
  const { min = 0, max = 6, step = 1, label = 'Value', unit } = v;
  // the old Content Canvas variants fix their marks and readout; track takes them from its params
  const FIXED = {
    plain: { readout: 'object', notches: false },
    markers: { readout: 'object', notches: true },
    labels: { readout: 'labels', notches: true },
    counter: { readout: 'bubble', notches: false },
    'markers-counter': { readout: 'bubble', notches: true },
  };
  const fixed = FIXED[ctx.variant];
  const readout = fixed ? fixed.readout : (v.readout || 'bubble');
  const notches = fixed ? fixed.notches : !!v.notches, labels = readout === 'labels';
  const shown = !!fixed && String(label).length > 0;
  const snap = (x) => fix(Math.min(max, Math.max(min, min + Math.round((x - min) / step) * step)));
  let value = snap(v.value ?? 3);
  const show = (n) => ctx.text(`${n}${unit ? ' ' + unit : ''}`);
  const PAD = 20, R = 20, BOX = readout === 'counter' ? 110 : 0;
  // the visible label sits left of the track; the track takes what is left of the box
  let wrap = null, labelW = 0;
  if (shown) {
    wrap = ctx.h('div', { class: 'ccr-slider-wrap' });
    const lab = ctx.h('span', { class: 'ccr-slider-label', 'aria-hidden': 'true' }, ctx.text(label));
    ctx.part(lab, { name: 'label', kind: 'text' });
    wrap.append(lab);
    ctx.el.append(wrap);
    labelW = (lab.offsetWidth || String(label).length * 9.5) + 14;
  }
  const W = Math.max(160, Math.min(480, ctx.box.w - labelW));
  const railY = readout === 'bubble' ? 66 : 28;
  const H = railY + R + 6 + (labels ? 36 : 8);
  const railW = W - 2 * PAD - BOX;
  const x = (n) => PAD + ((n - min) / (max - min)) * railW;

  const root = ctx.h('div', { class: 'ccr-slider', style: { height: `${H}px`, width: `${W}px` } });
  const rail = ctx.h('div', { class: 'ccr-slider-rail', style: { left: `${PAD}px`, width: `${railW}px`, top: `${railY}px` } });
  ctx.part(rail, { name: 'rail', kind: 'text' });
  const fill = ctx.h('div', { class: 'ccr-slider-fill', style: { left: `${PAD}px`, top: `${railY}px` } });
  ctx.part(fill, { name: 'fill', kind: 'text' });
  root.append(rail, fill);
  const n = Math.round((max - min) / step);
  const marks = [];
  if (n <= 12 && (notches || labels)) {
    for (let k = 0; k <= n; k++) {
      const at = fix(min + k * step);
      if (notches && k > 0 && k < n) {
        const nt = ctx.h('div', { class: 'ccr-slider-notch', style: { left: `${x(at)}px`, top: `${railY}px` } });
        ctx.part(nt, { name: 'notch', index: k, kind: 'text', data: { value: at } });
        marks.push([nt, at]);
        root.append(nt);
      }
      if (labels) {
        const sl = ctx.h('span', { class: 'ccr-slider-stop', style: { left: `${x(at)}px`, top: `${railY + R + 6}px` } }, show(at));
        ctx.part(sl, { name: 'stop-label', index: k, kind: 'text', data: { value: at } });
        root.append(sl);
      }
    }
  }
  const svg = ctx.s('svg', { class: 'ccr-slider-thumb-svg', width: 2 * R + 8, height: 2 * R + 12, viewBox: `${-R - 4} ${-R - 4} ${2 * R + 8} ${2 * R + 12}`, style: { top: `${railY + 2}px` } });
  const thumb = ctx.s('g', { class: 'ccr-slider-thumb' },
    ctx.s('circle', { class: 'ccr-slider-edge', cx: 0, cy: 2, r: R - 1 }),
    ctx.s('circle', { class: 'ccr-slider-face', cx: 0, cy: -2, r: R - 1 }));
  ctx.part(thumb, { name: 'thumb', kind: 'figure', look: 'thumb', data: {} });
  svg.append(ctx.s('circle', { class: 'ccr-slider-focus', cx: 0, cy: 0, r: R + 3 }), thumb);
  root.append(svg);
  let out = null;
  if (readout === 'bubble' || readout === 'counter') {
    out = ctx.h('output', { class: readout === 'bubble' ? 'ccr-slider-bubble' : 'ccr-slider-box', 'aria-hidden': 'true',
      style: readout === 'bubble' ? { top: `${railY - R - 6}px` } : { top: `${railY}px` } });
    ctx.part(out, { name: 'readout', kind: 'text' });
    root.append(out);
  }
  const input = ctx.h('input', { class: 'ccr-slider-input', type: 'range', min, max, step, value, 'aria-label': ctx.text(label),
    style: { top: `${railY}px`, width: `${W - BOX}px` } });
  input.dataset.ccrHit = '';
  root.append(input);
  if (wrap) wrap.append(root); else ctx.el.append(root);

  function paint() {
    const px = x(value);
    fill.style.width = `${px - PAD}px`;
    svg.style.left = `${px}px`;
    for (const [nt, at] of marks) nt.toggleAttribute('data-passed', at <= value);
    if (out) { out.textContent = show(value); if (readout === 'bubble') out.style.left = `${px}px`; }
    input.value = String(value);
    input.setAttribute('aria-valuetext', show(value));
  }
  function set(n) { value = snap(Number(n)); paint(); }
  paint();

  let keyed = false;
  input.addEventListener('keydown', () => { keyed = true; });
  input.addEventListener('pointerdown', () => { keyed = false; });
  input.addEventListener('input', () => set(input.value));
  input.addEventListener('change', () => ctx.act('slide', { value: Number(input.value), key: keyed }));

  const result = () => ({ value: { value }, target: { part: 'thumb', index: 0 } });
  // Interaction hint (base/hints.json): a grey thumb slides with the hand from where it rests to args.value
  // (default: two steps on, or back if there is no room). Never the answer: the author names the value.
  const hint = (args = {}, g) => {
    const to = snap(args.value ?? (value + 2 * step <= max ? value + 2 * step : value - 2 * step));
    return g.gesture('slide', thumb, { by: [x(to) - x(value), 0] });
  };
  return {
    hint,
    verbs: {
      slide: (d = {}, { expect } = {}) => {
        const before = value;
        if (d.value !== undefined) set(d.value);
        const goal = want(expect && expect.answer);
        // an arrow press that moves towards the answer but has not reached it is not a try
        if (d.key && typeof goal === 'number' && value !== goal && Math.abs(goal - value) <= Math.abs(goal - before)) return { pending: true, value: { value } };
        return result();
      },
    },
    judged: ({ right }) => { if (right) input.disabled = true; },
    candidates: (verb, answer) => {
      const g = snap(want(answer));
      const wrong = [g - step, g + step, min, max].map(snap).filter((w, i, a) => w !== g && a.indexOf(w) === i).slice(0, 3);
      return [{ value: g }, ...wrong.map((w) => ({ value: w }))];
    },
    reveal: (answer) => { set(want(answer)); input.disabled = true; return [{ part: 'thumb', index: 0 }]; },
  };
}

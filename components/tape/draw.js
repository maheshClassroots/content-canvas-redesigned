// tape - a bar model in its own 440 x 280 space, scaled whole into the slot.
//   part-whole: one tape (x 60 to 380, 56 tall at y 90), each part as wide as its value; values centred
//               in the parts ("?" on the unknown); a curly brace under the whole and "n in total" under it.
//   comparison: two tapes on one scale (y 65 and 135); a brace under the difference, "n difference".
// Parts: bar[i] (figure), value[i] (text), brace (figure), total (text).
// Rest looks: a part is the hue's tint with a 1.5 base edge; the brace is body ink 2.5. Other states from --p-*.
// Verbs: tap / pick a part (pickable) -> { index, value }.

export const css = `
.ccr-tape{width:100%;height:100%;overflow:visible;font-family:var(--ccr-font)}
.ccr-tape .ccr-tape-bar{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-tape [data-part="bar"][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-tape-bar{fill:var(--h-fill);stroke:var(--h-base);stroke-width:1.5;stroke-dasharray:none}
.ccr-tape .ccr-tape-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none}
.ccr-tape [data-pick]{cursor:pointer}
.ccr-tape .ccr-tape-value{fill:var(--h-text);stroke:none;font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);font-variant-numeric:tabular-nums;pointer-events:none}
.ccr-tape .ccr-tape-value[data-unknown]{fill:var(--ccr-ink)}
.ccr-tape .ccr-tape-brace{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-tape .ccr-tape-brace[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-body);stroke-width:2.5}
.ccr-tape .ccr-tape-total{fill:var(--ccr-ink);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
.ccr-tape .ccr-tape-name{fill:var(--ccr-body);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
`;

const VW = 440, VH = 280;
const fmt = (n) => +Number(n).toFixed(2);
const num = (x) => String(fmt(x));

/** A curly brace under [x1, x2] at y, opening up, tip down by d. */
export function braceUnder(x1, x2, y, d = 14) {
  const q = Math.min(7, (x2 - x1) / 4), m = (x1 + x2) / 2, h = d / 2;
  return `M${fmt(x1)} ${fmt(y)} Q${fmt(x1)} ${fmt(y + h)} ${fmt(x1 + q)} ${fmt(y + h)} L${fmt(m - q)} ${fmt(y + h)} Q${fmt(m)} ${fmt(y + h)} ${fmt(m)} ${fmt(y + d)} ` +
    `Q${fmt(m)} ${fmt(y + h)} ${fmt(m + q)} ${fmt(y + h)} L${fmt(x2 - q)} ${fmt(y + h)} Q${fmt(x2)} ${fmt(y + h)} ${fmt(x2)} ${fmt(y)}`;
}

export function draw(ctx) {
  const v = ctx.values;
  const s = ctx.s;
  const svg = ctx.svg(VW, VH);
  svg.setAttribute('class', 'ccr-tape');
  svg.setAttribute('role', 'img');
  const unit = v.unit ? ` ${v.unit}` : '';
  const bars = [];
  // a tapped part keeps the band's hit size after the scale into the slot (the hit area may pass the drawn part)
  const scale = Math.min(ctx.box.w / VW, ctx.box.h / VH);
  const hitM = (ctx.hitUnits ? ctx.hitUnits() : 56) / scale;
  const bar = (i, x, y, w, h, value, unknown) => {
    const hh = v.pickable ? Math.max(h, hitM) : h, hw = v.pickable ? Math.max(w, hitM) : w;
    const r = s('g', { 'data-pick': v.pickable ? '' : null },
      s('rect', { class: 'ccr-tape-hit', x: fmt(x + w / 2 - hw / 2), y: fmt(y + h / 2 - hh / 2), width: fmt(hw), height: fmt(hh) }),
      s('rect', { class: 'ccr-tape-bar', x: fmt(x), y: fmt(y), width: fmt(w), height: h }));
    if (v.pickable) r.addEventListener('click', () => ctx.act('pick', { index: i }));
    ctx.part(r, { name: 'bar', index: i, kind: 'figure', hit: !!v.pickable, data: { index: i, value, unknown: !!unknown } });
    const t = s('text', { class: 'ccr-tape-value', x: fmt(x + w / 2), y: fmt(y + h / 2 + 8), 'text-anchor': 'middle', 'data-unknown': unknown ? '' : null }, unknown ? '?' : ctx.text(num(value)));
    ctx.part(t, { name: 'value', index: i, kind: 'text', data: { index: i } });
    svg.append(r, t);
    bars.push({ value });
  };
  const brace = (x1, x2, y) => {
    const p = s('path', { class: 'ccr-tape-brace', d: braceUnder(x1, x2, y) });
    ctx.part(p, { name: 'brace', index: 0, kind: 'figure' });
    svg.append(p);
  };
  const total = (x, y, str) => {
    const t = s('text', { class: 'ccr-tape-total', x: fmt(x), y: fmt(y), 'text-anchor': 'middle' }, ctx.text(str));
    ctx.part(t, { name: 'total', index: 0, kind: 'text' });
    svg.append(t);
  };

  if (ctx.variant === 'comparison') {
    const names = v.names || [];
    const x0 = names.length ? 110 : 60, L = 380 - x0;
    const a = v.a, b = v.b, big = Math.max(a, b);
    const wa = (L * a) / big, wb = (L * b) / big;
    names.forEach((n, i) => svg.append(s('text', { class: 'ccr-tape-name', x: x0 - 12, y: [65, 135][i] + 34, 'text-anchor': 'end' }, ctx.text(n))));
    bar(0, x0, 65, wa, 56, a, false);
    bar(1, x0, 135, wb, 56, b, false);
    const lo = x0 + Math.min(wa, wb), hi = x0 + Math.max(wa, wb);
    brace(lo + 2, hi - 2, 198);
    const d = fmt(Math.abs(a - b));
    total((lo + hi) / 2, 240, `${v.diffUnknown ? '?' : num(d)}${unit} difference`);
    svg.setAttribute('aria-label', `Two tapes, ${num(a)} and ${num(b)}; the difference ${v.diffUnknown ? 'unknown' : num(d)}`);
  } else {
    const parts = v.parts || [];
    const sum = parts.reduce((x, y) => x + y, 0);
    let x = 60;
    parts.forEach((p, i) => { const w = (320 * p) / sum; bar(i, x, 90, w, 56, p, i === v.unknownIndex); x += w; });
    brace(62, 378, 154);
    total(220, 196, `${v.totalUnknown ? '?' : num(sum)}${unit} in total`);
    svg.setAttribute('aria-label', `A whole of ${v.totalUnknown ? 'unknown size' : num(sum)} in ${parts.length} parts${v.unknownIndex >= 0 ? '; one part unknown' : ''}`);
  }
  ctx.el.append(svg);
  const pick = ({ index } = {}) => ({ value: { index, value: (bars[index] || {}).value }, target: { part: 'bar', index } });
  return {
    verbs: { pick, tap: pick },
    candidates: (verb, answer) => {
      const want = typeof answer === 'object' && answer ? answer.index : answer;
      return [{ index: want }, ...bars.map((_, i) => i).filter((i) => i !== want).slice(0, 2).map((i) => ({ index: i }))];
    },
  };
}

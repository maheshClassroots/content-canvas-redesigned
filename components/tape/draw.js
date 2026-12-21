// tape - a bar model in its own 440 x 280 space, scaled whole into the slot.
//   part-whole: one tape (x 60 to 380, 56 tall at y 90), each part as wide as its value; values centred
//               in the parts ("?" on the unknown); a curly brace under the whole and "n in total" under it.
//   comparison: two tapes on one scale (y 65 and 135); a brace under the difference, "n difference".
// Parts: bar[i] (figure), value[i] (text), brace (figure), total (text).
// Rest looks: a part is the hue's tint with a 1.5 base edge; the brace is body ink 2.5. Other states from --p-*.
//   double-scale: one whole (more past 100%, 4 at most) from x 40 to 400, per cent above and the amount below on
//               the same ticks (split per whole, labelled when 10 or fewer, else only the wholes), optional
//               hundredths along the top edge; shaded 0 to percent; the shaded end is read on an outer row (end 0 / 1).
// Verbs: tap / pick a part (pickable) -> { index, value }; double-scale picks a tick -> { index, percent, amount }.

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
/* double-scale */
.ccr-tape [data-dbl][data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-tape-bar{fill:var(--ccr-surface)}
.ccr-tape .ccr-tape-shade{fill:var(--h-fill2);stroke:none;pointer-events:none}
.ccr-tape .ccr-tape-tick{stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-tape [data-part="tick"][data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-base);stroke-width:2}
.ccr-tape .ccr-tape-tick[data-minor]{stroke:var(--h-base);stroke-width:1}
.ccr-tape .ccr-tape-end{fill:var(--h-text);stroke:none;font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);font-variant-numeric:tabular-nums}
.ccr-tape .ccr-tape-lead{stroke:var(--h-base);stroke-width:1.5;stroke-dasharray:3 3}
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

  const ticks = [];
  if (ctx.variant === 'double-scale') {
    const P = v.percent ?? 75, whole = v.whole ?? 80, split = v.split || 4, ask = v.ask || 'none';
    const W = Math.min(4, Math.max(1, Math.ceil(P / 100 - 1e-9))), T = W * split;
    const X0 = 40, L = 360, y = 110, h = 56, wx = (p) => X0 + (L * p) / (100 * W);
    const amt = (p) => num((whole * p) / 100);
    for (let w = 0; w < W; w++) {
      const r = s('g', { 'data-dbl': '' }, s('rect', { class: 'ccr-tape-bar', x: fmt(wx(w * 100)), y, width: fmt(L / W), height: h }));
      ctx.part(r, { name: 'bar', index: w, kind: 'figure', data: { index: w } });
      svg.append(r);
    }
    svg.append(s('rect', { class: 'ccr-tape-shade', x: X0 + 1, y: y + 1, width: fmt(Math.max(0, wx(P) - X0 - 2)), height: h - 2 }));
    if (v.hundredths) for (let k = 1; k < 100 * W; k++) if (k % (100 / split)) svg.append(s('line', { class: 'ccr-tape-tick', 'data-minor': '', x1: fmt(wx(k)), x2: fmt(wx(k)), y1: y, y2: y + 8 }));
    const lab = (name, k, x, yy, str) => {
      const t = s('text', { class: 'ccr-tape-total', x: fmt(x), y: yy, 'text-anchor': 'middle' }, ctx.text(str));
      ctx.part(t, { name, index: k, kind: 'text' });
      svg.append(t);
    };
    for (let k = 0; k <= T; k++) {
      const p = fmt((100 * k) / split), x = wx(p);
      const g = s('g', { 'data-pick': v.pickable ? '' : null });
      if (v.pickable) {
        g.append(s('rect', { class: 'ccr-tape-hit', x: fmt(x - hitM / 2), y: fmt(y + h / 2 - hitM / 2), width: fmt(hitM), height: fmt(hitM) }));
        g.addEventListener('click', () => ctx.act('pick', { index: k }));
      }
      g.append(s('line', { class: 'ccr-tape-tick', x1: fmt(x), x2: fmt(x), y1: y - 8, y2: y + h + 8 }));
      ctx.part(g, { name: 'tick', index: k, kind: 'figure', hit: !!v.pickable, data: { index: k, percent: p } });
      svg.append(g);
      ticks.push({ percent: p, amount: fmt((whole * p) / 100) });
      if ((T <= 10 || k % split === 0) && Math.abs(p - P) > 1e-6) {
        lab('top-label', k, x, y - 16, `${p}%`);
        lab('bottom-label', k, x, y + h + 30, amt(p) + (k === T ? unit : ''));
      }
    }
    const ex = Math.min(Math.max(wx(P), 70), 370);
    [[y - 40, y - 8, 64, ask === 'percent' ? '?' : `${fmt(P)}%`], [y + h + 8, y + h + 50, 238, (ask === 'amount' ? '?' : amt(P)) + unit]].forEach(([y1, y2, ty, str], i) => {
      svg.append(s('line', { class: 'ccr-tape-lead', x1: fmt(wx(P)), x2: fmt(wx(P)), y1, y2 }));
      const t = s('text', { class: 'ccr-tape-end', x: fmt(ex), y: ty, 'text-anchor': 'middle' }, ctx.text(str));
      ctx.part(t, { name: 'end', index: i, kind: 'text' });
      svg.append(t);
    });
    svg.setAttribute('aria-label', `A double scale: 100% is ${amt(100)}${unit}; shaded to ${ask === 'percent' ? 'an unknown per cent' : fmt(P) + '%'}, ${ask === 'amount' ? 'an unknown amount' : amt(P) + unit}`);
  } else if (ctx.variant === 'comparison') {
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
  const dbl = ctx.variant === 'double-scale';
  const pick = ({ index } = {}) => dbl ? { value: { index, ...(ticks[index] || {}) }, target: { part: 'tick', index } }
    : { value: { index, value: (bars[index] || {}).value }, target: { part: 'bar', index } };
  return {
    verbs: { pick, tap: pick },
    candidates: (verb, answer) => {
      const want = typeof answer === 'object' && answer ? answer.index : answer;
      return [{ index: want }, ...(dbl ? ticks : bars).map((_, i) => i).filter((i) => i !== want).slice(0, 2).map((i) => ({ index: i }))];
    },
  };
}

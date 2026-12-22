// maths-text - notation in text: an expression, a stacked fraction, a number as digits.
// expression parts: term (pill or bare word; a tap pill when tappable), op, blank ("?" items, filled in order: the active one takes emphasis, the rest wait).
// fraction parts: fraction (the whole), top, bar, bottom. digits parts: number, digit, dp.
// Also exports the inline helpers other components use for fraction strings (V12):
//   mathsInline(ctx, "a 1/3 b") -> nodes with each "n/d" drawn as a stacked fraction
//   fraction(ctx, top, bottom) -> one stacked fraction node
// and the blank box css (.ccr-mt-blank), shared with the blank component.

export const css = `
.ccr-mt{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.42em;max-width:100%;margin:0;
  font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);color:var(--p-text, var(--ccr-ink))}
.ccr-mt[data-context]{font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:1.2;gap:0.45em}
.ccr-mt-term{display:inline-flex;align-items:center;--p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);
  padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);font-variant-numeric:tabular-nums}
.ccr-mt[data-context] .ccr-mt-term{padding:0;letter-spacing:0.08em}
.ccr-mt-op{font-weight:var(--ccr-w-destination);color:var(--p-text, var(--ccr-ink))}
.ccr-mt[data-context] .ccr-mt-op{margin:0 0.15em}
.ccr-mt-dp{display:inline-block;width:0.2em;height:0.2em;border-radius:var(--ccr-radius-circle);background:var(--h-base);
  margin:0 0.06em;vertical-align:baseline}
.ccr-mt sup{font-size:calc(1em * var(--ccr-sup-scale));line-height:0}
.ccr-mt-num{display:inline-flex;align-items:baseline;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);
  line-height:var(--ccr-line-figure);font-variant-numeric:tabular-nums;color:var(--p-text, var(--ccr-ink))}
.ccr-mt-digit{display:inline-block;border-radius:0.16em;transition:margin var(--ccr-dur-enter) var(--ccr-ease-move)}
.ccr-mt-digit[data-hl]{padding:0 0.12em;background:var(--ccr-highlight);color:var(--ccr-highlight-ink);margin:0 0.14em}
.ccr-mt-f>.ccr-frac{font-size:var(--ccr-type-statement);font-weight:var(--ccr-w-destination)}
.ccr-mt-f[data-context]>.ccr-frac{font-size:var(--ccr-type-figure)}
.ccr-mt-whole{font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);color:var(--p-text, var(--ccr-ink))}
.ccr-mt-whole[data-small]{font-size:var(--ccr-type-statement)}
.ccr-frac{display:inline-flex;flex-direction:column;align-items:stretch;vertical-align:middle;line-height:1;text-align:center;
  padding:0 0.12em;font-variant-numeric:tabular-nums}
.ccr-frac>span{display:block}
.ccr-frac>.ccr-frac-bar{height:var(--ccr-stroke-fraction-bar);background:currentColor;margin:0.12em 0}
.ccr-mt-blank{display:inline-flex;align-items:center;justify-content:center;min-width:2.1em;min-height:1.55em;padding:0 0.35em;
  --p-radius:0.32em;border-radius:var(--p-radius);font-weight:var(--ccr-w-destination);line-height:1;vertical-align:middle;font-variant-numeric:tabular-nums}
.ccr-frac .ccr-mt-blank{margin:0.1em 0}
button.ccr-mt-term{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;min-height:var(--ccr-hit);min-width:var(--ccr-hit);justify-content:center}
.ccr-mt button.ccr-mt-term[type]{padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x)}
`;

const OPS = { '+': '+', '-': '−', '−': '−', 'x': '×', 'X': '×', '*': '×', '×': '×', '÷': '÷', '=': '=', '<': '<', '>': '>', '≤': '≤', '≥': '≥', ':': ':' };
const FRAC = /^(\d+)\/(\d+)$/;
const INLINE = /(^|[^\w/.])(\d+)\/(\d+)(?![\w/]|\.\d)/g;

/** One stacked fraction node (presentational; read as "top over bottom"). */
export function fraction(ctx, top, bottom, { parts = false } = {}) {
  const t = ctx.h('span', { class: 'ccr-frac-top' }, ctx.text(top));
  const bar = ctx.h('span', { class: 'ccr-frac-bar', 'aria-hidden': 'true' });
  const b = ctx.h('span', { class: 'ccr-frac-bot' }, ctx.text(bottom));
  const f = ctx.h('span', { class: 'ccr-frac', role: 'math', 'aria-label': `${top} over ${bottom}` }, t, bar, b);
  if (parts) {
    ctx.part(t, { name: 'top', kind: 'text', data: { value: top } });
    ctx.part(bar, { name: 'bar', kind: 'text' });
    ctx.part(b, { name: 'bottom', kind: 'text', data: { value: bottom } });
  }
  return f;
}

/** A string with each "n/d" drawn stacked; the rest through ctx.text(). */
export function mathsInline(ctx, str) {
  const s = String(str ?? '');
  const out = [];
  let at = 0, m;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(s))) {
    const start = m.index + m[1].length;
    if (start > at) out.push(ctx.text(s.slice(at, start)));
    out.push(fraction(ctx, m[2], m[3]));
    at = start + m[2].length + 1 + m[3].length;
  }
  if (at < s.length) out.push(ctx.text(s.slice(at)));
  return out;
}

// A term: "?" is a blank, "n/d" a stacked fraction, "a^b" a superscript, else words.
function termKids(ctx, item) {
  const f = FRAC.exec(item);
  if (f) return [fraction(ctx, f[1], f[2])];
  const sup = /^(.+)\^(.+)$/.exec(item);
  if (sup) return [ctx.text(sup[1]), ctx.h('sup', {}, ctx.text(sup[2]))];
  return mathsInline(ctx, item);
}

function digitsOf(ctx, host, number, highlight, register) {
  let i = 0;
  for (const ch of ctx.text(String(number))) {
    if (ch === '.') {
      const dp = ctx.h('span', { class: 'ccr-mt-dp', 'aria-hidden': 'true' });
      if (register) ctx.part(dp, { name: 'dp', kind: 'text' });
      host.append(dp);
      continue;
    }
    if (!/\d/.test(ch)) { host.append(ch); continue; }
    const d = ctx.h('span', { class: 'ccr-mt-digit', 'data-hl': i === highlight || null }, ch);
    if (register) ctx.part(d, { name: 'digit', index: i, kind: 'text', data: { value: Number(ch) } });
    host.append(d);
    i++;
  }
}

export function draw(ctx) {
  const v = ctx.values;
  const context = !!v.context;
  if (ctx.variant === 'fraction') {
    const wrap = ctx.h('div', { class: 'ccr-mt ccr-mt-f', 'data-context': context || null });
    const f = fraction(ctx, String(v.numerator), String(v.denominator), { parts: true });
    if (v.whole) {
      const w = ctx.h('span', { class: 'ccr-mt-whole', 'data-small': !context || null }, String(v.whole));
      wrap.append(w);
    }
    wrap.append(f);
    ctx.part(f, { name: 'fraction', kind: 'text', data: { value: `${v.numerator}/${v.denominator}` } });
    ctx.el.append(wrap);
    return {};
  }
  if (ctx.variant === 'digits') {
    const n = ctx.h('div', { class: 'ccr-mt-num', role: 'math', 'aria-label': String(v.number) });
    ctx.part(n, { name: 'number', kind: 'text', data: { value: v.number } });
    digitsOf(ctx, n, v.number, v.highlight, true);
    ctx.el.append(n);
    return {};
  }
  // expression. tappable: the terms are tap pills (CC "a pill can become a tap pill"); each "?" is a blank that can be
  // keyed or placed into, in order: the first not yet right is the active one (emphasis), the rest wait muted.
  const tappable = !!v.tappable;
  const filled = Array.isArray(v.filled) ? v.filled.map((x) => (x == null ? '' : String(x))) : [];
  const p = ctx.h('div', { class: 'ccr-mt', 'data-context': context || null, role: 'math', 'aria-label': (v.items || []).join(' ') });
  ctx.part(p, { name: 'expression', kind: 'text' });
  let blanks = 0, terms = 0;
  const termItems = [];
  for (const raw of v.items || []) {
    const item = String(raw).trim();
    if (OPS[item]) {
      const op = ctx.h('span', { class: 'ccr-mt-op' }, OPS[item]);
      ctx.part(op, { name: 'op', kind: 'text', data: { value: OPS[item] } });
      p.append(op);
    } else if (item === '?') {
      const i = blanks++;
      const val = filled[i] || '';
      const b = ctx.h('span', { class: 'ccr-mt-blank', 'aria-label': val ? `blank, filled ${val}` : 'blank' }, ...(val ? termKids(ctx, val) : ['?']));
      ctx.part(b, { name: 'blank', index: i, kind: 'surface', look: val ? 'blank-filled' : 'blank', data: { value: val } });
      p.append(b);
    } else if (tappable) {
      const i = terms++;
      termItems.push(item);
      const t = ctx.h('button', { class: 'ccr-mt-term', type: 'button', onclick: () => ctx.act('tap', { index: i }) }, ...termKids(ctx, item));
      ctx.part(t, { name: 'term', index: i, kind: 'control', look: 'pill', hit: true, data: { value: item } });
      p.append(t);
    } else if (context && /^-?[\d.]+$/.test(item)) {
      const t = ctx.h('span', { class: 'ccr-mt-term' });
      digitsOf(ctx, t, item, -1, false);
      ctx.part(t, { name: 'term', index: terms++, kind: 'text', data: { value: item } });
      p.append(t);
    } else {
      const t = ctx.h('span', { class: 'ccr-mt-term' }, ...termKids(ctx, item));
      ctx.part(t, context ? { name: 'term', index: terms++, kind: 'text', data: { value: item } } : { name: 'term', index: terms++, kind: 'surface', look: 'plain', data: { value: item } });
      p.append(t);
    }
  }
  ctx.el.append(p);
  const blankEls = () => [...p.querySelectorAll('.ccr-mt-blank')];
  const active = () => { const i = blankEls().findIndex((b) => b.dataset.state !== 'correct'); return i < 0 ? 0 : i; };
  const lead = () => active();
  // the active blank takes emphasis; the others keep the waiting (dashed) look, which stays readable (3:1)
  blankEls().forEach((b, i) => { if (b.dataset.state !== 'correct' && i === lead()) ctx.state({ part: 'blank', index: i }, 'emphasis'); });
  if (!blanks && !tappable) return {};
  // put a value in a blank (the given index, else the active one); the component redraws, states kept
  const put = (value, index) => {
    const i = Number.isInteger(index) ? index : active();
    const next = Array.from({ length: blanks }, (_, j) => filled[j] || '');
    next[i] = String(value ?? '');
    ctx.set({ filled: next });
    const n = Number(next[i]);
    return { value: { value: next[i] !== '' && /^-?\d+(\.\d+)?$/.test(next[i]) ? n : next[i], label: next[i] }, target: { part: 'blank', index: i } };
  };
  const verbs = {};
  if (blanks) { verbs.key = ({ value, index }) => put(value, index); verbs.place = ({ value, index }) => put(value, index); }
  if (tappable) verbs.tap = ({ index }) => ({ value: { index, label: termItems[index] }, target: { part: 'term', index } });
  return {
    verbs,
    // the pad fills the active blank through these (pad.blank names this expression)
    field: () => ({ part: 'blank', index: active() }),
    fill: (value) => { put(value); },
    // a blank not yet right is still to fill
    more: () => blankEls().some((b) => b.dataset.state !== 'correct'),
    // a right answer moves the emphasis on to the next blank
    judged: ({ right, target }) => {
      if (!right || !target || target.part !== 'blank') return;
      const i = blankEls().findIndex((b, j) => j > target.index && b.dataset.state !== 'correct');
      if (i >= 0) ctx.state({ part: 'blank', index: i }, 'emphasis');
    },
    reveal: (ans) => {
      const a = ans && typeof ans === 'object' ? ans : { value: ans };
      if (a.index !== undefined && a.value === undefined) return [{ part: 'term', index: a.index }];
      const r = put(a.value ?? a.label);
      return [r.target];
    },
    candidates: (verb, ans) => {
      if (verb === 'tap') return [{ index: ans && typeof ans === 'object' ? ans.index : ans }, ...termItems.map((_, j) => ({ index: j })).filter((c) => c.index !== (ans && typeof ans === 'object' ? ans.index : ans))];
      const a = String(ans && typeof ans === 'object' ? ans.value ?? ans.label : ans);
      const f = /^(\d+)\/(\d+)$/.exec(a);
      const wrong = f ? [`${f[2]}/${f[1]}`, `${Number(f[1]) + 1}/${f[2]}`] : [String(Number(a) + 1), String(Number(a) * 10)];
      return [{ value: a }, ...wrong.filter((w) => w !== a && w !== 'NaN').map((w) => ({ value: w }))];
    },
  };
}

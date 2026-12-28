// working - written working, drawn as rows of fixed cells so places line up (HTML, figure and numeral roles).
//   column:   rows of digits aligned on the point, the sign before the last row, a rule, the answer row (the blank).
//             Carries (add, times) and borrows (subtract: the old digit struck, the new one above) are written
//             small over the top row for the columns worked (done, from the right).
//   lines:    one change per line; earlier lines are history (muted ink), unshown lines keep their room (no jump).
//             [t] boxes a term, [n:t] boxes it in group n's hue, {n:t} underlines it; the first ? is the blank
//             (it may stand on a side of a fraction: ?/12). [t|word] writes a word under the term (Keep, Flip).
//             8~4 cancels: the 8 struck, a small 4 beside it (3~ strikes only).
//   division: divisor ) dividend under a bar, the quotient row above (the blank), each step's product and
//             remainder (with the digit brought down) under it.
// Parts: blank (surface, look blank / blank-filled), row[i] or line[i] (text), carry[c] (text), token[k] (surface).
// Verbs: key (a pad linked by blank: <this id> fills the ?). Moves: carry, next, divide (packs/motion/kit.js).

import { css as mathsCss, mathsInline, fraction } from '../maths-text/draw.js';
import { stacks } from '../../runtime/text.js';
import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-wk{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;margin:0;color:var(--ccr-ink);font-variant-numeric:tabular-nums}
.ccr-wk-grid{display:flex;flex-direction:column;align-items:flex-end;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:1.1}
.ccr-wk-row{display:flex;padding:0 0.18em;position:relative}
.ccr-wk-c{display:inline-flex;justify-content:center;align-items:flex-end;width:0.68em}
.ccr-wk-c[data-pt]{width:0.3em}
.ccr-wk-c[data-sign]{width:0.9em;justify-content:flex-start}
.ccr-wk-c[data-pad]{color:var(--ccr-muted)}
.ccr-wk-c[data-struck]{text-decoration:line-through;text-decoration-color:var(--h-base);text-decoration-thickness:0.08em}
.ccr-wk-marks{font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:1;min-height:1em;margin-bottom:-0.2em}
.ccr-wk-marks .ccr-wk-c{width:calc(0.68em * 44 / 16)}
.ccr-wk-marks .ccr-wk-c[data-pt]{width:calc(0.3em * 44 / 16)}
.ccr-wk-marks .ccr-wk-c[data-sign]{width:calc(0.9em * 44 / 16)}
.ccr-wk-carry{color:var(--h-text);font-weight:var(--ccr-weight-label)}
.ccr-wk-ans[data-state="default"] [data-w]{color:var(--ccr-ink)}
.ccr-wk-rule{align-self:stretch;height:0.06em;background:var(--ccr-ink);margin:0.08em 0}
.ccr-wk-ans{--p-radius:0.2em;border-radius:var(--p-radius);margin-top:0.06em;min-height:1.2em}
.ccr-wk-q{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.ccr-wk-lines{display:flex;flex-direction:column;align-items:flex-start;gap:0.35em;font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);line-height:var(--ccr-line-numeral)}
.ccr-wk-line{display:flex;align-items:center;gap:0.3em;flex-wrap:nowrap;white-space:nowrap}
.ccr-wk-line[data-old]{color:var(--ccr-muted)}
.ccr-wk-line[data-later]{visibility:hidden}
.ccr-wk-tok{display:inline-flex;align-items:center;padding:0.05em 0.3em;--p-radius:0.25em;border-radius:var(--p-radius);background:var(--p-fill);color:var(--p-text, inherit);box-shadow:inset 0 0 0 var(--p-border-w) var(--p-border)}
.ccr-wk-tok[data-state="default"]:not([data-overlay]):not([data-flag]){background:var(--h-tint);box-shadow:inset 0 0 0 0.08em var(--h-base);color:inherit}
.ccr-wk-tok[data-u][data-state="default"]:not([data-overlay]):not([data-flag]){background:none;box-shadow:inset 0 -0.12em 0 var(--h-base);border-radius:0}
.ccr-wk-lines .ccr-mt-blank{min-width:1.6em}
.ccr-wk-lines[data-size="figure"]{font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:var(--ccr-line-figure);gap:0.3em}
.ccr-wk-named{display:inline-flex;flex-direction:column;align-items:center;align-self:stretch}
.ccr-wk-named>.ccr-wk-tok{margin:auto 0}
.ccr-wk-word{display:block;height:0;overflow:visible;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:1.2;color:var(--ccr-body)}
.ccr-wk-word>span{display:block;padding:0.35em 0.25em 0}
.ccr-wk-mixed{display:inline-flex;align-items:center;gap:0.12em}
.ccr-wk-cut{position:relative;color:var(--ccr-body)}
.ccr-wk-cut::after{content:"";position:absolute;left:-0.08em;right:-0.08em;top:50%;height:0.07em;border-radius:0.07em;background:var(--h-base);transform:rotate(-32deg)}
.ccr-wk-left{font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:1;vertical-align:top;margin-left:0.3em;color:var(--h-text)}
.ccr-wk-line[data-words]{padding-bottom:calc(var(--ccr-type-label) * 1.75)}
.ccr-wk-quot{color:var(--h-text)}
.ccr-wk-bar{border-top:0.06em solid var(--ccr-ink);border-left:0.06em solid var(--ccr-ink);border-top-left-radius:0.3em}
.ccr-wk-under{box-shadow:inset 0 -0.06em 0 var(--ccr-ink)}
` + mathsCss;

const SIGN = { add: '+', subtract: '−', multiply: '×' };
const split = (s) => { const [i = '', f = ''] = String(s).trim().split('.'); return { i: i.replace(/^0+(?=\d)/, ''), f }; };

/** Column arithmetic, worked a place at a time. Columns are counted from the right (c = 0 is the last place). */
export function columnPlan(rows, op) {
  const P = rows.map(split);
  const d = Math.max(...P.map((p) => p.f.length));
  const scaled = P.map((p) => Number(p.i + p.f.padEnd(d, '0')) || 0);
  const res = Math.max(0, op === 'subtract' ? scaled[0] - scaled[1] : op === 'multiply' ? scaled[0] * Number(P[1].i || 0) : scaled.reduce((a, b) => a + b, 0));
  const rs = String(res).padStart(d + 1, '0'), R = { i: d ? rs.slice(0, -d) : rs, f: d ? rs.slice(-d) : '' };
  const wi = Math.max(R.i.length, ...P.map((p) => p.i.length)), N = wi + d;
  // each row as N cells (right to left): { ch, pad }
  const cells = (p) => { const s = p.i.padStart(wi, ' ') + p.f.padEnd(d, '_'); return [...s].reverse().map((ch) => (ch === '_' ? { ch: '0', pad: true } : { ch: ch === ' ' ? '' : ch })); };
  const C = P.map(cells), ans = cells(R).map((x) => x.ch);
  const dig = (r, c) => Number((C[r][c] || {}).ch || 0);
  const marks = []; // [c] = [{ step, v }]
  const mark = (c, step, v) => { (marks[c] = marks[c] || []).push({ step, v }); };
  if (op === 'subtract') {
    const top = C[0].map((x, c) => dig(0, c));
    for (let c = 0; c < N; c++) {
      if (top[c] >= dig(1, c)) continue;
      let k = c + 1;
      while (k < N && top[k] === 0) k++;
      if (k >= N) break;
      top[k] -= 1; mark(k, c, top[k]);
      for (let j = c + 1; j < k; j++) { top[j] = 9; mark(j, c, 9); }
      top[c] += 10; mark(c, c, top[c]);
    }
  } else {
    let carry = 0;
    for (let c = 0; c < N; c++) {
      const s = op === 'multiply' ? dig(0, c) * Number(P[1].i || 0) + carry : C.reduce((a, _, r) => a + dig(r, c), 0) + carry;
      carry = Math.floor(s / 10);
      if (carry && c + 1 < N) mark(c + 1, c, carry);
    }
  }
  return { d, wi, N, C, ans, marks, res: d ? `${R.i}.${R.f}` : R.i };
}

/** Long division steps: { at, partial, q, prod, rem }, one per dividend digit from the first that holds the divisor. */
export function divisionPlan(dividend, divisor) {
  const D = String(dividend).replace(/\D/g, '') || '0';
  const steps = [];
  let part = 0;
  for (let i = 0; i < D.length; i++) {
    part = part * 10 + Number(D[i]);
    if (!steps.length && part < divisor && i < D.length - 1) continue;
    const q = Math.floor(part / divisor);
    steps.push({ at: i, partial: part, q, prod: q * divisor, rem: part - q * divisor });
    part -= q * divisor;
  }
  return { D, steps, quotient: steps.map((s) => s.q).join('').replace(/^0+(?=\d)/, '') };
}

/** Parse a line into pieces: { t: text } (its fractions and ? drawn by inline) | { box, g, u, word }. */
function pieces(line) {
  const out = [];
  const re = /\[(?:(\d):)?([^\]|]+)(?:\|([^\]]+))?\]|\{(?:(\d):)?([^}]+)\}/g;
  let last = 0, m;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ t: line.slice(last, m.index) });
    out.push({ box: m[2] ?? m[5], g: Number(m[1] ?? m[4] ?? 0), u: m[5] !== undefined, word: m[3] });
    last = re.lastIndex;
  }
  if (last < line.length) out.push({ t: line.slice(last) });
  return out;
}

const LAST = new WeakMap();
const carried = new WeakSet(); // a value that travelled in is already there: it is not typed again

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant || 'column';
  const h = ctx.h;
  const wrap = h('div', { class: 'ccr-wk', role: 'img' });
  const value = String(v.value ?? '');
  let blankEl = null, answer = '';
  const cell = (ch, o = {}) => h('span', { class: 'ccr-wk-c', 'data-pt': o.pt ? '' : null, 'data-sign': o.sign ? '' : null, 'data-pad': o.pad ? '' : null, 'data-struck': o.struck ? '' : null, 'data-c': o.c ?? null }, ch ? ctx.text(ch) : '');
  const makeBlank = (row) => {
    row.classList.add('ccr-wk-ans');
    ctx.part(row, { name: 'blank', kind: 'surface', look: value ? 'blank-filled' : 'blank', data: { value } });
    if (!value && !row.querySelector('[data-w]')) row.append(h('span', { class: 'ccr-wk-q', 'aria-hidden': 'true' }, '?'));
    blankEl = row;
  };

  if (variant === 'column') {
    const op = v.op || 'add', rows = (v.rows || []).slice(0, op === 'add' ? 4 : 2);
    const p = columnPlan(rows, op), done = Math.min(v.done || 0, p.N);
    answer = p.res;
    const line = (fn, cls = 'ccr-wk-row', lead = '') => {
      const r = h('div', { class: cls });
      r.append(cell(lead, { sign: true }));
      for (let c = p.N - 1; c >= 0; c--) {
        r.append(fn(c));
        if (p.d && c === p.d) r.append(fn(-1));
      }
      return r;
    };
    const grid = h('div', { class: 'ccr-wk-grid' });
    const shown = (c) => (p.marks[c] || []).filter((m) => m.step < done);
    if (v.marks !== false) {
      const mk = line((c) => {
        const m = c >= 0 ? shown(c) : [];
        const el = cell(m.length ? String(m[m.length - 1].v) : '', { pt: c < 0, c });
        if (m.length) { el.classList.add('ccr-wk-carry'); ctx.part(el, { name: 'carry', index: c, kind: 'text', data: { column: c } }); }
        return el;
      }, 'ccr-wk-row ccr-wk-marks');
      grid.append(mk);
    }
    p.C.forEach((cells, r) => {
      const el = line((c) => (c < 0 ? cell('.', { pt: true }) : cell(cells[c].ch, { pad: cells[c].pad, c, struck: r === 0 && op === 'subtract' && shown(c).length && v.marks !== false })),
        'ccr-wk-row', r === p.C.length - 1 ? SIGN[op] : '');
      ctx.part(el, { name: 'row', index: r, kind: 'text' });
      grid.append(el);
    });
    grid.append(h('div', { class: 'ccr-wk-rule', 'aria-hidden': 'true' }));
    const key = value ? split(value) : null;
    const kc = key ? [...(key.i.padStart(p.wi, ' ') + key.f.padEnd(p.d, ' ').slice(0, p.d))].reverse() : null;
    const ans = line((c) => {
      if (c < 0) { const pt = cell('.', { pt: true }); pt.dataset.w = ''; return pt; }
      const ch = kc ? (kc[c] || '').trim() : c < done ? p.ans[c] : '';
      const el = cell(ch, { c });
      if (ch) el.dataset.w = '';
      return el;
    });
    makeBlank(ans);
    grid.append(ans);
    wrap.append(grid);
    wrap.setAttribute('aria-label', `${rows.join(` ${SIGN[op]} `)} in columns; the answer ${value || (done >= p.N ? p.res : 'to find')}`);
  } else if (variant === 'lines') {
    const L = v.lines || [], hues = v.hues || [];
    const shownN = v.done ? Math.min(v.done, L.length) : L.length;
    const box = h('div', { class: 'ccr-wk-lines', 'data-size': v.size === 'figure' ? 'figure' : null });
    let tk = 0, at = 0;
    const blank = () => {
      const b = h('span', { class: 'ccr-mt-blank' }, ...(value ? mathsInline(ctx, value) : ['?']));
      if (value) b.dataset.w = '';
      if (!blankEl) { ctx.part(b, { name: 'blank', kind: 'surface', look: value ? 'blank-filled' : 'blank', data: { value } }); blankEl = b; }
      return b;
    };
    // words with their blanks, and stacked fractions whose sides may hold one
    const words = (s) => s.split(/(\d+~\d*)/).flatMap((t) => {
      const m = /^(\d+)~(\d*)$/.exec(t);
      if (!m) return t.trim() ? [ctx.text(t)] : [];
      const cut = h('span', { class: 'ccr-wk-cut' }, m[1]);
      ctx.part(cut, { name: 'cut', kind: 'text', data: { line: at, value: Number(m[1]) } });
      return m[2] ? [cut, h('span', { class: 'ccr-wk-left' }, m[2])] : [cut];
    });
    const plain = (s) => s.split('?').flatMap((t, i) => [...(i ? [blank()] : []), ...words(t)]);
    // 1 1/2 is one number: the whole stands close to its fraction
    const inline = (s) => {
      const out = [], xs = stacks(s);
      xs.forEach((x, i) => {
        if (typeof x === 'string') {
          const m = typeof xs[i + 1] === 'object' && /^(.*?)(\d+) $/.exec(x);
          out.push(...plain(m && !/[\d.~]$/.test(m[1]) ? m[1] : x));
          if (m && !/[\d.~]$/.test(m[1])) out.push(m[2]);
          return;
        }
        const f = fraction(ctx, x.top, x.bottom, { kids: plain });
        out.push(typeof out[out.length - 1] === 'string' ? h('span', { class: 'ccr-wk-mixed' }, out.pop(), f) : f);
      });
      return out;
    };
    L.forEach((str, i) => {
      at = i;
      const ln = h('div', { class: 'ccr-wk-line', 'data-old': i < shownN - 1 ? '' : null, 'data-later': i >= shownN ? '' : null });
      for (const pc of pieces(str)) {
        if (pc.t !== undefined) { if (pc.t.trim()) ln.append(...inline(pc.t.trim())); continue; }
        const t = h('span', { class: 'ccr-wk-tok', 'data-u': pc.u ? '' : null, 'data-hue': pc.g && hues[pc.g - 1] ? hues[pc.g - 1] : null }, ...inline(pc.box.trim()));
        ctx.part(t, { name: 'token', index: tk++, kind: 'surface', look: 'plain', data: { group: pc.g, line: i } });
        if (pc.word) {
          const w = h('span', {}, ctx.text(pc.word.trim()));
          ctx.part(w, { name: 'word', kind: 'text', data: { line: i } });
          ln.append(h('span', { class: 'ccr-wk-named' }, t, h('span', { class: 'ccr-wk-word' }, w)));
          ln.dataset.words = '';
        } else ln.append(t);
      }
      ctx.part(ln, { name: 'line', index: i, kind: 'text' });
      box.append(ln);
    });
    wrap.append(box);
    wrap.setAttribute('aria-label', `Lines of working: ${L.slice(0, shownN).join('; ').replace(/\|([^\]]+)\]/g, ' ($1)').replace(/(\d+)~(\d+)/g, '$1 cancelled to $2').replace(/(\d+)~/g, '$1 cancelled').replace(/[[\]{}]|\d:/g, '')}`);
  } else {
    const dv = Math.max(2, v.divisor || 2), p = divisionPlan(v.dividend, dv), n = p.D.length;
    const done = Math.min(v.done || 0, p.steps.length);
    answer = p.quotient;
    const lead = String(dv).length + 1;
    const grid = h('div', { class: 'ccr-wk-grid' });
    const row = (fill, cls = 'ccr-wk-row', leadText = '') => {
      const r = h('div', { class: cls });
      const l = h('span', { class: 'ccr-wk-c', style: `width:${(0.68 * lead).toFixed(2)}em;justify-content:flex-end;padding-right:0.2em` }, leadText ? ctx.text(leadText) : '');
      const cs = h('span', { class: 'ccr-wk-cells', style: 'display:flex;position:relative' });
      for (let i = 0; i < n; i++) cs.append(fill(i));
      r.append(l, cs);
      return { r, cs };
    };
    const kq = value ? value.padStart(n, ' ') : null;
    const q = row((i) => {
      const k = p.steps.findIndex((s) => s.at === i);
      const ch = kq ? kq[i].trim() : k >= 0 && k < done ? String(p.steps[k].q) : '';
      const el = cell(ch, { c: i });
      if (ch) el.dataset.w = '';
      el.classList.add('ccr-wk-quot');
      return el;
    });
    makeBlank(q.cs);
    grid.append(q.r);
    const dd = row((i) => cell(p.D[i], { c: i }), 'ccr-wk-row', `${dv}`);
    dd.cs.classList.add('ccr-wk-bar');
    ctx.part(dd.r, { name: 'row', index: 0, kind: 'text' });
    grid.append(dd.r);
    p.steps.forEach((s, k) => {
      const on = k < done, ps = String(s.prod), rs = String(s.rem) + (k < p.steps.length - 1 ? p.D[s.at + 1] : '');
      const end = k < p.steps.length - 1 ? s.at + 1 : s.at;
      const pr = row((i) => cell(on && i <= s.at && i > s.at - ps.length ? ps[ps.length - 1 - (s.at - i)] : '', { c: i }));
      const rr = row((i) => cell(on && i <= end && i > end - rs.length ? rs[rs.length - 1 - (end - i)] : '', { c: i }));
      pr.r.dataset.step = rr.r.dataset.step = k;
      pr.r.dataset.kind = 'prod'; rr.r.dataset.kind = 'rem';
      if (on) pr.cs.classList.add('ccr-wk-under');
      ctx.part(pr.r, { name: 'row', index: 1 + 2 * k, kind: 'text' });
      ctx.part(rr.r, { name: 'row', index: 2 + 2 * k, kind: 'text' });
      grid.append(pr.r, rr.r);
    });
    wrap.append(grid);
    wrap.setAttribute('aria-label', `${p.D} divided by ${dv}; the quotient ${value || (done >= p.steps.length ? p.quotient : 'to find')}`);
  }
  ctx.el.append(wrap);
  // a value keyed in (by the pad, through set) writes into the ? digit by digit, never at a jump
  const was = LAST.get(ctx.el);
  LAST.set(ctx.el, value);
  if (was !== undefined && value && value !== was && blankEl) {
    const K = kit(ctx), w = (blankEl.hasAttribute('data-w') ? [blankEl] : [...blankEl.querySelectorAll('[data-w]')]).filter((c) => c.textContent.trim());
    if (!K.reduced && !carried.has(ctx.el)) Promise.resolve().then(() => { K.sound('sound:tick'); K.typeIn(w); });
  }

  const take = ({ value: val } = {}) => {
    const str = String(val ?? '');
    ctx.set({ value: str });
    const num = Number(str);
    return { value: { value: str !== '' && Number.isFinite(num) ? num : str, label: str }, target: { part: 'blank', index: 0 } };
  };
  return {
    verbs: { key: take },
    field: () => ({ part: 'blank', index: 0 }),
    // a value carried into the ? stays (move carry)
    put: (val) => { carried.add(ctx.el); ctx.set({ value: String(val) }); carried.delete(ctx.el); },
    reveal: (ans) => { take({ value: ans && typeof ans === 'object' ? ans.value ?? ans.label : ans ?? answer }); return [{ part: 'blank', index: 0 }]; },
    candidates: (verb, ans) => {
      const a = String(ans && typeof ans === 'object' ? ans.value ?? ans.label : ans ?? answer);
      const n = Number(a);
      const wrong = Number.isFinite(n) ? [String(+(n + 1).toFixed(4)), String(+(n * 10).toFixed(4))] : [`${a}0`];
      return [{ value: a }, ...wrong.filter((w) => w !== a).map((w) => ({ value: w }))];
    },
    hint: () => (blankEl ? { path: [{ at: blankEl }] } : null),
    moves: { carry: () => work(ctx, 'column'), next: () => work(ctx, 'lines'), divide: () => work(ctx, 'division') },
  };
}

// ---- own moves: one place (or one line) more is worked; what is new writes in, a carry travels ----
async function work(ctx, want) {
  if ((ctx.variant || 'column') !== want) return;
  const v = ctx.values, K = kit(ctx);
  const q = (sel) => [...ctx.el.querySelectorAll(sel)];
  const box = (el) => el.getBoundingClientRect();
  if (want === 'lines') {
    const L = (v.lines || []).length, shown = v.done ? Math.min(v.done, L) : L;
    if (shown >= L) return;
    ctx.set({ done: shown + 1 });
    if (K.reduced) return;
    const lines = q('.ccr-wk-line'), now = lines[shown], prev = lines[shown - 1];
    const ink = prev ? getComputedStyle(prev).color : null;
    K.sound('sound:pop');
    await Promise.all([
      prev ? K.done(K.anim(prev, [{ color: getComputedStyle(now).color }, { color: ink }], { duration: K.D('enter'), easing: K.E('move') })) : null,
      K.typeIn([...now.children]),
    ]);
    return;
  }
  const N = want === 'column' ? columnPlan(v.rows || [], v.op || 'add').N : divisionPlan(v.dividend, Math.max(2, v.divisor || 2)).steps.length;
  const at = Math.min(v.done || 0, N);
  if (at >= N) return;
  const before = new Set(q('.ccr-wk-c').filter((c) => c.textContent).map((c) => c.parentElement.className + '|' + c.dataset.c + '|' + (c.parentElement.dataset.step ?? c.parentElement.parentElement.dataset.step ?? '')));
  ctx.set({ done: at + 1 });
  if (K.reduced) return;
  const fresh = q('.ccr-wk-c').filter((c) => c.textContent && !before.has(c.parentElement.className + '|' + c.dataset.c + '|' + (c.parentElement.dataset.step ?? c.parentElement.parentElement.dataset.step ?? '')));
  const marks = fresh.filter((c) => c.classList.contains('ccr-wk-carry'));
  const rest = fresh.filter((c) => !marks.includes(c));
  for (const c of fresh) c.style.opacity = '0';
  // the answer digit (or the quotient digit and its working) writes in first
  K.sound('sound:tick');
  for (const c of rest) c.style.opacity = '';
  await K.typeIn(rest);
  // then each carry or borrow travels from the place just worked to its own column
  const src = want === 'column' ? q('.ccr-wk-ans .ccr-wk-c').find((c) => c.dataset.c === String(at)) : null;
  await Promise.all(marks.map((m) => {
    m.style.opacity = '';
    if (!src) return K.typeIn([m]);
    const a = box(src), b = box(m), sc = (ctx.el.offsetWidth ? box(ctx.el).width / ctx.el.offsetWidth : 1) || 1;
    K.sound('sound:whoosh');
    return K.arrive(m, (a.left - b.left) / sc, (a.top - b.top) / sc, { lift: K.X('arcLift') });
  }));
}

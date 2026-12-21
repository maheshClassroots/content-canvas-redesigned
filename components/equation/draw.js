// equation - two expressions facing each other, worked as the book writes them (HTML; figure role).
//   compare:    left [sign] right. The sign is written, or a ? gap the learner decides with the sign keys < = >.
//               under: each side's value written under it (the working); arcs: change arcs from each number on
//               the left to the number in its place on the right (judge without working it out). A ? in a side
//               is the blank that balances (keyed).
//   balance:    lines of an equation aligned on the sign; between two lines the same operation is shown as an arc
//               on each side (ops). Later lines keep their room (no jump). The first ? is the blank.
//   substitute: an expression, the letter's value in a tag, the letter replaced (3a is 3 x 4), the value worked.
// A lone lowercase letter is a letter-number: serif italic, as the book prints it.
// Parts: side[2] (text), sign (text), key[3] (control box), under[2] (text), arc[k] (text), line[i] (text),
//        letter[k] (text), tag (surface), blank (surface, blank / blank-filled).
// Verbs: pick (a sign key: 0 <, 1 =, 2 >), key (a pad linked by blank fills the ?).
// Moves: work, decide { sign }, balance { op }, substitute { letter, number } (packs/motion/kit.js).

import { css as mathsCss, mathsInline } from '../maths-text/draw.js';
import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-eq{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;margin:0;color:var(--ccr-ink);font-variant-numeric:tabular-nums;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:1.2}
.ccr-eq-var{font-family:var(--ccr-font-variable);font-style:italic;font-weight:var(--ccr-w-control);padding:0 0.04em}
.ccr-eq-row{display:flex;align-items:flex-start;gap:0.4em;position:relative}
.ccr-eq-row[data-arcs]{padding-top:1.3em}
.ccr-eq-row[data-arcs="2"]{padding-bottom:1.3em}
.ccr-eq-side{display:flex;flex-direction:column;align-items:center;gap:0.2em}
.ccr-eq-ex{display:flex;align-items:center;gap:0.18em;white-space:nowrap}
.ccr-eq-under{font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);color:var(--h-text);min-height:1.25em}
.ccr-eq-under[data-later]{visibility:hidden}
.ccr-eq-gap{display:inline-flex;align-items:center;justify-content:center;min-width:1.1em;min-height:1.2em}
.ccr-eq-gap[data-open]{box-shadow:inset 0 0 0 0.05em var(--ccr-muted);border-radius:0.2em;color:var(--ccr-muted)}
.ccr-eq-keys{display:flex;gap:0.5em;margin-top:0.5em;font-size:var(--ccr-type-action);font-weight:var(--ccr-weight-action)}
.ccr-eq-key{display:inline-flex;align-items:center;justify-content:center;min-width:max(2.4em,var(--ccr-hit));min-height:max(2em,var(--ccr-hit));margin-bottom:var(--p-edge-h);--p-radius:0.4em;border-radius:var(--p-radius);background:var(--p-fill);color:var(--p-text,inherit);box-shadow:inset 0 0 0 var(--p-border-w) var(--p-border),0 var(--p-edge-h) 0 var(--p-edge);border:0;font:inherit;cursor:pointer}
.ccr-eq-arcs{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.ccr-eq-arcs path{fill:none;stroke:var(--h-base);stroke-width:0.06em;stroke-linecap:round}
.ccr-eq-arcs text{fill:var(--h-text);font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);text-anchor:middle}
.ccr-eq-grid{display:grid;grid-template-columns:auto auto auto auto auto;column-gap:0.25em;row-gap:0.3em;align-items:center}
.ccr-eq-l,.ccr-eq-r{display:flex;align-items:center;gap:0.18em;white-space:nowrap}.ccr-eq-l{justify-self:end}.ccr-eq-r{justify-self:start}.ccr-eq-s{justify-self:center}
.ccr-eq-grid [data-old]{color:var(--ccr-muted)}
.ccr-eq-grid [data-later]{visibility:hidden}
.ccr-eq-op{position:relative;align-self:stretch;min-width:2.2em;font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);color:var(--h-text)}
.ccr-eq-bow{position:absolute;top:50%;height:calc(100% + 0.3em * 44 / 24);width:0.6em;border:0.12em solid var(--h-base)}
.ccr-eq-op[data-at="l"] .ccr-eq-bow{right:0;border-right:0;border-radius:100% 0 0 100% / 50% 0 0 50%}
.ccr-eq-op[data-at="r"] .ccr-eq-bow{left:0;border-left:0;border-radius:0 100% 100% 0 / 0 50% 50% 0}
.ccr-eq-opt{position:absolute;top:100%;white-space:nowrap;transform:translateY(-0.2em)}
.ccr-eq-op[data-at="l"] .ccr-eq-opt{right:0.9em}.ccr-eq-op[data-at="r"] .ccr-eq-opt{left:0.9em}
.ccr-eq-tag{display:inline-flex;align-items:center;gap:0.2em;padding:0.05em 0.4em;margin-bottom:0.3em;--p-radius:0.3em;border-radius:var(--p-radius);background:var(--p-fill);box-shadow:inset 0 0 0 var(--p-border-w) var(--p-border);font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral)}
.ccr-eq-tag[data-state="default"]:not([data-overlay]):not([data-flag]){background:var(--h-tint);box-shadow:inset 0 0 0 0.08em var(--h-base)}
.ccr-eq-put{color:var(--h-text)}
.ccr-eq .ccr-mt-blank{min-width:1.4em}
` + mathsCss;

const SIGNS = ['<', '=', '>'];
const TOK = /(\?|\d+(?:\.\d+)?(?:\/\d+)?|(?<![A-Za-z])[a-z](?![A-Za-z]))/;

/** Value of an expression with letters replaced (digits, + − × ÷ * / and brackets); NaN if it cannot be worked. */
export function evaluate(str) {
  const s = String(str).replace(/[−–]/g, '-').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  let i = 0;
  const num = () => {
    if (s[i] === '(') { i++; const v = sum(); i++; return v; }
    if (s[i] === '-') { i++; return -num(); }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return Number(m[0]);
  };
  const prod = () => { let v = num(); while (s[i] === '*' || s[i] === '/' || s[i] === '(') { const o = s[i] === '(' ? '*' : s[i++]; const w = num(); v = o === '*' ? v * w : v / w; } return v; };
  const sum = () => { let v = prod(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const w = prod(); v = o === '+' ? v + w : v - w; } return v; };
  try { const v = sum(); return i === s.length ? +v.toFixed(6) : NaN; } catch { return NaN; }
}

/** The letter replaced by its value, as the book writes it: 3a is 3 × 4, a lone a is 4 (a negative value in brackets). */
export function substituted(expr, letter, number) {
  const n = String(number).startsWith('-') || String(number).startsWith('−') ? `(${number})` : String(number);
  const re = new RegExp(`(\\d|\\))?(?<![A-Za-z])${letter}(?![A-Za-z])`, 'g');
  return String(expr).replace(re, (m, pre) => (pre ? `${pre} × ${n}` : n));
}

const fmt = (n) => (Number.isFinite(n) ? String(+n.toFixed(4)).replace('-', '−') : '');

const LAST = new WeakMap();

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant || 'compare', h = ctx.h;
  const value = String(v.value ?? '');
  const wrap = h('div', { class: 'ccr-eq', role: 'img' });
  let blankEl = null, answer = '', nk = 0, nl = 0;
  const keyEls = [];

  // an expression as nodes: numbers (indexed, for arcs), letters slanted, the first ? the blank
  const expr = (str, side = -1) => {
    const out = [];
    let n = 0, glue = null;
    for (const bit of String(str).split(TOK)) {
      if (!bit) continue;
      const was = glue;
      glue = null;
      if (was && /^[a-z]$/.test(bit)) glue = was;
      if (bit === '?') {
        const b = h('span', { class: 'ccr-mt-blank' }, value ? ctx.text(value) : '?');
        if (!blankEl) { ctx.part(b, { name: 'blank', kind: 'surface', look: value ? 'blank-filled' : 'blank', data: { value } }); blankEl = b; if (value) b.dataset.w = ''; }
        out.push(b);
      } else if (/^[a-z]$/.test(bit)) {
        const l = h('span', { class: 'ccr-eq-var', 'data-letter': bit }, bit);
        ctx.part(l, { name: 'letter', index: nl++, kind: 'text', data: { letter: bit } });
        if (glue) glue.append(l); else out.push(l);
      } else if (/^\d/.test(bit)) { glue = h('span', { class: 'ccr-eq-n', 'data-n': side >= 0 ? `${side}:${n++}` : null }, ...mathsInline(ctx, bit)); out.push(glue); }
      else if (bit.trim()) out.push(...bit.trim().split(/\s+/).map((t) => h('span', {}, ctx.text(t))));
    }
    return out;
  };

  if (variant === 'compare') {
    const L = v.left || '', R = v.right || '', sign = v.sign || '?', under = v.under || [], arcs = v.arcs || [];
    const on = (v.done || 0) >= 1;
    const row = h('div', { class: 'ccr-eq-row', 'data-arcs': arcs.length ? String(Math.min(arcs.length, 2)) : null });
    const side = (str, i) => {
      const s = h('div', { class: 'ccr-eq-side' });
      const ex = h('div', { class: 'ccr-eq-ex' }, ...expr(str, i));
      ctx.part(ex, { name: 'side', index: i, kind: 'text' });
      s.append(ex);
      if (under.length) {
        const u = h('div', { class: 'ccr-eq-under', 'data-later': on ? null : '' }, ...(under[i] ? mathsInline(ctx, under[i]) : []));
        ctx.part(u, { name: 'under', index: i, kind: 'text' });
        s.append(u);
      }
      return s;
    };
    const gap = h('span', { class: 'ccr-eq-gap', 'data-open': sign === '?' ? '' : null }, sign === '?' ? '' : ctx.text(sign));
    ctx.part(gap, { name: 'sign', kind: 'text', data: { sign } });
    row.append(side(L, 0), h('div', { class: 'ccr-eq-side' }, h('div', { class: 'ccr-eq-ex' }, gap)), side(R, 1));
    wrap.append(row);
    if (v.keys) {
      const keys = h('div', { class: 'ccr-eq-keys' });
      SIGNS.forEach((s, i) => {
        const k = h('button', { class: 'ccr-eq-key', type: 'button', 'aria-label': ['less than', 'equals', 'greater than'][i], onclick: () => ctx.act('pick', { index: i }) }, ctx.text(s));
        ctx.part(k, { name: 'key', index: i, kind: 'control', look: 'box', hit: true, data: { sign: s } });
        keys.append(k); keyEls.push(k);
      });
      wrap.append(keys);
    }
    const lv = evaluate(L), rv = evaluate(R);
    answer = sign === '?' ? (lv < rv ? 0 : lv > rv ? 2 : 1) : '';
    if (/\?/.test(L + R)) {
      const solve = (x) => evaluate(L.replace('?', `(${x})`)) - evaluate(R.replace('?', `(${x})`));
      const a = solve(0), b = solve(1);
      if (Number.isFinite(a) && b !== a) answer = fmt(-a / (b - a));
    }
    ctx.el.append(wrap);
    if (arcs.length && on) drawArcs(ctx, row, arcs);
    wrap.setAttribute('aria-label', `${L} ${sign === '?' ? 'and' : sign} ${R}`);
  } else {
    const sub = variant === 'substitute';
    let L = v.lines || [], ops = v.ops || [];
    if (sub) {
      const e = v.left || '', s = substituted(e, v.letter || 'a', v.number ?? '');
      L = [e, `= ${s}`, v.done >= 3 && !value ? `= ${fmt(evaluate(s))}` : "= ?"];
      answer = fmt(evaluate(s));
      const tag = h('div', { class: 'ccr-eq-tag' }, h('span', { class: 'ccr-eq-var' }, v.letter || 'a'), ctx.text('='), h('span', { class: 'ccr-eq-put' }, ctx.text(String(v.number ?? ''))));
      ctx.part(tag, { name: 'tag', kind: 'surface', look: 'plain' });
      wrap.append(tag);
      ops = [];
    }
    const shown = sub ? (v.done === 1 ? 1 : 3) : v.done ? Math.min(v.done, L.length) : L.length;
    const cur = sub && shown === 3 ? 1 : shown - 1;
    const grid = h('div', { class: 'ccr-eq-grid' });
    L.forEach((str, i) => {
      const m = /^(.*?)\s*([=<>])\s*(.*)$/.exec(str) || [str, '', '', str];
      const st = i < cur ? { 'data-old': '' } : i >= shown ? { 'data-later': '' } : {};
      const op = (at) => {
        const c = h('span', { class: 'ccr-eq-op', 'data-at': at, ...(i + 1 < shown ? {} : { 'data-later': '' }) });
        if (ops[i] && i + 1 < L.length) {
          c.append(h('span', { class: 'ccr-eq-bow', 'aria-hidden': 'true' }), h('span', { class: 'ccr-eq-opt' }, ...expr(ops[i])));
          ctx.part(c, { name: 'arc', index: 2 * i + (at === 'r' ? 1 : 0), kind: 'text', data: { op: ops[i] } });
        }
        return c;
      };
      const cells = [op('l'), h('span', { class: 'ccr-eq-l', ...st }, ...expr(m[1])), h('span', { class: 'ccr-eq-s', ...st }, ctx.text(m[2])), h('span', { class: 'ccr-eq-r', ...st }, ...expr(m[3])), op('r')];
      cells.forEach((c, k) => { c.dataset.line = i; if (k === 1) ctx.part(c, { name: 'line', index: i, kind: 'text' }); grid.append(c); });
    });
    wrap.append(grid);
    ctx.el.append(wrap);
    wrap.setAttribute('aria-label', L.slice(0, shown).join('; '));
  }

  const was = LAST.get(ctx.el);
  LAST.set(ctx.el, value);
  if (was !== undefined && value && value !== was && blankEl) {
    const K = kit(ctx);
    if (!K.reduced) Promise.resolve().then(() => { K.sound('sound:tick'); K.typeIn([blankEl]); });
  }

  const take = ({ value: val } = {}) => {
    const str = String(val ?? '');
    ctx.set({ value: str });
    const num = Number(str.replace('−', '-'));
    return { value: { value: str !== '' && Number.isFinite(num) ? num : str, label: str }, target: { part: 'blank', index: 0 } };
  };
  const ansOf = (a) => (a && typeof a === 'object' ? a.index ?? a.value ?? a.label : a ?? answer);
  return {
    verbs: {
      key: take,
      pick: ({ index = 0 } = {}) => ({ value: { index, label: SIGNS[index] }, target: { part: 'key', index } }),
    },
    judged: ({ right, target }) => { if (right && target && target.part === 'key') ctx.set({ sign: SIGNS[target.index] }); },
    field: () => ({ part: 'blank', index: 0 }),
    reveal: (ans) => {
      if (keyEls.length && !blankEl) { const i = Number(ansOf(ans)); ctx.set({ sign: SIGNS[i] }); return [{ part: 'key', index: i }]; }
      take({ value: ansOf(ans) }); return [{ part: 'blank', index: 0 }];
    },
    candidates: (verb, ans) => {
      const a = ansOf(ans);
      if (verb === 'pick') return [0, 1, 2].sort((x, y) => (x === Number(a) ? -1 : y === Number(a) ? 1 : 0)).map((index) => ({ index }));
      const n = Number(String(a).replace('−', '-'));
      const wrong = Number.isFinite(n) ? [fmt(n + 1), fmt(n * 2 === n ? n - 1 : n * 2)] : [`${a}0`];
      return [{ value: String(a) }, ...wrong.filter((w) => w !== String(a)).map((w) => ({ value: w }))];
    },
    hint: (args = {}) => (keyEls.length ? { path: [{ at: keyEls[args.index ?? 0] }] } : blankEl ? { path: [{ at: blankEl }] } : null),
    moves: {
      work: () => work(ctx),
      decide: (a) => decide(ctx, a),
      balance: (a) => next(ctx, a),
      substitute: (a) => next(ctx, a, true),
    },
  };
}

// change arcs: from the k-th number on the left over to the k-th number on the right, the change written on top
function drawArcs(ctx, row, arcs) {
  const R = row.getBoundingClientRect(), sc = row.offsetWidth ? R.width / row.offsetWidth : 1;
  if (!R.width) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ccr-eq-arcs');
  svg.setAttribute('aria-hidden', 'true');
  const fs = parseFloat(getComputedStyle(row).fontSize) || 44;
  arcs.forEach((lab, k) => {
    const a = row.querySelector(`[data-n="0:${k}"]`), b = row.querySelector(`[data-n="1:${k}"]`);
    if (!a || !b || !lab) return;
    const A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
    const x1 = (A.left + A.width / 2 - R.left) / sc, x2 = (B.left + B.width / 2 - R.left) / sc;
    const down = k % 2 === 1, d = down ? 1 : -1;
    const y = down ? (A.bottom - R.top) / sc - fs * 0.05 : (A.top - R.top) / sc + fs * 0.1;
    const peak = y + d * fs * (0.9 + 0.25 * Math.floor(k / 2));
    const g = document.createElementNS(NS, 'g');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x1},${y} C${x1},${peak} ${x2},${peak} ${x2},${y} M${x2 - fs * 0.12},${y + d * fs * 0.16} L${x2},${y} L${x2 + fs * 0.12},${y + d * fs * 0.16}`);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', (x1 + x2) / 2); t.setAttribute('y', down ? y + fs * 0.75 + fs * 0.45 : y - fs * 0.75 - fs * 0.1);
    t.textContent = ctx.text(lab);
    g.append(p, t);
    ctx.part(g, { name: 'arc', index: k, kind: 'text', data: { change: lab } });
    svg.append(g);
  });
  row.append(svg);
}

const fresh = (ctx, sel) => [...ctx.el.querySelectorAll(sel)];

// work (compare): the change arcs draw from left to right, then each side's value writes in under it
async function work(ctx) {
  if ((ctx.variant || 'compare') !== 'compare' || (ctx.values.done || 0) >= 1) return;
  ctx.set({ done: 1 });
  const K = kit(ctx);
  if (K.reduced) return;
  const paths = fresh(ctx, '.ccr-eq-arcs path'), labels = fresh(ctx, '.ccr-eq-arcs text');
  if (paths.length) {
    K.sound('sound:whoosh');
    await Promise.all(paths.map((p, i) => {
      const n = p.getTotalLength ? p.getTotalLength() : 200;
      return K.done(K.anim(p, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: K.D('draw'), delay: i * K.D('typeGap'), easing: K.E('move') }));
    }));
    await K.typeIn(labels);
  }
  const u = fresh(ctx, '.ccr-eq-under').filter((e) => e.textContent);
  if (u.length) { K.sound('sound:tick'); await K.typeIn(u); }
}

// decide { sign } (compare): the sign writes into the gap between the two sides
async function decide(ctx, { sign } = {}) {
  if (!SIGNS.includes(sign)) return;
  ctx.set({ sign });
  const K = kit(ctx);
  if (K.reduced) return;
  const g = fresh(ctx, '.ccr-eq-gap')[0];
  K.sound('sound:pop');
  await K.typeIn([g]);
  await K.bounce(g, true);
}

// balance { op } / substitute { letter, number }: the next line writes in. Balance: the same operation shows as an arc
// on each side first. Substitute: the letter's value travels from its tag onto the letter's place in the new line.
async function next(ctx, a = {}, sub = false) {
  const v = ctx.values, variant = ctx.variant;
  if (sub ? variant !== 'substitute' : variant !== 'balance') return;
  const n = sub ? 3 : (v.lines || []).length, shown = sub ? v.done || 3 : v.done ? Math.min(v.done, n) : n;
  if (shown >= n) return;
  const up = { done: shown + 1 };
  const at = sub && shown === 2 ? 2 : shown;
  if (!sub && a.op) { const ops = [...(v.ops || [])]; ops[shown - 1] = a.op; up.ops = ops; }
  if (sub && a.letter) up.letter = a.letter;
  if (sub && a.number !== undefined) up.number = String(a.number);
  ctx.set(up);
  const K = kit(ctx);
  if (K.reduced) return;
  const row = (i) => fresh(ctx, `.ccr-eq-grid [data-line="${i}"]`);
  const arcs = row(shown - 1).filter((c) => c.classList.contains('ccr-eq-op') && c.childNodes.length);
  const line = row(at).filter((c) => !c.classList.contains('ccr-eq-op'));
  if (sub && shown === 1) line.push(...row(2).filter((c) => !c.classList.contains('ccr-eq-op')));
  const prev = row(at - 1).filter((c) => !c.classList.contains('ccr-eq-op'));
  for (const c of line) c.style.opacity = '0';
  if (arcs.length) { K.sound('sound:whoosh'); await K.typeIn(arcs); }
  K.sound('sound:pop');
  const ink = prev[0] ? getComputedStyle(prev[0]).color : null;
  const fade = prev.map((c) => K.done(K.anim(c, [{ color: getComputedStyle(line[0]).color }, { color: ink }], { duration: K.D('enter'), easing: K.E('move') })));
  for (const c of line) c.style.opacity = '';
  const put = sub && shown === 1 ? fresh(ctx, '.ccr-eq-put')[0] : null;
  await Promise.all([...fade, K.typeIn(line)]);
  if (put) {
    const at = [...line[2].querySelectorAll('.ccr-eq-n')].find((e) => e.textContent === put.textContent) || line[2], A = put.getBoundingClientRect(), B = at.getBoundingClientRect();
    const sc = (ctx.el.offsetWidth ? ctx.el.getBoundingClientRect().width / ctx.el.offsetWidth : 1) || 1;
    K.sound('sound:whoosh');
    await K.arrive(at, (A.left - B.left) / sc, (A.top - B.top) / sc, { appear: false });
  }
}

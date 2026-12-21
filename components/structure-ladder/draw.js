// structure-ladder - a decision ladder: yes-or-no questions asked one at a time, down the left.
// Each question's yes goes right to its answer; its no goes down to the next question; the last no goes
// to the answer for everything else. One rung at a time keeps a deep decision tree on one board.
// HTML (questions are sentences: body size, wrapped), laid out as a grid; the connectors are drawn by CSS.
//
// Parts (paint from the matrix through --p-*; never a state here):
//   question[k] a question (surface); result[k] question k's yes answer, result[n] the last no's (surface);
//   yes[k], no[k] the connector labels (text)
// Verbs: pick { index } on question or result (the part the step names).
// Move (own): next - the next waiting question comes in with its yes answer (and, after the last, the
//   answer for everything else).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-sl{display:grid;grid-template-columns:minmax(0,1.6fr) auto minmax(0,1fr);align-items:center;column-gap:var(--ccr-space-tight);width:100%;font-family:var(--ccr-font)}
.ccr-sl-q,.ccr-sl-r{box-sizing:border-box;border-radius:var(--p-radius);--p-radius:var(--ccr-radius-row);padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);
  background:var(--p-fill);color:var(--p-text);box-shadow:inset 0 0 0 var(--p-border-w) var(--p-border);
  font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);min-height:var(--ccr-hit)}
.ccr-sl-q{display:flex;align-items:center}
.ccr-sl-r{display:flex;align-items:center;justify-content:center;text-align:center}
.ccr-board .ccr-sl .ccr-sl-q[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface);--p-border:var(--h-base);--p-border-w:var(--ccr-stroke-border);--p-text:var(--ccr-ink)}
.ccr-board .ccr-sl .ccr-sl-r:not([data-pick])[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-fill);--p-border:var(--h-base);--p-border-w:var(--ccr-stroke-border);--p-text:var(--ccr-ink)}
.ccr-sl-y{display:flex;flex-direction:column;align-items:center;min-width:4.5em}
.ccr-sl-y::after{content:"";display:block;align-self:stretch;height:0;border-top:var(--ccr-stroke-emphasis) solid var(--h-base);margin-top:0.15em}
.ccr-sl-n{grid-column:1;display:flex;align-items:center;gap:var(--ccr-space-tight);min-height:2.2em;padding-left:1.5em}
.ccr-sl-n::before{content:"";align-self:stretch;width:0;border-left:var(--ccr-stroke-emphasis) solid var(--h-base)}
.ccr-sl-l{font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);line-height:var(--ccr-line-label);color:var(--h-text)}
.ccr-sl-gap{grid-column:2 / span 2}
.ccr-sl [data-pick]{margin-bottom:var(--p-edge-h);cursor:pointer}
.ccr-sl [data-wait]{visibility:hidden}
`;

const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);

export function draw(ctx) {
  const v = ctx.values;
  const qs = (Array.isArray(v.questions) ? v.questions : []).slice(0, 4).map((q) => (q && typeof q === 'object' ? q : { ask: q }))
    .map((q) => ({ ask: String(q.ask ?? ''), yes: String(q.yes ?? '') }));
  const n = qs.length;
  const shown = Number.isInteger(v.shown) ? int(v.shown, 1, n, n) : n;
  const asked = ctx.askedParts.filter((a) => a.verb === 'pick').map((a) => a.part);
  const wrap = ctx.h('div', { class: 'ccr-sl', role: 'group', 'aria-label': 'a decision ladder' });
  if (v.hue) wrap.dataset.hue = v.hue;
  const yesW = ctx.text(v.yesWord || 'yes'), noW = ctx.text(v.noWord || 'no');
  const box = (cls, name, index, text, wait) => {
    const el = ctx.h('div', { class: cls }, ctx.text(text));
    if (wait) el.dataset.wait = '';
    const pick = asked.includes(name);
    ctx.part(el, { name, index, kind: 'surface', look: pick ? 'tappable' : 'plain', hit: pick });
    if (pick) {
      el.setAttribute('role', 'button'); el.tabIndex = 0; el.dataset.pick = '';
      const go = () => { if (el.dataset.state !== 'disabled' && !el.hasAttribute('data-ccr-judged')) ctx.act('pick', { index }); };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }
    return el;
  };
  const label = (cls, name, index, word, wait) => {
    const t = ctx.h('span', { class: 'ccr-sl-l' }, word);
    ctx.part(t, { name, index, kind: 'text' });
    const c = ctx.h('div', { class: cls }, t);
    if (wait) c.dataset.wait = '';
    return c;
  };
  qs.forEach((q, k) => {
    const wait = k >= shown;
    wrap.append(box('ccr-sl-q', 'question', k, q.ask, wait), label('ccr-sl-y', 'yes', k, yesW, wait), box('ccr-sl-r', 'result', k, q.yes, wait));
    const nl = label('ccr-sl-n', 'no', k, noW, shown < n && k >= shown - 1);
    wrap.append(nl, ctx.h('div', { class: 'ccr-sl-gap' }));
  });
  const last = box('ccr-sl-r', 'result', n, v.otherwise ?? '', shown < n);
  last.style.gridColumn = '1';
  wrap.append(last);
  ctx.el.append(wrap);

  return {
    verbs: {
      pick({ index } = {}, { expect } = {}) {
        const part = String((expect && expect.on && expect.on.part) || asked[0] || 'result').replace(/^part:/, '');
        return { value: { index }, target: { part, index } };
      },
    },
    candidates(verb, ans) {
      const right = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: right }, ...Array.from({ length: n + 1 }, (_, i) => i).filter((i) => i !== right && i < shown).slice(0, 2).map((index) => ({ index }))];
    },
    reveal(ans) {
      const i = ans && typeof ans === 'object' ? ans.index : ans;
      return Number.isInteger(i) ? [{ part: asked[0] || 'result', index: i }] : [];
    },
    moves: {
      // next: the next waiting question comes in with its yes answer (and after the last, the final answer).
      async next() {
        const K = kit(ctx);
        if (shown >= n) return;
        ctx.set({ shown: shown + 1 });
        if (K.reduced) return;
        const q = (name, i) => ctx.el.querySelector(`[data-part="${name}"][data-index="${i}"]`);
        const els = [q('no', shown - 1), q('question', shown), q('yes', shown), q('result', shown)];
        if (shown + 1 === n) els.push(q('no', n - 1), q('result', n));
        await K.typeIn(els.filter(Boolean).map((el) => el.closest('.ccr-sl-n, .ccr-sl-y') || el));
      },
    },
  };
}

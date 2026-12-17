// sequence - the sequence strip. Terms sit in one row of equal boxes (63.2 tall, one width: the widest
// term or the hit size); the step is drawn on an arc over each gap ("+ 2" at the apex).
// Parts (index = the term's place, from 0):
//   term[i]       a written box (surface, look group: the hue's lightest tint). Terms at or past `shown`
//                 are drawn hidden; a step brings one in with enter. Gold comes only from a move (highlight).
//   blank[i]      a dashed box waiting for term i (surface, look blank / blank-filled once it holds a value)
//   arc[i]        the jump into box i (i from 1), its label the step (figure; rest look the hue's base)
//   sum[i]        "7 + 2 = 9" under box i, in the result hue (blue), hidden until entered (sums: true)
//   step[i], rise[i]  steps: the step into box i as a chip under the gap; rise[i] the arc from step i - 1
//   rule, rule-slot[k]  the rule line "The step starts at [a] and goes up by [b] each time"
//   choice[k]     fill: the numbers to pick from (controls)
// Verbs: fill { value, index? } writes into the first open blank (or blank index) and is judged there.
//        pick { index } (pickable) taps a term.
// A pad fills it too: pad.blank = this id; the pad calls set({ value }) as it is keyed (update shows it in
// the open blank) and field() names the blank that carries the verdict.
// Muted terms keep 4.5:1 text (V8): the matrix's muted look (surface 2, muted ink) is used as it is.

export const css = `
.ccr-seq{position:relative;width:100%;height:100%;font-family:var(--ccr-font)}
.ccr-seq-arcs{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.ccr-seq-box{position:absolute;display:flex;align-items:center;justify-content:center;margin:0;
  --p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);font-size:var(--ccr-type-title);font-weight:var(--ccr-weight-title);
  line-height:1;font-variant-numeric:tabular-nums;letter-spacing:0}
.ccr-seq-box[data-part="blank"]{font-weight:var(--ccr-weight-title)}
.ccr-seq-box[data-pick]{cursor:pointer}
.ccr-seq-pill{position:absolute;transform:translateX(-50%);white-space:nowrap;--p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);
  padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x);font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);
  font-variant-numeric:tabular-nums}
.ccr-seq-rule{position:absolute;transform:translateX(-50%);display:flex;align-items:center;gap:var(--ccr-space-tight);white-space:nowrap;
  --p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);padding:var(--ccr-pad-chip-y) var(--ccr-pad-option-x);
  font-size:var(--ccr-type-c-option);font-weight:var(--ccr-weight-c-option);line-height:var(--ccr-line-c-option)}
.ccr-seq-slot{display:inline-flex;align-items:center;justify-content:center;min-width:2.4em;min-height:2.2em;
  --p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);font-size:var(--ccr-type-body);font-weight:800;font-variant-numeric:tabular-nums}
.ccr-seq-choices{position:absolute;left:0;width:100%;display:flex;justify-content:center;gap:var(--ccr-space-block)}
.ccr-seq-choice{appearance:none;-webkit-appearance:none;border:0;margin:0 0 var(--p-edge-h);font:inherit;
  min-width:max(var(--ccr-hit), 4em);min-height:var(--ccr-hit);--p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);
  display:inline-flex;align-items:center;justify-content:center;font-size:var(--ccr-type-body);font-weight:800;font-variant-numeric:tabular-nums}
.ccr-seq-arc path{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round;stroke-linejoin:round}
.ccr-seq-arc text{fill:var(--p-edge);stroke:none;font-size:var(--ccr-type-label);font-weight:800;font-family:var(--ccr-font)}
.ccr-seq-arc[data-state="default"]:not([data-overlay]):not([data-flag]) path{stroke:var(--h-base);stroke-width:2.5}
.ccr-seq-arc[data-state="default"]:not([data-overlay]):not([data-flag]) text{fill:var(--h-text)}
.ccr-seq-arc .ccr-seq-head{fill:var(--h-base);stroke:none}
.ccr-seq-arc:not([data-state="default"]) .ccr-seq-head,.ccr-seq-arc[data-overlay] .ccr-seq-head{fill:var(--p-edge)}
`;

const BOX_H = 63.2;
const DIGIT = 22; // one tabular figure at the title size (36), board units
const ARC_H = 74; // room over the boxes for the arcs and their labels
const GAP = 20;

const fmt = (n) => +Number(n).toFixed(2);
const stepText = (op, a, b) => {
  if (op === 'x') return `× ${a ? fmt(b / a) : '?'}`;
  const d = b - a;
  return d < 0 ? `− ${-d}` : `+ ${d}`;
};

export function draw(ctx) {
  const v = ctx.values;
  const terms = v.terms || [];
  const N = terms.length;
  const shown = Math.min(v.shown ?? 4, N);
  const blanks = Math.min(v.blanks ?? 0, N - shown);
  const arcsAtRest = v.arcs === undefined || v.arcs < 0 ? Math.max(0, shown - 1) : v.arcs;
  const op = v.op || '+';
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const h = ctx.h, s = ctx.s;

  // ---- geometry ----
  const digits = Math.max(...terms.map((t) => String(t).length), 1);
  const bw = Math.ceil(Math.max(hit, digits * DIGIT + 2 * 14 + 4) + 1);
  const bh = v.pickable ? Math.max(BOX_H, hit) : BOX_H;
  const pitch = Math.min((W - 32) / Math.max(N, 1), bw + 1.5 * hit);
  const cx = (i) => W / 2 + (i - (N - 1) / 2) * pitch;
  const K = Math.max(hit, 52); // a choice or key
  const sumsH = v.sums ? 12 + 36 : 0;
  const stepsH = v.steps ? 14 + 36 + 70 : 0;
  const ruleH = v.rule ? GAP + 60 : 0;
  const choicesH = (v.choices || []).length ? GAP + K + 4 : 0;
  const total = ARC_H + bh + sumsH + stepsH + ruleH + choicesH;
  const top = Math.max(0, (H - total) / 2);
  const rowY = top + ARC_H; // the boxes' top
  let y = rowY + bh;

  const root = h('div', { class: 'ccr-seq', role: 'group', 'aria-label': `Sequence: ${terms.slice(0, shown).join(', ')}${blanks ? ', ' + Array(blanks).fill('blank').join(', ') : ''}` });
  const svg = s('svg', { class: 'ccr-seq-arcs', viewBox: `0 0 ${W} ${H}`, width: '100%', height: '100%', overflow: 'visible' });
  root.append(svg);
  const out = (n, on) => { if (on) n.dataset.ccrOut = ''; else delete n.dataset.ccrOut; return n; };
  const place = (n, x, yy, w, hh) => Object.assign(n.style, { left: `${fmt(x)}px`, top: `${fmt(yy)}px`, width: w === undefined ? '' : `${fmt(w)}px`, height: hh === undefined ? '' : `${fmt(hh)}px` });

  // ---- arcs over the gaps: arc[i] jumps from box i - 1 into box i ----
  const arcPath = (x1, x2, y0, up, lift) => {
    const xm = (x1 + x2) / 2, yc = y0 + (up ? -1 : 1) * lift * 2;
    return { d: `M${fmt(x1)} ${fmt(y0)} Q${fmt(xm)} ${fmt(yc)} ${fmt(x2)} ${fmt(y0)}`, apex: y0 + (up ? -1 : 1) * lift, end: [x2, y0], ctrl: [xm, yc] };
  };
  const head = (end, ctrl) => {
    const [x, yy] = end, ang = Math.atan2(yy - ctrl[1], x - ctrl[0]);
    const L = 9, Wd = 5.5;
    const p = (a, r) => `${fmt(x - L * Math.cos(ang) + r * Math.cos(a))} ${fmt(yy - L * Math.sin(ang) + r * Math.sin(a))}`;
    return s('path', { class: 'ccr-seq-head', d: `M${fmt(x)} ${fmt(yy)} L${p(ang + Math.PI / 2, Wd)} L${p(ang - Math.PI / 2, Wd)} Z` });
  };
  const lift = Math.max(22, Math.min(28, pitch * 0.2));
  for (let i = 1; i < N; i++) {
    const a = arcPath(cx(i - 1) + bw * 0.08, cx(i) - bw * 0.12, rowY - 6, true, lift);
    const label = s('text', { x: fmt((cx(i - 1) + cx(i)) / 2), y: fmt(a.apex - 10), 'text-anchor': 'middle' }, ctx.text(stepText(op, terms[i - 1], terms[i])));
    const g = s('g', { class: 'ccr-seq-arc' }, s('path', { d: a.d }), head(a.end, a.ctrl), label);
    ctx.part(g, { name: 'arc', index: i, kind: 'figure', data: { index: i, step: terms[i] - terms[i - 1] } });
    svg.append(out(g, i > arcsAtRest));
  }

  // ---- term boxes and blanks ----
  const boxes = [], blankEls = {};
  terms.forEach((t, i) => {
    const b = h('div', { class: 'ccr-seq-box', 'data-pick': v.pickable ? '' : null }, ctx.text(String(t)));
    place(b, cx(i) - bw / 2, rowY, bw, bh);
    if (v.pickable) b.addEventListener('click', () => ctx.act('pick', { index: i }));
    ctx.part(b, { name: 'term', index: i, kind: 'surface', look: 'group', hit: !!v.pickable, data: { index: i, value: t } });
    root.append(out(b, i >= shown));
    boxes.push(b);
    if (i >= shown && i < shown + blanks) {
      const k = h('div', { class: 'ccr-seq-box', role: 'textbox', 'aria-readonly': 'true', 'aria-label': `blank, term ${i + 1}` }, '?');
      place(k, cx(i) - bw / 2, rowY, bw, bh);
      ctx.part(k, { name: 'blank', index: i, kind: 'surface', look: 'blank', data: { index: i } });
      root.insertBefore(k, b);
      blankEls[i] = k;
    }
  });

  // ---- sums under the later terms (hidden until entered) ----
  if (v.sums) {
    for (let i = Math.max(1, shown); i < N; i++) {
      const txt = `${terms[i - 1]} ${op === 'x' ? '×' : '+'} ${op === 'x' ? fmt(terms[i] / (terms[i - 1] || 1)) : terms[i] - terms[i - 1]} = ${terms[i]}`;
      const p = h('div', { class: 'ccr-seq-pill', 'data-hue': 'blue' }, ctx.text(txt));
      place(p, cx(i), y + 12);
      ctx.part(p, { name: 'sum', index: i, kind: 'surface', look: 'plain', data: { index: i } });
      root.append(out(p, true));
    }
    y += sumsH;
  }

  // ---- steps as chips under the gaps, and how they grow ----
  if (v.steps) {
    const chipY = y + 14, chipH = 36;
    for (let i = 1; i < N; i++) {
      const x = (cx(i - 1) + cx(i)) / 2;
      const c = h('div', { class: 'ccr-seq-pill' }, ctx.text(String(terms[i] - terms[i - 1])));
      place(c, x, chipY);
      ctx.part(c, { name: 'step', index: i, kind: 'surface', look: 'plain', data: { index: i, value: terms[i] - terms[i - 1] } });
      root.append(out(c, i >= shown));
      if (i >= 2) {
        const d2 = (terms[i] - terms[i - 1]) - (terms[i - 1] - terms[i - 2]);
        const x0 = (cx(i - 2) + cx(i - 1)) / 2;
        const a = arcPath(x0 + 6, x - 10, chipY + chipH + 4, false, 18);
        const label = s('text', { x: fmt((x0 + x) / 2), y: fmt(a.apex + 26), 'text-anchor': 'middle' }, ctx.text(d2 < 0 ? `− ${-d2}` : `+ ${d2}`));
        const g = s('g', { class: 'ccr-seq-arc', 'data-hue': 'orange' }, s('path', { d: a.d }), head(a.end, a.ctrl), label);
        ctx.part(g, { name: 'rise', index: i, kind: 'figure', data: { index: i } });
        svg.append(out(g, i >= shown));
      }
    }
    y += stepsH;
  }

  // ---- the rule line ----
  const ruleSlots = [];
  if (v.rule) {
    const what = 'step';
    const slot = (k) => {
      const filled = !!v.ruleFilled;
      const n = h('span', { class: 'ccr-seq-slot' }, filled ? String(v.rule[k]) : '?');
      ctx.part(n, { name: 'rule-slot', index: k, kind: 'surface', look: filled ? 'blank-filled' : 'blank', data: { index: k, value: v.rule[k] } });
      ruleSlots.push(n);
      return n;
    };
    const line = h('div', { class: 'ccr-seq-rule', 'data-hue': 'blue' },
      h('span', {}, `The ${what} starts at`), slot(0), h('span', {}, 'and goes up by'), slot(1), h('span', {}, 'each time'));
    place(line, W / 2, y + GAP);
    ctx.part(line, { name: 'rule', index: 0, kind: 'surface', look: 'light' });
    root.append(line);
    y += ruleH;
  }

  // ---- choices for fill ----
  const choices = v.choices || [];
  if (choices.length) {
    const row = h('div', { class: 'ccr-seq-choices', role: 'radiogroup' });
    row.style.top = `${fmt(y + GAP)}px`;
    choices.forEach((c, k) => {
      const b = h('button', { class: 'ccr-seq-choice', type: 'button', onclick: () => ctx.act('fill', { value: c }) }, ctx.text(String(c)));
      ctx.part(b, { name: 'choice', index: k, kind: 'control', look: 'option', hit: true, data: { index: k, value: c } });
      row.append(b);
    });
    root.append(row);
  }
  ctx.el.append(root);

  // ---- fill: the open blank takes a value ----
  const done = new Set();
  const openBlank = () => Object.keys(blankEls).map(Number).sort((a, b) => a - b).find((i) => !done.has(i));
  const write = (i, value) => {
    const k = blankEls[i];
    if (!k) return;
    const str = value === '' || value === undefined || value === null ? '?' : ctx.text(String(value));
    k.textContent = str;
    k.dataset.look = str === '?' ? 'blank' : 'blank-filled';
  };
  return {
    update(values) { const i = openBlank(); if (i !== undefined && 'value' in values) write(i, values.value); },
    field: () => ({ part: 'blank', index: openBlank() ?? shown }),
    verbs: {
      fill: ({ value, index } = {}) => {
        const i = index ?? openBlank();
        write(i, value);
        const n = Number(value);
        return { value: { index: i, value: Number.isFinite(n) ? n : value, label: String(value) }, target: { part: 'blank', index: i } };
      },
      pick: ({ index } = {}) => ({ value: { index, value: terms[index] }, target: { part: 'term', index } }),
    },
    judged: ({ right, target }) => {
      if (right && target && target.part === 'blank') {
        done.add(target.index);
        for (const c of root.querySelectorAll('.ccr-seq-choice')) ctx.state({ part: 'choice', index: Number(c.dataset.index) }, 'disabled');
      }
    },
    reveal: (answer) => {
      const i = openBlank();
      if (i === undefined) return [{}];
      const val = typeof answer === 'object' && answer ? answer.value ?? terms[i] : answer ?? terms[i];
      write(i, val);
      done.add(i);
      for (const c of root.querySelectorAll('.ccr-seq-choice')) ctx.state({ part: 'choice', index: Number(c.dataset.index) }, 'disabled');
      return [{ part: 'blank', index: i }];
    },
    candidates: (verb, answer) => {
      if (verb === 'pick') {
        const want = typeof answer === 'object' && answer ? answer.index : answer;
        return [{ index: want }, ...[...Array(Math.min(shown, 3)).keys()].filter((i) => i !== want).map((i) => ({ index: i }))];
      }
      const i = openBlank();
      const want = typeof answer === 'object' && answer ? answer.value : answer ?? terms[i];
      const wrong = choices.length ? choices.filter((c) => c !== want).slice(0, 2) : [want + 1, want + 2];
      return [{ value: want }, ...wrong.map((w) => ({ value: w }))];
    },
  };
}

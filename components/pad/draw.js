// pad - a number pad (whole, decimal) or fraction pad (fraction, mixed: a whole box first) a child enters a number with.
// The entry fills a linked blank (param blank: its id) or the pad's own answer box. One entry, one verdict:
// judged when full (as many digits as the answer, when given), or on put in; a fraction when its bottom is put in.
// Learn has no Check (D5): put in is a key, not a judgement. Practice holds each change until Check (M6).
// Parts: callout (the panel), pointer, answer (own box; a fraction's own answer is two stacked boxes, answer 0 top and
// 1 bottom, with a bar between, as the old fraction pad), digit, decimal, remove, put.
// Keys: 6 columns at the hit size, gap 8, digits 26/800. Remove and put in are disabled while the entry is empty.

export const css = `
.ccr-pad-wrap{display:flex;align-items:center;justify-content:center;gap:var(--ccr-space-surface);max-width:100%}
.ccr-pad-wrap[data-point="down"]{align-self:flex-end}
.ccr-pad-wrap[data-point="up"]{align-self:flex-start}
.ccr-pad{position:relative;display:flex;flex-direction:column;--p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius);
  padding:var(--ccr-space-tight);box-shadow:var(--ccr-shadow-raised)}
.ccr-pad[data-point="up"]{margin-top:var(--ccr-space-tight)}
.ccr-pad[data-point="down"]{margin-bottom:var(--ccr-space-tight)}
.ccr-pad[data-point="left"]{margin-left:var(--ccr-space-tight)}
.ccr-pad[data-point="right"]{margin-right:var(--ccr-space-tight)}
.ccr-pad-pointer{position:absolute;width:calc(var(--ccr-space-inner) * 1.15);height:calc(var(--ccr-space-inner) * 1.15);
  background:var(--p-fill);transform:translate(-50%, -50%) rotate(45deg);pointer-events:none}
.ccr-pad[data-point="up"] .ccr-pad-pointer{left:50%;top:0}
.ccr-pad[data-point="down"] .ccr-pad-pointer{left:50%;top:100%}
.ccr-pad[data-point="left"] .ccr-pad-pointer{left:0;top:50%}
.ccr-pad[data-point="right"] .ccr-pad-pointer{left:100%;top:50%}
.ccr-pad-keys{position:relative;display:grid;grid-template-columns:repeat(6, var(--ccr-hit));gap:var(--ccr-space-tight)}
.ccr-pad-key{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:flex;align-items:center;justify-content:center;
  width:var(--ccr-hit);height:var(--ccr-hit);margin-bottom:var(--p-edge-h);--p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);
  font-size:var(--ccr-type-c-key);font-weight:var(--ccr-weight-c-key);line-height:var(--ccr-line-c-key);font-variant-numeric:tabular-nums}
.ccr-pad-key[data-wide]{grid-column:1 / -1;width:auto}
.ccr-pad-key[data-key="."]{font-size:calc(var(--ccr-type-c-key) * 1.3)}
.ccr-pad-key .ccr-icon{width:0.9em;height:0.9em}
.ccr-pad-key[data-key="remove"]:not([data-state="disabled"]):not([data-state="muted"]) .ccr-icon{color:var(--h-base)} /* remove is a number key with its x in the base hue (CC #906) */
.ccr-pad-box{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  min-width:max(1.35em, var(--ccr-hit));min-height:max(1.35em, var(--ccr-hit));padding:0 0.22em;--p-radius:var(--ccr-radius-row);
  border-radius:var(--p-radius);font-size:var(--ccr-type-c-input);font-weight:var(--ccr-weight-c-input);line-height:var(--ccr-line-c-input);
  font-variant-numeric:tabular-nums}
.ccr-pad-stack{display:inline-flex;flex-direction:column;align-items:center;gap:0.15em;font-size:calc(var(--ccr-type-c-input) * 0.8)}
.ccr-pad-stack .ccr-pad-box{font-size:1em;line-height:1}
.ccr-pad-mixed{display:inline-flex;align-items:center;gap:0.2em}
.ccr-pad-bar{display:block;align-self:stretch;height:calc(var(--ccr-stroke-border) * 1.5);margin:0 -0.1em;border-radius:var(--ccr-stroke-border);background:var(--ccr-ink)}
`;

// icons come from base/icons.json (the one tick, the one cross)
const icon = (ctx, name) => ctx.h('span', { class: 'ccr-icon', 'data-icon': name, 'aria-hidden': 'true' });

export function draw(ctx) {
  const { mode = 'whole', digits = 4, answer = '', blank = '', point = 'none' } = ctx.values;
  // fraction: top then bottom; mixed: the whole, then top, then bottom (the old fraction pad's whole box)
  const mixed = mode === 'mixed';
  const frac = mode === 'fraction' || mixed;
  const N = mixed ? 3 : frac ? 2 : 1;
  const st = { boxes: Array(N).fill(''), at: 0, fresh: false, done: false };
  const wrap = ctx.h('div', { class: 'ccr-pad-wrap', 'data-point': blank ? point : null });

  let box = null, cells = null;
  if (!blank && frac) {
    // a fraction's own box: the top over the bottom, two boxes and a bar (as the old fraction pad)
    const stack = ctx.h('div', { class: 'ccr-pad-stack', role: 'group', 'aria-label': 'answer' });
    const names = mixed ? ['whole', 'top', 'bottom'] : ['top', 'bottom'];
    cells = names.map((name, i) => {
      const c = ctx.h('div', { class: 'ccr-pad-box', role: 'textbox', 'aria-readonly': 'true', 'aria-label': name }, '');
      ctx.part(c, { name: 'answer', index: i, kind: 'control', look: 'box' });
      return c;
    });
    const fr = mixed ? cells.slice(1) : cells;
    stack.append(fr[0], ctx.h('span', { class: 'ccr-pad-bar', 'aria-hidden': 'true' }), fr[1]);
    if (mixed) wrap.append(ctx.h('div', { class: 'ccr-pad-mixed', role: 'group', 'aria-label': 'answer' }, cells[0], stack));
    else wrap.append(stack);
  } else if (!blank) {
    box = ctx.h('div', { class: 'ccr-pad-box', role: 'textbox', 'aria-readonly': 'true', 'aria-label': 'answer' }, '');
    ctx.part(box, { name: 'answer', kind: 'control', look: 'box' });
    wrap.append(box);
  }
  const panel = ctx.h('div', { class: 'ccr-pad', role: 'group', 'aria-label': 'number pad', 'data-point': point !== 'none' ? point : null });
  ctx.part(panel, { name: 'callout', kind: 'surface', look: 'none' });
  if (point !== 'none') {
    const ptr = ctx.h('span', { class: 'ccr-pad-pointer', 'aria-hidden': 'true' });
    panel.append(ptr);
  }
  const grid = ctx.h('div', { class: 'ccr-pad-keys' });
  const key = (k, label, part, look, extra = {}) => {
    const b = ctx.h('button', { class: 'ccr-pad-key', type: 'button', 'data-key': k, 'aria-label': extra.name || label, onclick: () => press(k) },
      typeof label === 'string' ? label : label);
    ctx.part(b, { name: part, kind: 'control', look, hit: true, data: { key: k } });
    if (extra.wide) b.dataset.wide = '';
    grid.append(b);
    return b;
  };
  for (const d of '1234567890') key(d, d, 'digit', 'key');
  if (mode === 'decimal') key('.', '.', 'decimal', 'key', { name: 'decimal point' });
  key('remove', icon(ctx, 'cross'), 'remove', 'key', { name: 'remove' });
  key('put', icon(ctx, 'tick'), 'put', 'key-put', { name: 'put in', wide: mode === 'decimal' });
  panel.append(grid);
  wrap.append(panel);
  ctx.el.append(wrap);

  const cur = () => st.boxes[st.at];
  const text = () => (mixed ? `${st.boxes[0]} ${st.boxes[1]}/${st.boxes[2]}` : frac ? `${st.boxes[0]}/${st.boxes[1]}` : st.boxes[0]);
  const split = (s) => { const m = /^\s*(\d*)\s+(\d*)\/(\d*)\s*$/.exec(s) || /^\s*()(\d*)\/(\d*)\s*$/.exec(s); return mixed ? (m ? [m[1], m[2], m[3]] : [s, '', '']) : frac ? [s.split('/')[0] || '', s.split('/')[1] || ''] : [s]; };
  const linked = () => (blank ? ctx.peer(blank) : null);
  const field = () => {
    const p = linked();
    if (p) return { id: blank, ...((p.api.field && p.api.field()) || { part: 'blank', index: 0 }) };
    return cells ? { part: 'answer' } : { part: 'answer', index: 0 };
  };
  const show = () => {
    const p = linked();
    const v = frac ? (st.boxes.some(Boolean) ? text() : '') : st.boxes[0];
    if (p) { if (p.api.fill) p.api.fill(v); else p.set({ value: v }); } // an expression fills its active blank
    else if (cells) cells.forEach((c, i) => { c.textContent = ctx.text(st.boxes[i]); });
    else if (box) box.textContent = ctx.text(v);
  };
  const live = (on) => { for (const k of ['remove', 'put']) ctx.state({ part: k, index: 0 }, on ? 'default' : 'disabled'); };
  const sync = () => { if (!st.done) live(cur().length > 0); };
  const keyParts = mode === 'decimal' ? ['digit', 'decimal', 'remove', 'put'] : ['digit', 'remove', 'put'];
  const close = () => { st.done = true; for (const p of keyParts) ctx.state({ part: p }, 'disabled'); };
  // a pad a learner step asks for takes keys only while that step is open (the runtime's armed mark); before it
  // and after it (right, or the answer shown) its keys rest disabled. A pad nobody asks for (a gallery) stays live.
  const gated = (ctx.asked || []).length > 0;
  const armedNow = () => !gated || !!ctx.el.closest('[data-ccr-armed]');
  const rest = (on) => { for (const p of keyParts.filter((k) => k !== 'remove' && k !== 'put')) ctx.state({ part: p }, on ? 'default' : 'disabled'); if (on) sync(); else live(false); };
  live(false);
  if (!armedNow()) rest(false);
  const mark = (on, ring = on) => {
    const p = linked();
    if (!p || !p.state) return;
    const f = p.api.field ? p.api.field() : { part: 'blank', index: 0 };
    const ref = { part: f.part, index: f.index };
    const node = ctx.el.ownerDocument && ctx.el.closest('.ccr-board')?.querySelector(`[data-comp="${blank}"][data-part="${f.part}"]${f.index !== undefined ? `[data-index="${f.index}"]` : ''}`);
    if (node && node.dataset.state && node.dataset.state !== 'default') return; // judged: leave its verdict
    p.state(ref, 'emphasis', { off: !on });
    p.state(ref, 'attention', { off: !ring });
  };

  function press(k) {
    if (st.done || !armedNow()) return;
    if (/^\d$/.test(k) || k === '.') {
      if (st.fresh) { st.boxes = st.boxes.map(() => ''); st.at = 0; st.fresh = false; }
      let c = cur();
      if (k === '.') { if (c.includes('.')) return; c = (c || '0') + '.'; }
      else { if (c.replace('.', '').length >= digits) { ctx.emit('refused', { key: k }); return; } c += k; }
      st.boxes[st.at] = c;
      if (gated) mark(true, false);
      show(); sync();
      const want = String(answer);
      if (ctx.checkMode) hold();
      else if (!frac && want && c.replace('.', '').length >= want.replace('.', '').length) submit();
      return;
    }
    if (k === 'remove') { st.boxes[st.at] = cur().slice(0, -1); show(); sync(); if (ctx.checkMode) hold(); return; }
    if (k === 'put') {
      if (!cur()) return;
      if (frac && st.at < N - 1) { st.at += 1; sync(); return; }
      submit();
    }
  }
  // Practice: every change is the held entry; Check judges it
  function hold() { if (!frac || st.boxes[N - 1]) ctx.act('key', { value: text() }); }
  function submit() {
    if (frac && st.boxes.some((b) => !b)) return;
    ctx.act('key', { value: text() });
  }

  const asValue = (v) => {
    const s = String(v);
    const n = Number(s);
    return { value: !frac && s !== '' && Number.isFinite(n) ? n : s, label: s };
  };
  return {
    verbs: {
      key: ({ value }) => {
        const s = String(value);
        st.boxes = split(s);
        st.at = N - 1;
        show(); sync();
        return { value: asValue(s), target: field() };
      },
    },
    // asked: keys wake; the asking ended: keys rest (a solved pad stays closed)
    // while the pad is open, the place it fills is the input place: solid stroke (emphasis) and the attention
    // ring; the ring goes at the first key, the solid stroke stays until the verdict
    armed: (on) => { if (gated && !st.done) { rest(on); mark(on); } },
    judged: ({ right, target }) => {
      st.fresh = true;
      // the linked blank hears its verdict; an expression with more blanks keeps the pad open for the next one
      const p = linked();
      if (p && p.api.judged) p.api.judged({ right, target });
      if (right && p && p.api.more && p.api.more()) { st.boxes = st.boxes.map(() => ''); st.at = 0; st.fresh = false; live(false); return; }
      if (right) close();
      else ctx.state({ part: 'put', index: 0 }, 'disabled');
    },
    reveal: (ans) => {
      const s = String(typeof ans === 'object' && ans ? ans.value ?? ans.label : ans);
      st.boxes = split(s);
      show();
      close();
      return [field()];
    },
    // Test entries: the right number first, then two near misses.
    candidates: (verb, ans) => {
      const s = String(typeof ans === 'object' && ans ? ans.value ?? ans.label : ans);
      const f = /^(\d+)\/(\d+)$/.exec(s), m = /^(\d+) (\d+)\/(\d+)$/.exec(s);
      const wrong = m ? [`${Number(m[1]) + 1} ${m[2]}/${m[3]}`, `${m[1]} ${m[3]}/${m[2]}`] : f ? [`${f[2]}/${f[1]}`, `${Number(f[1]) + 1}/${f[2]}`] : [String(Number(s) + 1), String(Number(s) * 10)];
      return [{ value: s }, ...wrong.filter((w) => w !== s).map((w) => ({ value: w }))];
    },
  };
}

import { kit } from '../../packs/motion/kit.js';

// sequence-rows - a sequence worked in rows (board units: the slot's own box, nothing scaled).
// sums: the terms in a row of boxes on top; under them one line per term, each the line above plus the next
//   term ("1 + 3 + 5") with its total in a chip ("= 9"); at the foot a new row of boxes in the result hue
//   (blue) takes the totals (1, 4, 9, 16, 25). Lines at or past `lines` are drawn out (enter brings each in);
//   sums at or past `sums` are held hidden (the own move drop brings each in), except the last `blanks`, which wait dashed for fill.
//   Parts: term[i], line[i], total[i], sum[i], blank[i], choice[k].
//   Verb: fill { value } writes into the first open blank. Move: drop { at } - total at flies into sum box at.
// table: one row per sequence (ones, counting, odd, even, triangular, squares, cubes), its first `count`
//   terms as dot pictures, the term under each. In picture j the dots new since picture j - 1 are their own
//   part grow[5r + j] (gold comes only from a highlight on it); the rest of the picture is picture[5r + j].
//   Rows at or past `shown` and pictures at or past `upto` are drawn out. Parts: row[r] (the row's tap
//   area), name[r], picture, grow, number. Verb: pick { index } (tap: a row).

const REST = '[data-state="default"]:not([data-overlay]):not([data-flag])';

export const css = `
.ccr-sr{position:relative;width:100%;height:100%;font-family:var(--ccr-font)}
.ccr-sr-box{position:absolute;display:flex;align-items:center;justify-content:center;margin:0;
  --p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);font-size:var(--ccr-type-title);font-weight:var(--ccr-weight-title);
  line-height:1;font-variant-numeric:tabular-nums}
.ccr-sr-line{position:absolute;display:flex;align-items:center;gap:0.4em;white-space:nowrap;--p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);
  font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);line-height:1.2;font-variant-numeric:tabular-nums;color:var(--ccr-ink)}
.ccr-sr-line${REST}{background:none}
.ccr-sr-chip{display:inline-flex;align-items:center;--p-radius:var(--ccr-radius-chip);border-radius:var(--p-radius);padding:var(--ccr-pad-chip-y) var(--ccr-pad-chip-x)}
.ccr-sr-choices{position:absolute;left:0;width:100%;display:flex;justify-content:center;gap:var(--ccr-space-block)}
.ccr-sr-choice{appearance:none;-webkit-appearance:none;border:0;margin:0 0 var(--p-edge-h);font:inherit;
  min-width:max(var(--ccr-hit), 4em);min-height:var(--ccr-hit);--p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);
  display:inline-flex;align-items:center;justify-content:center;font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);font-variant-numeric:tabular-nums}
.ccr-sr [data-sr-off]{visibility:hidden}
.ccr-sr-t{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-sr-t .ccr-sr-n{fill:var(--ccr-ink);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label);font-variant-numeric:tabular-nums}
.ccr-sr-t .ccr-sr-nm{fill:var(--ccr-body);font-family:var(--ccr-font);font-weight:var(--ccr-weight-label)}
.ccr-sr-t circle{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-sr-t :is(.ccr-sr-p,.ccr-sr-g)${REST}{--p-fill:var(--h-base);--p-edge:var(--h-base);--p-width:0}
.ccr-board .ccr-sr-t .ccr-sr-row${REST}{--p-fill:var(--ccr-surface);--p-width:0;fill-opacity:0}
.ccr-sr-t .ccr-sr-row{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-sr-t .ccr-sr-row[data-pick]{cursor:pointer}
`;

const fmt = (n) => +Number(n).toFixed(2);

export function draw(ctx) {
  return ctx.variant === 'table' ? table(ctx, ctx.values) : sums(ctx, ctx.values);
}

function sums(ctx, v) {
  const terms = v.terms || [1, 3, 5, 7, 9], N = terms.length;
  const lines = Math.min(N, v.lines ?? N), blanks = Math.min(N, v.blanks ?? 0), have = Math.min(N - blanks, v.sums ?? 0);
  const totals = terms.map((_, i) => terms.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const W = ctx.box.w, H = ctx.box.h, hit = ctx.hitUnits ? ctx.hitUnits() : 56, h = ctx.h;
  const choices = v.choices || [];
  const digits = Math.max(...totals.map((t) => String(t).length), 1);
  const bw = Math.ceil(Math.max(hit, digits * 22 + 32)), bh = 63.2;
  const pitch = Math.min((W - 16) / N, bw + 0.6 * hit);
  const cx = (i) => W / 2 + (i - (N - 1) / 2) * pitch;
  const K = Math.max(hit, 52);
  // the choices sit beside the lines when there is room (the lines take the left), else under the new row
  const lineW = (terms.join(' + ').length + String(totals[N - 1]).length + 4) * 9.5 + 44;
  const chW = choices.length * Math.max(K, 80) + (choices.length - 1) * 18;
  const beside = choices.length > 0 && cx(0) - bw / 2 + lineW + 24 + chW <= W;
  const choicesH = choices.length && !beside ? 20 + K + 12 : 0;
  const lh = Math.max(40, Math.min(56, (H - 2 * bh - 2 * 18 - choicesH) / N));
  const total = 2 * bh + 2 * 18 + N * lh + choicesH + 4;
  const top = Math.max(0, (H - total) / 2);
  const root = h('div', { class: 'ccr-sr', role: 'group', 'aria-label': `The sequence ${terms.join(', ')} added up line by line: ${totals.slice(0, lines).join(', ')}` });
  const place = (n, x, y, w, hh) => Object.assign(n.style, { left: `${fmt(x)}px`, top: `${fmt(y)}px`, width: w === undefined ? '' : `${fmt(w)}px`, height: hh === undefined ? '' : `${fmt(hh)}px` });
  const out = (n, on) => { if (on) n.dataset.ccrOut = ''; return n; };

  terms.forEach((t, i) => {
    const b = h('div', { class: 'ccr-sr-box' }, ctx.text(String(t)));
    place(b, cx(i) - bw / 2, top, bw, bh);
    ctx.part(b, { name: 'term', index: i, kind: 'surface', look: 'group', data: { index: i, value: t } });
    root.append(b);
  });
  // the lines start under the first box; each is the one above plus the next term
  const lx = cx(0) - bw / 2, ly = top + bh + 18;
  const chips = [];
  terms.forEach((t, i) => {
    const words = h('span', {}, ctx.text(terms.slice(0, i + 1).join(' + ')));
    const chip = h('span', { class: 'ccr-sr-chip' }, ctx.text(`= ${totals[i]}`));
    ctx.part(chip, { name: 'total', index: i, kind: 'surface', look: 'group', data: { index: i, value: totals[i] } });
    chips.push(chip);
    const ln = h('div', { class: 'ccr-sr-line' }, words, chip);
    place(ln, lx, ly + i * lh, undefined, lh);
    ctx.part(ln, { name: 'line', index: i, kind: 'surface', look: 'plain', data: { index: i } });
    root.append(out(ln, i >= lines));
  });
  // the new row: the totals (in the result hue), the last `blanks` dashed
  const sy = ly + N * lh + 18;
  const row = h('div', { 'data-hue': 'blue' });
  const sumEls = [], blankEls = {};
  totals.forEach((t, i) => {
    if (i >= N - blanks) {
      const k = h('div', { class: 'ccr-sr-box', role: 'textbox', 'aria-readonly': 'true', 'aria-label': `blank, sum ${i + 1}` }, '?');
      place(k, cx(i) - bw / 2, sy, bw, bh);
      ctx.part(k, { name: 'blank', index: i, kind: 'surface', look: 'blank', data: { index: i } });
      blankEls[i] = k;
      row.append(k);
      return;
    }
    const b = h('div', { class: 'ccr-sr-box' }, ctx.text(String(t)));
    place(b, cx(i) - bw / 2, sy, bw, bh);
    ctx.part(b, { name: 'sum', index: i, kind: 'surface', look: 'group', data: { index: i, value: t } });
    sumEls[i] = b;
    if (i >= have) b.dataset.srOff = '';
    row.append(b);
  });
  root.append(row);
  if (choices.length) {
    const cr = h('div', { class: 'ccr-sr-choices', role: 'radiogroup' });
    if (beside) Object.assign(cr.style, { left: `${fmt(W - chW)}px`, width: `${fmt(chW)}px`, top: `${fmt(ly + (N * lh - K) / 2)}px` });
    else cr.style.top = `${fmt(sy + bh + 20)}px`;
    choices.forEach((c, k) => {
      const b = h('button', { class: 'ccr-sr-choice', type: 'button', 'data-index': k, onclick: () => ctx.act('fill', { value: c }) }, ctx.text(String(c)));
      ctx.part(b, { name: 'choice', index: k, kind: 'control', look: 'option', hit: true, data: { index: k, value: c } });
      cr.append(b);
    });
    root.append(cr);
  }
  ctx.el.append(root);

  const done = new Set();
  const openBlank = () => Object.keys(blankEls).map(Number).find((i) => !done.has(i));
  const write = (i, val) => { const b = blankEls[i]; if (b && val !== undefined && val !== null && val !== '') { b.textContent = ctx.text(String(val)); b.dataset.look = 'blank-filled'; } };
  const freeze = () => { for (const c of root.querySelectorAll('.ccr-sr-choice')) ctx.state({ part: 'choice', index: Number(c.dataset.index) }, 'disabled'); };
  return {
    moves: {
      // drop: the end values are set first (the sum is in its box), then the total flies down into it
      async drop({ at = 0 } = {}) {
        const i = Math.max(0, Math.min(N - blanks - 1, Number(at)));
        ctx.set({ sums: Math.max(ctx.values.sums ?? have, i + 1) });
        const K = kit(ctx);
        if (K.reduced) return;
        const src = ctx.el.querySelectorAll('.ccr-sr-chip')[i];
        const to = [...ctx.el.querySelectorAll('[data-hue="blue"] .ccr-sr-box')][i];
        K.sound('sound:whoosh');
        if (src && to) { await K.fly(src, to, { look: to, text: String(totals[i]), lift: K.X('arcLift') / 3 }); await K.bounce(to); }
      },
    },
    update(values) {
      // the sums now in show in place (no redraw, so what has entered stays in)
      if ('sums' in values) sumEls.forEach((b, i) => { if (b) { if (i < values.sums) delete b.dataset.srOff; else b.dataset.srOff = ''; } });
      const i = openBlank(); if (i !== undefined && 'value' in values && values.value !== undefined) write(i, values.value);
    },
    field: () => ({ part: 'blank', index: openBlank() ?? N - 1 }),
    verbs: {
      fill: ({ value, index } = {}) => {
        const i = index ?? openBlank() ?? N - 1;
        write(i, value);
        const n = Number(value);
        return { value: { index: i, value: Number.isFinite(n) ? n : value, label: String(value) }, target: { part: 'blank', index: i } };
      },
    },
    judged: ({ right, target }) => { if (right && target && target.part === 'blank') { done.add(target.index); freeze(); } },
    reveal: (answer) => {
      const i = openBlank();
      if (i === undefined) return [{}];
      write(i, typeof answer === 'object' && answer ? answer.value ?? totals[i] : answer ?? totals[i]);
      done.add(i); freeze();
      return [{ part: 'blank', index: i }];
    },
    candidates: (verb, answer) => {
      const i = openBlank() ?? N - 1;
      const want = typeof answer === 'object' && answer ? answer.value : answer ?? totals[i];
      const wrong = choices.length ? choices.filter((c) => c !== want).slice(0, 2) : [want + 1, want + 2];
      return [{ value: want }, ...wrong.map((w) => ({ value: w }))];
    },
  };
}

// ---- table ----
const NAMES = { ones: 'Ones', counting: 'Counting', odd: 'Odd', even: 'Even', triangular: 'Triangular', squares: 'Squares', cubes: 'Cubes' };
const VALUE = { ones: () => 1, counting: (n) => n, odd: (n) => 2 * n - 1, even: (n) => 2 * n, triangular: (n) => (n * (n + 1)) / 2, squares: (n) => n * n, cubes: (n) => n ** 3 };

/** Picture n (from 1) of a kind: [{ x, y, fresh }] in dot units (fresh: new since picture n - 1). */
export function dotsOf(kind, n) {
  const d = [];
  const add = (x, y, fresh) => d.push({ x, y, fresh });
  if (kind === 'ones') add(0, 0, true);
  else if (kind === 'counting') for (let k = 0; k < n; k++) add(k, 0, k === n - 1);
  else if (kind === 'odd') { for (let k = 0; k < n; k++) add(k, 0, k === n - 1 && n > 1); for (let k = 1; k < n; k++) add(0, k, k === n - 1); if (n === 1) d[0].fresh = true; }
  else if (kind === 'even') for (let k = 0; k < n; k++) { add(k, 0, k === n - 1); add(k, 1, k === n - 1); }
  else if (kind === 'triangular') for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) add(c, r, r === n - 1);
  else if (kind === 'squares') for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) add(c, r, r === n - 1 || c === n - 1);
  else if (kind === 'cubes') {
    // the three seen faces (front, top, right) drawn on a slant, back to front; fresh: the outer shell
    for (let z = n - 1; z >= 0; z--) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (z !== 0 && y !== 0 && x !== n - 1) continue;
      add(x + z * 0.5, y - z * 0.5, Math.max(x, y, z) === n - 1);
    }
    // lift the slant so the top face sits above the front
    const lo = Math.min(...d.map((p) => p.y));
    for (const p of d) p.y -= lo;
  }
  return d;
}

function table(ctx, v) {
  const rows = (v.rows && v.rows.length ? v.rows : ['counting', 'odd', 'squares']).slice(0, 7), R = rows.length;
  const C = Math.max(2, Math.min(5, v.count ?? 4));
  const shown = v.shown === undefined || v.shown < 0 ? R : Math.min(R, v.shown);
  const upto = v.upto === undefined || v.upto < 0 ? C : Math.min(C, v.upto);
  const W = ctx.box.w, H = ctx.box.h, s = ctx.s, hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  const fs = ctx.modelText ? ctx.modelText() : 16;
  const pics = rows.map((k) => Array.from({ length: C }, (_, j) => dotsOf(k, j + 1)));
  const ext = (d) => ({ w: Math.max(...d.map((p) => p.x)) + 1, h: Math.max(...d.map((p) => p.y)) + 1 });
  const colW = Array.from({ length: C }, (_, j) => Math.max(...pics.map((r) => ext(r[j]).w)));
  const rowH = pics.map((r) => Math.max(...r.map((d) => ext(d).h)));
  const nameW = v.names === false ? 0 : Math.max(...rows.map((k) => NAMES[k].length)) * fs * 0.58 + 16;
  const gapX = 28, gapY = 6, numH = fs * 1.3, padY = 4;
  const need = v.tap === 'pick' ? hit : 0;
  // the dot pitch: the largest that fits both ways (capped so dots stay dots; rows a learner taps keep the hit size)
  const sumW = colW.reduce((a, b) => a + b, 0);
  const rowsAt = (u) => rowH.map((x) => Math.max(need, x * u + numH + 2 * padY));
  let u = Math.max(6, Math.min(26, (W - nameW - gapX * C - 8) / sumW));
  while (u > 6 && rowsAt(u).reduce((a, b) => a + b, 0) + gapY * (R - 1) > H) u -= 0.5;
  const rh = rowsAt(u);
  const tw = nameW + colW.reduce((a, b) => a + b, 0) * u + gapX * C;
  const th = rh.reduce((a, b) => a + b, 0) + gapY * (R - 1);
  const x0 = Math.max(0, (W - tw) / 2), y0 = Math.max(0, (H - th) / 2);
  const svg = s('svg', { class: 'ccr-sr-t', viewBox: `0 0 ${fmt(W)} ${fmt(H)}`, width: '100%', height: '100%', overflow: 'visible', role: 'img',
    'aria-label': `A table of sequences as pictures: ${rows.map((k) => `${NAMES[k]} ${Array.from({ length: C }, (_, j) => VALUE[k](j + 1)).join(', ')}`).join('; ')}` });
  if (v.hue) svg.dataset.hue = v.hue;
  let y = y0;
  rows.forEach((k, r) => {
    const g = s('g', { 'data-row': r });
    const hitRect = s('rect', { class: 'ccr-sr-row', x: fmt(x0 - 8), y: fmt(y), width: fmt(tw + 16), height: fmt(rh[r]), rx: 12, 'data-pick': v.tap === 'pick' ? '' : null });
    ctx.part(hitRect, { name: 'row', index: r, kind: 'figure', hit: v.tap === 'pick', data: { kind: k, radius: '12px' } });
    if (v.tap === 'pick') hitRect.addEventListener('click', () => ctx.act('pick', { index: r }));
    g.append(hitRect);
    if (nameW) {
      const nm = s('text', { class: 'ccr-sr-nm', x: fmt(x0), y: fmt(y + rh[r] / 2 + fs * 0.36), 'font-size': fs }, NAMES[k]);
      ctx.part(nm, { name: 'name', index: r, kind: 'text' });
      g.append(nm);
    }
    let x = x0 + nameW;
    for (let j = 0; j < C; j++) {
      const d = pics[r][j], e = ext(d), cw = colW[j] * u;
      const px = x + (cw - e.w * u) / 2, py = y + padY + (rowH[r] - e.h) * u;
      const pg = s('g', {}), ng = s('g', {});
      for (const p of d) (p.fresh ? ng : pg).append(s('circle', { cx: fmt(px + (p.x + 0.5) * u), cy: fmt(py + (p.y + 0.5) * u), r: fmt(u * 0.36) }));
      const pic = s('g', { 'data-pic': j });
      pg.setAttribute('class', 'ccr-sr-p'); ng.setAttribute('class', 'ccr-sr-g');
      ctx.part(pg, { name: 'picture', index: 5 * r + j, kind: 'figure' });
      ctx.part(ng, { name: 'grow', index: 5 * r + j, kind: 'figure' });
      const t = s('text', { class: 'ccr-sr-n', x: fmt(x + cw / 2), y: fmt(y + rh[r] - padY - fs * 0.25), 'text-anchor': 'middle', 'font-size': fs }, ctx.text(String(VALUE[k](j + 1))));
      ctx.part(t, { name: 'number', index: 5 * r + j, kind: 'text' });
      pic.append(pg, ng, t);
      if (j >= upto) for (const n of [pg, ng, t]) n.dataset.ccrOut = '';
      g.append(pic);
      x += cw + gapX;
    }
    if (r >= shown) for (const n of g.querySelectorAll('[data-part]')) n.dataset.ccrOut = '';
    svg.append(g);
    y += rh[r] + gapY;
  });
  ctx.el.append(svg);
  const idx = (d) => (d && typeof d === 'object' ? d.index ?? 0 : Number(d) || 0);
  return {
    verbs: { pick: (d) => { const r = idx(d); return { value: { index: r, value: rows[r] }, target: { part: 'row', index: r } }; } },
    candidates: (verb, ans) => { const r = idx(ans); return [r, ...[...Array(R).keys()].filter((i) => i !== r).slice(0, 2)].map((index) => ({ index })); },
    reveal: (ans) => [{ part: 'row', index: idx(ans) }],
  };
}

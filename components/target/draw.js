// target - things to tap over a drawing: point (ring + dot), line (band + dashed line), zone (rect, circle,
// polygon), thing (a disc). Each target is an SVG group painted from the matrix (figure, look target); over each
// sits a clear button (its label, keyboard focus, and a hit area of at least --ccr-hit).
// Parts: target[i] (figure; carries the state and the verdict).
// tap: one target, judged. pick: several, toggling; a right pick that does not finish the set is held.

export const css = `
.ccr-target{position:relative;flex:none}
.ccr-target-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.ccr-target-shape{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray);vector-effect:non-scaling-stroke}
[data-part="target"][data-state="default"]:not([data-flag]):not([data-overlay~="emphasis"]) .ccr-target-shape{fill-opacity:.6;stroke-dasharray:4 3}
[data-part="target"][data-state="default"]:not([data-flag]):not([data-overlay~="emphasis"]) .ccr-target-band{stroke-opacity:.6}
.ccr-target-dot{fill:var(--p-edge);stroke:none}
.ccr-target-band{fill:none;stroke:var(--p-fill);stroke-linecap:round}
.ccr-target-line{fill:none;stroke:var(--p-edge);stroke-linecap:round;stroke-dasharray:6 5}
[data-part="target"]:is([data-state="correct"],[data-state="wrong"],[data-state="selected"]) .ccr-target-line{stroke-dasharray:none}
[data-part="target"][data-kind="point"]{--p-radius:50%}
.ccr-target-hit{position:absolute;translate:-50% -50%;appearance:none;-webkit-appearance:none;margin:0;padding:0;border:0;background:none;
  cursor:pointer;min-width:var(--ccr-hit);min-height:var(--ccr-hit);border-radius:var(--ccr-radius-chip)}
.ccr-target-hit[data-kind="point"],.ccr-target-hit[data-kind="thing"]{border-radius:var(--ccr-radius-circle)}
.ccr-target-hit:focus-visible{outline:var(--ccr-ring-w) solid var(--ccr-ring)}
.ccr-target-hit:disabled{cursor:default}
`;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** A target's box in model units: [x, y, w, h]. */
function bbox(kind, t) {
  if (kind === 'point') return [t.x, t.y, 0, 0];
  if (kind === 'line') return [Math.min(t.x1, t.x2), Math.min(t.y1, t.y2), Math.abs(t.x2 - t.x1), Math.abs(t.y2 - t.y1)];
  if (t.points) { const xs = t.points.map((p) => p[0]), ys = t.points.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; }
  if (t.r !== undefined) return [t.cx - t.r, t.cy - t.r, 2 * t.r, 2 * t.r];
  return [t.x, t.y, t.w, t.h];
}

export function draw(ctx) {
  const { kind = 'zone', targets = [], labels = [], box = [0, 0, 440, 280] } = ctx.values;
  const [bx, by, bw, bh] = box;
  const k = Math.min((ctx.box.w - 30) / bw, (ctx.box.h - 30) / bh); // room for a badge at the top right
  const root = ctx.h('div', { class: 'ccr-target', role: 'group', style: { width: `${bw * k}px`, height: `${bh * k}px` } });
  const svg = ctx.s('svg', { class: 'ccr-target-svg', viewBox: `${bx} ${by} ${bw} ${bh}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  root.append(svg);
  const hits = [];
  targets.forEach((t, i) => {
    const label = labels[i] || `target ${i + 1}`;
    const g = ctx.s('g', { 'data-kind': kind });
    if (kind === 'point') {
      g.append(ctx.s('circle', { class: 'ccr-target-shape', cx: t.x, cy: t.y, r: 7 }), ctx.s('circle', { class: 'ccr-target-dot', cx: t.x, cy: t.y, r: 3.5 }));
    } else if (kind === 'line') {
      g.append(ctx.s('line', { class: 'ccr-target-band', x1: t.x1, y1: t.y1, x2: t.x2, y2: t.y2, 'stroke-width': 14 }),
        ctx.s('line', { class: 'ccr-target-line', x1: t.x1, y1: t.y1, x2: t.x2, y2: t.y2, 'stroke-width': 3 }));
    } else if (t.points) {
      g.append(ctx.s('polygon', { class: 'ccr-target-shape', points: t.points.map((p) => p.join(',')).join(' ') }));
    } else if (t.r !== undefined) {
      g.append(ctx.s('circle', { class: 'ccr-target-shape', cx: t.cx, cy: t.cy, r: t.r }));
    } else {
      g.append(ctx.s('rect', { class: 'ccr-target-shape', x: t.x, y: t.y, width: t.w, height: t.h }));
    }
    ctx.part(g, { name: 'target', index: i, kind: 'figure', look: 'target', data: { index: i, label } });
    svg.append(g);
    // the hit button: centred on the target, at least the band's hit size
    const [x, y, w, h] = bbox(kind, t);
    const b = ctx.h('button', { class: 'ccr-target-hit', type: 'button', 'data-kind': kind, 'aria-label': ctx.text(label),
      onclick: async () => { if ((await ctx.act('tap', { index: i })) === null) await ctx.act('pick', { index: i }); } });
    b.dataset.ccrHit = '';
    const style = { left: `${(x - bx + w / 2) * k}px`, top: `${(y - by + h / 2) * k}px` };
    if (kind === 'line') {
      const len = Math.hypot(t.x2 - t.x1, t.y2 - t.y1);
      Object.assign(style, { width: `${len * k}px`, height: `max(${44 * k}px, var(--ccr-hit))`, rotate: `${Math.atan2(t.y2 - t.y1, t.x2 - t.x1)}rad` });
    } else if (kind === 'point') Object.assign(style, { width: `${44 * k}px`, height: `${44 * k}px` });
    else Object.assign(style, { width: `${w * k}px`, height: `${h * k}px` });
    Object.assign(b.style, style);
    hits.push(b);
    root.append(b);
  });
  ctx.el.append(root);

  const picked = new Set();
  const lab = (i) => labels[i] || `target ${i + 1}`;
  const setPick = (i, on) => {
    if (on) picked.add(i); else picked.delete(i);
    const st = g(i).dataset.state;
    if (st === 'default' || st === 'selected') ctx.state({ part: 'target', index: i }, on ? 'selected' : 'default');
    hits[i].setAttribute('aria-pressed', String(on));
  };
  const g = (i) => svg.querySelectorAll('[data-part="target"]')[i];
  const listOf = (a) => (isObj(a) ? a.picked || (a.index !== undefined ? [a.index] : null) : Array.isArray(a) ? a : null);
  const sorted = () => [...picked].sort((a, b) => a - b);

  return {
    verbs: {
      tap: ({ index }) => ({ value: { index, label: lab(index) }, target: { part: 'target', index } }),
      pick: (d = {}, { expect } = {}) => {
        const ans = expect && expect.answer;
        const want = listOf(ans);
        if (Array.isArray(d.set)) { [...picked].forEach((i) => setPick(i, false)); d.set.forEach((i) => setPick(i, true)); }
        else setPick(d.index, !picked.has(d.index));
        const now = sorted();
        const value = { picked: now, count: now.length };
        const last = Array.isArray(d.set) ? d.set[d.set.length - 1] : d.index;
        const target = { part: 'target', index: last };
        if (want) {
          const same = now.length === want.length && want.every((i) => picked.has(i));
          if (same) return { value: { ...value, picked: want.slice() }, target };
          if (!Array.isArray(d.set) && picked.has(d.index) && !want.includes(d.index)) return { value, target }; // a wrong pick: judged
          return { pending: true, value };
        }
        const count = isObj(ans) ? ans.count : undefined;
        if (typeof count === 'number' && now.length < count) return { pending: true, value };
        return { value, target };
      },
    },
    judged: ({ right, target }) => {
      if (right) {
        picked.forEach((i) => ctx.state({ part: 'target', index: i }, 'correct'));
        picked.clear();
      } else if (target && target.index !== undefined && picked.has(target.index)) picked.delete(target.index); // the wrong one stays marked, not picked
    },
    candidates: (verb, answer) => {
      const n = targets.length;
      if (verb === 'pick') {
        const want = listOf(answer) || Array.from({ length: (isObj(answer) && answer.count) || 1 }, (_, i) => i);
        const wrong = [...Array(n).keys()].filter((i) => !want.includes(i)).slice(0, 3);
        return [{ set: want }, ...(listOf(answer) ? wrong.map((i) => ({ index: i })) : [])];
      }
      const idx = isObj(answer) ? answer.index : answer;
      return [{ index: idx }, ...[...Array(n).keys()].filter((i) => i !== idx).slice(0, 3).map((i) => ({ index: i }))];
    },
    reveal: (answer) => {
      const list = listOf(answer) || [isObj(answer) ? answer.index : answer];
      return list.filter((i) => i !== undefined).map((i) => ({ part: 'target', index: i }));
    },
  };
}

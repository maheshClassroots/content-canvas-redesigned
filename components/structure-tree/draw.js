// structure-tree - a tree that grows a node at a time.
// factor: a number splits into two factors down to primes (top down); each prime is ringed; the readout
//   writes the number as the product of its primes. choice: levels of equal choices (left to right), every
//   path an outcome named at its leaf. probability: a choice tree whose branches carry their chances.
// Nodes are numbered top down, level by level, over the whole tree, so a node keeps its index while the
// tree grows. Only the opened nodes show their children (opened: the nodes split so far; default all).
// Drawn in a model space scaled whole into the slot; node numbers at the numeral step, level names and
// chances at the label step (ctx.typeSize), so they land on the ladder after the scale.
//
// Parts (paint from the matrix through --p-*; never a state here):
//   node[k] a node (figure: its ring or chip and its number or word); edge[k] the branch into node k (figure);
//   chance[k] the chance on the branch into node k (text); level[l] a level's name (text);
//   outcome[j] the j-th leaf's outcome (text); readout[0] the product (text)
// Verbs: pick { index } a node. key: a pad fills the asked node (ask) through set({ value }), field() names it.
// Move (own): branch { at } - node at splits and its children grow out along their branches
//   (no at: the next level that is still closed opens whole).

import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-st{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-st text{fill:currentColor;stroke:none;font-family:var(--ccr-font)}
.ccr-st .ccr-ste{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linecap:round}
.ccr-board .ccr-st .ccr-ste[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:3}
.ccr-st .ccr-stn{--p-radius:50%;font-weight:var(--ccr-weight-numeral);font-variant-numeric:tabular-nums}
.ccr-st .ccr-stn .ccr-stb{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-board .ccr-st .ccr-stn[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){color:var(--ccr-ink);--p-fill:var(--ccr-surface);--p-edge:var(--ccr-muted);--p-width:2}
.ccr-board .ccr-st .ccr-stn[data-prime][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--h-fill);--p-edge:var(--h-base);--p-width:3}
.ccr-board .ccr-st .ccr-stn[data-ask][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base)}
.ccr-st .ccr-stn[data-ask] .ccr-stb{stroke-dasharray:6 5}
.ccr-st .ccr-stl{font-weight:var(--ccr-weight-label)}
.ccr-board .ccr-st .ccr-stl[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--h-text)}
.ccr-st .ccr-sto{font-weight:var(--ccr-weight-numeral)}
.ccr-board .ccr-st .ccr-sto[data-state="default"]:not([data-overlay~="emphasis"]){color:var(--ccr-ink)}
.ccr-st .ccr-sth{fill:var(--ccr-surface);fill-opacity:0;stroke:none;cursor:pointer}
`;

const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
const prime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };

/** The whole tree, level by level: [{ label, parent, depth, kids, prime, chance, path }]. */
export function build(variant, v) {
  const nodes = [];
  if (variant === 'factor') {
    const N = int(v.number, 4, 999, 36);
    nodes.push({ label: N, parent: -1, depth: 0 });
    for (let i = 0; i < nodes.length && nodes.length < 40; i++) {
      const n = nodes[i].label;
      if (prime(n)) { nodes[i].prime = true; continue; }
      let a = 0;
      if (i === 0 && Number.isInteger(v.first) && v.first > 1 && v.first < n && n % v.first === 0) a = v.first;
      else for (let d = Math.floor(Math.sqrt(n)); d > 1; d--) if (n % d === 0) { a = d; break; }
      const b = n / a;
      for (const f of [Math.min(a, b), Math.max(a, b)]) nodes.push({ label: f, parent: i, depth: nodes[i].depth + 1 });
    }
  } else {
    const levels = (Array.isArray(v.levels) ? v.levels : []).slice(0, 3);
    nodes.push({ label: v.root ?? '', parent: -1, depth: 0, path: [] });
    let front = [0];
    levels.forEach((lv, l) => {
      const opts = (Array.isArray(lv && lv.options) ? lv.options : []).slice(0, 4);
      const ch = Array.isArray(lv && lv.chances) ? lv.chances : [];
      const next = [];
      for (const p of front) opts.forEach((o, j) => {
        if (nodes.length > 40) return;
        next.push(nodes.length);
        nodes.push({ label: o, parent: p, depth: l + 1, chance: ch[j], path: [...nodes[p].path, o] });
      });
      front = next;
    });
  }
  nodes.forEach((nd, i) => { nd.kids = nodes.map((m, j) => (m.parent === i ? j : -1)).filter((j) => j >= 0); });
  return nodes;
}

export function draw(ctx) {
  const v = ctx.values, variant = ctx.variant || 'factor';
  const nodes = build(variant, v);
  const down = variant === 'factor';
  const inner = nodes.map((n, i) => (n.kids.length ? i : -1)).filter((i) => i >= 0);
  const opened = new Set(Array.isArray(v.opened) ? v.opened.filter((i) => inner.includes(i)) : inner);
  const showing = nodes.map((n) => true);
  nodes.forEach((n, i) => { if (i && (!showing[n.parent] || !opened.has(n.parent))) showing[i] = false; });
  const depth = Math.max(...nodes.map((n) => n.depth));
  const leaves = [];
  const walk = (i) => { if (!nodes[i].kids.length) leaves.push(i); else nodes[i].kids.forEach(walk); };
  walk(0);
  const levels = Array.isArray(v.levels) ? v.levels : [];
  const ask = Number.isInteger(v.ask) && v.ask > 0 && v.ask < nodes.length ? v.ask : -1;
  const allOpen = inner.every((i) => opened.has(i));
  const readout = down && v.readout !== false && allOpen;
  const outcomes = !down && v.outcomes !== false;
  const NUM = ctx.numeralText ? ctx.numeralText() : 24, LAB = ctx.typeSize ? ctx.typeSize('label') : 16;
  // model space: factor 640 wide, levels down; choice 760 wide, levels across, leaves down
  const W = down ? 640 : 760;
  let sc = 1, ns = 24, fs = 16, H = 300, pos = [], G = {};
  for (let pass = 0; pass < 3; pass++) {
    const nr = ns * 1.05 + 6; // a node's radius (ring) or half height (chip)
    if (down) {
      const lv = Math.max(nr * 2 + 26, 74), top = 10 + nr;
      const span = W - 2 * (nr + 8);
      const gap = Math.max(nr * 2 + 10, Math.min(110, span / Math.max(1, leaves.length - 1)));
      const x0 = W / 2 - gap * (leaves.length - 1) / 2;
      G = { nr, lv, top, foot: top + depth * lv + nr + (v.readout !== false ? ns * 2 + 10 : 0) + 8 };
      H = G.foot;
      pos = nodes.map(() => [0, 0]);
      leaves.forEach((i, j) => { pos[i] = [x0 + j * gap, top + nodes[i].depth * lv]; });
      for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i].kids.length) pos[i] = [nodes[i].kids.reduce((a, k) => a + pos[k][0], 0) / nodes[i].kids.length, top + nodes[i].depth * lv];
    } else {
      const head = levels.some((l) => l && l.name) ? fs * 1.6 + 6 : 4;
      const row = Math.max(ns * 1.5 + 22, 30), outW = outcomes ? Math.max(...leaves.map((i) => String((nodes[i].path || []).join('')).length)) * ns * 0.62 + 30 : 0;
      const colW = (W - 20 - outW - 60) / Math.max(1, depth);
      G = { nr: ns * 0.75 + 4, row, head, colW, outX: 40 + depth * colW + 40 };
      H = head + leaves.length * row + 12;
      pos = nodes.map(() => [0, 0]);
      leaves.forEach((i, j) => { pos[i] = [40 + nodes[i].depth * colW, head + row * (j + 0.5) + 6]; });
      for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i].kids.length) pos[i] = [40 + nodes[i].depth * colW, nodes[i].kids.reduce((a, k) => a + pos[k][1], 0) / nodes[i].kids.length];
    }
    sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
    ns = Math.max(14, NUM / sc); fs = Math.max(13, LAB / sc);
  }

  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-st');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', down ? `a factor tree of ${nodes[0].label}` : `a tree of ${levels.length} choices`);
  const eG = ctx.s('g'), nG = ctx.s('g');
  svg.append(eG, nG);
  const els = [];
  nodes.forEach((nd, i) => {
    if (!showing[i]) return;
    const [x, y] = pos[i];
    if (i) {
      const [px, py] = pos[nd.parent];
      const r0 = down ? G.nr : G.nr * 1.2, r1 = down ? G.nr : G.nr * 1.2;
      const a = Math.atan2(y - py, x - px);
      const e = ctx.s('path', { class: 'ccr-ste', d: `M${px + Math.cos(a) * r0} ${py + Math.sin(a) * r0}L${x - Math.cos(a) * r1} ${y - Math.sin(a) * r1}`, pathLength: 1 });
      ctx.part(e, { name: 'edge', index: i, kind: 'figure' });
      eG.append(e);
      if (nd.chance != null && nd.chance !== '') {
        const mx = (px + x) / 2, my = (py + y) / 2 + (y < py ? -fs * 0.5 : y > py ? fs * 1.1 : -fs * 0.4);
        const t = ctx.s('text', { class: 'ccr-stl', x: mx, y: my, 'font-size': fs, 'text-anchor': 'middle' }, ctx.text(nd.chance));
        ctx.part(t, { name: 'chance', index: i, kind: 'text' });
        eG.append(t);
      }
    }
    if (!down && i === 0 && (nd.label === '' || nd.label == null)) {
      const dot = ctx.s('g', { class: 'ccr-stn' }, ctx.s('circle', { class: 'ccr-stb', cx: x, cy: y, r: 7 }));
      ctx.part(dot, { name: 'node', index: 0, kind: 'figure' });
      nG.append(dot); els[i] = dot;
      return;
    }
    const label = i === ask ? String(v.value ?? '') : String(nd.label);
    const g = ctx.s('g', { class: 'ccr-stn' });
    if (nd.prime && i !== ask) g.dataset.prime = '';
    if (i === ask) g.dataset.ask = '';
    const w = down ? 0 : Math.max(G.nr * 2, label.length * ns * 0.6 + ns * 0.8);
    g.append(down ? ctx.s('circle', { class: 'ccr-stb', cx: x, cy: y, r: G.nr }) : ctx.s('rect', { class: 'ccr-stb', x: x - w / 2, y: y - G.nr, width: w, height: G.nr * 2, rx: G.nr }),
      ctx.s('text', { x, y: y + ns * 0.36, 'font-size': ns, 'text-anchor': 'middle' }, ctx.text(label || ' ')));
    if (!down) g.style.setProperty('--p-radius', `${G.nr}px`);
    ctx.part(g, { name: 'node', index: i, kind: 'figure', data: { value: nd.label, prime: !!nd.prime } });
    if (ctx.asked.includes('pick')) {
      const hr = Math.max(G.nr, (ctx.hitUnits ? ctx.hitUnits() : 52) / (2 * sc));
      const h = ctx.s('circle', { class: 'ccr-sth', cx: x, cy: y, r: hr, 'data-ccr-hit': '', role: 'button', tabindex: '0', 'aria-label': `node ${label}` });
      const go = () => { if (g.dataset.state !== 'disabled' && !g.hasAttribute('data-ccr-judged')) ctx.act('pick', { index: i }); };
      h.addEventListener('click', go);
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.append(h);
    }
    nG.append(g); els[i] = g;
  });
  if (!down) {
    levels.forEach((lv, l) => {
      if (!lv || !lv.name || !nodes.some((n, i) => showing[i] && n.depth === l + 1)) return;
      const t = ctx.s('text', { class: 'ccr-stl', x: 40 + (l + 1) * G.colW, y: fs * 1.1, 'font-size': fs, 'text-anchor': 'middle' }, ctx.text(lv.name));
      ctx.part(t, { name: 'level', index: l, kind: 'text' });
      svg.append(t);
    });
    if (outcomes) leaves.forEach((i, j) => {
      if (!showing[i]) return;
      const t = ctx.s('text', { class: 'ccr-sto', x: G.outX, y: pos[i][1] + ns * 0.36, 'font-size': ns }, ctx.text((nodes[i].path || []).join(v.joiner ?? '')));
      ctx.part(t, { name: 'outcome', index: j, kind: 'text' });
      svg.append(t);
    });
  }
  if (readout) {
    const ps = leaves.map((i) => nodes[i].label).sort((a, b) => a - b);
    const t = ctx.s('text', { class: 'ccr-sto', x: W / 2, y: G.foot - ns * 0.6 - 4, 'font-size': ns, 'text-anchor': 'middle' }, ctx.text(`${nodes[0].label} = ${ps.join(' × ')}`));
    ctx.part(t, { name: 'readout', index: 0, kind: 'text' });
    svg.append(t);
  }
  ctx.el.append(svg);

  return {
    verbs: {
      pick({ index } = {}) { return { value: { index, value: nodes[index] && nodes[index].label }, target: { part: 'node', index } }; },
      key({ value } = {}) { ctx.set({ value: String(value ?? '') }); return { value: { value: String(value ?? '') }, target: { part: 'node', index: ask } }; },
    },
    field: () => ({ part: 'node', index: ask }),
    candidates(verb, ans) {
      if (verb === 'key') { const g = ans && typeof ans === 'object' ? ans.value : ans; return [{ value: String(g) }, { value: String(+g + 1) }]; }
      const right = ans && typeof ans === 'object' ? ans.index : ans;
      return [{ index: right }, ...nodes.map((_, i) => i).filter((i) => i !== right && showing[i]).slice(0, 3).map((index) => ({ index }))];
    },
    reveal(ans) {
      if (ask >= 0 && !Number.isInteger(ans && ans.index)) { ctx.set({ value: String(nodes[ask].label) }); return [{ part: 'node', index: ask }]; }
      const i = ans && typeof ans === 'object' ? ans.index : ans;
      return Number.isInteger(i) ? [{ part: 'node', index: i }] : [];
    },
    moves: {
      // branch: node at splits and its children grow out along their branches.
      async branch(args = {}) {
        const K = kit(ctx);
        let go = [];
        if (Number.isInteger(args.at) && inner.includes(args.at)) go = [args.at];
        else {
          const closed = inner.filter((i) => showing[i] && !opened.has(i));
          const d = Math.min(...closed.map((i) => nodes[i].depth));
          go = closed.filter((i) => nodes[i].depth === d);
        }
        if (!go.length) return;
        ctx.set({ opened: [...opened, ...go] });
        if (K.reduced) return;
        const q = (name, i) => ctx.el.querySelector(`[data-part="${name}"][data-index="${i}"]`);
        const kids = go.flatMap((p) => nodes[p].kids.map((k) => [p, k]));
        await Promise.all(kids.map(([p, k], j) => {
          const e = q('edge', k), n = q('node', k), c = q('chance', k), o = !down && !nodes[k].kids.length ? q('outcome', leaves.indexOf(k)) : null;
          const delay = j * K.D('stagger');
          return Promise.all([
            e && K.done(K.anim(e, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: K.D('draw'), delay, easing: K.E('move') })),
            n && K.arrive(n, pos[p][0] - pos[k][0], pos[p][1] - pos[k][1], { delay, lift: 0 }),
            ...[c, o].filter(Boolean).map((t) => K.typeIn([t], { delay: delay + K.D('draw') })),
          ]);
        }));
        const r = q('readout', 0);
        if (r) await K.typeIn([r]);
      },
    },
  };
}

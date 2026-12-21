// counting - things to count. Variants:
//   counters: count things in rows of perRow.
//   groups:   groups x perGroup things (+ left over), dealt round-robin: thing i goes to group i % groups,
//             so group k holds things k, k + G, k + 2G, ... (the deal's own groups, not screen columns).
// Parts: thing[i] (figure; data { index, group, row }), group[k] (the dashed ring, figure),
//        remainder (the leftover ring and its "n left over" label), count[k] (a numeral under a group,
//        hidden until a step enters it; on counters one count under the rows).
// Drawn 1:1 in its slot (SVG viewBox = the slot box). Thing skins come from packs/materials/things.js.
// Rest looks only (default state, no overlay or flag); every other state paints from --p-* (the matrix).
// Verbs:
//   pick  - tap a thing to select it, tap again to let go. groups: the picks build one group; a pick from
//           another group is judged wrong; the group complete is judged { whole: true, group, count }.
//           counters: pending until want picks (want 0: each pick is judged { count, index }).
//   count - tap each thing in turn; each is numbered; judged { count } when all are counted.
//   deal  - (groups, not dealt) tap a scattered thing: the next one travels to the next group in turn;
//           judged { dealt: true } when every group is full.
// Moves: deal - the scattered things travel one by one into their groups (rings fade in first).
// ten-frame: frames[f] counters in 2 x 5 frame f, filled in reading order (thing indexes run on across frames);
//   frame 0 in the ones hue (blue, as place-value), later frames orange (support). Parts frame[f] (the grid).
//   Move make-ten { at }: counters travel from the next frame into frame `at` until it holds ten (ctx.set).

import { thing } from '../../packs/materials/things.js';
import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-cnt{width:100%;height:100%;overflow:visible}
.ccr-cnt .ccr-thing-face{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-cnt [data-part="thing"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-thing-face{fill:var(--ccr-surface);stroke:var(--ccr-ink);stroke-width:2.5;stroke-dasharray:none}
.ccr-cnt [data-part="thing"][data-skin="dot"][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-thing-face{stroke:var(--h-base)}
.ccr-cnt [data-part="thing"][data-shaded][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-thing-face{fill:var(--h-fill2)}
.ccr-cnt [data-part="thing"][data-skin="dot"][data-shaded][data-state="default"]:not([data-overlay]):not([data-flag]) .ccr-thing-face{fill:var(--h-base)}
.ccr-cnt .ccr-thing-mark{fill:var(--ccr-ink);stroke:none}
.ccr-cnt [data-state="muted"] .ccr-thing-mark,.ccr-cnt [data-state="disabled"] .ccr-thing-mark{fill:var(--ccr-faint)}
.ccr-cnt .ccr-cnt-hit{fill:var(--ccr-surface);fill-opacity:0;stroke:none;cursor:pointer}
.ccr-cnt .ccr-cnt-ring{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-cnt [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-cnt-ring{fill:none;stroke:var(--ccr-muted);stroke-width:1.5;stroke-dasharray:4 5}
.ccr-cnt .ccr-cnt-frame{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-cnt [data-state="default"]:not([data-overlay]):not([data-flag]) > .ccr-cnt-frame{fill:var(--ccr-surface);stroke:var(--ccr-muted);stroke-width:2.5}
.ccr-cnt .ccr-cnt-cells{fill:none;stroke:var(--ccr-muted);stroke-width:1.5;pointer-events:none}
.ccr-cnt .ccr-cnt-label{fill:var(--ccr-muted);stroke:none;font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label);font-family:var(--ccr-font)}
.ccr-cnt .ccr-cnt-count{fill:var(--h-base);stroke:none;font-size:var(--ccr-type-body);font-weight:var(--ccr-w-destination);font-family:var(--ccr-font);font-variant-numeric:tabular-nums}
.ccr-cnt .ccr-cnt-num{fill:var(--ccr-ink);stroke:var(--ccr-surface);stroke-width:4;paint-order:stroke;font-weight:var(--ccr-w-destination);font-family:var(--ccr-font);pointer-events:none}
`;

const PAD = 22; // ring padding round its things
const COUNT_ROW = 40; // room under the rings for a count numeral

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Plan positions (slot units) for every thing, group ring and label. Pure.
 * hit: the band hit size in slot units; asked: true when a learner step taps these things (then the pitch
 * never goes under the hit size). The plan always tries to fit W x H: groups go in rows of groups, each
 * group in columns, and the pitch shrinks (to 24 when nothing is tapped). The runtime's draw-time fit
 * scales whatever is still too big.
 */
const frames = (v) => (Array.isArray(v.frames) && v.frames.length ? v.frames : [7]).map((x) => Math.max(0, Math.min(10, x | 0)));

export function plan(variant, v, W, H, hit, asked = true) {
  const pMin = asked ? Math.max(hit + 6, 40) : 24;
  if (variant === 'counters') {
    const n = v.count, per = Math.max(1, Math.min(v.perRow, n || 1)), rows = Math.max(1, Math.ceil(n / per));
    const p = Math.max(pMin, Math.min(96, (W - 40) / per, (H - COUNT_ROW - 20) / rows));
    const w = per * p, h = rows * p, x0 = (W - w) / 2 + p / 2, y0 = (H - COUNT_ROW - h) / 2 + p / 2;
    const things = Array.from({ length: n }, (_, i) => ({ index: i, group: -1, row: Math.floor(i / per), x: x0 + (i % per) * p, y: y0 + Math.floor(i / per) * p }));
    return { p, r: Math.min(p * 0.33, 34), things, rings: [], counts: [{ x: W / 2, y: y0 - p / 2 + h + 30, text: String(n) }], rest: null };
  }
  if (variant === 'ten-frame') {
    const F = frames(v), n = F.length, gap = 28, vgap = 12;
    let best = null;
    for (let R = 1; R <= n; R++) {
      const C = Math.ceil(n / R);
      const c = Math.min(96, (W - 8 - (C - 1) * gap) / (5 * C), (H - 4 - R * COUNT_ROW - (R - 1) * vgap) / (2 * R));
      if (!best || c > best.c) best = { R, C, c };
    }
    const { R, C } = best, c = Math.max(asked ? hit + 1 : 24, best.c);
    const fw = 5 * c, fh = 2 * c, tw = C * fw + (C - 1) * gap, th = R * (fh + COUNT_ROW) + (R - 1) * vgap;
    const x0 = (W - tw) / 2, y0 = Math.max(2, (H - th) / 2);
    const rings = [], counts = [], things = [];
    let idx = 0;
    F.forEach((m, f) => {
      const x = x0 + (f % C) * (fw + gap), y = y0 + Math.floor(f / C) * (fh + COUNT_ROW + vgap);
      rings.push({ x, y, w: fw, h: fh, c });
      counts.push({ x: x + fw / 2, y: y + fh + 30, text: String(m) });
      for (let j = 0; j < m; j++) things.push({ index: idx++, group: f, row: Math.floor(j / 5), x: x + (j % 5) * c + c / 2, y: y + Math.floor(j / 5) * c + c / 2 });
    });
    return { p: c, r: Math.min(c * 0.36, 34), things, rings, counts, rest: null, cell: (f, j) => ({ x: rings[f].x + (j % 5) * c + c / 2, y: rings[f].y + Math.floor(j / 5) * c + c / 2 }) };
  }
  const G = v.groups, k = v.perGroup, L = v.left;
  const cells = G + (L ? 1 : 0);
  const geo = (p, R, rowsPer) => {
    const pad = Math.max(8, Math.min(PAD, p * 0.35));
    const gap = Math.max(12, Math.min(p * 0.6, 60)), vgap = 12;
    const cols = Math.ceil(k / rowsPer);
    const lrows = Math.max(1, Math.min(L || 1, rowsPer)), lcols = L ? Math.ceil(L / lrows) : 0;
    const colW = cols * p + 2 * pad, lW = lcols * p + 2 * pad, ringH = rowsPer * p + 2 * pad;
    const C = Math.ceil(cells / R);
    const rowW = (r) => { // the width of row r of cells
      const n = Math.min(C, cells - r * C); let w = 0;
      for (let i = 0; i < n; i++) w += (r * C + i < G ? colW : lW);
      return w + (n - 1) * gap;
    };
    let w = 0; for (let r = 0; r < R; r++) w = Math.max(w, rowW(r));
    const h = R * (ringH + COUNT_ROW) + (R - 1) * vgap;
    return { p, R, C, rowsPer, cols, lrows, lcols, pad, gap, vgap, colW, lW, ringH, w, h, rowW };
  };
  let pick = null, least = null;
  for (let p = 96; p >= pMin && !pick; p -= 1) {
    for (let R = 1; R <= cells && !pick; R++) {
      if (R > 1 && Math.ceil(cells / R) === Math.ceil(cells / (R - 1))) continue;
      for (let rowsPer = k; rowsPer >= 1; rowsPer--) {
        if (rowsPer > 1 && Math.ceil(k / rowsPer) === Math.ceil(k / (rowsPer - 1))) continue; // the same columns, shorter
        const g = geo(p, R, rowsPer);
        if (g.w <= W - 8 && g.h <= H - 4) { pick = g; break; }
      }
    }
  }
  if (!pick) {
    for (let R = 1; R <= cells; R++) for (let rowsPer = k; rowsPer >= 1; rowsPer--) {
      const g = geo(pMin, R, rowsPer), over = Math.max(g.w / (W - 8), g.h / (H - 4));
      if (!least || over < least.over) least = { ...g, over };
    }
    pick = least;
  }
  const { p, R, C, rowsPer, lrows, pad, gap, vgap, colW, lW, ringH } = pick;
  const top0 = Math.max(2, (H - pick.h) / 2);
  const things = [], rings = [], counts = [];
  let rest = null;
  for (let r = 0; r < R; r++) {
    const top = top0 + r * (ringH + COUNT_ROW + vgap);
    let x = (W - pick.rowW(r)) / 2;
    for (let i = 0; i < C && r * C + i < cells; i++) {
      const g = r * C + i;
      if (g < G) {
        rings.push({ x, y: top, w: colW, h: ringH });
        counts.push({ x: x + colW / 2, y: top + ringH + 30, text: String(k) });
        for (let j = 0; j < k; j++) {
          const c = Math.floor(j / rowsPer), rr = j % rowsPer;
          things.push({ index: g + j * G, group: g, row: j, x: x + pad + p / 2 + c * p, y: top + pad + p / 2 + rr * p });
        }
        x += colW + gap;
      } else {
        rest = { x, y: top, w: lW, h: lrows * p + 2 * pad, label: `${L} left over` };
        for (let j = 0; j < L; j++) {
          const c = Math.floor(j / lrows), rr = j % lrows;
          things.push({ index: G * k + j, group: -1, row: j, x: x + pad + p / 2 + c * p, y: top + pad + p / 2 + rr * p });
        }
      }
    }
  }
  things.sort((a, b) => a.index - b.index);
  // scattered places for the deal: a jittered grid over the rings' field, seeded by the sizes
  const N = things.length;
  const all = [...rings, ...(rest ? [rest] : [])];
  const fx = Math.min(...all.map((b) => b.x)), fy = Math.min(...all.map((b) => b.y));
  const fw = Math.max(...all.map((b) => b.x + b.w)) - fx, fh = Math.max(...all.map((b) => b.y + b.h)) - fy;
  const sc = Math.max(1, Math.round(Math.sqrt((N * fw) / fh))), sr = Math.ceil(N / sc);
  const cw = fw / sc, ch = fh / sr, rand = rng(N * 31 + G * 7 + k);
  const cellsAt = Array.from({ length: sc * sr }, (_, i) => i);
  for (let i = cellsAt.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cellsAt[i], cellsAt[j]] = [cellsAt[j], cellsAt[i]]; }
  things.forEach((t, i) => {
    const c = cellsAt[i] % sc, r = Math.floor(cellsAt[i] / sc);
    t.sx = fx + cw * (c + 0.5) + (rand() - 0.5) * Math.max(0, cw - p * 0.7) * 0.8;
    t.sy = fy + ch * (r + 0.5) + (rand() - 0.5) * Math.max(0, ch - p * 0.7) * 0.8;
  });
  return { p, r: Math.min(p * 0.37, 34), things, rings, counts, rest };
}

export function draw(ctx) {
  const v = ctx.values;
  const variant = ctx.variant;
  const W = ctx.box.w, H = ctx.box.h;
  const hit = ctx.hitUnits ? ctx.hitUnits() : 56;
  // things are tap targets only when a learner step asks them (pick, count, deal), or with no board to say
  const asked = !Array.isArray(ctx.asked) || ctx.asked.some((x) => ['pick', 'count', 'deal'].includes(x));
  const P = plan(variant, v, W, H, hit, asked);
  const s = ctx.s;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-cnt');
  svg.setAttribute('role', 'img');
  const skin = v.thing || 'dot';
  const G = v.groups || 0;
  const name = { dot: 'dots', cookie: 'cookies', plain: 'things' }[skin];
  const TF = variant === 'ten-frame';
  svg.setAttribute('aria-label', TF ? `${P.things.length} counters in ${P.rings.length} ten-frames`
    : variant === 'groups'
    ? `${P.things.length} ${name} dealt into ${G} groups of ${v.perGroup}${v.left ? `, ${v.left} left over` : ''}`
    : `${v.count} ${name}`);
  let dealt = variant !== 'groups' || v.dealt !== false;
  const shaded = new Set(v.shaded || []);

  // rings first, under the things
  const rings = P.rings.map((b, g) => {
    const node = TF
      ? s('g', {}, s('rect', { class: 'ccr-cnt-frame', x: b.x, y: b.y, width: b.w, height: b.h, rx: 6 }),
        s('path', { class: 'ccr-cnt-cells', d: [1, 2, 3, 4].map((i) => `M${(b.x + i * b.c).toFixed(1)} ${b.y.toFixed(1)}v${b.h.toFixed(1)}`).join('') + `M${b.x.toFixed(1)} ${(b.y + b.c).toFixed(1)}h${b.w.toFixed(1)}` }))
      : s('g', {}, s('rect', { class: 'ccr-cnt-ring', x: b.x, y: b.y, width: b.w, height: b.h, rx: 16 }));
    if (TF) node.style.setProperty('--p-radius', '6px');
    ctx.part(node, { name: TF ? 'frame' : 'group', index: g, kind: 'figure', data: { group: g } });
    svg.append(node);
    return node;
  });
  let restNode = null;
  if (P.rest) {
    const b = P.rest;
    restNode = s('g', {},
      s('rect', { class: 'ccr-cnt-ring', x: b.x, y: b.y, width: b.w, height: b.h, rx: 16 }),
      s('text', { class: 'ccr-cnt-label', x: b.x + b.w / 2, y: b.y + b.h + 24, 'text-anchor': 'middle' }, ctx.text(b.label)));
    ctx.part(restNode, { name: 'remainder', index: 0, kind: 'figure' });
    svg.append(restNode);
  }
  const hidden = (n, out) => { if (out) n.dataset.ccrOut = ''; else delete n.dataset.ccrOut; };
  const ringsShown = (on) => { rings.forEach((n) => hidden(n, !on)); if (restNode) hidden(restNode, !on); };
  ringsShown(dealt);

  const hs = TF ? P.p : Math.max(2 * P.r, Math.min(hit, P.p - 4));
  const things = P.things.map((t) => {
    const g = s('g', { transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`, 'data-skin': skin },
      s('rect', { class: 'ccr-cnt-hit', x: -hs / 2, y: -hs / 2, width: hs, height: hs }),
      ...thing(s, skin, P.r));
    if (shaded.has(t.index) || TF) g.dataset.shaded = '';
    if (TF) g.dataset.hue = t.group ? 'orange' : 'blue';
    g.addEventListener('click', () => ctx.act(mode(), { index: t.index }));
    ctx.part(g, { name: 'thing', index: t.index, kind: 'figure', hit: asked, data: { index: t.index, group: t.group, row: t.row } });
    if (!dealt) g.style.translate = `${(t.sx - t.x).toFixed(1)}px ${(t.sy - t.y).toFixed(1)}px`;
    svg.append(g);
    return { ...t, node: g };
  });
  // count numerals, hidden until a step enters them
  P.counts.forEach((c, k) => {
    const n = s('text', { class: 'ccr-cnt-count', x: c.x, y: c.y, 'text-anchor': 'middle' }, c.text);
    ctx.part(n, { name: 'count', index: k, kind: 'text' });
    n.dataset.ccrOut = '';
    svg.append(n);
  });
  ctx.el.append(svg);

  // ---- learner state ----
  const picked = new Set();
  let building = null; // the group a groups pick is building
  const counted = [];
  let dealtCount = 0; // learner deal: things dealt so far
  const byIndex = (i) => things[i];
  function mode() {
    // which verb a tap means: the deal while undealt, else pick (count is chosen by the step through act)
    return dealt ? (tapVerb || 'pick') : 'deal';
  }
  let tapVerb = null;
  const st = (i, state) => ctx.state({ part: 'thing', index: i }, state);
  const groupOf = (i) => byIndex(i).group;
  const members = (g) => things.filter((t) => t.group === g).map((t) => t.index);

  function pickOne(i) {
    const t = byIndex(i);
    if (!t) return { pending: true, value: {} };
    if (variant !== 'groups') {
      if (picked.has(i)) { picked.delete(i); st(i, 'default'); } else { picked.add(i); st(i, 'selected'); }
      const value = { count: picked.size, indices: [...picked].sort((a, b) => a - b), index: i };
      if (v.want && picked.size < v.want) return { pending: true, value };
      return { value, target: { part: 'thing', index: i } };
    }
    if (picked.has(i)) {
      picked.delete(i); st(i, 'default');
      if (!picked.size) building = null;
      return { pending: true, value: { count: picked.size } };
    }
    if (building === null || t.group === building) {
      if (t.group === -1) return { value: { whole: false, group: -1, index: i }, target: { part: 'thing', index: i } };
      building = t.group; picked.add(i); st(i, 'selected');
      const need = members(building).length;
      const value = { whole: picked.size === need, group: building, count: picked.size, indices: [...picked].sort((a, b) => a - b) };
      if (picked.size < need) return { pending: true, value };
      return { value, target: { part: 'group', index: building } };
    }
    return { value: { whole: false, group: t.group, index: i }, target: { part: 'thing', index: i } };
  }

  function countOne(i) {
    if (!byIndex(i)) return { pending: true, value: {} };
    if (!counted.includes(i)) {
      counted.push(i);
      const t = byIndex(i);
      const num = s('text', { class: 'ccr-cnt-num', x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': Math.max(16, Math.round(P.r * 0.9)) }, String(counted.length));
      t.node.append(num);
    }
    const value = { count: counted.length };
    if (counted.length < things.length) return { pending: true, value };
    return { value, target: { part: 'thing', index: i } };
  }

  async function travel(list) {
    const { reducedMotion, pacing = 1 } = ctx;
    const D = ((ctx.tokens || {}).motion || {}).durations || {};
    const dur = (D.deal || 420) / pacing, gap = (D['deal-gap'] || 220) / pacing;
    if (reducedMotion || !svg.animate) { for (const t of list) t.node.style.translate = ''; return; }
    const anims = list.map((t, k) => {
      const from = t.node.style.translate || '0px 0px';
      t.node.style.translate = '';
      return t.node.animate([{ translate: from }, { translate: '0px 0px' }], { duration: dur, delay: k * gap, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' });
    });
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
  }

  async function showRings() {
    ringsShown(true);
    const { reducedMotion, pacing = 1 } = ctx;
    if (reducedMotion || !svg.animate) return;
    const D = ((ctx.tokens || {}).motion || {}).durations || {};
    await Promise.all([...rings, restNode].filter(Boolean).map((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (D.enter || 340) / pacing, easing: 'ease-out' }).finished.catch(() => {})));
  }

  function dealOne() {
    if (dealt) return { value: { dealt: true } };
    const order = things.filter((t) => t.group >= 0).sort((a, b) => a.index - b.index);
    if (!dealtCount) ringsShown(true);
    const t = order[dealtCount++];
    if (t) travel([t]);
    if (dealtCount < order.length) return { pending: true, value: { dealt: false, count: dealtCount } };
    travel(things.filter((x) => x.group < 0));
    dealt = true; v.dealt = true;
    return { value: { dealt: true }, target: {} };
  }

  return {
    verbs: {
      pick: (d = {}) => {
        tapVerb = 'pick';
        if (Array.isArray(d.indices)) { let r = { pending: true, value: {} }; for (const i of d.indices) { r = pickOne(i); if (!r.pending) break; } return r; }
        return pickOne(d.index);
      },
      count: (d = {}) => {
        tapVerb = 'count';
        if (d.all) { let r; for (const t of things) r = countOne(t.index); return r; }
        return countOne(d.index);
      },
      deal: (d = {}) => {
        if (d.all) { let r; do { r = dealOne(); } while (r.pending); return r; }
        return dealOne();
      },
    },
    reveal: (answer = {}) => {
      if (variant === 'groups' && (answer.whole || answer.group !== undefined)) {
        const g = answer.group !== undefined ? answer.group : building ?? 0;
        for (const i of members(g)) if (!picked.has(i) && byIndex(i).node.dataset.state === 'default') st(i, 'selected');
        return [{ part: 'group', index: g }];
      }
      return [{}];
    },
    candidates: (verb, answer = {}) => {
      if (verb === 'pick' && variant === 'groups') {
        // right: finish the group being built (or the answer's group); wrong: start another group, then stray
        const g = answer.group !== undefined ? answer.group : 0;
        const o = (g + 1) % G;
        const right = { indices: members(building ?? g).filter((i) => !picked.has(i)) };
        return G > 1 ? [right, { index: members(o)[0] }, { index: members(g)[0] }] : [right];
      }
      if (verb === 'pick') {
        const want = v.want || (typeof answer === 'object' ? answer.count : answer) || 1;
        return [{ indices: [...Array(want).keys()] }, { indices: [...Array(Math.min(things.length, want + 1)).keys()].reverse() }];
      }
      if (verb === 'count') return [{ all: true }];
      if (verb === 'deal') return [{ all: true }];
      return [];
    },
    moves: {
      // make-ten: the last counters of the next frame travel (and take this frame's hue) into frame `at` up to ten
      'make-ten': async (args = {}) => {
        if (!TF) return;
        const F = frames(v), at = Math.max(0, Math.min(F.length - 2, Number(args.at ?? 0)));
        const from = F.findIndex((m, f) => f > at && m > 0);
        const n = from < 0 ? 0 : Math.min(10 - F[at], F[from]);
        if (!n) return;
        const end = F.slice(); end[at] += n; end[from] -= n;
        const K = kit(ctx);
        if (!K.reduced) {
          const src = things.filter((t) => t.group === from).slice(-n);
          const goal = things.find((t) => t.group === at);
          const fill = goal ? getComputedStyle(goal.node.querySelector('.ccr-thing-face')).fill : null;
          K.sound('sound:whoosh');
          await Promise.all(src.map((t, j) => {
            const to = P.cell(at, F[at] + j), face = t.node.querySelector('.ccr-thing-face');
            const was = getComputedStyle(face).fill;
            return Promise.all([
              K.done(K.anim(t.node, [{ translate: '0px 0px' }, { translate: `${(to.x - t.x).toFixed(1)}px ${(to.y - t.y).toFixed(1)}px` }],
                { duration: K.D('morph'), delay: j * K.D('stagger'), easing: K.E('move'), fill: 'forwards' })),
              fill ? K.done(K.anim(face, [{ fill: was }, { fill }], { duration: K.D('morph'), delay: j * K.D('stagger'), easing: K.E('move'), fill: 'forwards' })) : null,
            ]);
          }));
          K.sound('sound:drop');
        }
        v.frames = end;
        ctx.set({ frames: end });
      },
      deal: async () => {
        if (dealt) return;
        await showRings();
        await travel(things.filter((t) => t.group >= 0).sort((a, b) => a.index - b.index));
        await travel(things.filter((t) => t.group < 0));
        dealt = true; v.dealt = true;
      },
    },
  };
}

// arrange - things the learner moves. Items are tap pills (control, look pill) in a tray; places are slots
// (surface, look slot: dashed until filled); bins are larger slots that hold many. place: labelled slots in a row;
// sort: bins that hold many; order: numbered slots; match: one slot beside each partner. place may lay its slots
// on a number line (layout line: a slot over each tick) or in the sectors of a circle (layout circle).
// link: things stay put; tap one, then its partner (or drag a line to it), and a link draws between them.
// Partners are words, or fraction bars (partners: bars, each target an a/b).
// reorder: a list the learner sorts by dragging a card (or the arrow keys), then presses Check.
// Drag with pointer events (lift: rises, tilts, held shadow; seat; land), or tap (Enter, Space) to pick and
// tap a place to put it there. A drop on nothing goes home unmarked.
// Parts: tray (surface, bare), item[i] (control, pill; carries the verdict), slot[k], label[k] (text).
// Acts: { item, target } one drop, or { assign: [target per item, -1 = tray] } / { order: [item per slot] } at once.
// With a full answer ({ assign } or { order }) a right drop that does not finish the answer is held (not a try);
// a wrong drop is judged and goes home with its wrong mark kept.

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';

export const css = `
.ccr-arrange{display:flex;flex-direction:column;align-items:center;gap:var(--ccr-space-surface);width:100%}
.ccr-arrange-places{display:flex;justify-content:center;align-items:flex-end;gap:var(--ccr-space-block);flex-wrap:wrap}
.ccr-arrange[data-kind="match"] .ccr-arrange-places{flex-direction:column;align-items:stretch;gap:var(--ccr-space-block)}
.ccr-arrange[data-kind="sort"] .ccr-arrange-places{align-items:stretch}
.ccr-arrange-col{display:flex;flex-direction:column;align-items:center;gap:var(--ccr-space-inner)}
.ccr-arrange-row{display:flex;align-items:center;gap:var(--ccr-space-inner)}
.ccr-arrange-label{margin:0;color:var(--p-text, var(--ccr-body));font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);
  line-height:var(--ccr-line-c-chip);text-align:center;overflow-wrap:break-word}
.ccr-arrange-row .ccr-arrange-label{text-align:left;max-width:calc(var(--ccr-size-option-w) * .8)}
.ccr-arrange-slot{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:var(--ccr-space-tight);position:relative;
  --p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);padding:0;cursor:pointer;
  min-width:var(--ccr-hit);min-height:var(--ccr-hit);margin-bottom:var(--ccr-edge-pill)}
/* a place that holds one thing is the thing's own size: the pill fills it, its edge drawn into the slot's margin */
.ccr-arrange-slot:not([data-bin]) > .ccr-arrange-item{margin-bottom:0}
.ccr-arrange-slot[data-bin]{--p-radius:var(--ccr-radius-shape);margin-bottom:0;flex-direction:column;justify-content:flex-start;align-content:center;gap:var(--ccr-space-inner);
  padding:var(--ccr-space-tight) var(--ccr-space-inner) var(--ccr-space-inner)}
.ccr-arrange-bin{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--ccr-space-inner);min-height:calc(var(--ccr-hit) + var(--ccr-edge-pill))}
.ccr-arrange-slot:focus-visible,.ccr-arrange-tray:focus-visible{outline:var(--ccr-ring-w) solid var(--ccr-ring);outline-offset:var(--ccr-ring-gap)}
.ccr-arrange-tray{display:flex;justify-content:center;align-items:flex-start;flex-wrap:wrap;gap:var(--ccr-space-inner);--p-radius:var(--ccr-radius-shape);
  border-radius:var(--p-radius);min-height:calc(var(--ccr-hit) + var(--ccr-edge-pill));min-width:calc(var(--ccr-hit) * 2)}
.ccr-arrange-item{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-option);border-radius:var(--p-radius);padding:var(--ccr-pad-tap-pill-y) var(--ccr-pad-tap-pill-x);
  min-width:var(--ccr-hit);min-height:var(--ccr-hit);margin-bottom:var(--p-edge-h);touch-action:none;user-select:none;-webkit-user-select:none;
  font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);white-space:nowrap;position:relative}
.ccr-arrange-ghost{display:inline-block;flex:none;visibility:hidden;pointer-events:none}
.ccr-arrange-item[data-held]{z-index:3;rotate:2.5deg;filter:drop-shadow(var(--ccr-shadow-held));cursor:grabbing}
.ccr-arrange-item[data-held="picked"]{translate:0 calc(var(--ccr-space-tight) * -1)}
/* place on a number line: one cell per tick, the slot above, the tick and its number below; the axis runs through the cells */
.ccr-arrange[data-layout="line"] .ccr-arrange-places{flex-wrap:nowrap;gap:0;align-items:stretch;width:100%}
.ccr-arrange[data-layout="line"] .ccr-arrange-col{gap:0;flex:1 1 0;min-width:0}
.ccr-arrange[data-layout="line"] .ccr-arrange-slot{margin-bottom:calc(var(--ccr-space-inner) + var(--ccr-edge-pill))}
.ccr-arrange-tick{align-self:stretch;height:var(--ccr-space-surface);position:relative}
.ccr-arrange-tick::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:var(--ccr-stroke-border) solid var(--ccr-ink);translate:0 -50%}
.ccr-arrange-tick::after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:var(--ccr-stroke-border) solid var(--ccr-ink);translate:-50% 0}
.ccr-arrange[data-layout="line"] .ccr-arrange-label{color:var(--ccr-ink);font-size:var(--ccr-type-numeral);font-weight:var(--ccr-weight-numeral);
  line-height:var(--ccr-line-numeral);margin-top:var(--ccr-space-tight)}
/* place in the sectors of a circle: the circle drawn, a slot at the middle of each sector */
.ccr-arrange[data-layout="circle"]{flex-direction:row;justify-content:center;gap:var(--ccr-space-region)}
.ccr-arrange[data-layout="circle"] .ccr-arrange-places{position:relative;display:block;flex:none}
.ccr-arrange[data-layout="circle"] .ccr-arrange-tray{flex-direction:column;align-items:center;flex-wrap:nowrap;min-width:0}
.ccr-arrange-wheel{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ccr-arrange-wheel path{fill:var(--ccr-surface);stroke:var(--h-base);stroke-width:var(--ccr-stroke-border);vector-effect:non-scaling-stroke;cursor:pointer}
.ccr-arrange[data-layout="circle"] .ccr-arrange-col{position:absolute;translate:-50% -50%;gap:var(--ccr-space-tight)}
.ccr-arrange[data-layout="circle"] .ccr-arrange-label{color:var(--h-text)}
/* link: things on the left, partners on the right, links drawn between */
.ccr-arrange[data-kind="link"]{position:relative;display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center;
  column-gap:calc(var(--ccr-space-region) * 3);row-gap:var(--ccr-space-block)}
.ccr-arrange-links{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:0}
.ccr-arrange-link{fill:none;stroke:var(--h-base);stroke-width:var(--ccr-stroke-emphasis);stroke-linecap:round}
.ccr-arrange-link[data-live]{stroke-dasharray:0.3em 0.45em}
.ccr-arrange[data-kind="link"] .ccr-arrange-item{justify-self:start;z-index:1;min-width:calc(var(--ccr-hit) * 1.6);font-size:var(--ccr-type-numeral);
  font-weight:var(--ccr-weight-numeral);line-height:var(--ccr-line-numeral)}
.ccr-arrange-partner{display:flex;align-items:center;justify-content:center;position:relative;z-index:1;justify-self:end;cursor:pointer;
  --p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);padding:var(--ccr-space-inner) var(--ccr-space-surface);
  min-height:var(--ccr-hit);margin-bottom:var(--p-edge-h);font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip)}
.ccr-arrange-partner:focus-visible{outline:var(--ccr-ring-w) solid var(--ccr-ring);outline-offset:var(--ccr-ring-gap)}
.ccr-arrange-bar{display:block;width:calc(var(--ccr-hit) * 4);height:calc(var(--ccr-hit) * .66);overflow:visible}
.ccr-arrange-bar rect{fill:var(--ccr-surface);stroke:var(--ccr-ink);stroke-width:var(--ccr-stroke-fraction-bar);vector-effect:non-scaling-stroke}
.ccr-arrange-bar rect[data-on]{fill:var(--h-fill2)}
/* reorder: a number per row, the cards beside them, Check under */
.ccr-arrange[data-kind="reorder"]{flex-direction:column;justify-content:center;align-items:center;gap:var(--ccr-space-inner)}
.ccr-arrange[data-kind="reorder"] .ccr-arrange-sort{display:grid;grid-template-columns:auto 1fr;column-gap:var(--ccr-space-inner);row-gap:var(--ccr-space-tight);
  width:min(100%, calc(var(--ccr-size-option-w) * 2.4))}
.ccr-arrange-num{display:flex;align-items:center;justify-content:center;align-self:center;width:var(--ccr-size-letter);aspect-ratio:1;box-sizing:border-box;
  border-radius:var(--ccr-radius-circle);background:var(--ccr-surface2);color:var(--ccr-body);font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
.ccr-arrange-cards{display:grid;grid-template-rows:subgrid;grid-row:1 / -1;grid-column:2;row-gap:var(--ccr-space-tight)}
.ccr-arrange-card.ccr-arrange-item{justify-content:space-between;gap:var(--ccr-space-inner);width:100%;white-space:normal;text-align:left;
  padding:var(--ccr-space-tight) var(--ccr-space-inner);font-size:var(--ccr-type-c-option);font-weight:var(--ccr-weight-c-option);line-height:var(--ccr-line-c-option)}
.ccr-arrange-grip{flex:none;width:0.6em;height:1em;fill:currentColor;opacity:0.7}
.ccr-arrange-card[data-held="drag"]{rotate:1.5deg}
/* too tall for its slot: the rows close up (each card keeps its edge room) and Check comes closer */
.ccr-arrange[data-kind="reorder"][data-tight]{gap:0}
.ccr-arrange[data-kind="reorder"][data-tight] .ccr-arrange-sort,.ccr-arrange[data-kind="reorder"][data-tight] .ccr-arrange-cards{row-gap:0}
.ccr-arrange[data-kind="reorder"][data-tight] .ccr-arrange-check{min-height:var(--ccr-hit);padding-top:0;padding-bottom:0}
.ccr-arrange-check{appearance:none;-webkit-appearance:none;border:0;margin:0 0 var(--p-edge-h);font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);min-width:max(var(--ccr-size-button-min), var(--ccr-hit));
  min-height:max(var(--ccr-size-button-min), var(--ccr-hit));padding:var(--ccr-pad-button-y) var(--ccr-pad-button-x);
  font-size:var(--ccr-type-c-button);font-weight:var(--ccr-weight-c-button);line-height:var(--ccr-line-c-button)}
` + mathsCss;

const VERB = { place: 'place', sort: 'sort', order: 'order', match: 'match' };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function draw(ctx) {
  if (ctx.values.kind === 'link') return drawLink(ctx);
  if (ctx.values.kind === 'reorder') return drawReorder(ctx);
  const { kind = 'place', options = [], targets = [] } = ctx.values;
  const layout = kind === 'place' ? (ctx.values.layout || 'row') : 'row';
  const verb = VERB[kind] || 'place';
  const names = kind === 'order' ? options.map((_, i) => String(i + 1)) : targets;
  const motion = (ctx.tokens.motion || {}).durations || {};
  const calm = () => ctx.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pace = (ms) => ms / (ctx.pacing || 1);

  const root = ctx.h('div', { class: 'ccr-arrange', 'data-kind': kind, 'data-layout': layout });
  const places = ctx.h('div', { class: 'ccr-arrange-places' });
  const tray = ctx.h('div', { class: 'ccr-arrange-tray', role: 'button', tabindex: '0', 'aria-label': 'tray' });
  ctx.part(tray, { name: 'tray', kind: 'surface', look: 'bare' });

  // places: a slot (or a bin) per target
  const slots = [], holds = [];
  names.forEach((name, k) => {
    const slot = ctx.h('div', { class: 'ccr-arrange-slot', role: 'button', tabindex: '0', 'aria-label': ctx.text(name), 'data-k': String(k) });
    const label = ctx.h('p', { class: 'ccr-arrange-label' }, ...mathsInline(ctx, name));
    if (kind === 'sort') {
      slot.dataset.bin = '';
      ctx.part(slot, { name: 'slot', index: k, kind: 'surface', look: 'slot', data: { index: k, label: name } });
      const bin = ctx.h('div', { class: 'ccr-arrange-bin' });
      ctx.part(label, { name: 'label', index: k, kind: 'text' });
      slot.append(label, bin);
      places.append(slot);
      holds.push(bin);
    } else {
      ctx.part(slot, { name: 'slot', index: k, kind: 'surface', look: 'slot', data: { index: k, label: name } });
      ctx.part(label, { name: 'label', index: k, kind: 'text' });
      if (layout === 'line') places.append(ctx.h('div', { class: 'ccr-arrange-col' }, slot, ctx.h('span', { class: 'ccr-arrange-tick', 'aria-hidden': 'true' }), label));
      else if (layout === 'circle') places.append(ctx.h('div', { class: 'ccr-arrange-col', 'data-k': String(k) }, slot, label));
      else places.append(kind === 'match' ? ctx.h('div', { class: 'ccr-arrange-row' }, slot, label) : ctx.h('div', { class: 'ccr-arrange-col' }, label, slot));
      holds.push(slot);
    }
    slots.push(slot);
  });

  // items: tap pills in the tray
  const items = options.map((text, i) => {
    const b = ctx.h('button', { class: 'ccr-arrange-item', type: 'button', 'data-i': String(i) }, ...mathsInline(ctx, text));
    ctx.part(b, { name: 'item', index: i, kind: 'control', look: 'pill', hit: true, data: { index: i, label: text } });
    tray.append(b);
    return b;
  });
  // the circle: a sector per target, its slot at the middle of the sector (drop on the sector or the slot)
  if (layout === 'circle') {
    const n = names.length, R = 50, r0 = n === 1 ? 0 : (n === 2 ? 0.5 : 0.58) * R;
    const svg = ctx.s('svg', { class: 'ccr-arrange-wheel', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    const P = (a, r) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
    names.forEach((_, k) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / n, b = a + (2 * Math.PI) / n;
      const d = n === 1 ? `M50 0 A50 50 0 1 1 49.99 0Z` : `M50 50 L${P(a, R)} A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(b, R)}Z`;
      svg.append(ctx.s('path', { d, 'data-sector': String(k), 'data-ccr-hit': '' }));
      const m = (a + b) / 2, col = places.querySelector(`.ccr-arrange-col[data-k="${k}"]`);
      col.style.left = `${50 + r0 * Math.cos(m)}%`;
      col.style.top = `${50 + r0 * Math.sin(m)}%`;
    });
    places.prepend(svg);
  }
  root.append(places, tray);
  ctx.el.append(root);

  // one size for every place: a slot is the widest item by the tallest; a bin is roomier
  const widest = Math.max(...items.map((b) => b.offsetWidth), 0);
  const tallest = Math.max(...items.map((b) => b.offsetHeight), 0);
  if (kind !== 'sort') slots.forEach((s) => { s.style.minWidth = `${widest}px`; s.style.minHeight = `${tallest}px`; });
  else slots.forEach((s) => { s.style.minWidth = `${Math.max(widest + 28, 160)}px`; });
  // Nothing moves but the thing dragged: an empty place already has the size it has when filled (measured with
  // each item in it), and an item that leaves the tray leaves a hidden ghost of its size, so the tray, the other
  // items and the board stay where they are.
  const unit = (ctx.el.offsetWidth && ctx.el.getBoundingClientRect().width / ctx.el.offsetWidth) || 1; // screen px per board px
  if (layout === 'circle') {
    const cell = Math.max(...slots.map((sl) => sl.parentElement.getBoundingClientRect().width / unit), 0);
    const side = Math.round(Math.min(Math.max(cell * (names.length > 4 ? 4.2 : 3.8), 320), 360));
    places.style.width = `${side}px`;
    places.style.height = `${side}px`;
  }
  const ghosts = items.map((b) => {
    const mb = parseFloat((ctx.el.ownerDocument.defaultView || window).getComputedStyle(b).marginBottom) || 0;
    const g = ctx.h('span', { class: 'ccr-arrange-ghost', 'aria-hidden': 'true' });
    const r = b.getBoundingClientRect();
    g.style.width = `${r.width / unit}px`;
    g.style.height = `${r.height / unit + mb}px`;
    return g;
  });

  let done = false, picked = null;
  const where = (i) => { const h = items[i].parentElement; const k = holds.indexOf(h); return k; };
  const assign = () => items.map((_, i) => where(i));
  const orderNow = () => slots.map((_, k) => { const it = holds[k].querySelector('.ccr-arrange-item'); return it ? Number(it.dataset.i) : -1; });
  const scaleOf = (el) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1);

  // move an item to a new parent, gliding from where it shows now (FLIP); shake first when refused
  function moveTo(i, parent, { shake = false } = {}) {
    const el = items[i];
    const sc = scaleOf(el);
    const a = el.getBoundingClientRect();
    el.style.translate = '';
    delete el.dataset.held;
    // home is the item's own ghost in the tray (the tray keeps its order and its size)
    const ghost = ghosts[i];
    if (parent === tray) { if (ghost.parentElement === tray) ghost.replaceWith(el); else if (el.parentElement !== tray) tray.append(el); }
    else { if (el.parentElement === tray) el.replaceWith(ghost); parent.append(el); }
    const b = el.getBoundingClientRect();
    const dx = (a.left - b.left) / sc, dy = (a.top - b.top) / sc;
    if (calm() || !el.animate || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !shake)) return;
    const at = (x, y) => ({ translate: `${x}px ${y}px` });
    const frames = shake
      ? [at(dx, dy), at(dx - 3, dy), at(dx + 3, dy), at(dx - 2, dy), at(dx, dy), { ...at(0, 0), offset: 1 }]
      : [at(dx, dy), at(0, 0)];
    if (shake) frames.forEach((f, j) => { if (j < 5) f.offset = j * 0.08; });
    el.animate(frames, { duration: pace(shake ? (motion.morph || 600) : (motion.enter || 340)), easing: 'cubic-bezier(.65,0,.35,1)' });
  }
  // a place that holds one thing sends what it held home
  function seat(i, k) {
    if (k < 0) { moveTo(i, tray); return; }
    if (kind !== 'sort') for (const other of [...holds[k].querySelectorAll('.ccr-arrange-item')]) if (other !== items[i]) moveTo(Number(other.dataset.i), tray);
    moveTo(i, holds[k]);
  }
  function lift(i, on) {
    if (picked !== null && items[picked]) delete items[picked].dataset.held;
    picked = on ? i : null;
    if (on) items[i].dataset.held = 'picked';
  }

  async function drop(i, k) {
    lift(i, false);
    if (k < 0) { moveTo(i, tray); return; } // a drop on nothing (or the tray) goes home unmarked
    const r = await ctx.act(verb, { item: i, target: k });
    if (r === null) seat(i, k); // no question open: free arranging
  }

  // pointer drag; a short press is a tap (pick, then tap a place)
  let drag = null, eatClick = false;
  const over = (x, y, i) => {
    for (const el of ctx.el.ownerDocument.elementsFromPoint(x, y)) {
      if (el.closest('.ccr-arrange-item') === items[i]) continue;
      const s = el.closest('.ccr-arrange-slot');
      if (s && slots.includes(s)) return slots.indexOf(s);
      const sec = el.closest && el.closest('[data-sector]');
      if (sec && root.contains(sec)) return Number(sec.dataset.sector);
      if (el.closest('.ccr-arrange-tray') === tray) return -1;
    }
    return -2;
  };
  const hover = (k) => slots.forEach((s, j) => {
    const on = j === k;
    if (on && s.dataset.state === 'default' && !(s.dataset.overlay || '').includes('emphasis')) { ctx.state({ part: 'slot', index: j }, 'emphasis'); s.dataset.hover = ''; }
    if (!on && s.hasAttribute('data-hover')) { ctx.state({ part: 'slot', index: j }, 'default'); delete s.dataset.hover; }
  });
  items.forEach((el, i) => {
    el.addEventListener('pointerdown', (e) => {
      if (done || e.button > 0) return;
      drag = { i, x: e.clientX, y: e.clientY, moved: false, sc: scaleOf(el) };
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.i !== i) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { lift(i, false); el.dataset.held = 'drag'; drag.moved = true; }
      el.style.translate = `${dx / drag.sc}px ${dy / drag.sc}px`;
      hover(over(e.clientX, e.clientY, i));
    });
    const end = (e) => {
      if (!drag || drag.i !== i) return;
      const d = drag;
      drag = null;
      if (!d.moved) return; // a tap: the click handler picks
      eatClick = true; // the click that may follow a drag is not a tap
      setTimeout(() => { eatClick = false; }, 0);
      hover(-2);
      const k = over(e.clientX, e.clientY, i);
      drop(i, k >= 0 ? k : -1);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', (e) => { if (drag && drag.i === i) { drag = null; hover(-2); moveTo(i, el.parentElement); } });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (eatClick) { eatClick = false; return; }
      if (done) return;
      if (picked !== null && picked !== i && el.parentElement !== tray) { drop(picked, holds.indexOf(el.parentElement)); return; } // tap a placed thing: put the picked one there
      lift(i, picked !== i);
    });
  });
  const place = (k) => () => { if (picked !== null && !done) drop(picked, k); };
  slots.forEach((s, k) => {
    s.addEventListener('click', place(k));
    s.addEventListener('keydown', (e) => { if (e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); place(k)(); } });
  });
  root.querySelectorAll('[data-sector]').forEach((sec) => sec.addEventListener('click', place(Number(sec.dataset.sector))));
  tray.addEventListener('click', place(-1));
  tray.addEventListener('keydown', (e) => { if (e.target === tray && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); place(-1)(); } });

  // the answer as a target per item (-1: stays in the tray)
  const wantOf = (a) => {
    if (!isObj(a)) return null;
    if (Array.isArray(a.assign)) return a.assign;
    if (Array.isArray(a.order)) { const w = items.map(() => -1); a.order.forEach((it, k) => { if (it >= 0) w[it] = k; }); return w; }
    return null;
  };
  const valueNow = (extra = {}) => ({ ...extra, assign: assign(), ...(kind === 'order' ? { order: orderNow() } : {}) });

  // Interaction hint (base/hints.json): a grey copy of item args.index (default 0) rides into place args.slot
  // (default 0), which is outlined as it lands. The author names an item and place that are not the answer.
  const hint = (args = {}, g) => {
    const q = (n, i) => ctx.el.querySelector(`[data-part="${n}"][data-index="${i}"]`) || ctx.el.querySelectorAll(`[data-part="${n}"]`)[i];
    const item = q('item', args.index ?? 0), slot = q('slot', args.slot ?? 0);
    return item && slot ? g.gesture('drag', slot, { from: item }) : null;
  };

  return {
    hint,
    verbs: Object.fromEntries([[verb, (d = {}, { expect } = {}) => {
      const want = wantOf(expect && expect.answer);
      const full = Array.isArray(d.assign) || Array.isArray(d.order);
      if (full) {
        const w = wantOf(d);
        w.forEach((k, i) => seat(i, k));
        const bad = want ? w.findIndex((k, i) => k !== want[i]) : -1;
        return { value: valueNow(), target: { part: 'item', index: bad >= 0 ? bad : w.findIndex((k) => k >= 0) } };
      }
      const { item, target } = d;
      seat(item, target);
      const value = valueNow({ item, target, label: options[item] });
      if (want && want[item] === target && !want.every((k, i) => where(i) === k)) return { pending: true, value };
      return { value, target: { part: 'item', index: item } };
    }]]),
    judged: ({ right, target }) => {
      const i = target && target.index;
      if (right) {
        done = true;
        items.forEach((el, j) => { if (where(j) >= 0) ctx.state({ part: 'item', index: j }, 'correct'); });
        return;
      }
      if (i === undefined || i < 0 || !items[i]) return;
      delete items[i].dataset.ccrJudged; // it goes home and stays live for the next try, its wrong mark kept
      moveTo(i, tray, { shake: true });
    },
    candidates: (v, answer) => {
      const want = wantOf(answer);
      if (!want) {
        const a = isObj(answer) ? answer : {};
        const wrong = names.map((_, k) => k).filter((k) => k !== a.target).slice(0, 3).map((k) => ({ item: a.item, target: k }));
        return [{ item: a.item, target: a.target }, ...wrong];
      }
      const wrong = [];
      want.forEach((k, i) => names.forEach((_, j) => { if (j !== k && wrong.length < 3 && !wrong.some((w) => w.item === i)) wrong.push({ item: i, target: j }); }));
      return [{ assign: want }, ...wrong];
    },
    reveal: (answer) => {
      done = true;
      const want = wantOf(answer) || (isObj(answer) ? items.map((_, i) => (i === answer.item ? answer.target : where(i))) : null);
      if (!want) return [];
      want.forEach((k, i) => seat(i, k));
      return want.map((k, i) => (k >= 0 ? { part: 'item', index: i } : null)).filter(Boolean);
    },
  };
}

// ---- shared by link and reorder ----
const motionOf = (ctx) => {
  const m = (ctx.tokens.motion || {}).durations || {};
  const calm = () => ctx.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  return { m, calm, pace: (ms) => ms / (ctx.pacing || 1) };
};
const scaleOf = (el) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1);
const assignOf = (a, n) => {
  if (!isObj(a)) return null;
  if (Array.isArray(a.assign)) return a.assign;
  if (Array.isArray(a.order)) { const w = Array.from({ length: n }, () => -1); a.order.forEach((it, k) => { if (it >= 0) w[it] = k; }); return w; }
  return null;
};
const shakeFrames = [{ translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '-2px 0' }, { translate: '0 0' }];
const GRIP = ['3 4', '9 4', '3 10', '9 10', '3 16', '9 16'];

// a/b drawn as a bar of b equal cells, a of them shaded
function bar(ctx, str) {
  const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(String(str));
  if (!m || +m[2] < 1 || +m[2] > 12) return null;
  const a = +m[1], b = +m[2], W = 200, H = 34;
  const svg = ctx.s('svg', { class: 'ccr-arrange-bar', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${a} of ${b} equal parts shaded` });
  for (let i = 0; i < b; i++) {
    const r = ctx.s('rect', { x: String((i * W) / b), y: '0', width: String(W / b), height: String(H) });
    if (i < a) r.setAttribute('data-on', '');
    svg.append(r);
  }
  return svg;
}

// link: tap a thing, then its partner (or drag a line from the thing to the partner); a link draws between them.
// Right: it stays. Wrong: both shake and the link pulls back. Parts: item[i] (control, pill), slot[k] (surface, tappable).
function drawLink(ctx) {
  const { options = [], targets = [], partners = 'words' } = ctx.values;
  const { m: motion, calm, pace } = motionOf(ctx);
  const root = ctx.h('div', { class: 'ccr-arrange', 'data-kind': 'link' });
  const layer = ctx.s('svg', { class: 'ccr-arrange-links', 'aria-hidden': 'true' });
  root.append(layer);
  const rows = Math.max(options.length, targets.length);
  const items = options.map((text, i) => {
    const b = ctx.h('button', { class: 'ccr-arrange-item', type: 'button', 'data-i': String(i) }, ...mathsInline(ctx, text));
    b.style.gridColumn = '1';
    b.style.gridRow = String(i + 1);
    ctx.part(b, { name: 'item', index: i, kind: 'control', look: 'pill', hit: true, data: { index: i, label: text } });
    return b;
  });
  const slots = targets.map((text, k) => {
    const pic = partners === 'bars' ? bar(ctx, text) : null;
    const p = ctx.h('div', { class: 'ccr-arrange-partner', role: 'button', tabindex: '0', 'aria-label': pic ? pic.getAttribute('aria-label') : ctx.text(text), 'data-k': String(k) },
      ...(pic ? [pic] : mathsInline(ctx, text)));
    p.style.gridColumn = '2';
    p.style.gridRow = String(k + 1);
    ctx.part(p, { name: 'slot', index: k, kind: 'surface', look: 'tappable', hit: true, data: { index: k, label: text } });
    return p;
  });
  root.append(...items, ...slots);
  root.style.gridTemplateRows = `repeat(${rows}, auto)`;
  ctx.el.append(root);

  const linkOf = options.map(() => -1);
  const paths = options.map(() => null);
  let done = false, picked = null, live = null;
  const local = (el, side) => {
    const R = root.getBoundingClientRect(), r = el.getBoundingClientRect(), k = scaleOf(root);
    return [((side === 'right' ? r.right : r.left) - R.left) / k, (r.top + r.height / 2 - R.top) / k];
  };
  const curve = ([x1, y1], [x2, y2]) => { const mx = (x1 + x2) / 2; return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`; };
  const pathFor = (i) => {
    const k = linkOf[i];
    if (k < 0) { if (paths[i]) { paths[i].remove(); paths[i] = null; } return; }
    if (!paths[i]) { paths[i] = ctx.s('path', { class: 'ccr-arrange-link' }); layer.append(paths[i]); }
    paths[i].setAttribute('d', curve(local(items[i], 'right'), local(slots[k], 'left')));
  };
  const redraw = () => items.forEach((_, i) => pathFor(i));
  if (typeof ResizeObserver === 'function') new ResizeObserver(redraw).observe(root);

  // one link per thing and one per partner: a new link to a taken partner frees the old one
  function setLink(i, k, { grow = true } = {}) {
    if (k >= 0) linkOf.forEach((kk, j) => { if (kk === k && j !== i) { linkOf[j] = -1; pathFor(j); } });
    linkOf[i] = k;
    pathFor(i);
    const p = paths[i];
    if (p && grow && !calm() && p.animate) {
      const L = p.getTotalLength ? p.getTotalLength() : 0;
      if (L) p.animate([{ strokeDasharray: `0 ${L}` }, { strokeDasharray: `${L} 0` }], { duration: pace(motion.enter || 340), easing: 'ease-out' });
    }
  }
  function unlink(i) {
    const p = paths[i], k = linkOf[i];
    linkOf[i] = -1;
    paths[i] = null;
    const shake = (el) => !calm() && el.animate && el.animate(shakeFrames, { duration: pace(motion.morph || 600) * 0.6, easing: 'ease-in-out' });
    shake(items[i]);
    if (k >= 0) shake(slots[k]);
    if (!p) return;
    const L = p.getTotalLength ? p.getTotalLength() : 0;
    if (calm() || !p.animate || !L) { p.remove(); return; }
    p.animate([{ strokeDasharray: `${L} 0` }, { strokeDasharray: `0 ${L}` }], { duration: pace(motion.morph || 600), easing: 'ease-in', fill: 'forwards' }).finished.then(() => p.remove(), () => p.remove());
  }
  const pick = (i) => {
    if (picked !== null) delete items[picked].dataset.held;
    picked = picked === i ? null : i;
    if (picked !== null) items[picked].dataset.held = 'picked';
  };
  async function tryLink(i, k) {
    if (picked !== null) delete items[picked].dataset.held;
    picked = null;
    const r = await ctx.act('match', { item: i, target: k });
    if (r === null) setLink(i, k); // no question open: free linking
  }

  // pointer: a drag from a thing draws a live line; released on a partner, it links; a short press is a tap
  const over = (x, y) => {
    for (const el of ctx.el.ownerDocument.elementsFromPoint(x, y)) { const p = el.closest('.ccr-arrange-partner'); if (p && slots.includes(p)) return slots.indexOf(p); }
    return -1;
  };
  let drag = null, eatClick = false;
  items.forEach((el, i) => {
    el.addEventListener('pointerdown', (e) => { if (done || e.button > 0) return; drag = { i, x: e.clientX, y: e.clientY, moved: false }; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.i !== i) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.moved = true;
      if (!live) { live = ctx.s('path', { class: 'ccr-arrange-link', 'data-live': '' }); layer.append(live); }
      const R = root.getBoundingClientRect(), k = scaleOf(root);
      live.setAttribute('d', curve(local(el, 'right'), [(e.clientX - R.left) / k, (e.clientY - R.top) / k]));
      const t = over(e.clientX, e.clientY);
      slots.forEach((s, j) => {
        const on = j === t && s.dataset.state === 'default';
        if (on && !s.hasAttribute('data-hover')) { ctx.state({ part: 'slot', index: j }, 'emphasis'); s.dataset.hover = ''; }
        if (!on && s.hasAttribute('data-hover')) { ctx.state({ part: 'slot', index: j }, 'default'); delete s.dataset.hover; }
      });
    });
    const end = (e, cancel) => {
      if (!drag || drag.i !== i) return;
      const d = drag;
      drag = null;
      if (live) { live.remove(); live = null; }
      slots.forEach((s, j) => { if (s.hasAttribute('data-hover')) { ctx.state({ part: 'slot', index: j }, 'default'); delete s.dataset.hover; } });
      if (!d.moved || cancel) return;
      eatClick = true;
      setTimeout(() => { eatClick = false; }, 0);
      const k = over(e.clientX, e.clientY);
      if (k >= 0) tryLink(i, k);
    };
    el.addEventListener('pointerup', (e) => end(e, false));
    el.addEventListener('pointercancel', (e) => end(e, true));
    el.addEventListener('click', (e) => { e.stopPropagation(); if (eatClick) { eatClick = false; return; } if (!done) pick(i); });
  });
  slots.forEach((s, k) => {
    const go = () => { if (picked !== null && !done) tryLink(picked, k); };
    s.addEventListener('click', go);
    s.addEventListener('keydown', (e) => { if (e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(); } });
  });

  const valueNow = (extra = {}) => ({ ...extra, assign: [...linkOf] });
  return {
    hint: (args = {}, g) => {
      const item = items[args.index ?? 0], slot = slots[args.slot ?? 0];
      return item && slot ? g.gesture('drag', slot, { from: item }) : null;
    },
    verbs: {
      match: (d = {}, { expect } = {}) => {
        const want = assignOf(expect && expect.answer, options.length);
        if (Array.isArray(d.assign)) {
          d.assign.forEach((k, i) => setLink(i, k));
          const bad = want ? d.assign.findIndex((k, i) => k !== want[i]) : -1;
          return { value: valueNow(), target: { part: 'item', index: bad >= 0 ? bad : d.assign.findIndex((k) => k >= 0) } };
        }
        const { item, target } = d;
        setLink(item, target);
        const value = valueNow({ item, target, label: options[item] });
        if (want && want[item] === target && !want.every((k, i) => linkOf[i] === k)) {
          ctx.state({ part: 'item', index: item }, 'correct');
          ctx.state({ part: 'slot', index: target }, 'correct');
          return { pending: true, value };
        }
        return { value, target: { part: 'item', index: item } };
      },
    },
    judged: ({ right, target }) => {
      if (right) {
        done = true;
        linkOf.forEach((k, i) => { if (k >= 0) { ctx.state({ part: 'item', index: i }, 'correct'); ctx.state({ part: 'slot', index: k }, 'correct'); } });
        return;
      }
      const i = target && target.index;
      if (i === undefined || i < 0 || !items[i]) return;
      delete items[i].dataset.ccrJudged; // it stays live for the next try, its wrong mark kept
      unlink(i);
    },
    candidates: (v, answer) => {
      const want = assignOf(answer, options.length);
      if (!want) return [];
      const wrong = [];
      want.forEach((k, i) => targets.forEach((_, j) => { if (j !== k && wrong.length < 3 && !wrong.some((w) => w.item === i)) wrong.push({ item: i, target: j }); }));
      return [{ assign: want }, ...wrong];
    },
    reveal: (answer) => {
      done = true;
      const want = assignOf(answer, options.length);
      if (!want) return [];
      want.forEach((k, i) => setLink(i, k));
      return want.map((k, i) => (k >= 0 ? { part: 'item', index: i } : null)).filter(Boolean);
    },
  };
}

// reorder: cards the learner puts in order. Drag a card (it lifts and tilts, the others make room) or move a focused
// card with the arrow keys; Check sends the order. Parts: item[i] (control, pill; i is the option's index), check.
function drawReorder(ctx) {
  const { options = [] } = ctx.values;
  const { m: motion, calm, pace } = motionOf(ctx);
  const root = ctx.h('div', { class: 'ccr-arrange', 'data-kind': 'reorder' });
  const sort = ctx.h('div', { class: 'ccr-arrange-sort' });
  const cards = ctx.h('div', { class: 'ccr-arrange-cards', role: 'list' });
  options.forEach((_, k) => {
    const n = ctx.h('span', { class: 'ccr-arrange-num', 'aria-hidden': 'true' }, String(k + 1));
    n.style.gridColumn = '1';
    n.style.gridRow = String(k + 1);
    sort.append(n);
  });
  const items = options.map((text, i) => {
    const grip = ctx.s('svg', { class: 'ccr-arrange-grip', viewBox: '0 0 12 20', 'aria-hidden': 'true' }, ...GRIP.map((c) => { const [x, y] = c.split(' '); return ctx.s('circle', { cx: x, cy: y, r: '1.7' }); }));
    const b = ctx.h('button', { class: 'ccr-arrange-item ccr-arrange-card', type: 'button', role: 'listitem', 'data-i': String(i),
      'aria-description': 'Arrow keys move it up or down.' }, ctx.h('span', {}, ...mathsInline(ctx, text)), grip);
    ctx.part(b, { name: 'item', index: i, kind: 'control', look: 'pill', hit: true, data: { index: i, label: text } });
    cards.append(b);
    return b;
  });
  cards.style.gridRow = `1 / ${options.length + 1}`;
  sort.append(cards);
  const check = ctx.h('button', { class: 'ccr-arrange-check', type: 'button' }, ctx.text('Check'));
  ctx.part(check, { name: 'check', kind: 'control', look: 'button-primary', hit: true });
  root.append(sort, check);
  ctx.el.append(root);
  // Check stays under the list: when the two are taller than the slot, close the rows up
  if (ctx.box && ctx.box.h && root.offsetHeight > ctx.box.h) root.setAttribute('data-tight', '');

  let done = false;
  const now = () => [...cards.children].map((c) => Number(c.dataset.i));
  // move a card to position j; the others glide to their new rows (FLIP)
  function shift(b, j) {
    const list = [...cards.children], first = new Map(list.map((x) => [x, x.getBoundingClientRect()]));
    cards.insertBefore(b, list.filter((x) => x !== b)[j] || null);
    if (calm()) return;
    const k = scaleOf(cards);
    [...cards.children].forEach((x) => {
      if (x === b || !x.animate) return;
      const f = first.get(x), n = x.getBoundingClientRect(), dy = (f.top - n.top) / k;
      if (Math.abs(dy) > 0.5) x.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: pace(motion.enter || 340) * 0.6, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  const fresh = (b) => { if (b.dataset.state !== 'default') ctx.state({ part: 'item', index: Number(b.dataset.i) }, 'default'); };
  function arrange(order) { order.forEach((i, j) => { if (items[i] && [...cards.children].indexOf(items[i]) !== j) shift(items[i], j); }); }

  items.forEach((b) => {
    let drag = null;
    b.addEventListener('keydown', (e) => {
      const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
      if (!d || done) return;
      e.preventDefault();
      const i = [...cards.children].indexOf(b), j = Math.max(0, Math.min(items.length - 1, i + d));
      if (i === j) return;
      fresh(b);
      shift(b, j);
      b.focus();
      ctx.sound && ctx.sound('tick');
    });
    b.addEventListener('pointerdown', (e) => {
      if (done || e.button > 0) return;
      b.setPointerCapture?.(e.pointerId);
      drag = { sx: e.clientX, sy: e.clientY, k: scaleOf(b), moved: false };
    });
    b.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      if (!drag.moved) { drag.moved = true; b.dataset.held = 'drag'; fresh(b); }
      b.style.translate = `0 ${(e.clientY - drag.sy) / drag.k}px`;
      const others = [...cards.children].filter((x) => x !== b);
      const j = others.filter((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2 < e.clientY; }).length;
      if (j !== [...cards.children].indexOf(b)) {
        const before = b.getBoundingClientRect();
        shift(b, j);
        const after = b.getBoundingClientRect();
        drag.sy += after.top - before.top;
        b.style.translate = `0 ${(e.clientY - drag.sy) / drag.k}px`;
        ctx.sound && ctx.sound('tick');
      }
    });
    const up = () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      delete b.dataset.held;
      if (!d.moved) return;
      const y = parseFloat((b.style.translate || '0 0').split(' ')[1]) || 0;
      b.style.translate = '';
      if (!calm() && b.animate && Math.abs(y) > 0.5) b.animate([{ translate: `0 ${y}px` }, { translate: '0 0' }], { duration: pace(motion.enter || 340) * 0.6, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
  });
  check.addEventListener('click', () => { if (!done) ctx.act('order', { order: now() }); });

  const valueNow = () => { const o = now(); return { order: o, assign: assignOf({ order: o }, options.length) }; };
  return {
    hint: (args = {}, g) => {
      const item = items[args.index ?? 0], to = [...cards.children][args.slot ?? 0];
      return item && to ? g.gesture('drag', to, { from: item }) : null;
    },
    verbs: {
      order: (d = {}, { expect } = {}) => {
        if (Array.isArray(d.order)) arrange(d.order);
        const want = expect && isObj(expect.answer) && Array.isArray(expect.answer.order) ? expect.answer.order : null;
        const o = now(), bad = want ? o.findIndex((it, j) => it !== want[j]) : -1;
        return { value: valueNow(), target: { part: 'item', index: bad >= 0 ? o[bad] : o[0] } };
      },
    },
    judged: ({ right }) => {
      if (!right) return; // the card in the wrong place keeps its mark until it is moved
      done = true;
      items.forEach((_, i) => ctx.state({ part: 'item', index: i }, 'correct'));
      ctx.state({ part: 'check' }, 'disabled');
    },
    candidates: (v, answer) => {
      const want = isObj(answer) && Array.isArray(answer.order) ? answer.order : null;
      if (!want || want.length < 2) return [];
      const sw = (a, b) => { const o = [...want]; [o[a], o[b]] = [o[b], o[a]]; return { order: o }; };
      return [{ order: want }, sw(0, 1), sw(want.length - 2, want.length - 1)];
    },
    reveal: (answer) => {
      done = true;
      if (isObj(answer) && Array.isArray(answer.order)) arrange(answer.order);
      return items.map((_, i) => ({ part: 'item', index: i }));
    },
  };
}

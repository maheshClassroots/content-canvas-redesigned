// arrange - things the learner moves. Items are tap pills (control, look pill) in a tray; places are slots
// (surface, look slot: dashed until filled); bins are larger slots that hold many. place: labelled slots in a row;
// sort: bins that hold many; order: numbered slots; match: one slot beside each partner.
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
.ccr-arrange[data-kind="match"] .ccr-arrange-places{flex-direction:column;align-items:stretch;gap:var(--ccr-space-inner)}
.ccr-arrange[data-kind="sort"] .ccr-arrange-places{align-items:stretch}
.ccr-arrange-col{display:flex;flex-direction:column;align-items:center;gap:var(--ccr-space-inner)}
.ccr-arrange-row{display:flex;align-items:center;gap:var(--ccr-space-inner)}
.ccr-arrange-label{margin:0;color:var(--p-text, var(--ccr-body));font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);
  line-height:var(--ccr-line-c-chip);text-align:center;overflow-wrap:break-word}
.ccr-arrange-row .ccr-arrange-label{text-align:left;max-width:calc(var(--ccr-size-option-w) * .8)}
.ccr-arrange-slot{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:var(--ccr-space-tight);position:relative;
  --p-radius:var(--ccr-radius-row);border-radius:var(--p-radius);padding:var(--ccr-space-tight);cursor:pointer;
  min-height:calc(var(--ccr-hit) + var(--ccr-space-tight) * 2 + var(--ccr-edge-pill))}
.ccr-arrange-slot[data-bin]{--p-radius:var(--ccr-radius-shape);flex-direction:column;justify-content:flex-start;align-content:center;gap:var(--ccr-space-inner);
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
` + mathsCss;

const VERB = { place: 'place', sort: 'sort', order: 'order', match: 'match' };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function draw(ctx) {
  const { kind = 'place', options = [], targets = [] } = ctx.values;
  const verb = VERB[kind] || 'place';
  const names = kind === 'order' ? options.map((_, i) => String(i + 1)) : targets;
  const motion = (ctx.tokens.motion || {}).durations || {};
  const calm = () => ctx.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pace = (ms) => ms / (ctx.pacing || 1);

  const root = ctx.h('div', { class: 'ccr-arrange', 'data-kind': kind });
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
      places.append(kind === 'match' ? ctx.h('div', { class: 'ccr-arrange-row' }, slot, label) : ctx.h('div', { class: 'ccr-arrange-col' }, label, slot));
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
  root.append(places, tray);
  ctx.el.append(root);

  // one size for every place: the widest item plus its padding
  const widest = Math.max(...items.map((b) => b.offsetWidth), 0);
  if (kind !== 'sort') slots.forEach((s) => { s.style.minWidth = `${widest + 16}px`; });
  else slots.forEach((s) => { s.style.minWidth = `${Math.max(widest + 28, 160)}px`; });
  // Nothing moves but the thing dragged: an empty place already has the size it has when filled (measured with
  // each item in it), and an item that leaves the tray leaves a hidden ghost of its size, so the tray, the other
  // items and the board stay where they are.
  const unit = (ctx.el.offsetWidth && ctx.el.getBoundingClientRect().width / ctx.el.offsetWidth) || 1; // screen px per board px
  if (kind !== 'sort' && slots.length && items.length) {
    let h = 0, w = 0;
    const k = unit;
    for (const b of items) { holds[0].append(b); const r = slots[0].getBoundingClientRect(); h = Math.max(h, r.height / k); w = Math.max(w, r.width / k); tray.append(b); }
    if (h) slots.forEach((s) => { s.style.minHeight = `${Math.ceil(h)}px`; s.style.minWidth = `${Math.ceil(Math.max(w, widest + 16))}px`; });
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

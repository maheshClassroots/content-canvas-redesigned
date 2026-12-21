// Parts: what a step may address, and how states are painted on them (architecture §5).
// A draw module calls ctx.part(node, { name, index, kind, look, data, hit }).
// The runtime writes data-part, data-index, data-cc-kind, data-look and keeps the record here.
// States are written as data-state, overlays as data-overlay, flags as data-flag.
// The stylesheet paints the look; this file only adds the verdict badge and the attention ring.

import { isObj } from './resolve.js';
const STATES = ['default', 'selected', 'correct', 'wrong', 'muted', 'disabled'];
const OVERLAYS = ['emphasis', 'attention'];
const FLAGS = ['revealed', 'complete'];
const view = (n) => n.ownerDocument.defaultView;
const isSvg = (n) => typeof SVGElement !== 'undefined' && n instanceof SVGElement;

export class Parts {
  constructor(board) {
    this.board = board;
    this.byComp = new Map(); // component id -> [record]
    this.overlay = new Map(); // svg node -> { ring, mark }
  }

  /** register(compId, node, opts) -> record */
  register(compId, node, { name, index, kind = 'figure', look, data = {}, hit = false } = {}) {
    const list = this.byComp.get(compId) || [];
    if (index === undefined) index = list.filter((r) => r.name === name).length;
    const rec = { comp: compId, node, name, index, kind, look: look || defaultLook(kind), data, hit };
    node.dataset.part = name;
    node.dataset.index = String(index);
    node.dataset.ccKind = kind;
    node.dataset.look = rec.look;
    node.dataset.comp = compId;
    if (!node.dataset.state) node.dataset.state = 'default';
    if (hit) node.dataset.ccrHit = '';
    list.push(rec);
    this.byComp.set(compId, list);
    return rec;
  }

  /** Forget a component's parts (before a full redraw). */
  clear(compId) {
    for (const r of this.byComp.get(compId) || []) this.dropOverlay(r.node);
    this.byComp.delete(compId);
  }

  all(compId) { return compId ? this.byComp.get(compId) || [] : [...this.byComp.values()].flat(); }

  /** find(ref) -> records. ref: { id, part, index: n | [n] | { where }, where } */
  find(ref) {
    if (typeof ref === 'string') ref = { id: ref };
    if (!isObj(ref)) return [];
    let out = this.all(ref.id);
    if (ref.part !== undefined) out = out.filter((r) => r.name === String(ref.part).replace(/^part:/, ''));
    const where = (isObj(ref.index) && ref.index.where) || ref.where;
    if (where) out = out.filter((r) => Object.entries(where).every(([k, v]) => r.data[k] === v));
    else if (ref.index !== undefined) {
      const idx = Array.isArray(ref.index) ? ref.index : [ref.index];
      out = out.filter((r) => idx.includes(r.index));
    }
    return out;
  }

  /** The record of a node, if it is a part. */
  of(node) {
    if (!node || !node.dataset || !node.dataset.comp) return null;
    return this.all(node.dataset.comp).find((r) => r.node === node) || null;
  }

  /**
   * paint(rec, state) applies a state, overlay or flag. 'default' clears overlays and flags.
   * { off: true } removes an overlay or flag.
   */
  paint(rec, state, { off = false } = {}) {
    const n = rec.node;
    const tokens = (s) => new Set((s || '').split(' ').filter(Boolean));
    const overlay = tokens(n.dataset.overlay);
    const flag = tokens(n.dataset.flag);
    if (STATES.includes(state)) {
      n.dataset.state = state;
      // a stepped-out control says so to assistive tech too (WCAG's disabled exemption needs it)
      if (state === 'disabled') n.setAttribute('aria-disabled', 'true'); else n.removeAttribute('aria-disabled');
      if (state === 'default') { overlay.clear(); flag.clear(); delete n.dataset.ccrNoBadge; }
      if (state !== 'correct') flag.delete('revealed');
      if (!['default', 'muted'].includes(state)) overlay.delete('attention');
      if (state !== 'default') overlay.delete('emphasis');
    } else if (OVERLAYS.includes(state)) {
      if (off) overlay.delete(state); else overlay.add(state);
    } else if (FLAGS.includes(state)) {
      if (off) flag.delete(state);
      else {
        flag.add(state);
        if (state === 'revealed') n.dataset.state = 'correct';
        overlay.delete('attention');
      }
    }
    setTokens(n, 'overlay', overlay);
    setTokens(n, 'flag', flag);
    this.syncMarks(rec);
  }

  /** The look-up of a part's verdict badge from the state matrix. */
  badgeOf(rec) {
    const n = rec.node;
    if (rec.kind === 'text' || n.dataset.ccrNoBadge !== undefined) return null;
    const flag = n.dataset.flag || '';
    const s = n.dataset.state;
    const table = ((this.board.base.states || {}).matrix || {})[rec.kind] || {};
    const look = table[rec.look] || {};
    let key = null;
    if (flag.includes('complete')) key = 'complete';
    else if (flag.includes('revealed')) key = 'revealed';
    else if (s === 'correct' || s === 'wrong') key = s;
    if (!key) return null;
    const entry = look[key] || (key === 'revealed' ? look.correct : null);
    if (!entry || !entry.badge) return null;
    if (this.board.profile === 'practice' && key !== 'wrong' && rec.kind === 'control') return null; // D5: no tick on practice options
    return entry.badge;
  }

  syncMarks(rec) {
    const n = rec.node;
    const badge = this.badgeOf(rec);
    const glyphs = (this.board.base.states || {}).badges || {};
    const attention = (n.dataset.overlay || '').includes('attention');
    if (isSvg(n)) return this.syncSvgOverlay(rec, badge, attention);
    let mark = n.querySelector(':scope > .ccr-mark');
    if (badge) {
      if (!mark) {
        mark = n.ownerDocument.createElement('span');
        mark.className = 'ccr-mark';
        mark.setAttribute('aria-hidden', 'true');
        ensurePositioned(n);
        n.appendChild(mark);
      }
      mark.dataset.mark = badge;
      mark.textContent = (glyphs[badge] || {}).glyph || '';
      n.setAttribute('aria-description', badge === 'wrong' ? 'not yet' : badge === 'complete' ? 'done' : 'right');
    } else if (mark) { mark.remove(); n.removeAttribute('aria-description'); }
    let ring = n.querySelector(':scope > .ccr-ring');
    if (attention && !ring) {
      ring = n.ownerDocument.createElement('span');
      ring.className = 'ccr-ring';
      ring.setAttribute('aria-hidden', 'true');
      ensurePositioned(n);
      n.appendChild(ring);
      this.pulse(ring);
    } else if (!attention && ring) ring.remove();
  }

  // SVG parts cannot hold HTML: their badge and ring live in the board's overlay layer.
  syncSvgOverlay(rec, badge, attention) {
    const doc = rec.node.ownerDocument;
    const o = this.overlay.get(rec.node) || {};
    const layer = this.board.overlayEl;
    if (badge && !o.mark) {
      o.mark = doc.createElement('span');
      o.mark.className = 'ccr-mark';
      o.mark.dataset.ccKind = 'figure';
      layer.appendChild(o.mark);
    }
    if (o.mark) {
      if (badge) { o.mark.dataset.mark = badge; o.mark.textContent = (((this.board.base.states || {}).badges || {})[badge] || {}).glyph || ''; }
      else { o.mark.remove(); delete o.mark; }
    }
    if (attention && !o.ring) {
      o.ring = doc.createElement('span');
      o.ring.className = 'ccr-ring';
      layer.appendChild(o.ring);
      this.pulse(o.ring);
    } else if (!attention && o.ring) { o.ring.remove(); delete o.ring; }
    this.overlay.set(rec.node, o);
    this.placeSvg(rec.node, o);
  }

  placeSvg(node, o) {
    const box = this.drawnRect(node);
    if (!box) return;
    if (o.mark) {
      // centred on the drawn box's top-right corner, as an HTML part's badge (--ccr-mark-at, --ccr-mark-size)
      const size = parseFloat(view(node).getComputedStyle(o.mark).width) || 26;
      // a round part (--p-radius 50%) takes it on its outline at the top-right (45 degrees)
      const round = view(node).getComputedStyle(node).getPropertyValue('--p-radius').trim() === '50%';
      const k = round ? (1 - Math.SQRT1_2) / 2 : 0;
      // a part may name where its badge sits: a child marked data-ccr-mark-at (e.g. a pie slice's outer arc)
      const at = node.querySelector?.('[data-ccr-mark-at]');
      const r = at && this.board.rectOf(at);
      const [mx, my] = r ? [r.x + r.w / 2, r.y + r.h / 2] : [box.x + box.w * (1 - k), box.y + box.h * k];
      Object.assign(o.mark.style, { left: `${mx - size / 2}px`, top: `${my - size / 2}px`, right: 'auto' });
    }
    if (o.ring) Object.assign(o.ring.style, { left: `${box.x - 4}px`, top: `${box.y - 4}px`, width: `${box.w + 8}px`, height: `${box.h + 8}px`, right: 'auto', bottom: 'auto' });
    // the ring follows the part's corners: an SVG part may give --p-radius (e.g. 50% for a dot or a thumb)
    const rad = o.ring && view(node).getComputedStyle(node).getPropertyValue('--p-radius').trim();
    if (rad) o.ring.style.setProperty('--p-radius', rad);
  }

  /** The box of what an SVG part draws, in board units: its visible shapes, not its hit areas. */
  drawnRect(node) {
    const shapes = node.matches('g,svg') ? [...node.querySelectorAll('path,circle,ellipse,rect,line,polygon,polyline,text,image,use')] : [];
    const seen = shapes.filter((n) => {
      if (n.closest('[data-ccr-hit],[data-ccr-motion]')) return false;
      const cs = view(n).getComputedStyle(n);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
      return !((cs.fill === 'none' || +cs.fillOpacity === 0) && (cs.stroke === 'none' || +cs.strokeOpacity === 0 || parseFloat(cs.strokeWidth) === 0));
    }).map((n) => this.board.rectOf(n)).filter((r) => r && (r.w || r.h));
    if (!seen.length) return this.board.rectOf(node);
    const x = Math.min(...seen.map((r) => r.x)), y = Math.min(...seen.map((r) => r.y));
    return { x, y, w: Math.max(...seen.map((r) => r.x + r.w)) - x, h: Math.max(...seen.map((r) => r.y + r.h)) - y };
  }

  /** Re-place overlay marks after things moved (at rest). */
  syncOverlay() {
    for (const [node, o] of this.overlay) {
      if (!node.isConnected) { o.mark?.remove(); o.ring?.remove(); this.overlay.delete(node); continue; }
      this.placeSvg(node, o);
    }
    for (const [id, o] of this.outcomes || []) {
      if (!o.rec.el.isConnected) { o.el.remove(); this.outcomes.delete(id); continue; }
      this.placeOutcome(o);
    }
  }

  /**
   * outcome(rec, result): the outcome slot (chapter 06). A control judged beside itself (button, slider, counter,
   * switch) never takes correct or wrong: its verdict is a mark in the slot beside it. result 'correct' | 'wrong' | null.
   */
  outcome(rec, result, tref = null) {
    this.outcomes = this.outcomes || new Map();
    const id = rec.spec.id;
    let o = this.outcomes.get(id);
    const root = rec.el.firstElementChild || rec.el;
    // D5: a practice board shows no tick on a control, only the not-yet cross
    if (result === 'correct' && this.board.profile === 'practice') result = null;
    if (!result) { if (o) { o.el.remove(); this.outcomes.delete(id); } root.removeAttribute('aria-description'); return; }
    if (!o) {
      const el = rec.el.ownerDocument.createElement('span');
      el.className = 'ccr-mark ccr-outcome';
      el.dataset.outcome = id;
      this.board.overlayEl.appendChild(el);
      o = { el, rec };
      this.outcomes.set(id, o);
    }
    o.tref = tref;
    o.el.dataset.mark = result;
    o.el.textContent = ((((this.board.base.states || {}).badges || {})[result]) || {}).glyph || '';
    root.setAttribute('aria-description', result === 'wrong' ? 'not yet' : 'right');
    this.placeOutcome(o);
  }

  /** The slot sits one tight gap beside the control's drawn box, centred on it (left of it when the board ends). */
  placeOutcome(o) {
    const root = o.rec.el.firstElementChild || o.rec.el;
    const box = this.board.rectOf(root);
    if (!box) return;
    // centred on the judged part (a slider's thumb, a counter's value), beside the whole control
    const part = o.tref && o.tref.part !== undefined ? this.find(o.tref)[0] : null;
    const at = (part && (isSvg(part.node) ? this.drawnRect(part.node) : this.board.rectOf(part.node))) || box;
    const t = this.board.base.tokens || {};
    const size = (t.sizes || {}).outcome || 28, gap = (t.spacing || {}).tight || 8;
    const W = ((t.board || {}).width) || 924;
    let x = box.x + box.w + gap;
    if (x + size > W) x = box.x - gap - size;
    Object.assign(o.el.style, { left: `${x}px`, top: `${at.y + at.h / 2 - size / 2}px`, right: 'auto' });
  }

  dropOverlay(node) {
    const o = this.overlay.get(node);
    if (o) { o.mark?.remove(); o.ring?.remove(); this.overlay.delete(node); }
  }

  // The attention pulse: the ring swells from 3 to 6 and back, twice over 1.4 s each, then holds.
  pulse(ring) {
    if (this.board.reducedMotion || !ring.animate) return;
    const att = ((this.board.base.tokens || {}).attention || {}).ring || {};
    const w = att.width || 3, to = att.pulseTo || 6;
    const a = ring.animate(
      [{ outlineWidth: `${w}px` }, { outlineWidth: `${to}px` }, { outlineWidth: `${w}px` }],
      { duration: (att.periodMs || 1400) / (this.board.pacing || 1), iterations: att.pulses || 2, easing: 'ease-out' },
    );
    a.id = 'ccr-attention';
  }

  /** snapshot() -> a plain record of every part's look, for the reduced-motion check. */
  snapshot() {
    return this.all().map((r) => ({
      comp: r.comp, part: r.name, index: r.index,
      state: r.node.dataset.state, overlay: r.node.dataset.overlay || '', flag: r.node.dataset.flag || '',
      out: !!r.node.closest('[data-ccr-out]'),
    })).sort((a, b) => (a.comp < b.comp ? -1 : a.comp > b.comp ? 1 : 0)); // stable by component: mount order is async
  }
}

function defaultLook(kind) {
  return { text: 'plain', surface: 'plain', figure: 'part', control: 'option' }[kind] || 'plain';
}

function setTokens(n, attr, set) {
  if (set.size) n.dataset[attr] = [...set].join(' ');
  else delete n.dataset[attr];
}

function ensurePositioned(n) {
  const v = n.ownerDocument.defaultView;
  if (v && v.getComputedStyle(n).position === 'static') n.style.position = 'relative';
}

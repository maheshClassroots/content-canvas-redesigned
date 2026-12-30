// The board: scale to the host, solve the layout (frame + zones + flow, spec/layout.md), draw components,
// render text, paint states, run acts and steps; glide to new boxes when what is in view changes the zones.

import { Parts } from './parts.js';
import { ensureStyle, addComponentCss } from './style.js';
import { notate, readMaths } from './text.js';
import { Verbs } from './verbs.js';
import { bare, isObj, resolveComponent, CHECK, fromLayout } from './resolve.js';
import { plan, solve, slotPart, shorthandValues, freeBox } from './layout.js';

const BOARD_W = 924;
const BOARD_H = 519.75;
const SVG_NS = 'http://www.w3.org/2000/svg';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- DOM helpers ----------

export function h(doc, tag, attrs, ...kids) {
  const el = doc.createElement(tag);
  setAttrs(el, attrs);
  append(el, kids);
  return el;
}
export function s(doc, tag, attrs, ...kids) {
  const el = doc.createElementNS(SVG_NS, tag);
  setAttrs(el, attrs);
  append(el, kids);
  return el;
}
function setAttrs(el, attrs) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style' && isObj(v)) Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
}
function append(el, kids) {
  for (const k of kids.flat()) {
    if (k === undefined || k === null || k === false) continue;
    el.append(typeof k === 'string' || typeof k === 'number' ? el.ownerDocument.createTextNode(String(k)) : k);
  }
}

// ---------- the board ----------

export class Board {
  /**
   * new Board(host, spec, { base, loader, theme, frame, pacing, reducedMotion, sounds, moves, sound })
   * base: { tokens, type, bands, states, layouts, moves, sounds }
   * loader: async (type) -> { card, module }
   */
  constructor(host, spec, opts) {
    this.host = host;
    this.spec = spec;
    this.opts = opts;
    this.base = opts.base;
    this.doc = host.ownerDocument;
    this.theme = opts.theme === 'dark' ? 'dark' : 'light';
    this.profile = spec.profile || 'learn';
    this.prof = opts.profile || {}; // the profile file, merged over learn (runtime/index.js)
    this.checkMode = ((this.prof.commit || {}).mode) === 'check';
    this.band = spec.band || 'middle';
    this.pacing = opts.pacing || 1;
    this.listeners = {};
    this.comps = new Map(); // id -> { spec, card, module, api, el, slot, variantId, values, defs }
    this.textSlots = new Map(); // slot name -> { el, values }
    this.parts = new Parts(this);
    this.verbs = new Verbs(this);
    this.stepIndex = -1;
    this.errors = [];
    const rm = opts.reducedMotion;
    this.reducedMotion = rm === true || rm === false ? rm
      : !!(this.doc.defaultView && this.doc.defaultView.matchMedia && this.doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ----- events -----
  on(name, fn) { (this.listeners[name] ||= new Set()).add(fn); return () => this.off(name, fn); }
  off(name, fn) { this.listeners[name]?.delete(fn); }
  emit(name, detail = {}) {
    const d = { event: `event:${name}`, ...detail };
    for (const fn of this.listeners[name] || []) { try { fn(d); } catch (e) { console.error(e); } }
    for (const fn of this.listeners['*'] || []) { try { fn(name, d); } catch (e) { console.error(e); } }
    this.host.dispatchEvent(new this.doc.defaultView.CustomEvent(`ccr:${name}`, { detail: d }));
  }

  /** Text is measured for layout, so the board waits for the font's four weights (type.json font, T1), at most 1.5 s. */
  async fontsReady() {
    const fonts = this.doc.fonts, f = (this.base.type || {}).font;
    if (!fonts || !fonts.load || !f) return;
    const ws = (this.base.type.weightsAllowed || [500, 800]);
    const all = Promise.all(ws.map((w) => fonts.load(`${w} 24px '${f.family}'`))).catch(() => {});
    await Promise.race([all, new Promise((r) => setTimeout(r, 1500))]);
  }

  // ----- mount -----
  async mount() {
    ensureStyle(this.base, this.doc);
    await this.fontsReady();
    const doc = this.doc;
    const G = (this.G = this.base.layout || {});
    this.spec = fromLayout(this.spec, G);
    const sp = this.spec;
    const el = h(doc, 'div', { class: 'ccr-board', 'data-theme': this.theme, 'data-band': this.band, 'data-profile': this.profile, 'data-kind': sp.kind || 'content', role: 'group', 'aria-label': sp.claim || sp.key });
    el.style.width = `${BOARD_W}px`;
    el.style.height = `${BOARD_H}px`;
    this.el = el;
    if (getComputedStyleSafe(this.host).position === 'static') this.host.style.position = 'relative';
    this.host.appendChild(el);
    this.cur = { kind: sp.kind, frame: sp.frame || 'stack', flow: sp.flow || 'one', frameSettings: { ...(sp.frameSettings || {}) }, flowSettings: { ...(sp.flowSettings || {}) } };
    this.slotOf = new Map();
    this.free = new Map(); // id -> [x, y, w, h]: components placed by the author (at), outside the solved zones
    this.slotEls = {};
    this.pending = new Set();
    this.measured = new Map();
    this.measurer = h(doc, 'div', { 'aria-hidden': 'true', style: { position: 'absolute', left: '0', top: '0', visibility: 'hidden', pointerEvents: 'none' } });
    el.appendChild(this.measurer);
    this.overlayEl = h(doc, 'div', { class: 'ccr-overlay', 'aria-hidden': 'true' });
    el.appendChild(this.overlayEl);

    this.fit();
    if (this.doc.defaultView.ResizeObserver) {
      this.ro = new this.doc.defaultView.ResizeObserver(() => this.fit());
      this.ro.observe(this.host);
    }

    // Practice commits with Check (M6): the last thing in the footer, under the answer area
    const ask = (sp.steps || []).find((st) => st.by === 'learner' && st.expect);
    const on = ask && (typeof ask.expect.on === 'string' ? ask.expect.on : (ask.expect.on || {}).id);
    const withCheck = this.checkMode && (sp.components || []).some((c) => c.id === on);
    const comps = [...(sp.components || [])];
    if (withCheck) comps.push({ id: CHECK, slot: 'footer', type: 'button', preset: 'check', role: 'instruction' });
    this.order = comps.map((c) => c.id); // spec order (components load in any order)

    // text shorthands, then components (drawn in a provisional box: zone members are measured, models wait)
    if (sp.header) await this.renderText('header', sp.header, { quiet: true });
    if (sp.footer) await this.renderText('footer', sp.footer, { quiet: true });
    await Promise.all(comps.map((c) => this.addComponent(c)));
    this.hideLateEntries();
    this.drawAll({ first: true });
    this.applyLayout(this.solveNow(), true);
    for (const rec of this.comps.values()) this.fitComp(rec);
    if (withCheck) this.showCheck();
    await this.rest();
    this.emit('mounted', { key: sp.key });
    return this;
  }

  // ----- layout -----

  /** The info role a slot holds (base/layout.json slots). */
  infoOf(slot) {
    const p = slotPart(slot).part;
    return ((this.G.slots || {})[p]) || 'explanation';
  }

  /** The members in spec order: [{ key, slot }] (a zone's text first, then its components; Check last). */
  members() {
    const out = [];
    for (const z of ['header', 'footer']) if (this.textSlots.has(z)) out.push({ key: z, slot: z });
    for (const id of this.order || []) if (this.comps.has(id) && !this.holderOf(id)) out.push({ key: id, slot: this.free.has(id) ? 'free' : this.slotOf.get(id) });
    for (const k of this.textSlots.keys()) if (k !== 'header' && k !== 'footer') out.push({ key: k, slot: k });
    return out;
  }

  recOf(key) { return this.comps.get(key) || this.textSlots.get(key); }

  /** A surface that holds other components (values.holds): the ids it holds, or null. */
  holderOf(id) {
    const rec = this.comps.get(id);
    const h = rec && bare(rec.spec.type || '') === 'surface' && rec.values && rec.values.holds;
    return Array.isArray(h) && h.length ? h : null;
  }

  /** Put each holder behind the union of what it holds (their boxes in res), padded; it redraws when its size changes. */
  placeHolders(res) {
    const pad = (this.G.holdPad ?? 12);
    const boxes = [];
    for (const rec of this.comps.values()) {
      const ids = this.holderOf(rec.spec.id);
      if (!ids) continue;
      const us = ids.map((k) => res.boxes[k] || (this.full && this.full.boxes[k])).filter(Boolean);
      if (!us.length) continue;
      const x0 = Math.min(...us.map((b) => b[0])) - pad, y0 = Math.min(...us.map((b) => b[1])) - pad;
      const x1 = Math.max(...us.map((b) => b[0] + b[2])) + pad, y1 = Math.max(...us.map((b) => b[1] + b[3])) + pad;
      boxes.push([rec, [x0, y0, x1, y1]]);
    }
    // two holders side by side or stacked never touch: each stops a hair before the middle of the gap between them
    const gap = 4;
    for (const [, a] of boxes) for (const [, o] of boxes) {
      if (a === o) continue;
      const ox = Math.min(a[2], o[2]) - Math.max(a[0], o[0]), oy = Math.min(a[3], o[3]) - Math.max(a[1], o[1]);
      if (ox <= -gap || oy <= -gap) continue;
      if (ox < oy) { if (a[0] < o[0]) { const m = (a[2] + o[0]) / 2; a[2] = Math.min(a[2], m - gap / 2); o[0] = Math.max(o[0], m + gap / 2); } }
      else if (a[1] < o[1]) { const m = (a[3] + o[1]) / 2; a[3] = Math.min(a[3], m - gap / 2); o[1] = Math.max(o[1], m + gap / 2); }
    }
    for (const [rec, [x0, y0, x1, y1]] of boxes) {
      const ids = this.holderOf(rec.spec.id);
      const box = [x0, y0, x1 - x0, y1 - y0];
      const el = this.slotEls[rec.spec.id];
      rec.el.dataset.holds = ids.join(' ');
      if (el.parentNode && el !== el.parentNode.firstChild) el.parentNode.insertBefore(el, el.parentNode.firstChild); // behind
      this.box(el, box);
      const had = rec.drawBox;
      if (!had || Math.abs(had[0] - box[2]) > 1 || Math.abs(had[1] - box[3]) > 1) { if (had) this.redraw(rec, [box[2], box[3]]); else this.drawIn(rec, [box[2], box[3]]); }
    }
  }

  inViewKey(key) {
    const rec = this.recOf(key);
    return !!rec && (this.pending.has(key) || !!rec.held || !rec.el.hasAttribute('data-ccr-out')); // a held slot keeps its room
  }

  /** The natural height of a zone member at a width: a hidden copy is measured (board units). */
  measureKey(key, w) {
    const rec = this.recOf(key);
    if (!rec || !rec.el) return 0;
    const id = `${key}|${Math.round(w)}|${rec.ver || 0}`;
    if (this.measured.has(id)) return this.measured.get(id);
    const m = this.measurer;
    m.style.width = `${w}px`;
    const c = rec.el.cloneNode(true);
    c.removeAttribute('data-ccr-out');
    Object.assign(c.style, { height: 'auto', transform: '' });
    m.replaceChildren(c);
    const pre = rec.pre || 1, own = !rec.html && typeof rec.size === 'number' ? rec.size : 1;
    let hh = c.offsetHeight * pre * own;
    m.replaceChildren();
    if ((rec.card || {}).tier === 'domain') hh = Math.min(hh, pre * own * (slotPart(this.slotOf.get(key)).part === 'header' ? this.G.headerMax : 2 * this.G.row));
    hh = Math.ceil(hh);
    this.measured.set(id, hh);
    return hh;
  }

  /** A variant with its own margins (card wholeBoard: a teacher page) takes the whole board when nothing else is on it. */
  takeWhole(res) {
    const ms = this.members(), rec = ms.length === 1 && this.comps.get(ms[0].key);
    if (!rec || !res.boxes[ms[0].key] || !((rec.card.variants || {})[rec.variantId] || {}).wholeBoard) return;
    res.boxes[ms[0].key] = [0, 0, this.G.board.width, this.G.board.height];
    res.zones.vis = [...res.boxes[ms[0].key]];
  }

  /** Solve the layout for what is in view now (plus what is about to enter). */
  solveNow(all = false) {
    const L = plan(this.cur, this.members(), all ? () => true : (k) => this.inViewKey(k));
    const res = solve(L, this.G, (k, w) => this.measureKey(k, w), (k) => { const r = this.comps.get(k); return r && r.hug ? r.hug.h : Infinity; });
    this.takeWhole(res);
    for (const [k, b] of this.free) if (all || this.inViewKey(k)) res.boxes[k] = [...b];
    return res;
  }

  /**
   * Draw every component in the box it gets when everything it shares the board with is in view (its least box,
   * so type never steps down as zones come and go). Zone members (natural height) are drawn first and measured;
   * then the visuals, which are measured again so each takes only the height it draws (hug) and the block centres.
   */
  drawAll({ first = false } = {}) {
    const free = (rec) => this.free.has(rec.spec.id);
    const visual = (rec) => free(rec) || /^v/.test(this.slotOf.get(rec.spec.id) || '');
    const domain = (rec) => (rec.card || {}).tier === 'domain';
    if (first) {
      const wide = solve(plan(this.cur, this.members(), () => true), this.G, () => this.G.row).boxes;
      for (const rec of this.comps.values()) if (!visual(rec)) { const b = wide[rec.spec.id] || [0, 0, 760, this.G.row]; this.drawIn(rec, [b[2], domain(rec) ? this.G.headerMax : this.G.row]); }
    }
    for (const rec of this.comps.values()) delete rec.hug;
    const fit = (full) => {
      for (const rec of this.comps.values()) {
        const b = full.boxes[rec.spec.id];
        if (!b) continue;
        const want = [b[2], b[3]], had = rec.drawBox;
        this.box(this.slotEls[rec.spec.id], b);
        if (!had) this.drawIn(rec, want);
        else if ((visual(rec) || domain(rec)) && (Math.abs(had[0] - want[0]) > 1 || Math.abs(had[1] - want[1]) > 1)) this.redraw(rec, want);
      }
    };
    fit(this.solveNow(true));
    for (const rec of this.comps.values()) if (visual(rec) && !free(rec)) rec.hug = this.drawnHeight(rec);
    this.full = this.solveNow(true);
  }

  /** The room each member could take (no visual closed in to what it draws): what the size checks measure against. */
  rooms() {
    const L = plan(this.cur, this.members(), (k) => this.inViewKey(k));
    return { ...solve(L, this.G, (k, w) => this.measureKey(k, w)).boxes, ...Object.fromEntries(this.free) };
  }

  /** The height a visual draws (its union, hidden parts included: a later step may enter them), in board units. */
  drawnHeight(rec) {
    const el = rec.el;
    if (!el || !el.isConnected || !rec.drawBox || rec.size === 'fit') return null; // fit takes all the room there is
    let t = Infinity, b = -Infinity;
    for (const n of el.querySelectorAll('*')) {
      if (n.closest('.ccr-mark,.ccr-ring')) continue;
      const paints = n instanceof this.doc.defaultView.SVGElement || n.hasAttribute('data-cc-kind') || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (!paints || (n.tagName === 'svg' && n.querySelector('*'))) continue;
      const r = n.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      t = Math.min(t, r.top); b = Math.max(b, r.bottom);
    }
    if (!(b > t)) return null;
    const sc = this.scale || 1, top = (t - this.slotEls[rec.spec.id].getBoundingClientRect().top) / sc;
    return { top: Math.max(0, top - 1), h: Math.min(rec.drawBox[1], Math.ceil((b - t) / sc) + 2) };
  }

  drawIn(rec, box) { rec.drawBox = box; this.draw(rec); }

  /** Redraw at a new box, keeping each part's state, overlay, flag and (keepOut) whether it is in view. */
  redraw(rec, box, keepOut = true) {
    const id = rec.spec.id;
    const keep = this.parts.all(id).map((p) => [p.name, p.index, p.node.dataset.state, p.node.dataset.overlay, p.node.dataset.flag, p.node.hasAttribute('data-ccr-out')]);
    if (box) rec.drawBox = box;
    this.draw(rec);
    for (const [name, index, st, ov, fl, out] of keep) {
      const p = this.parts.find({ id, part: name, index })[0];
      if (!p) continue;
      if (st && st !== 'default') this.parts.paint(p, st);
      for (const o of (ov || '').split(' ').filter(Boolean)) this.parts.paint(p, o);
      for (const f of (fl || '').split(' ').filter(Boolean)) this.parts.paint(p, f);
      if (keepOut) { if (out) p.node.dataset.ccrOut = ''; else delete p.node.dataset.ccrOut; }
    }
  }

  /**
   * Put every member at its solved box (out-of-view members wait at their least box). With motion, the members in
   * view glide from where they were (FLIP with the Web Animations API); reduced motion lands at once.
   */
  applyLayout(res, instant = false) {
    const anims = [];
    const dur = (((((this.base.moves || {}).tokens || {}).duration || {}).morph || {}).ms || 600) / (this.pacing || 1);
    const ease = ((((this.base.moves || {}).tokens || {}).easing || {})['ease-move'] || {}).value || 'ease-in-out';
    for (const { key } of this.members()) {
      const el = this.slotEls[key];
      let b = res.boxes[key] || (this.full && this.full.boxes[key]);
      if (!el || !b) continue;
      const rec = this.comps.get(key);
      if (rec && rec.hug && rec.drawBox) b = [b[0], b[1] - rec.hug.top, b[2], rec.drawBox[1]];
      const was = el.dataset.box && JSON.parse(el.dataset.box);
      this.box(el, b);
      const seen = this.inViewKey(key) && !this.pending.has(key);
      if (instant || this.reducedMotion || !was || !seen || was.every((v, i) => Math.abs(v - b[i]) < 0.5) || !el.animate) continue;
      const px = (q) => ({ left: `${q[0]}px`, top: `${q[1]}px`, width: `${q[2]}px`, height: `${q[3]}px` });
      anims.push(el.animate([px(was), px(b)], { duration: dur, easing: ease, id: 'ccr-glide' }).finished.catch(() => {}));
    }
    this.layout = res;
    this.placeHolders(res);
    this.el.dataset.zones = ['header', 'footer'].filter((z) => res.zones[z]).join(' ');
    return Promise.all(anims);
  }

  /** The ink a move placed on parts (annotate): when the part moves, its note moves with it. */
  notes() {
    const at = (el) => { const r = el.getBoundingClientRect(), b = this.el.getBoundingClientRect(), s = this.scale || 1; return [(r.left + r.width / 2 - b.left) / s, (r.top + r.height / 2 - b.top) / s]; };
    return [...this.el.querySelectorAll('[data-ccr-motion="annotate"]')].map((n) => ({ n, on: [].concat(n._for)[0] })).filter((x) => x.on && x.on.isConnected).map(({ n, on }) => {
      const was = at(on);
      return { follow: () => {
        if (!on.isConnected) return;
        const now = at(on), d = (n._moved = [(n._moved || [0, 0])[0] + now[0] - was[0], (n._moved || [0, 0])[1] + now[1] - was[1]]);
        n.style.translate = `${d[0].toFixed(1)}px ${d[1].toFixed(1)}px`;
      } };
    });
  }

  /** Re-solve; when the boxes change, glide there (and refit the models whose box changed). */
  async relayout(plus = []) {
    for (const k of plus) if (this.recOf(k) && this.recOf(k).el.hasAttribute('data-ccr-out')) this.pending.add(k);
    const res = this.solveNow();
    const same = this.layout && Object.keys(res.boxes).length === Object.keys(this.layout.boxes).length
      && Object.entries(res.boxes).every(([k, b]) => { const o = this.layout.boxes[k]; return o && o.every((v, i) => Math.abs(v - b[i]) < 0.5); });
    if (same) return;
    const notes = this.notes();
    await this.applyLayout(res);
    for (const rec of this.comps.values()) this.fitComp(rec);
    for (const n of notes) n.follow();
  }

  /** Where and how big the author wants a component: at, scale, text, turn, layer (all optional). */
  takePlace(rec, p) {
    const id = rec.spec.id;
    if (p.at !== undefined) { const b = freeBox(p); if (b) this.free.set(id, b); }
    if (p.scale !== undefined) rec.size = p.scale;
    if (p.text !== undefined) rec.words = p.text;
    if (p.turn !== undefined) rec.turn = p.turn;
    if (p.layer !== undefined) this.slotEls[id].style.zIndex = String(p.layer);
    if (p.scale !== undefined || p.text !== undefined || p.turn !== undefined) { rec.fitT = null; rec.el.dataset.sized = ''; }
  }

  /** relayout act: { id, at, scale, text, turn, layer } places a component freely; { id, to } moves a component to another slot; { frame, flow, frameSettings, flowSettings } re-frames. */
  async relayoutAct(r) {
    if (r.id !== undefined) {
      if (!this.comps.has(r.id)) { this.fail('check:id-defined', `relayout: no component "${r.id}"`); return; }
      const rec = this.comps.get(r.id);
      if (r.to !== undefined) {
        this.free.delete(r.id);
        this.slotOf.set(r.id, r.to);
        rec.slot = r.to;
        rec.el.dataset.info = rec.spec.role || this.infoOf(r.to);
        this.slotEls[r.id].dataset.slot = r.to;
      }
      this.takePlace(rec, r);
      if (r.at !== undefined) this.slotEls[r.id].dataset.slot = 'free';
      if (r.scale !== undefined || r.text !== undefined) this.redraw(rec, null);
    }
    for (const k of ['frame', 'flow']) if (r[k] !== undefined) this.cur[k] = r[k];
    for (const k of ['frameSettings', 'flowSettings']) if (isObj(r[k])) this.cur[k] = { ...r[k] };
    this.drawAll();
    await this.relayout();
  }

  box(node, [x, y, w, hh]) {
    Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` });
    node.dataset.box = JSON.stringify([x, y, w, hh]);
    return node;
  }

  /** Scale the board to its host: s = min(W / 924, H / 519.75), centred. */
  fit() {
    const r = this.host.getBoundingClientRect();
    const W = r.width || BOARD_W, H = r.height || BOARD_H;
    const sc = Math.min(W / BOARD_W, H / BOARD_H);
    this.scale = sc;
    const dx = (W - BOARD_W * sc) / 2, dy = (H - BOARD_H * sc) / 2;
    this.el.style.transform = `translate(${dx}px, ${dy}px) scale(${sc})`;
    this.el.style.setProperty('--ccr-hit', `${this.hitPx() / sc}px`);
    this.el.style.setProperty('--ccr-scale', String(sc));
    for (const rec of this.comps.values()) if (rec.el && rec.el.dataset.sized !== undefined && rec.drawBox) { rec.fitT = null; this.fitComp(rec); }
  }

  hitPx() {
    const own = (this.prof.hit || {}).size;
    if (typeof own === 'number') return own;
    const bands = (this.base.bands || {}).bands || this.base.bands || {};
    const prof = ((this.base.bands || {}).profiles || {})[this.profile];
    if (prof && prof.hit) return prof.hit;
    return (bands[this.band] || {}).hit || 56;
  }

  /** The box of a node in board units, relative to the board. */
  rectOf(node) {
    if (!node || !node.getBoundingClientRect) return null;
    const b = this.el.getBoundingClientRect(), r = node.getBoundingClientRect();
    const sc = this.scale || 1;
    return { x: (r.left - b.left) / sc, y: (r.top - b.top) / sc, w: r.width / sc, h: r.height / sc };
  }

  // ----- components -----

  hueOf(c) {
    const t = this.base.tokens || {};
    let hue = c.hue;
    if (hue) {
      const role = (t.roles || {})[bare(hue)];
      if (role) hue = role.hue;
      return bare(hue);
    }
    const info = c.role || this.infoOf(this.slotOf.get(c.id) || c.slot);
    return (t.infoHues || {})[info] || null;
  }

  /** The positioned box a member lives in (one per component or text): solved, never stored. */
  slotEl(key, slot) {
    let el = this.slotEls[key];
    if (!el) {
      el = this.slotEls[key] = h(this.doc, 'div', { class: 'ccr-slot', 'data-slot': slot, 'data-info': this.infoOf(slot) });
      this.el.insertBefore(el, this.measurer);
    }
    return el;
  }

  async addComponent(c) {
    const free = freeBox(c);
    if (!free && (typeof c.slot !== 'string' || !/^(header|footer|relation|[vec][1-4])$/.test(c.slot))) { this.errors.push({ check: 'check:slot-exists', path: `$.components.${c.id}`, message: `no slot "${c.slot}" on this board` }); return; }
    this.slotOf.set(c.id, free ? 'free' : c.slot);
    const slotEl = this.slotEl(c.id, free ? 'free' : c.slot);
    const { card, module } = await this.opts.loader(bare(c.type));
    const r = resolveComponent(c, card);
    const rec = { spec: c, card, module, slot: c.slot, variantId: r.variantId, values: r.values, defs: r.defs };
    const el = h(this.doc, 'div', { class: `ccr-c ccr-c-${bare(c.type).replace(/[^A-Za-z0-9-]/g, '-')}`, 'data-comp': c.id, 'data-type': bare(c.type), 'data-variant': r.variantId });
    Object.assign(el.style, { position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' });
    const hue = this.hueOf(c);
    if (hue) el.dataset.hue = hue;
    if (c.focus) el.dataset.focus = '';
    el.dataset.info = c.role || this.infoOf(c.slot);
    if (c.anchor) el.dataset.anchor = '';
    slotEl.appendChild(el);
    rec.el = el;
    this.comps.set(c.id, rec);
    this.takePlace(rec, c);
    if (module.css) addComponentCss(bare(c.type), module.css, this.doc);
  }

  ctxFor(rec) {
    const board = this;
    const box = (rec.box = rec.drawBox ? [0, 0, rec.drawBox[0] / (rec.pre || 1), rec.drawBox[1] / (rec.pre || 1)] : [0, 0, 760, 84]);
    const doc = this.doc;
    return {
      el: rec.el,
      box: { w: box[2], h: box[3] },
      type: bare(rec.card.type),
      variant: rec.variantId,
      values: rec.values,
      band: this.band, theme: this.theme, profile: this.profile,
      checkMode: this.checkMode, // Practice: acts are held until Check (M6)
      hue: rec.el.dataset.hue || 'violet',
      part: (node, o) => board.parts.register(rec.spec.id, node, o),
      svg: (w, hh) => s(doc, 'svg', { viewBox: `0 0 ${w} ${hh}`, width: '100%', height: '100%', preserveAspectRatio: 'xMidYMid meet', overflow: 'visible' }),
      h: (tag, attrs, ...kids) => h(doc, tag, attrs, ...kids),
      s: (tag, attrs, ...kids) => s(doc, tag, attrs, ...kids),
      text: (str) => notate(String(str ?? '')),
      tokens: this.base.tokens,
      emit: (event, detail) => board.emit(event, { id: rec.spec.id, ...detail }),
      act: (verb, detail) => board.verbs.act(rec.spec.id, verb, detail),
      state: (ref, state) => board.setState({ id: rec.spec.id, ...ref }, state),
      // own moves read the motion settings and may set new values
      get reducedMotion() { return board.reducedMotion; },
      get pacing() { return board.pacing; },
      set: (values) => board.setValues(rec.spec.id, values),
      sound: (id) => board.sound(id),
      // the verbs the board's learner steps ask of this component (a model nobody taps needs no hit room)
      asked: (this.spec.steps || []).filter((st) => st.by === 'learner' && st.expect && bare(typeof st.expect.on === 'string' ? st.expect.on : (st.expect.on || {}).id) === rec.spec.id).map((st) => bare(st.expect.verb || '')),
      // the parts the board's learner steps name on this component, with their verbs ([{ verb, part }]; compose)
      askedParts: (this.spec.steps || []).filter((st) => st.by === 'learner' && st.expect && bare(typeof st.expect.on === 'string' ? st.expect.on : (st.expect.on || {}).id) === rec.spec.id).map((st) => ({ verb: bare(st.expect.verb || ''), part: typeof st.expect.on === 'object' && st.expect.on.part ? bare(st.expect.on.part) : undefined })),
      // the band hit size in board units at the current scale
      hitUnits: () => board.hitPx() / (board.scale || 1) / (rec.pre || 1) / (typeof rec.size === 'number' && !rec.html ? rec.size : 1),
      // the board-unit size a model's own words land at after its scale (base/type.json modelText: the label step)
      modelText: () => {
        const ty = board.base.type || {};
        return (((ty.ladder || {})[ty.modelText || 'label']) || {}).size || 16;
      },
      // the board-unit size of a ladder role or a component's role (base/type.json components), e.g. composeLabel
      type_: this.base.type,
      typeSize: (name) => {
        const ty = board.base.type || {}, L = ty.ladder || {};
        const r = (ty.components || {})[name] ?? name;
        const of = typeof r === 'string' ? L[r] : r && r.of ? { ...L[r.of], ...r } : r;
        return (of && of.size) || 16;
      },
      // the board-unit size of a model's numerals (base/type.json numeralText: dot-field stage labels, a bar's label)
      numeralText: () => {
        const ty = board.base.type || {};
        return (((ty.ladder || {})[ty.numeralText || 'numeral']) || {}).size || 22;
      },
      // another component on this board by id, read when used (not at draw time)
      // -> { id, type, values, api, set(values), state(ref, state, opts) } or null. A verdict can land on it: verbs return target { id, part, index }.
      peer: (id) => {
        const o = board.comps.get(id);
        return o ? { id, type: bare(o.card.type), values: o.values, api: o.api || {}, set: (values) => board.setValues(id, values), state: (ref, st, opts) => board.setState({ id, ...ref }, st, opts) } : null;
      },
    };
  }

  draw(rec) {
    rec.ver = (rec.ver || 0) + 1;
    const once = () => {
      this.parts.clear(rec.spec.id);
      rec.el.replaceChildren();
      Object.assign(rec.el.style, { width: `${100 / (rec.pre || 1)}%`, height: `${100 / (rec.pre || 1)}%` });
      rec.api = rec.module.draw(this.ctxFor(rec)) || {};
    };
    // text: the words of a drawn model grow while its picture keeps its room (it is drawn in a smaller box, then
    // enlarged); a component made of words grows whole, and wraps to its slot
    rec.pre = (rec.words || 1) * (rec.html && typeof rec.size === 'number' ? rec.size : 1);
    once();
    if (rec.html === undefined) {
      rec.html = !rec.el.querySelector(':scope > svg, .ccr-cmp, :scope > * > svg');
      if (rec.html && typeof rec.size === 'number') { rec.pre *= rec.size; once(); }
    }
    this.fitComp(rec);
  }

  /**
   * Draw-time size. A domain model always fits its slot: when what it draws (hidden parts too, a later step may enter
   * them) runs past its box it is scaled down until it fits. An author's size is applied here too:
   *   scale: 0.4..3 draws it that much bigger (a model in a slot still stops at its slot; one placed with at does not)
   *   scale: "fit"  draws it as big as its box allows (at most 2.5 times), so no empty margin is left round it
   *   turn          degrees clockwise about its middle
   * The size is kept through the steps, so a model never jumps; it only gives way when a step would run past the box.
   */
  fitComp(rec) {
    if (!rec || !rec.el || !rec.el.isConnected) return;
    const sized = rec.size !== undefined || rec.turn || (rec.pre || 1) !== 1;
    if ((rec.card || {}).tier !== 'domain' && !sized) return;
    if ((rec.api || {}).ownFit && !sized) return; // it lays itself out after it is drawn, and fits its slot itself (classic)
    const el = rec.el, slot = el.parentNode, sc = this.scale || 1, pre = rec.pre || 1;
    const sb = slot.getBoundingClientRect(), W = sb.width / sc, H = sb.height / sc;
    if (!W || !H) return;
    const ox = el.offsetLeft, oy = el.offsetTop; // a transform turns about the element's own corner, wherever its slot puts it
    const moved = (rec.turn || pre !== 1) && (ox || oy) ? `translate(${-ox}px, ${-oy}px) ` : '';
    const base = `${moved}${rec.turn ? `translate(${(W / 2).toFixed(2)}px, ${(H / 2).toFixed(2)}px) rotate(${rec.turn}deg) translate(${(-W / 2).toFixed(2)}px, ${(-H / 2).toFixed(2)}px) ` : ''}${pre !== 1 ? `scale(${pre})` : ''}`.trim();
    const put = (t) => {
      // a move that turns or swells the thing (CSS rotate, scale) does it about the middle of the drawing, not a corner
      const o = !base && !t ? null : sized ? [W / 2 - ox, H / 2 - oy] : [el.offsetWidth / 2, el.offsetHeight / 2];
      const by = (s) => `translate(${(s * o[0]).toFixed(2)}px, ${(s * o[1]).toFixed(2)}px)`;
      el.style.transformOrigin = o ? `${o[0].toFixed(2)}px ${o[1].toFixed(2)}px` : '';
      el.style.transform = o ? `${by(-1)} ${t ? `translate(${t.x.toFixed(2)}px, ${t.y.toFixed(2)}px) scale(${t.k.toFixed(4)}) ` : ''}${base} ${by(1)}` : '';
      const k = pre * (t ? t.k : 1);
      if (Math.abs(k - 1) > 0.001 && sized) el.style.setProperty('--ccr-hit', `${this.hitPx() / sc / k}px`); else el.style.removeProperty('--ccr-hit');
      if (t && t.k < 0.9999) el.dataset.fit = t.k.toFixed(4); else delete el.dataset.fit;
    };
    const ink = () => {
      let u = null;
      for (const n of el.querySelectorAll('*')) {
        if (n.closest('.ccr-mark,.ccr-ring')) continue;
        const paints = n instanceof this.doc.defaultView.SVGElement || n.hasAttribute('data-cc-kind') || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
        if (!paints || n.tagName === 'svg' && n.querySelector('*')) continue;
        let r = n.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        // words may stand taller than the line they sit in (a stacked fraction): their own box counts too
        for (const c of n.childNodes) if (c.nodeType === 3 && c.textContent.trim()) { const g = this.doc.createRange(); g.selectNodeContents(c); const q = g.getBoundingClientRect(); r = { left: Math.min(r.left, q.left), top: Math.min(r.top, q.top), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) }; }
        u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
      }
      // a composed picture given its own box keeps that room (a tray that turns in it stays one size)
      const own = sized && Array.isArray((rec.values || {}).box) && el.querySelector('.ccr-cmp-svg');
      if (u && own) { const r = own.getBoundingClientRect(); u = { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) }; }
      return u && { x: (u.l - sb.left) / sc, y: (u.t - sb.top) / sc, w: (u.r - u.l) / sc, h: (u.b - u.t) / sc };
    };
    const edge = sized ? -3 : 0.5; // a resized model keeps a little air, so a part that lights up stays inside
    const inBox = (U) => U.x >= -edge && U.y >= -edge && U.x + U.w <= W + edge && U.y + U.h <= H + edge;
    const want = rec.size === 'fit' ? 2.5 : typeof rec.size === 'number' && !rec.html ? rec.size : 1;
    if (rec.fitT && Math.abs(rec.fitT.W - W) < 1 && Math.abs(rec.fitT.H - H) < 1) { // keep the size it has, while that still fits
      put(rec.fitT);
      const now = ink();
      if (now && inBox(now)) return;
    }
    const most = rec.fitT && Math.abs(rec.fitT.W - W) < 1 && Math.abs(rec.fitT.H - H) < 1 ? rec.fitT.k : want;
    rec.fitT = null;
    put(null);
    const U = ink();
    if (!U || !U.w && !U.h || (want === 1 && inBox(U))) return;
    const air = sized ? 7 : 1, room = Math.min((W - air) / Math.max(1, U.w), (H - air) / Math.max(1, U.h));
    const free = this.free.has(rec.spec.id) && typeof rec.size === 'number';
    const k = free ? want : Math.min(most, room);
    // where a move has turned it, its size is judged as turned and its middle as drawn (the turn is about that middle)
    let M = U;
    const spun = el.style.rotate;
    if (sized && parseFloat(spun)) { el.style.rotate = '0deg'; M = ink() || U; el.style.rotate = spun; }
    const cx = M.x + M.w / 2, cy = M.y + M.h / 2;
    // the enlarged drawing sits in the middle of its box; a shrunk one stays where it was, nudged inside
    const mid = (c, L, s) => (want !== 1 ? L / 2 : c) - 0 + (want !== 1 ? 0 : Math.max(0, 0.5 - (c - s / 2)) + Math.min(0, L - 0.5 - (c + s / 2)));
    const t = { k, x: mid(cx, W, U.w * k) - ox - (cx - ox) * k, y: mid(cy, H, U.h * k) - oy - (cy - oy) * k, W, H };
    if (rec.size !== undefined) rec.fitT = t;
    put(t);
  }

  /** set act: new values for a component, redrawn in place. */
  setValues(id, values) {
    const rec = this.comps.get(id);
    if (!rec) return;
    rec.values = { ...rec.values, ...values };
    if (rec.api.update) { rec.ver = (rec.ver || 0) + 1; rec.api.update(rec.values); this.fitComp(rec); }
    else this.redraw(rec, null, false); // new values draw in view (as before the layout rebuild)
    // a visual that now draws more (or less) takes that height: the board glides at the next relayout
    if (rec.hug) { const hg = this.drawnHeight(rec); if (hg && Math.abs(hg.h - rec.hug.h) > 1) { rec.hug = hg; this.full = this.solveNow(true); } }
  }

  // ----- text slots -----

  async renderText(slot, content, { quiet = false } = {}) {
    const { card, module } = await this.opts.loader('text');
    if (module.css) addComponentCss('text', module.css, this.doc);
    // { hold: true } with no words: the slot keeps one line's room from the start, empty, so the stage never
    // resizes when its words come (they then fade in where the room already is)
    let hold = false;
    if (content && typeof content === 'object' && content.hold) {
      const { hold: _h, ...rest } = content;
      hold = Object.values(rest).every((v) => v === '' || v === null || v === undefined);
      content = hold ? { caption: '\u00a0' } : rest;
    }
    const values = content === null || content === undefined || content === '' ? null : shorthandValues(slotPart(slot).part, content);
    const prev = this.textSlots.get(slot);
    if (!values) {
      if (prev) { this.parts.clear(slot); prev.el.remove(); this.textSlots.delete(slot); }
      return;
    }
    const el = this.slotEl(slot, slot);
    this.parts.clear(slot);
    const c = { id: slot, slot, type: 'text', values };
    const r = resolveComponent(c, card);
    const host = h(this.doc, 'div', { class: 'ccr-c ccr-c-text', 'data-comp': slot, 'data-type': 'text', 'data-text-slot': slot, 'data-info': this.infoOf(slot) });
    Object.assign(host.style, { position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' });
    el.replaceChildren(host);
    const rec = { spec: c, card, module, slot, variantId: r.variantId, values: r.values, el: host, ver: (prev ? prev.ver || 0 : 0) + 1, held: hold };
    this.textSlots.set(slot, rec);
    this.draw(rec);
    if (hold) { host.dataset.ccrOut = ''; host.setAttribute('aria-hidden', 'true'); }
    if (quiet) return;
    // new words come in after the board has made room for them (a held slot already has it)
    const fresh = !prev || prev.held;
    if (fresh) host.dataset.ccrOut = '';
    if (prev && prev.held) this.pending.add(slot); // its room is already there: in view while it enters
    await this.relayout(!prev ? [slot] : []);
    if (fresh && !hold) { this.pending.delete(slot); await this.runAct({ move: 'enter', target: { id: slot } }); }
  }

  // ----- states -----

  /** setState(ref, state) -> [] or [error]. Refuses a state the variant does not list (check:state-not-allowed). */
  setState(ref, state, opts = {}) {
    if (typeof ref === 'string') ref = { id: ref };
    const st = bare(state);
    const rec = this.comps.get(ref.id) || this.textSlots.get(ref.id);
    if (!rec) return [this.fail('check:id-defined', `no component "${ref.id}"`)];
    const allowed = ((rec.card.variants || {})[rec.variantId] || {}).states || rec.card.states;
    if (Array.isArray(allowed)) {
      const ok = allowed.includes(st) || st === 'default'; // chapter 06: an element takes only the states it lists
      if (!ok) return [this.fail('check:state-not-allowed', `${bare(rec.card.type)}.${rec.variantId} does not take state "${st}"`, `Allowed: ${allowed.join(', ')}.`)];
    }
    let targets = ref.part !== undefined ? this.parts.find(ref) : this.parts.all(ref.id).filter((p) => p.name === this.rootPart(rec));
    if (!targets.length) targets = this.parts.all(ref.id).slice(0, 1);
    // one verdict badge per judged thing: when a verdict paints several parts, only the top-right one carries it
    if (['correct', 'wrong', 'revealed', 'complete'].includes(st)) {
      const r = (p) => this.rectOf(p.node) || { x: 0, y: 0, w: 0 };
      const lead = targets.length > 1 ? targets.reduce((a, p) => (r(p).x + r(p).w - r(p).y > r(a).x + r(a).w - r(a).y ? p : a)) : targets[0];
      for (const p of targets) { if (p === lead) delete p.node.dataset.ccrNoBadge; else p.node.dataset.ccrNoBadge = ''; }
    }
    for (const p of targets) this.parts.paint(p, st, opts);
    return [];
  }

  /** Practice: Check stays in its place (no layout jump), disabled until a learner step holds an entry. */
  showCheck() {
    if (!this.comps.has(CHECK)) return;
    // spent: once the last question is solved, Check leaves (no used control is left on the board)
    const steps = this.spec.steps || [];
    if (this.stepIndex >= 0 && !steps.slice(this.stepIndex + 1).some((st) => st.by === 'learner' && st.expect)) {
      this.runAct({ move: 'exit', target: { id: CHECK } });
      return;
    }
    this.setState(CHECK, 'disabled');
  }

  /** The chapter 06 element a component is (base/states.json elements): its card's, or figure for a domain model. */
  elementOf(rec) {
    const v = (rec.card.variants || {})[rec.variantId] || {};
    return v.element || rec.card.element || (rec.card.tier === 'domain' ? 'figure' : null);
  }

  /** Where the element is judged: 'self', 'slot' (the outcome slot beside it) or 'none'. */
  judgedIn(rec) {
    const e = (((this.base.states || {}).elements || {})[this.elementOf(rec)]) || {};
    return e.judged || 'self';
  }

  /** The part a whole-component ref paints: the variant's first part. */
  rootPart(rec) {
    const v = (rec.card.variants || {})[rec.variantId] || {};
    return (v.parts || [])[0];
  }

  fail(check, message, fix = '') {
    const e = { check, message, fix };
    this.errors.push(e);
    this.emit('error', e);
    return e;
  }

  /** Resolve a target ref to DOM nodes: parts if a part is named, else the component's element. */
  targets(ref) {
    if (typeof ref === 'string') ref = { id: ref };
    if (!ref) return [];
    if (ref.part !== undefined) return this.parts.find(ref).map((p) => p.node);
    const rec = this.comps.get(ref.id) || this.textSlots.get(ref.id);
    return rec ? [rec.el] : [];
  }

  // Components whose first act is "enter" on the whole component start out of view.
  hideLateEntries() {
    const first = new Map();
    const walk = (acts) => {
      for (const a of acts || []) {
        if (!isObj(a)) continue;
        if (a.together) { walk(a.together); continue; }
        const t = a.target === undefined ? null : typeof a.target === 'string' ? { id: a.target } : a.target;
        if (t && t.id && !first.has(t.id)) first.set(t.id, a.move && bare(a.move) === 'enter' && t.part === undefined);
      }
    };
    for (const st of this.spec.steps || []) { walk(st.do); walk(st.right && st.right.do); walk(Array.isArray(st.ladder && st.ladder.show) ? st.ladder.show : []); }
    for (const [id, enters] of first) if (enters && this.comps.has(id)) this.comps.get(id).el.dataset.ccrOut = '';
  }

  // ----- acts -----

  moveCtx() {
    return {
      board: this.el, host: this.host, scale: this.scale, theme: this.theme, profile: this.profile,
      reducedMotion: this.reducedMotion, pacing: this.pacing, tokens: this.base.tokens, base: this.base, moves: this.base.moves,
      play: (id) => this.sound(id), sound: (id) => this.sound(id),
      setState: (ref, st) => this.setState(ref, st),
      rectOf: (n) => this.rectOf(n),
    };
  }

  sound(id) {
    const allowed = this.opts.sounds;
    if (allowed === false || !this.opts.soundPlay) return;
    const name = bare(id);
    if (Array.isArray(allowed) && !allowed.includes(name)) return;
    try { this.opts.soundPlay(name, { reducedMotion: this.reducedMotion }); } catch { /* sound is never required */ }
  }

  /** What a part says, a stacked fraction as "a/b". */
  textOf(ref) { const p = this.parts.find(ref)[0]; return p ? readMaths(p.node) : ''; }

  /** move:point or one of its aliases (tapHint, firstCue, hint). */
  isPoint(id) {
    const m = ((this.base.moves || {}).moves || []).find((x) => x.id === 'move:point');
    return id === 'point' || !!(m && (m.aliases || []).some((x) => bare(x) === id));
  }

  async runAct(a) {
    if (!isObj(a)) return;
    if (a.together) { await Promise.all(a.together.map((x) => this.runAct(x))); return; }
    if (a.move) {
      const id = bare(a.move);
      const ref = typeof a.target === 'string' ? { id: a.target } : a.target;
      let nodes = this.targets(ref);
      const args = { ...(a.args || {}) };
      // args.to may be a target ref ({ id, part, index }): its nodes join the targets (carry: [source, target])
      // and args.to becomes its first node (move: travel to it).
      if (isObj(args.to) && typeof args.to.id === 'string') {
        const to = this.targets(args.to);
        if (!to.length) { this.fail('check:part-exists', `move "${id}": nothing to go to at ${JSON.stringify(args.to)}`, 'Name a part that is drawn.'); return; }
        nodes = [...nodes, ...to];
        args.to = to[0];
      }
      // a whole component coming into view: the board makes room first (glides before it enters)
      if (id === 'enter' && ref && ref.part === undefined && this.recOf(ref.id)) await this.relayout([ref.id]);
      if (id === 'enter') for (const n of nodes) delete n.dataset.ccrOut;
      const rec = ref && this.comps.get(ref.id);
      // an interaction hint (base/hints.json): args.from names where a dragged thing comes from; the targeted
      // component's hint(args, g) supplies its ghost, and the system plays it (runtime/hint.js)
      if (this.isPoint(id)) {
        // from, then (parts pressed after the target) and with (parts that follow the act) name drawn parts
        const one = (x, what) => {
          if (!isObj(x) || typeof x.id !== 'string') return x;
          const n = this.targets(x);
          if (!n.length) { this.fail('check:part-exists', `move "${id}": nothing ${what} at ${JSON.stringify(x)}`, 'Name a part that is drawn.'); return null; }
          return n[0];
        };
        if (isObj(args.from)) { args.from = one(args.from, 'to come from'); if (!args.from) return; }
        if (args.then) { args.then = [].concat(args.then).map((x) => one(x, 'to press next')); if (args.then.includes(null)) return; }
        if (args.with) {
          args.with = [].concat(args.with).filter(isObj).map((w) => ({ ...w, target: one(w.target, 'to follow'), to: one(w.to, 'to go to'), from: one(w.from, 'to come from') }));
          if (args.with.some((w) => !w.target || w.to === null || w.from === null)) return;
        }
        if (rec && typeof rec.api.hint === 'function') { const ha = { ...args, ref }; args.hint = (g) => rec.api.hint(ha, g); }
      }
      const own = rec && rec.api.moves && rec.api.moves[id];
      if (own) await own({ ...args, stressed: a.stressed, ref });
      else if (this.opts.run) await this.opts.run(id, nodes, { ...args, stressed: a.stressed, ref }, this.moveCtx());
      // a value carried into a blank is that component's value from now on: a later redraw keeps it
      if (id === 'carry' && isObj(a.args && a.args.to) && bare(a.args.to.part || '') === 'blank') {
        const to = this.comps.get(a.args.to.id), val = args.value ?? this.textOf(ref);
        if (to && to.api.put && val) {
          to.api.put(val, a.args.to.index);
          // the blank is filled: it is no longer the thing to do now
          for (const p of this.parts.find(a.args.to)) if (/emphasis/.test(p.node.dataset.overlay || '')) this.parts.paint(p, 'default');
        }
      }
      if (id === 'exit') for (const n of nodes) n.dataset.ccrOut = '';
      return;
    }
    if (a.state) {
      const ref = typeof a.target === 'string' ? { id: a.target } : a.target;
      this.setState(ref, a.state);
      if (a.flag) this.setState(ref, a.flag);
      return;
    }
    if (a.set) { this.setValues(a.set.id, a.set.values || {}); await this.relayout(); return; }
    if (a.text) {
      const { slot, ...rest } = a.text;
      const merged = Object.values(rest).every((v) => v === '' || v === null) ? null : rest;
      await this.renderText(slot, merged);
      return;
    }
    if (a.relayout) { await this.relayoutAct(a.relayout); return; }
    if (a.sound) { this.sound(a.sound); }
  }

  /** While nobody answers the open step: the next waiting reminder ({ pulse: true } only points), or the tutor takes over. */
  remind(o) { return this.verbs.remind(o); }
  takeOver() { return this.verbs.takeOver(); }

  async runActs(list) { for (const a of list || []) await this.runAct(a); }

  /** Wait until every animation on the board has finished; a zone an exit emptied then closes (the board glides). */
  async rest() {
    const settle = async () => {
      for (let i = 0; i < 3; i++) {
        const anims = (this.el.getAnimations ? this.el.getAnimations({ subtree: true }) : []).filter((x) => x.id !== 'ccr-attention' && x.effect && x.effect.getTiming().iterations !== Infinity);
        if (!anims.length) break;
        await Promise.all(anims.map((x) => x.finished.catch(() => {})));
      }
    };
    await settle();
    this.pending.clear();
    await this.relayout();
    await settle();
    this.parts.syncOverlay();
    this.emit('rest', { step: this.stepIndex >= 0 ? (this.spec.steps[this.stepIndex] || {}).id : null });
  }

  // ----- steps -----

  /** Play every step from the next one to the end (or to step id `to`, inclusive). */
  async play({ to } = {}) {
    const steps = this.spec.steps || [];
    while (this.stepIndex < steps.length - 1) {
      await this.next();
      if (to !== undefined && steps[this.stepIndex].id === to) break;
    }
    this.emit('end', {});
  }

  /** Jump to the rest of step `id`: earlier steps play at once (reduced motion), then this one plays. */
  async playTo(id, { answer = 'right' } = {}) {
    const steps = this.spec.steps || [];
    const at = steps.findIndex((s) => s.id === id);
    if (at < 0) throw new Error(`no step "${id}"`);
    const rm = this.reducedMotion;
    this.reducedMotion = true;
    while (this.stepIndex < at - 1) {
      const p = this.next();
      if (steps[this.stepIndex].by === 'learner') await this.verbs.autoAnswer(answer);
      await p;
    }
    this.reducedMotion = rm;
    return this.next();
  }

  /** Run the next step to its rest. A learner step resolves when its ladder ends. */
  async next() {
    const steps = this.spec.steps || [];
    if (this.stepIndex >= steps.length - 1) return null;
    this.stepIndex += 1;
    const st = steps[this.stepIndex];
    this.releaseAttention();
    this.emit('step', { id: st.id, by: st.by, index: this.stepIndex });
    if (st.line) this.emit('line', { id: st.id, text: notate(st.line, { maths: false }), kind: 'line' });
    // what this step brings into view changes the zones: the board glides into its new boxes before the acts
    await this.relayout(entering(st.do));
    await this.runActs(st.do);
    if (st.by === 'learner') await this.verbs.ask(st);
    await this.rest();
    return st;
  }

  /** Gold is one thing per step: a new step, or a learner's answer, releases the last one. */
  releaseAttention() {
    for (const p of this.parts.all()) if ((p.node.dataset.overlay || '').includes('attention')) this.parts.paint(p, 'attention', { off: true });
  }

  get step() { return (this.spec.steps || [])[this.stepIndex] || null; }

  setTheme(theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this.el.dataset.theme = this.theme;
  }

  snapshot() {
    const comps = {};
    for (const [id, rec] of [...this.comps].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) { // by id: mount order is async
      const r = this.rectOf(rec.el);
      comps[id] = { out: rec.el.hasAttribute('data-ccr-out'), box: r && [r.x, r.y, r.w, r.h].map((v) => Math.round(v)) };
    }
    return { step: this.step && this.step.id, comps, parts: this.parts.snapshot() };
  }

  destroy() {
    this.ro?.disconnect();
    this.verbs.cancel();
    this.el?.remove();
  }
}

/** The components a list of acts brings into view whole (move enter, no part). */
function entering(acts, out = []) {
  for (const a of acts || []) {
    if (!isObj(a)) continue;
    if (a.together) entering(a.together, out);
    const t = typeof a.target === 'string' ? { id: a.target } : a.target;
    if (a.move && bare(a.move) === 'enter' && isObj(t) && t.part === undefined) out.push(t.id);
  }
  return out;
}

function getComputedStyleSafe(n) {
  return n.ownerDocument.defaultView.getComputedStyle(n);
}

export { BOARD_W, BOARD_H, sleep };

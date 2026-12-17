// The board: scale to the host, lay out slots, draw components, render text slots,
// paint states, run acts and steps, pack at rest (architecture §3, §5, §7, §8, D7).

import { Parts } from './parts.js';
import { ensureStyle, addComponentCss } from './style.js';
import { notate } from './text.js';
import { Verbs } from './verbs.js';
import { bare, isObj, resolveComponent, CHECK } from './resolve.js';

const BOARD_W = 924;
const BOARD_H = 519.75;
const SVG_NS = 'http://www.w3.org/2000/svg';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- layout (pure) ----------

const overlapX = (a, b) => a[0] < b[0] + b[2] - 0.5 && b[0] < a[0] + a[2] - 0.5;
const overlapY = (a, b) => a[1] < b[1] + b[3] - 0.5 && b[1] < a[1] + a[3] - 0.5;
const hits = (a, b) => overlapX(a, b) && overlapY(a, b);

/**
 * layoutBoxes(layout, settings, present) -> { slots: { name: box }, zones: { header, footer }, dropped: [names] }
 * present: { header: bool, footer: bool }. Boxes are [x, y, w, h] in board units.
 */
/** Stacks: slots joined (transitively) by horizontal overlap, so a full-width slot joins every column it spans. */
function stacksOf(boxes) {
  const names = Object.keys(boxes);
  const group = new Map(names.map((n) => [n, n]));
  const root = (n) => (group.get(n) === n ? n : root(group.get(n)));
  for (const a of names) for (const b of names) if (a < b && overlapX(boxes[a], boxes[b])) group.set(root(a), root(b));
  const stacks = {};
  for (const n of names) (stacks[root(n)] ||= []).push(n);
  return Object.values(stacks);
}

/** Rows of a stack, top down: slots that share height. */
function rowsOf(boxes, members) {
  const rows = [];
  for (const n of [...members].sort((a, b) => boxes[a][1] - boxes[b][1])) {
    const b = boxes[n];
    const row = rows.find((r) => b[1] < r.y + r.h - 0.5 && r.y < b[1] + b[3] - 0.5);
    if (row) { row.members.push(n); row.h = Math.max(row.h, b[1] + b[3] - row.y); }
    else rows.push({ y: b[1], h: b[3], members: [n] });
  }
  return rows;
}

export function layoutBoxes(layout, settings = {}, present = {}, zoneGap = 12, checkH = 84) {
  const arr = settings.arrangement || layout.arrangement;
  const set = (layout.arrangements && layout.arrangements[arr]) || null;
  const slots = {};
  for (const [name, s] of Object.entries(layout.slots || {})) {
    const box = set ? set[name] : s.box;
    if (box) slots[name] = { box: box.slice(), fixed: !!s.fixed, text: !!s.text, info: s.info };
  }
  let zonesOn = { header: !!present.header, footer: !!present.footer };
  if (Array.isArray(settings.zones)) zonesOn = { header: settings.zones.includes('header'), footer: settings.zones.includes('footer') };
  const zones = {};
  for (const z of ['header', 'footer']) if (zonesOn[z] && layout.zones && layout.zones[z]) zones[z] = layout.zones[z].slice();
  // A fixed text slot under a zone (a title or label in the zone's place) gives way to it.
  const dropped = [];
  for (const [name, s] of Object.entries(slots)) {
    if (Object.values(zones).some((z) => hits(z, s.box)) && s.fixed && s.text) { dropped.push(name); delete slots[name]; }
  }
  // Practice (M6): a Check zone under the answer area, unless the arrangement has its own check slot.
  if (present.check && !slots.check) {
    const a = (slots[present.check] || {}).box || [82, 0, 760, 0];
    const bottom = zones.footer && overlapX(zones.footer, a) ? zones.footer[1] - zoneGap : BOARD_H - 20;
    zones.check = [a[0], bottom - checkH, a[2], checkH];
  }
  // Squeeze each stack (slots joined by horizontal overlap) between the zones.
  const boxOf = Object.fromEntries(Object.entries(slots).map(([n, s]) => [n, s.box]));
  for (const members of stacksOf(boxOf)) {
    const boxes = members.map((n) => slots[n].box);
    const top = Math.min(...boxes.map((b) => b[1]));
    const bottom = Math.max(...boxes.map((b) => b[1] + b[3]));
    let nTop = top, nBottom = bottom;
    const span = [Math.min(...boxes.map((b) => b[0])), 0, 0, 0];
    span[2] = Math.max(...boxes.map((b) => b[0] + b[2])) - span[0];
    if (zones.header && overlapX(zones.header, span)) nTop = Math.max(top, zones.header[1] + zones.header[3] + zoneGap);
    for (const z of [zones.footer, zones.check]) if (z && overlapX(z, span)) nBottom = Math.min(nBottom, z[1] - zoneGap);
    if (nTop === top && nBottom === bottom) continue;
    const rows = rowsOf(boxOf, members);
    for (const r of rows) r.fixed = r.members.every((n) => slots[n].fixed);
    const gaps = rows.slice(1).map((r, i) => r.y - (rows[i].y + rows[i].h));
    const fixedH = rows.filter((r) => r.fixed).reduce((s, r) => s + r.h, 0);
    const freeH = rows.filter((r) => !r.fixed).reduce((s, r) => s + r.h, 0);
    const room = nBottom - nTop - gaps.reduce((s, g) => s + g, 0) - fixedH;
    const k = freeH > 0 ? Math.max(0, room) / freeH : 1;
    let y = nTop;
    rows.forEach((r, i) => {
      const h = r.fixed ? r.h : r.h * k;
      for (const n of r.members) {
        const b = slots[n].box;
        const off = b[1] - r.y;
        b[1] = y + (r.fixed ? off : off * k);
        if (!slots[n].fixed) b[3] = b[3] * k;
      }
      y += h + (gaps[i] || 0);
    });
  }
  const out = {};
  for (const [n, s] of Object.entries(slots)) out[n] = s.box;
  if (settings.mirror) {
    const flip = (b) => [BOARD_W - b[0] - b[2], b[1], b[2], b[3]];
    for (const n of Object.keys(out)) out[n] = flip(out[n]);
    for (const z of Object.keys(zones)) zones[z] = flip(zones[z]);
  }
  return { slots: out, zones, dropped, info: Object.fromEntries(Object.entries(slots).map(([n, s]) => [n, s])) };
}

export function layoutOf(layouts, id) {
  if (!layouts) return null;
  const all = layouts.layouts || layouts;
  if (all[id]) return all[id];
  return Object.values(all).find((l) => (l.aliases || []).some((a) => a === id || bare(a) === id)) || null;
}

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

  // ----- mount -----
  async mount() {
    ensureStyle(this.base, this.doc);
    const doc = this.doc;
    const el = h(doc, 'div', { class: 'ccr-board', 'data-theme': this.theme, 'data-band': this.band, 'data-profile': this.profile, role: 'group', 'aria-label': this.spec.claim || this.spec.key });
    el.style.width = `${BOARD_W}px`;
    el.style.height = `${BOARD_H}px`;
    this.el = el;
    if (getComputedStyleSafe(this.host).position === 'static') this.host.style.position = 'relative';
    this.host.appendChild(el);

    const layout = layoutOf(this.base.layouts, this.spec.layout);
    if (!layout) throw new Error(`layout "${this.spec.layout}" is not defined`);
    this.layout = layout;
    const present = { header: !!this.spec.header, footer: !!this.spec.footer };
    // Practice commits with Check (M6): find the answer area (the first learner step's component)
    const ask = (this.spec.steps || []).find((st) => st.by === 'learner' && st.expect);
    const on = ask && (typeof ask.expect.on === 'string' ? ask.expect.on : (ask.expect.on || {}).id);
    const ans = (this.spec.components || []).find((c) => c.id === on);
    if (this.checkMode && ans && !(this.spec.components || []).some((c) => c.slot === 'check')) present.check = ans.slot;
    const boxes = layoutBoxes(layout, this.spec.layoutSettings || {}, present, (this.base.layouts || {}).zoneGap || 12, (this.base.layouts || {}).checkH || 84);
    this.boxes = boxes;

    // zones and slots
    this.slotEls = {};
    for (const [name, box] of Object.entries(boxes.zones)) this.slotEls[name] = this.box(h(doc, 'div', { class: 'ccr-zone', 'data-slot': name, 'data-info': name === 'header' ? 'context' : 'instruction' }), box);
    for (const [name, box] of Object.entries(boxes.slots)) {
      const info = (layout.slots[name] || {}).info;
      this.slotEls[name] = this.box(h(doc, 'div', { class: 'ccr-slot', 'data-slot': name, 'data-info': info }), box);
    }
    for (const n of Object.values(this.slotEls)) el.appendChild(n);
    this.overlayEl = h(doc, 'div', { class: 'ccr-overlay', 'aria-hidden': 'true' });
    el.appendChild(this.overlayEl);

    this.fit();
    if (this.doc.defaultView.ResizeObserver) {
      this.ro = new this.doc.defaultView.ResizeObserver(() => this.fit());
      this.ro.observe(this.host);
    }

    // text slots
    if (this.spec.header) await this.renderText('header', this.spec.header);
    if (this.spec.footer) await this.renderText('footer', this.spec.footer);
    for (const [name, s] of Object.entries(layout.slots || {})) {
      if (s.text && this.spec[name] !== undefined && this.slotEls[name]) await this.renderText(name, this.spec[name]);
    }

    // components
    const comps = [...(this.spec.components || [])];
    if (present.check) comps.push({ id: CHECK, slot: 'check', type: 'button', preset: 'check', role: 'instruction' });
    await Promise.all(comps.map((c) => this.addComponent(c)));
    if (present.check) this.showCheck();
    this.hideLateEntries();
    await this.rest();
    this.emit('mounted', { key: this.spec.key });
    return this;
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
    const info = c.role || (this.layout.slots[c.slot] || {}).info;
    return (t.infoHues || {})[info] || null;
  }

  async addComponent(c) {
    const slotEl = this.slotEls[c.slot];
    if (!slotEl) { this.errors.push({ check: 'check:slot-exists', path: `$.components.${c.id}`, message: `no slot "${c.slot}" on this board` }); return; }
    const { card, module } = await this.opts.loader(bare(c.type));
    const r = resolveComponent(c, card);
    const rec = { spec: c, card, module, slot: c.slot, variantId: r.variantId, values: r.values, defs: r.defs };
    const el = h(this.doc, 'div', { class: `ccr-c ccr-c-${bare(c.type)}`, 'data-comp': c.id, 'data-type': bare(c.type), 'data-variant': r.variantId });
    Object.assign(el.style, { position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' });
    const hue = this.hueOf(c);
    if (hue) el.dataset.hue = hue;
    if (c.focus) el.dataset.focus = '';
    el.dataset.info = c.role || (this.layout.slots[c.slot] || {}).info || '';
    slotEl.appendChild(el);
    rec.el = el;
    this.comps.set(c.id, rec);
    if (module.css) addComponentCss(bare(c.type), module.css, this.doc);
    this.draw(rec);
  }

  ctxFor(rec) {
    const board = this;
    const box = (rec.box = this.boxes.slots[rec.slot] || this.boxes.zones[rec.slot]);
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
      // the verbs the board's learner steps ask of this component (a model nobody taps needs no hit room)
      asked: (this.spec.steps || []).filter((st) => st.by === 'learner' && st.expect && bare(typeof st.expect.on === 'string' ? st.expect.on : (st.expect.on || {}).id) === rec.spec.id).map((st) => bare(st.expect.verb || '')),
      // the band hit size in board units at the current scale
      hitUnits: () => board.hitPx() / (board.scale || 1),
      // the board-unit size a model's own words land at after its scale (base/type.json modelText: the label step)
      modelText: () => {
        const ty = board.base.type || {};
        return (((ty.ladder || {})[ty.modelText || 'label']) || {}).size || 16;
      },
      // the board-unit size of a model's numerals (base/type.json numeralText: dot-field stage labels, a bar's label)
      numeralText: () => {
        const ty = board.base.type || {};
        return (((ty.ladder || {})[ty.numeralText || 'numeral']) || {}).size || 22;
      },
      // another component on this board by id, read when used (not at draw time)
      // -> { id, type, values, api, set(values) } or null. A verdict can land on it: verbs return target { id, part, index }.
      peer: (id) => {
        const o = board.comps.get(id);
        return o ? { id, type: bare(o.card.type), values: o.values, api: o.api || {}, set: (values) => board.setValues(id, values) } : null;
      },
    };
  }

  draw(rec) {
    this.parts.clear(rec.spec.id);
    rec.el.replaceChildren();
    rec.api = rec.module.draw(this.ctxFor(rec)) || {};
    this.fitComp(rec);
  }

  /**
   * Draw-time fit: a domain model always fits its slot. When what it draws (hidden parts too: a later step
   * may enter them) runs past its host box, the host is scaled down (and nudged) until it fits. Words in a
   * domain model shrink with it; check:text-floor and check:hit-target still measure the result.
   */
  fitComp(rec) {
    if (!rec || !rec.el || (rec.card || {}).tier !== 'domain' || !rec.el.isConnected) return;
    const el = rec.el;
    el.style.transform = ''; el.style.transformOrigin = '';
    delete el.dataset.fit;
    const sc = this.scale || 1;
    const hb = el.getBoundingClientRect();
    if (!hb.width || !hb.height) return;
    let u = null;
    for (const n of el.querySelectorAll('*')) {
      if (n.closest('.ccr-mark,.ccr-ring')) continue;
      const paints = n instanceof this.doc.defaultView.SVGElement || n.hasAttribute('data-cc-kind') || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (!paints || n.tagName === 'svg' && n.querySelector('*')) continue;
      const r = n.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
    }
    if (!u) return;
    const tol = 0.5 * sc;
    if (u.l >= hb.left - tol && u.t >= hb.top - tol && u.r <= hb.right + tol && u.b <= hb.bottom + tol) return;
    // in board units, relative to the host
    const U = { x: (u.l - hb.left) / sc, y: (u.t - hb.top) / sc, w: (u.r - u.l) / sc, h: (u.b - u.t) / sc };
    const W = hb.width / sc, H = hb.height / sc;
    const k = Math.min(1, (W - 1) / U.w, (H - 1) / U.h);
    const cx = U.x + U.w / 2, cy = U.y + U.h / 2;
    const l = cx - (U.w * k) / 2, t = cy - (U.h * k) / 2;
    const dx = Math.max(0, 0.5 - l) + Math.min(0, W - 0.5 - (l + U.w * k));
    const dy = Math.max(0, 0.5 - t) + Math.min(0, H - 0.5 - (t + U.h * k));
    el.style.transformOrigin = `${cx.toFixed(2)}px ${cy.toFixed(2)}px`;
    el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${k.toFixed(4)})`;
    el.dataset.fit = k.toFixed(4);
  }

  /** set act: new values for a component, redrawn in place. */
  setValues(id, values) {
    const rec = this.comps.get(id);
    if (!rec) return;
    rec.values = { ...rec.values, ...values };
    if (rec.api.update) { rec.api.update(rec.values); this.fitComp(rec); }
    else {
      const states = this.parts.all(id).map((p) => [p.name, p.index, p.node.dataset.state, p.node.dataset.overlay, p.node.dataset.flag]);
      this.draw(rec);
      for (const [name, index, st, ov, fl] of states) {
        const p = this.parts.find({ id, part: name, index })[0];
        if (!p) continue;
        if (st && st !== 'default') this.parts.paint(p, st);
        for (const o of (ov || '').split(' ').filter(Boolean)) this.parts.paint(p, o);
        for (const f of (fl || '').split(' ').filter(Boolean)) this.parts.paint(p, f);
      }
    }
  }

  // ----- text slots -----

  async renderText(slot, content) {
    const el = this.slotEls[slot];
    if (!el) return;
    const { card, module } = await this.opts.loader('text');
    if (module.css) addComponentCss('text', module.css, this.doc);
    el.replaceChildren();
    this.parts.clear(slot);
    if (content === null || content === undefined || content === '') return;
    const values = textValues(slot, content);
    if (!values) return;
    const c = { id: slot, slot, type: 'text', values };
    const r = resolveComponent(c, card);
    const host = h(this.doc, 'div', { class: 'ccr-c ccr-c-text', 'data-comp': slot, 'data-type': 'text', 'data-text-slot': slot });
    Object.assign(host.style, { position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' });
    el.appendChild(host);
    const rec = { spec: c, card, module, slot, variantId: r.variantId, values: r.values, el: host };
    this.textSlots.set(slot, rec);
    this.draw(rec);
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
      const ok = allowed.includes(st) || (['revealed', 'complete'].includes(st) && allowed.includes('correct')) || (st === 'default');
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
      if (id === 'enter') for (const n of nodes) delete n.dataset.ccrOut;
      const rec = ref && this.comps.get(ref.id);
      const own = rec && rec.api.moves && rec.api.moves[id];
      if (own) await own({ ...args, stressed: a.stressed, ref });
      else if (this.opts.run) await this.opts.run(id, nodes, { ...args, stressed: a.stressed, ref }, this.moveCtx());
      if (id === 'exit') for (const n of nodes) n.dataset.ccrOut = '';
      return;
    }
    if (a.state) {
      const ref = typeof a.target === 'string' ? { id: a.target } : a.target;
      this.setState(ref, a.state);
      if (a.flag) this.setState(ref, a.flag);
      return;
    }
    if (a.set) { this.setValues(a.set.id, a.set.values || {}); return; }
    if (a.text) {
      const { slot, ...rest } = a.text;
      const prev = this.textSlots.get(slot);
      const merged = Object.values(rest).every((v) => v === '' || v === null) ? null : rest;
      await this.renderText(slot, merged && prev ? merged : merged);
      return;
    }
    if (a.sound) { this.sound(a.sound); }
  }

  async runActs(list) { for (const a of list || []) await this.runAct(a); }

  /** Wait until every animation on the board has finished, then pack (D7). */
  async rest() {
    for (let i = 0; i < 3; i++) {
      const anims = (this.el.getAnimations ? this.el.getAnimations({ subtree: true }) : []).filter((x) => x.id !== 'ccr-attention' && x.effect && x.effect.getTiming().iterations !== Infinity);
      if (!anims.length) break;
      await Promise.all(anims.map((x) => x.finished.catch(() => {})));
    }
    this.pack();
    this.parts.syncOverlay();
    this.emit('rest', { step: this.stepIndex >= 0 ? (this.spec.steps[this.stepIndex] || {}).id : null });
  }

  /**
   * Packing at rest (D7): in each stack of slots, the content in view is centred in the stack's span.
   * A slot with nothing in view gives its room; nothing glides (applied at once).
   */
  pack() {
    const boxes = this.boxes.slots;
    for (const n of Object.keys(boxes)) this.slotEls[n].style.translate = '';
    for (const members of stacksOf(boxes)) {
      const rows = rowsOf(boxes, members);
      const shown = rows.filter((r) => r.members.some((n) => this.inView(n)));
      if (!shown.length || shown.length === rows.length) continue;
      // the shown rows, the layout's own gap apart, centred in the stack
      const gaps = rows.slice(1).map((r, i) => r.y - (rows[i].y + rows[i].h)).filter((g) => g > 0);
      const gap = gaps.length ? Math.min(...gaps) : 0;
      const top = rows[0].y, bottom = Math.max(...rows.map((r) => r.y + r.h));
      let y = (top + bottom) / 2 - (shown.reduce((t, r) => t + r.h, 0) + gap * (shown.length - 1)) / 2;
      for (const r of shown) {
        for (const n of r.members) this.slotEls[n].style.translate = `0 ${y - r.y}px`;
        y += r.h + gap;
      }
    }
  }

  inView(slot) {
    const el = this.slotEls[slot];
    if (!el || !el.firstElementChild) return false;
    return [...el.children].some((c) => !c.hasAttribute('data-ccr-out'));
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

/** Spec text for a slot -> text component values. */
export function textValues(slot, content) {
  if (typeof content === 'string') {
    const role = { header: 'heading', footer: 'cue', label: 'caption', callout: 'body', title: 'heading', sub: 'body', nudge: 'cue', stem: 'statement' }[slot.split('-')[0]] || 'body';
    return { role, text: content };
  }
  if (!isObj(content)) return null;
  if (content.title !== undefined) return { role: 'heading', text: content.title, ...(content.eyebrow ? { term: content.eyebrow } : {}) };
  if (content.cue !== undefined) return { role: 'cue', text: content.cue };
  if (content.statement !== undefined) return { role: 'statement', text: content.statement };
  if (content.caption !== undefined) return { role: 'caption', text: content.caption };
  const t = content.line ?? content.text ?? content.body;
  if (t === undefined) return null;
  return textValues(slot, t);
}

function getComputedStyleSafe(n) {
  return n.ownerDocument.defaultView.getComputedStyle(n);
}

export { BOARD_W, BOARD_H, sleep };

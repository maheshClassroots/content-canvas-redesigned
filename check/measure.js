// In-page measures for the drawn checks (acceptance B). Runs in the browser on a mounted board at rest.
// measure(board, { hitPx }) -> { findings: [{ check, severity, path, message, fix }], samples: [...], nodes }
// Samples are pairs of screen points the Node side reads from the screenshot (check:contrast-graphic).

const isOut = (el) => !!el.closest('[data-ccr-out],[data-ccr-dropped]') || getComputedStyle(el).visibility === 'hidden';

export function parseColour(s) {
  if (!s) return null;
  let m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/.exec(s);
  if (m) {
    let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [Number(m[1]), Number(m[2]), Number(m[3]), a];
  }
  m = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(s);
  if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : Number(m[4])];
  return null;
}

export function luminance([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const blend = (top, under) => {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
};

/** sRGB -> OKLCH { L, C, h } */
export function oklch([r, g, b]) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L, C, h };
}

/** The opaque colour behind an element: its own and its ancestors' backgrounds, over the page. */
export function backdrop(el) {
  const layers = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const c = parseColour(getComputedStyle(n).backgroundColor);
    if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
  }
  let out = [255, 255, 255, 1];
  for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
  return out;
}

const px = (v) => parseFloat(v) || 0;
const where = (el) => {
  const p = el.closest('[data-part]');
  const comp = el.closest('[data-comp]');
  return `${comp ? comp.dataset.comp : 'board'}${p ? `.${p.dataset.part}[${p.dataset.index}]` : ''}`;
};

// words not displayed have an empty box (a Range over them still has one, and checkVisibility() says yes for SVG)
const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 || r.height > 0 || getComputedStyle(el).display === 'contents'; };
function textNodes(root) {
  const out = [];
  const w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() && !isOut(n.parentElement) && shown(n.parentElement)) out.push(n);
  return out;
}

/** The size a text is drawn at, in board units, whatever scales it (an SVG viewBox, a fitted or resized model). */
function sizeIn(el, scale) {
  const fs = px(getComputedStyle(el).fontSize);
  if (el instanceof SVGElement && el.getScreenCTM) { const m = el.getScreenCTM(); return (fs * Math.hypot(m.a, m.b)) / scale; }
  return (fs * (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : scale)) / scale;
}

function rectIn(board, r) {
  const b = board.el.getBoundingClientRect(), s = board.scale;
  return { x: (r.left - b.left) / s, y: (r.top - b.top) / s, w: r.width / s, h: r.height / s };
}
const right = (r) => r.x + r.w, bottom = (r) => r.y + r.h;
const inside = (a, b, tol) => a.x >= b.x - tol && a.y >= b.y - tol && right(a) <= right(b) + tol && bottom(a) <= bottom(b) + tol;
const overlap = (a, b) => Math.max(0, Math.min(right(a), right(b)) - Math.max(a.x, b.x)) * Math.max(0, Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y));

/** The drawn extent of a component host: every visible descendant, edges included, marks and rings excluded. */
function drawnUnion(board, host) {
  let u = null;
  for (const el of host.querySelectorAll('*')) {
    if (el.closest('.ccr-mark,.ccr-ring') || isOut(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'contents') continue;
    if (el.tagName === 'svg' && el.firstElementChild) continue; // an svg's own box is not ink: its shapes are
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const box = rectIn(board, r);
    box.h += px(cs.getPropertyValue('--p-edge-show')) && el.matches('[data-cc-kind]') ? px(cs.getPropertyValue('--p-edge-h')) : 0;
    const hasPaint = el.matches('[data-cc-kind]') || el.childNodes.length && [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) || el instanceof SVGElement;
    if (!hasPaint) continue;
    u = u ? { x: Math.min(u.x, box.x), y: Math.min(u.y, box.y), w: 0, h: 0, r: Math.max(right(u), right(box)), b: Math.max(bottom(u), bottom(box)) } : { ...box, r: right(box), b: bottom(box) };
    u.w = u.r - u.x; u.h = u.b - u.y;
  }
  return u;
}

/** check:compose-apart's judgement over resolved colours (fill and edge already blended; null when not painted). */
export function apartProblem({ fill, edge, bg, many }) {
  const best = Math.max(fill ? contrast(fill, bg) : 1, edge ? contrast(edge, bg) : 1);
  if (best < 3 - 0.01) return `${best.toFixed(2)}:1 on what it is drawn on; needs 3:1`;
  if (many && fill && edge && contrast(edge, fill) < 3 - 0.01) return `its copies share a fill and their edge is ${contrast(edge, fill).toFixed(2)}:1 on it; needs 3:1`;
  return null;
}

export function measure(board, { hitPx, decorative = [] } = {}) {
  const F = [];
  const add = (check, path, message, fix, severity = 'error') => F.push({ check: `check:${check}`, severity, path, message, fix });
  const root = board.el;
  const scale = board.scale;
  const samples = [];
  const page = backdrop(root.ownerDocument.body);

  // --- check:text-floor, check:contrast-text, check:text-fit
  const seen = new Set();
  for (const t of textNodes(root)) {
    const el = t.parentElement;
    if (el.closest('.ccr-mark')) continue;
    if (el.closest('[data-ccr-motion^="hint-"]')) continue; // an interaction hint's ghost is grey on purpose (base/hints.json)
    const cs = getComputedStyle(el);
    let size = px(cs.fontSize);
    if (el instanceof SVGElement && el.getScreenCTM) size *= el.getScreenCTM().a / scale;
    if (size < 12 - 0.01) add('text-floor', where(el), `text "${t.textContent.trim().slice(0, 30)}" is ${size.toFixed(2)} board units; the floor is 12`, 'Use a larger role, or give the component a bigger slot.');
    if (!seen.has(el)) {
      seen.add(el);
      const exempt = el.closest('[data-state="disabled"]');
      const fg = parseColour(cs.color);
      const bg = backdrop(el);
      if (fg && !exempt) {
        const ratio = contrast(blend(fg, bg), bg);
        const w = Number(cs.fontWeight) || 400;
        const large = size >= 24 || (size >= 18.66 && w >= 600);
        const floor = large ? 3 : 4.5;
        if (ratio < floor - 0.01) add('contrast-text', where(el), `text "${t.textContent.trim().slice(0, 30)}" is ${ratio.toFixed(2)}:1 on its background; needs ${floor}:1`, 'The ink comes from the state matrix: check the state, hue and theme.');
      }
    }
    // ink within 2 of its boxes: the part it is painted on, and its slot
    const range = root.ownerDocument.createRange();
    range.selectNodeContents(t);
    for (const rr of range.getClientRects()) {
      const ink = rectIn(board, rr);
      const host = el.closest('[data-cc-kind="control"],[data-cc-kind="surface"]:not([data-look="bare"])');
      const slot = el.closest('.ccr-slot,.ccr-zone');
      for (const box of [host, slot]) {
        if (!box) continue;
        const b = rectIn(board, box.getBoundingClientRect());
        if (!inside(ink, b, 2)) { add('text-fit', where(el), `text "${t.textContent.trim().slice(0, 30)}" runs past its ${box === slot ? 'slot' : 'box'} (${fmt(ink)} in ${fmt(b)})`, 'Say less, or use a slot with room; type never shrinks.'); break; }
      }
    }
  }

  // --- check:hit-target (screen px)
  for (const el of root.querySelectorAll('[data-ccr-hit]')) {
    if (isOut(el) || el.closest('[data-state="disabled"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < hitPx - 0.5 || r.height < hitPx - 0.5) add('hit-target', where(el), `hit area ${r.width.toFixed(1)} x ${r.height.toFixed(1)} px; the band needs ${hitPx} x ${hitPx}`, 'The runtime sizes controls from --ccr-hit; give the slot room.');
  }

  // --- check:inside-slot, check:no-overlap, check:focus-largest
  const drawn = [];
  for (const host of root.querySelectorAll('.ccr-slot > .ccr-c, .ccr-zone > .ccr-c')) {
    if (isOut(host)) continue;
    const u = drawnUnion(board, host);
    if (!u) continue;
    const slotEl = host.parentElement;
    const slot = rectIn(board, slotEl.getBoundingClientRect());
    const id = host.dataset.comp;
    const rec_ = board.comps.get(id) || {}, onBoard = { x: 0, y: 0, w: 924, h: 519.75 };
    if (!inside(u, rec_.turn ? onBoard : slot, 1)) add('inside-slot', id, `"${id}" draws ${fmt(u)} outside its slot ${slotEl.dataset.slot} ${fmt(slot)}`, board.free && board.free.has(id) ? 'Give it a bigger box (at), or a smaller scale.' : 'Fewer items, or a layout with a bigger slot.');
    drawn.push({ id, layer: rec_.spec && (rec_.spec.layer !== undefined || slotEl.style.zIndex !== ''), u, info: host.dataset.info, focus: host.hasAttribute('data-focus'), host });
  }
  for (let i = 0; i < drawn.length; i++) for (let j = i + 1; j < drawn.length; j++) {
    const a = overlap(drawn[i].u, drawn[j].u);
    const holds = (d, o) => ((d.host.querySelector('.ccr-surface[data-holds]') || {}).dataset || {}).holds !== undefined && (d.host.dataset.holds || '').split(' ').includes(o.id);
    if (a > 1 && !drawn[i].layer && !drawn[j].layer && !holds(drawn[i], drawn[j]) && !holds(drawn[j], drawn[i])) add('no-overlap', `${drawn[i].id} x ${drawn[j].id}`, `"${drawn[i].id}" and "${drawn[j].id}" overlap by ${a.toFixed(0)} square units`, 'Move one, or, if one is meant to sit on the other, give the front one "layer": 1.');
  }
  const teach = drawn.filter((d) => d.info === 'explanation');
  const focus = drawn.find((d) => d.focus);
  if (focus) {
    const area = (d) => d.u.w * d.u.h;
    const bigger = teach.find((d) => d !== focus && area(d) > area(focus) + 1);
    if (bigger) add('focus-largest', focus.id, `the focus "${focus.id}" is smaller than "${bigger.id}"`, 'Put the focus in the largest slot.', 'warn');
    // the status quo draws its focus model to fill its slot: at least 60% of the slot's width or of its height
    const fs = rectIn(board, focus.host.parentElement.getBoundingClientRect());
    const model = !!focus.host.querySelector(':scope > svg'); // a drawn model, not text, a list or controls
    if (model && fs.w > 0 && fs.h > 0 && focus.u.w < 0.6 * fs.w && focus.u.h < 0.6 * fs.h) {
      add('focus-fills', focus.id, `the focus "${focus.id}" draws ${fmt(focus.u)} in a slot ${fmt(fs)}: under 60% of its width and of its height`, 'Draw the model to its slot (crop the model space to the drawing), or use a smaller slot.', 'warn');
    }
  }

  // --- check:zone-share (drawn: the solved zones) and the fill (check:fill is judged over the steps by render.mjs)
  const G = board.G || {}, zones = (board.layout || {}).zones || {}, cur = board.cur || {};
  const IH = (G.board ? G.board.height : 519.75) - 2 * (G.pad || 24);
  const kind = board.spec.kind || 'content';
  // zone-share is a board-unit rule: on a board drawn smaller than the 988 frame, controls grow to the screen hit
  // size (L10) and take height from the zones, so there it warns (one home for this grading: render.mjs and audit())
  const zsev = root.getBoundingClientRect().width < 988 - 1 ? 'warn' : 'error';
  if (zones.header && G.headerMax && zones.header[3] > G.headerMax + 0.5 && (cur.frameSettings || {}).header !== 'column') {
    add('zone-share', 'header', `the header is ${Math.round(zones.header[3])} units tall; at most ${G.headerMax} (a fifth of the board)`, 'Keep the header to its title, statement or anchor; move the rest to the footer or the visualisation.', zsev);
  }
  if (kind === 'content' && [...(board.slotOf || new Map()).values()].some((s) => /^[ve]\d$/.test(s)) && zones.vis && G.visMin && zones.vis[3] < G.visMin * IH - 0.5) {
    add('zone-share', 'vis', `the visualisation keeps ${Math.round((100 * zones.vis[3]) / IH)}% of the usable height; a content board keeps at least ${Math.round(G.visMin * 100)}%`, 'Move supporting items out of the footer (or the header), or split the board.', zsev);
  }
  // the height the drawn teaching content covers (its rows merged): empty space between blocks does not count
  const spans = drawn.filter((d) => d.host.dataset.type !== 'button' && d.id !== '$check') // actions are not teaching content
    .map((d) => [Math.max(d.u.y, G.pad || 24), Math.min(bottom(d.u), IH + (G.pad || 24))]).filter(([t, b]) => b > t).sort((p, q) => p[0] - q[0]);
  let covered = 0, run = null;
  for (const [t, b] of spans) {
    if (run && t <= run[1]) run[1] = Math.max(run[1], b);
    else { if (run) covered += run[1] - run[0]; run = [t, b]; }
  }
  if (run) covered += run[1] - run[0];
  const fill = Math.min(1, covered / IH);

  // --- check:context-quiet
  for (const host of root.querySelectorAll('[data-info="context"].ccr-c')) {
    if (host.querySelector('[data-overlay]')) add('context-quiet', host.dataset.comp, `context "${host.dataset.comp}" carries emphasis or attention`, 'Point at the teaching object instead.');
  }

  // --- check:verdict-colour
  const judged = '[data-state="correct"],[data-state="wrong"],[data-flag~="revealed"],.ccr-mark[data-mark="correct"],.ccr-mark[data-mark="wrong"]';
  for (const el of root.querySelectorAll('*')) {
    if (isOut(el)) continue;
    const cs = getComputedStyle(el);
    const paints = [];
    if (el.childNodes.length && [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) paints.push(cs.color);
    paints.push(cs.backgroundColor);
    if (px(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none') paints.push(cs.outlineColor);
    if (cs.boxShadow && cs.boxShadow !== 'none') paints.push(cs.boxShadow);
    if (el instanceof SVGElement) { paints.push(cs.fill, cs.stroke); }
    for (const p of paints) {
      const c = parseColour(p);
      if (!c || c[3] < 0.1) continue;
      const o = oklch(c);
      if (o.C < 0.05) continue;
      const verdictHue = (o.h >= 15 && o.h <= 40) || (o.h >= 130 && o.h <= 170);
      if (verdictHue && !el.closest(judged) && !el.matches(judged)) {
        add('verdict-colour', where(el), `green or red (${p}) on something not judged`, 'Verdict hues belong to correct, wrong and revealed only.');
        break;
      }
    }
  }

  // --- check:no-overlap: a note placed by annotate covers no other words
  for (const n of root.querySelectorAll('div[data-ccr-motion="annotate"]')) {
    const s = n.textContent.trim();
    if (!s || getComputedStyle(n).opacity === '0') continue;
    const a = n.getBoundingClientRect(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let q = w.nextNode(); q; q = w.nextNode()) {
      if (!q.textContent.trim() || n.contains(q) || isOut(q.parentElement) || q.parentElement.closest('.ccr-sr,[aria-hidden="true"][hidden]')) continue;
      const g = document.createRange(); g.selectNodeContents(q); const b = g.getBoundingClientRect();
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) {
        add('no-overlap', 'note', `the note "${s.slice(0, 24)}" covers "${q.textContent.trim().slice(0, 24)}"`, 'Give the note another side: over, beside, before or below.'); break;
      }
    }
  }

  // --- check:contrast-graphic: sample pairs read from the screenshot
  const dec = new Set(decorative.map((c) => c.toLowerCase()));
  for (const el of root.querySelectorAll('[data-cc-kind="control"],[data-cc-kind="surface"],.ccr-mark,.ccr-ring')) {
    if (isOut(el) || el.closest('[data-state="disabled"]') || el.matches('[data-look="bare"]') || el.closest('[data-ccr-motion^="hint-"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const cs = getComputedStyle(el);
    const ys = [0.35, 0.5, 0.65].map((f) => r.top + r.height * f);
    if (el.matches('.ccr-mark')) {
      samples.push({ what: 'badge', path: where(el.parentElement || el), a: ys.map((y) => [r.left + r.width * 0.2, y]), b: ys.map((y) => [r.left - 2, y]) });
      continue;
    }
    if (el.matches('.ccr-ring')) {
      const z = el.offsetWidth ? r.width / el.offsetWidth : scale; // its drawn scale: the board's, times its model's own
      const w = px(cs.outlineWidth) * z, off = px(cs.outlineOffset) * z; // the ring is drawn off its box
      // on a small screen the ring is a pixel or two wide: read across it, so one sample lands on its solid part
      const at = [0.5, 0.25, 0.75].flatMap((k) => ys.flatMap((y) => [2, Math.max(1, 2 * z)].map((gap) => [k, y, gap])));
      samples.push({ what: 'ring', path: where(el.parentElement), a: at.map(([k, y]) => [r.left - off - w * k, y]), b: at.map(([, y, gap]) => [r.left - off - w - gap, y]) });
      continue;
    }
    const bw = px(cs.getPropertyValue('--p-border-w'));
    const bc = cs.outlineColor;
    const state = el.dataset.state, flag = el.dataset.flag || '', overlay = el.dataset.overlay || '';
    const meaningfulBorder = bw > 0 && !dec.has(hex(parseColour(bc))) && (state !== 'default' || overlay.includes('emphasis') || flag);
    // a dashed (revealed) border needs many samples so at least one lands on a dash
    const bys = flag.includes('revealed') ? Array.from({ length: 13 }, (_, i) => r.top + r.height * (0.2 + i * 0.05)) : ys;
    // the neighbour is read past the border's 1px outward bleed (runtime/style.js, paint: blocks)
    if (meaningfulBorder) {
      const z = el.offsetWidth ? r.width / el.offsetWidth : scale; // its drawn scale: a model resized by its author has thicker edges
      samples.push({ what: `border (${state}${flag ? ' ' + flag : ''})`, path: where(el), a: bys.map((y) => [r.left + (bw * z) / 2, y]), b: bys.map((y) => [r.left - Math.max(1, 2 * z) - z, y]) });
    }
    if (el.dataset.look === 'button-primary' && state === 'default') samples.push({ what: 'primary face', path: where(el), a: ys.map((y) => [r.left + 6, y]), b: ys.map((y) => [r.left - 3, y]) });
  }

  // --- check:compose-apart: a composed part the learner acts on (data-ccr-apart) holds 3:1 against what it is drawn on
  // (its fill or its edge), and copies of one part that share a fill keep an edge of 3:1 on that fill, so each copy
  // reads as its own thing. Muted and disabled parts step back on purpose; a hint's ghost is grey on purpose.
  for (const part of root.querySelectorAll('.ccr-cmp [data-ccr-apart]')) {
    if (isOut(part) || ['muted', 'disabled'].includes(part.dataset.state) || part.closest('[data-ccr-motion^="hint-"]')) continue;
    const bg = backdrop(part.closest('.ccr-cmp') || root);
    for (const el of part.matches('.ccr-cmp-s') ? [part] : part.querySelectorAll('.ccr-cmp-s')) {
      const cs = getComputedStyle(el);
      const st = parseColour(cs.stroke), fo = parseFloat(cs.fillOpacity);
      const fl = cs.fill === 'none' ? null : parseColour(cs.fill);
      const fill = fl && fl[3] * (Number.isFinite(fo) ? fo : 1) > 0.5 ? blend(fl, bg) : null;
      const edge = st && px(cs.strokeWidth) > 0 ? blend(st, fill || bg) : null;
      const many = part.closest('.ccr-cmp').querySelectorAll(`[data-part="${part.dataset.part}"]`).length > 1;
      const bad = apartProblem({ fill, edge, bg, many });
      if (bad) { add('compose-apart', where(el), `part ${part.dataset.part}: ${bad}`, 'Pick another look or hue for it; colours come from kind, hue and look, so a failure here is a look to fix in components/compose.'); break; }
    }
  }

  // --- check:text-overlap: two different words on the same place (labels too close to read)
  const inkOf = (t) => {
    const r = root.ownerDocument.createRange(); r.selectNodeContents(t);
    return [...r.getClientRects()].map((q) => rectIn(board, q)).filter((q) => q.w > 1 && q.h > 1).map((q) => ({ x: q.x, w: q.w, y: q.y + q.h * 0.22, h: q.h * 0.56 })); // the letters, not the line's leading
  };
  const said = textNodes(root).filter((t) => !t.parentElement.closest('.ccr-mark,.ccr-sr,[data-ccr-motion]') && Number(getComputedStyle(t.parentElement).opacity) > 0.1)
    .map((t) => ({ t, el: t.parentElement, id: where(t.parentElement).split(/[.[]/)[0], ink: inkOf(t) })).filter((x) => x.ink.length);
  const faced = (el) => { for (let n = el; n && n !== root; n = n.parentElement) if (n instanceof HTMLElement && n.getAttribute('aria-hidden') === 'true') return true; return false; }; // what is under a cover, or the hidden face of a card
  const hitPairs = new Map();
  for (let i = 0; i < said.length; i++) for (let j = i + 1; j < said.length; j++) {
    const a = said[i], b = said[j];
    if (a.el === b.el || (a.id === b.id && (faced(a.el) || faced(b.el)))) continue;
    const bad = a.ink.some((p) => b.ink.some((q) => Math.min(right(p), right(q)) - Math.max(p.x, q.x) > 1.5 && Math.min(bottom(p), bottom(q)) - Math.max(p.y, q.y) > 2));
    // number labels on one line with no gap between them read as one number (10 11 12 as 101112)
    const num = (x) => /^[−-]?[\d.,]+$/.test(x.t.textContent.trim());
    const run = !bad && a.id === b.id && num(a) && num(b) && a.t.textContent.trim().length + b.t.textContent.trim().length > 2 && !a.el.closest('.ccr-maths') && a.ink.some((p) => b.ink.some((q) => {
      const gap = Math.max(p.x, q.x) - Math.min(right(p), right(q));
      return Math.abs(p.y - q.y) < 2 && gap < 0.14 * sizeIn(a.el, scale) && gap > -2;
    }));
    if (bad || run) { const k = a.id === b.id ? a.id : `${a.id} x ${b.id}`; const g = hitPairs.get(k) || { n: 0, a: a.t.textContent.trim(), b: b.t.textContent.trim(), run }; g.n++; hitPairs.set(k, g); }
  }
  for (const [k, g] of hitPairs) add('text-overlap', k, `the words "${g.a.slice(0, 20)}" and "${g.b.slice(0, 20)}" ${g.run ? 'run together' : 'are drawn over each other'}${g.n > 1 ? ` (and ${g.n - 1} more pairs)` : ''}`, k.includes(' x ') ? 'Move one of them: another slot, or "at": [x, y, w, h].' : 'Fewer labels, a wider place, or smaller words ("text" under 1).');

  typeChecks(board, root, scale, add);
  // what check/visual.mjs judges over the whole board: each thing's ink, the room it could take, and its words
  const rooms = board.rooms ? board.rooms() : {};
  const things = drawn.map((d) => {
    const s = board.slotOf ? board.slotOf.get(d.id) : '', rm = rooms[d.id], rec = board.comps.get(d.id) || {}, c = (board.spec.components || []).find((x) => x.id === d.id) || {};
    const words = said.filter((x) => x.id === d.id).map((x) => ({ s: x.t.textContent.trim(), z: sizeIn(x.el, scale) }));
    return { id: d.id, type: d.host.dataset.type || 'words', slot: s || d.id, info: d.info, focus: d.focus, ink: { x: d.u.x, y: d.u.y, w: d.u.w, h: d.u.h },
      room: rm ? { w: rm[2], h: rm[3] } : null, model: !!d.host.querySelector(':scope > svg, .ccr-cmp, :scope > * > svg'), tier: (rec.card || {}).tier || '', free: !!(board.free && board.free.has(d.id)), sized: rec.size, turn: !!rec.turn,
      group: c.compare || null, words };
  });
  return { findings: F, things, flow: cur.flow, room: { x: G.pad || 24, y: G.pad || 24, w: (G.board ? G.board.width : 924) - 2 * (G.pad || 24), h: IH }, samples, nodes: root.querySelectorAll('*').length, page: hex(page), fill, kind };
}

// --- type (base/type.json, rulings T1 and T2; spec/typography.md)
// check:font-local   the font is the system's own Roboto, loaded in all four weights (never a CDN: render.mjs watches requests)
// check:type-weight  every text is 500, 600, 700 or 800
// check:type-role    words sit at a role's size and weight (a number may shrink to fit, never below 12)
// check:type-sizes   at most three principal sizes on a board; hero never with title or figure
// check:maths-only   figure and micro sizes carry maths, never words
const WORDS = /[A-Za-z]{2,}/;
export function typeChecks(board, root, scale, add) {
  const ty = (board.base && board.base.type) || {};
  const L = ty.ladder || {};
  if (!Object.keys(L).length) return;
  const doc = root.ownerDocument;
  const f = ty.font;
  if (f && doc.fonts && doc.fonts.check) {
    const miss = (ty.weightsAllowed || []).filter((w) => !doc.fonts.check(`${w} 24px '${f.family}'`, 'Ab3'));
    const real = [...doc.fonts].some((x) => x.family.replace(/['"]/g, '') === f.family && x.status === 'loaded');
    if (miss.length || !real) add('font-local', 'board', `${f.family} is not loaded${miss.length ? ` (weights ${miss.join(', ')})` : ''}; text falls back to another font`, 'The font ships in base/fonts and a bundle inlines it; do not remove style[data-ccr-font] or block the file.');
  }
  const allowed = new Set(ty.weightsAllowed || [500, 600, 700, 800]);
  const of = (r) => (typeof r === 'string' ? L[r] : r && r.of ? { ...L[r.of], ...r } : r);
  const combos = new Set();
  const put = (r) => { if (r && r.size) combos.add(`${r.size}/${r.weight}`); };
  Object.values(L).forEach(put);
  Object.values(ty.components || {}).map(of).forEach(put);
  Object.values(ty.marks || {}).forEach(put);
  const e = (ty.early || {}).sentence; if (e) put(e);
  if (ty.near) put({ size: L.action ? L.action.size : 24, weight: ty.near.words }), put({ size: L.action ? L.action.size : 24, weight: ty.near.numerals });
  const principal = new Map((ty.principal || []).map((k) => [L[k] && L[k].size, k]).filter(([z]) => z));
  const mathsSizes = new Set((ty.mathsOnly || []).map((k) => L[k] && L[k].size).filter(Boolean));
  const sizes = new Set();
  const seen = new Set();
  for (const t of textNodes(root)) {
    const el = t.parentElement;
    if (seen.has(el) || el.closest('.ccr-mark') || el.closest('[data-ccr-motion^="hint-"]')) continue;
    seen.add(el);
    const cs = getComputedStyle(el), w = Number(cs.fontWeight) || 400, txt = t.textContent.trim();
    if (!allowed.has(w)) { add('type-weight', where(el), `text "${txt.slice(0, 30)}" is weight ${w}; only ${[...allowed].join(', ')}`, 'Use a role from base/type.json; never a weight of your own.'); continue; }
    if (el instanceof SVGElement && el.matches('.ccr-cmp-t')) {
      // a composed model's words are drawn at their role's size over the scale, so after it they sit on the ladder
      const z = Math.round(((parseFloat(cs.fontSize) * (el.getScreenCTM ? el.getScreenCTM().a : scale)) / scale) * 2) / 2;
      const own = 'own' in el.dataset || (el.closest('[data-sized]')); // a size the author chose
      if (!own && !combos.has(`${z}/${w}`)) add('type-role', where(el), `composed text "${txt.slice(0, 30)}" lands at ${z}/${w}; that is no role on the ladder`, 'Give it a role (label, body, statement, title; numeral, figure for maths), or a size of your own in board units.');
      if (!own && WORDS.test(txt) && mathsSizes.has(z)) add('maths-only', where(el), `words "${txt.slice(0, 30)}" are at ${z}: figure and micro are for maths only`, 'Use size label for words.');
      continue;
    }
    if (el instanceof SVGElement) continue; // a model's own words land at modelText after its scale (checked by text-floor)
    const k = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth / scale : 1;
    const size = Math.round(parseFloat(cs.fontSize) * k * 2) / 2;
    if (!WORDS.test(txt)) continue; // a number fits its cell: any size from the floor up
    if (k < 0.99 || k > 1.01) continue; // words in a fitted model are the model's own
    const focal = w === (ty.weights || {}).destination && el.closest('[data-state="emphasis"], [data-overlay~="emphasis"], .ccr-hl, .ccr-text-anchor'); // the one focal span (rule 5), or anchored words (CC text form 2)
    if (!combos.has(`${size}/${w}`) && !(focal && [...combos].some((c) => c.startsWith(`${size}/`)))) add('type-role', where(el), `words "${txt.slice(0, 30)}" are ${size}/${w}; that is no role on the ladder`, 'Use a ladder role (title 36/800, statement 30/600, body 24/500, action 24/800, label 16/700); words never shrink to fit.');
    if (mathsSizes.has(size)) add('maths-only', where(el), `words "${txt.slice(0, 30)}" are at ${size}: figure and micro are for maths only`, 'Use body or label for words.');
    if (principal.has(size)) sizes.add(size);
  }
  // a number at a principal size counts too (a hero number)
  for (const el of root.querySelectorAll('*')) {
    if (el instanceof SVGElement || isOut(el) || !el.childNodes.length) continue;
    const direct = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!direct) continue;
    const z = Math.round(parseFloat(getComputedStyle(el).fontSize) * 2) / 2;
    if (principal.has(z) && (el.closest('[data-comp]') || {}).dataset) sizes.add(z);
  }
  const names = [...sizes].map((z) => principal.get(z) || z);
  if (sizes.size > (ty.maxPrincipalSizes || 3)) add('type-sizes', 'board', `${sizes.size} principal sizes on one board (${names.join(', ')}); at most ${ty.maxPrincipalSizes || 3}`, 'Drop a size: fold a line into the body, or move a result into the model.');
  for (const [a, b] of ty.never || []) {
    const za = L[a] && L[a].size, zb = L[b] && L[b].size;
    if (sizes.has(za) && sizes.has(zb)) add('type-sizes', 'board', `${a} and ${b} on one board`, `Use ${a} or ${b}, not both.`);
  }
}

function hex(c) {
  if (!c) return '';
  return '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const fmt = (r) => `[${[r.x, r.y, r.w, r.h].map((v) => Math.round(v)).join(', ')}]`;

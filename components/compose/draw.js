// compose - the open slot (SPEC tier 4): a model the library lacks, drawn from the shapes of runtime/compose.js in a
// model box scaled whole into the slot. The author names parts ({ name, kind }); every drawn copy of a named shape
// is one index of its part, so steps, moves, hints and the ladder address it like any part.
// Paint: kind (figure, line, label, mark) x look (shaded, unshaded, dashed) x hue (the nearest data-hue) sets the
// rest look only, behind [data-state="default"] with no overlay or flag; every other state paints from the matrix
// (figure look `part`, label look `plain`). Words are at the model-text or numeral size after the scale, never less.
// Verbs on a part the learner is asked about (ctx.askedParts): tap and pick (one index), shade (toggle; held until
// the count or set is reached), place (drag the `drag` part onto an index of the asked part; tap then tap works too).
// Each asked copy carries a clear button over it, at least the band's hit size.

import { pointsOf, place, PACE, RAW_TAGS, scopeCss, autoBox, textRoom, arrowPull } from '../../runtime/compose.js';

const LIVE = ':is([data-part]:not([data-state="default"]),[data-part][data-overlay],[data-part][data-flag])';
export const css = `
.ccr-cmp{position:relative;flex:none}
.ccr-cmp-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.ccr-cmp-s{vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.ccr-cmp-s[data-k="figure"]{fill:var(--h-fill2);stroke:var(--h-edge);stroke-width:2}
.ccr-cmp-s[data-k="figure"][data-lk="unshaded"]{fill:var(--ccr-surface)}
.ccr-board[data-theme="dark"] .ccr-cmp-s[data-k="figure"]:not([data-lk="unshaded"]){fill:var(--h-fill);stroke:var(--h-base)}
.ccr-cmp-s[data-k="figure"][data-lk="dashed"]{fill:var(--ccr-surface);fill-opacity:0;stroke:var(--h-base);stroke-dasharray:6 4}
.ccr-cmp-s[data-k="line"]{fill:none;stroke:var(--h-base);stroke-width:3}
.ccr-cmp-s[data-k="line"][data-lk="unshaded"]{stroke:var(--ccr-body);stroke-width:2}
.ccr-cmp-s[data-k="line"][data-lk="dashed"]{stroke-dasharray:6 5;stroke-width:2}
.ccr-cmp-s[data-k="mark"]{fill:var(--h-base);stroke:var(--h-edge);stroke-width:2}
.ccr-cmp-s[data-k="mark"][data-lk="unshaded"]{fill:var(--ccr-surface);stroke:var(--h-base)}
.ccr-cmp-s[data-k="mark"][data-lk="dashed"]{fill:var(--ccr-surface);fill-opacity:0;stroke:var(--h-base);stroke-dasharray:4 3}
.ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-w="thin"]{stroke-width:1.25}
.ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-w="bold"]{stroke-width:3.5}
.ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-k="figure"][data-tone="light"]{fill:var(--h-fill)}
.ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-k="figure"][data-tone="deep"]{fill:var(--h-base);stroke:var(--h-edge)}
.ccr-board[data-theme="dark"] .ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-k="figure"][data-tone="light"]{fill:var(--h-fill2)}
.ccr-board[data-theme="dark"] .ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-k="figure"][data-tone="deep"]{fill:var(--h-edge);stroke:var(--h-tint1)}
.ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-pat]{fill:var(--p-pat);fill-opacity:1}
.ccr-cmp-pat-bg{fill:var(--ccr-surface);stroke:none}
.ccr-cmp-pat-ink{fill:var(--h-base);stroke:var(--h-base);stroke-width:1.5;vector-effect:non-scaling-stroke}
.ccr-cmp-pose{transform-box:view-box;transform-origin:0 0}
.ccr-cmp-raw{overflow:hidden}
.ccr-cmp-t{stroke:none;font-family:var(--ccr-font);dominant-baseline:central;font-variant-numeric:tabular-nums}
.ccr-cmp-t[data-role="label"]{fill:var(--ccr-ink-c-compose-label);font-weight:var(--ccr-weight-c-compose-label);letter-spacing:var(--ccr-track-c-compose-label)}
.ccr-cmp-t[data-role="numeral"]{fill:var(--ccr-ink-c-compose-numeral);font-weight:var(--ccr-weight-c-compose-numeral);letter-spacing:var(--ccr-track-c-compose-numeral)}
.ccr-cmp-t[data-role="figure"]{fill:var(--ccr-ink-c-compose-figure);font-weight:var(--ccr-weight-c-compose-figure);letter-spacing:var(--ccr-track-c-compose-figure)}
.ccr-cmp-t[data-hued]{fill:var(--h-text)}
.ccr-board .ccr-cmp ${LIVE} .ccr-cmp-s.ccr-cmp-s,.ccr-board .ccr-cmp .ccr-cmp-s.ccr-cmp-s${LIVE}{fill:var(--p-fill);fill-opacity:1;stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
.ccr-board .ccr-cmp ${LIVE} .ccr-cmp-s.ccr-cmp-s[data-k="line"],.ccr-board .ccr-cmp .ccr-cmp-s.ccr-cmp-s[data-k="line"]${LIVE}{fill:none;stroke-width:4}
.ccr-cmp .ccr-cmp-t[data-cc-kind="text"]${LIVE}{fill:var(--p-text)}
.ccr-cmp [data-part][data-state="muted"] .ccr-cmp-t,.ccr-cmp .ccr-cmp-t[data-part][data-state="muted"]{fill:var(--ccr-muted)}
.ccr-cmp [data-held]{opacity:.85}
.ccr-cmp-hit{position:absolute;translate:-50% -50%;appearance:none;-webkit-appearance:none;margin:0;padding:0;border:0;background:none;
  cursor:pointer;min-width:var(--ccr-hit);min-height:var(--ccr-hit);border-radius:var(--ccr-radius-chip);touch-action:none}
.ccr-cmp-hit:focus-visible{outline:var(--ccr-ring-w) solid var(--ccr-ring)}
.ccr-cmp-hit[data-held]{outline:var(--ccr-ring-w) dashed var(--ccr-ring)}
`;

const POSES = new WeakMap(); // values -> poses, so a redraw (relayout, set) keeps where a timeline left the parts
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const fm = (n) => Math.round(n * 100) / 100;
const KIND = { figure: ['figure', 'part'], line: ['figure', 'part'], mark: ['figure', 'part'], label: ['text', 'plain'] };
const arcD = (cx, cy, r, a, b) => {
  const p = (d) => { const t = ((d - 90) * Math.PI) / 180; return `${fm(cx + r * Math.cos(t))} ${fm(cy + r * Math.sin(t))}`; };
  return `M${p(a)}A${fm(r)} ${fm(r)} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${p(b)}`;
};
const tfAttr = (t) => `translate(${fm(t.dx)} ${fm(t.dy)})${t.turn ? ` rotate(${fm(t.turn)})` : ''}`;

export function draw(ctx) {
  const v = ctx.values;
  // words take a ladder role (base/type.json), or a size of the author's own in board units; the model-unit size is that
  // over the scale, so after it they land where they were asked to
  const ROLE = { label: 'composeLabel', numeral: 'composeNumeral', figure: 'composeFigure' };
  const LADDER = (ctx.type_ || {}).ladder || {};
  const roomOf = (s) => (typeof s === 'number' ? s : ROLE[s] || !LADDER[s] ? (ctx.typeSize ? ctx.typeSize(ROLE[s] || ROLE.label) : s === 'numeral' ? ctx.numeralText() : ctx.modelText()) : LADDER[s].size);
  const box = Array.isArray(v.box) ? v.box : autoBox(v, ctx.box.w - 30, ctx.box.h - 30, roomOf);
  const [bx, by, bw, bh] = box;
  const kinds = Object.fromEntries((v.parts || []).filter(isObj).map((p) => [p.name, p.kind]));
  const k = Math.min((ctx.box.w - 30) / bw, (ctx.box.h - 30) / bh); // room for a verdict badge at the top right
  const asked = (ctx.askedParts || []).filter((a) => a.part);
  const askedNames = new Set(asked.map((a) => a.part));
  if (v.drag && asked.some((a) => a.verb === 'place')) askedNames.add(v.drag);
  const root = ctx.h('div', { class: 'ccr-cmp', role: 'group', 'aria-label': ctx.text(v.label || 'model'), style: { width: `${bw * k}px`, height: `${bh * k}px` } });
  const svg = ctx.s('svg', { class: 'ccr-cmp-svg', viewBox: `${bx} ${by} ${bw} ${bh}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  root.append(svg);
  const copies = {}; // name -> [{ node, pts }]
  const sizeOf = (s) => roomOf(s) / k;

  // patterns: one per (look, hue), in a defs that carries the hue so the ink is the hue's
  const uid = `cmp${Math.random().toString(36).slice(2, 8)}`;
  const pats = {};
  const inheritHue = (n) => { const h = n.closest && n.closest('[data-hue]'); return h ? h.dataset.hue : ''; };
  function pattern(kind, hue) {
    const id = `${uid}-${kind}-${hue || 'own'}`;
    if (pats[id]) return id;
    const u = 9 / k, defs = ctx.s('defs', hue ? { 'data-hue': hue } : {});
    const p = ctx.s('pattern', { id, patternUnits: 'userSpaceOnUse', width: fm(u), height: fm(u) });
    p.append(ctx.s('rect', { class: 'ccr-cmp-pat-bg', width: fm(u), height: fm(u) }));
    p.append(kind === 'dotted' ? ctx.s('circle', { class: 'ccr-cmp-pat-ink', cx: fm(u / 2), cy: fm(u / 2), r: fm(1.2 / k) }) : ctx.s('path', { class: 'ccr-cmp-pat-ink', d: `M0 ${fm(u)} L${fm(u)} 0` }));
    defs.append(p); svg.prepend(defs);
    return (pats[id] = id);
  }

  // draw(list, parent, tf, part) -> placed points of everything drawn (model units of the box)
  function drawList(list, parent, tf, inPart) {
    const pts = [];
    for (const sh of Array.isArray(list) ? list : []) {
      if (!isObj(sh)) continue;
      if (sh.shape === 'repeat') {
        const of = isObj(sh.of) ? sh.of : null;
        if (!of) continue;
        const st = Array.isArray(sh.step) ? sh.step : [0, 0];
        const cs = [];
        if (Array.isArray(sh.ring)) {
          const [cx, cy, r] = sh.ring, n = sh.count || 0;
          for (let i = 0; i < n; i++) { const a = (360 * i) / n, t = ((a - 90) * Math.PI) / 180; cs.push({ dx: cx + r * Math.cos(t), dy: cy + r * Math.sin(t), turn: sh.turn ? a : 0 }); }
        } else if (sh.cols) { for (let rI = 0; rI < (sh.rows || 1); rI++) for (let c = 0; c < sh.cols; c++) cs.push({ dx: c * (st[0] || 0), dy: rI * (st[1] || 0), turn: 0 }); }
        else for (let i = 0; i < (sh.count || 0); i++) cs.push({ dx: i * (st[0] || 0), dy: i * (st[1] || 0), turn: 0 });
        cs.forEach((c, i) => {
          const g = ctx.s('g', { transform: tfAttr(c) });
          parent.append(g);
          const one = { ...of, hue: of.hue || sh.hue, look: of.look || sh.look, part: of.part || sh.part };
          if (Array.isArray(sh.texts) && sh.texts[i] !== undefined) one.text = sh.texts[i];
          pts.push(...drawList([one], g, [...tf, c], inPart));
        });
        continue;
      }
      const named = sh.part && kinds[sh.part] && !inPart ? sh.part : null;
      const worded = sh.shape === 'text' || sh.shape === 'label', stroke = ['line', 'arrow', 'arc'].includes(sh.shape);
      // words and strokes stay words and strokes, whatever kind their part has (a measure is an arrow and its words)
      const kind = worded ? 'label' : stroke ? 'line' : (sh.part && kinds[sh.part]) || (sh.shape === 'text' || sh.shape === 'label' ? 'label' : sh.shape === 'point' ? 'mark' : ['line', 'arrow', 'arc'].includes(sh.shape) || (sh.shape === 'path' && !/[Zz]/.test(sh.d)) ? 'line' : 'figure');
      const look = sh.look || 'shaded';
      let node, own = [];
      if (sh.shape === 'group') {
        const t = { dx: sh.x || 0, dy: sh.y || 0, turn: sh.turn || 0 };
        node = ctx.s('g', { transform: tfAttr(t) });
        own = drawList((sh.children || []).map((c) => ({ ...c, hue: c.hue || sh.hue, look: c.look || sh.look })), node, [...tf, t], inPart || !!named);
        if (sh.hue) node.dataset.hue = sh.hue;
        parent.append(node);
      } else {
        const a = { class: 'ccr-cmp-s', 'data-k': kind, 'data-lk': look, ...(sh.weight && sh.weight !== 'normal' ? { 'data-w': sh.weight } : {}), ...(sh.tone && sh.tone !== 'mid' ? { 'data-tone': sh.tone } : {}) };
        if (sh.shape === 'rect') node = ctx.s('rect', { ...a, x: sh.x, y: sh.y, width: sh.w, height: sh.h });
        else if (sh.shape === 'circle') node = ctx.s('circle', { ...a, cx: sh.cx, cy: sh.cy, r: sh.r });
        else if (sh.shape === 'ellipse') node = ctx.s('ellipse', { ...a, cx: sh.cx, cy: sh.cy, rx: sh.rx, ry: sh.ry });
        else if (sh.shape === 'arrow') {
          const [qx, qy] = arrowPull(sh), hd = 13 / k; // an open head, always the same size on the board
          const tip = (x, y, fx, fy) => { const t = Math.atan2(y - fy, x - fx), w = (o) => `${fm(x - hd * Math.cos(t + o))} ${fm(y - hd * Math.sin(t + o))}`; return `M${w(0.5)}L${fm(x)} ${fm(y)}L${w(-0.5)}`; };
          node = ctx.s('path', { ...a, d: `M${sh.x1} ${sh.y1}Q${fm(qx)} ${fm(qy)} ${sh.x2} ${sh.y2}${tip(sh.x2, sh.y2, qx, qy)}${sh.ends === 'both' ? tip(sh.x1, sh.y1, qx, qy) : ''}` });
        }
        else if (sh.shape === 'polygon') node = ctx.s('polygon', { ...a, points: sh.points.map((q) => q.join(',')).join(' ') });
        else if (sh.shape === 'path') node = ctx.s('path', { ...a, d: sh.d });
        else if (sh.shape === 'line') node = ctx.s('line', { ...a, x1: sh.x1, y1: sh.y1, x2: sh.x2, y2: sh.y2 });
        else if (sh.shape === 'arc') node = ctx.s('path', { ...a, d: arcD(sh.cx, sh.cy, sh.r, sh.from, sh.to) });
        else if (sh.shape === 'point') node = ctx.s('circle', { ...a, cx: sh.x, cy: sh.y, r: 7 / k });
        else if (sh.shape === 'text' || sh.shape === 'label') {
          const fs = sizeOf(sh.size);
          node = ctx.s('text', { class: 'ccr-cmp-t', 'data-role': ROLE[sh.size] ? sh.size : 'label', x: sh.x, y: sh.y, 'text-anchor': sh.anchor || 'middle', 'font-size': fm(fs) });
          const lines = String(sh.text).split('\n');
          if (lines.length === 1) node.textContent = ctx.text(sh.text);
          else lines.forEach((l, i) => node.append(ctx.s('tspan', { x: sh.x, dy: fm(fs * 1.25 * (i ? 1 : -(lines.length - 1) / 2)) }, ctx.text(l))));
          const own_ = LADDER[sh.size]; // a role past the model's three: its own weight, and ink
          if (own_ && !ROLE[sh.size]) Object.assign(node.style, { fontWeight: own_.weight, fill: sh.hue ? '' : `var(--ccr-${own_.ink === 'muted' ? 'muted' : own_.ink === 'body' ? 'body' : 'ink'})` });
          if (typeof sh.size === 'number') node.dataset.own = '';
          if (sh.hue) node.dataset.hued = '';
          const [w, th] = textRoom(sh.text, fs), x0 = sh.anchor === 'start' ? sh.x : sh.anchor === 'end' ? sh.x - w : sh.x - w / 2;
          own = [[x0, sh.y - (lines.length > 1 ? th : fs) / 2], [x0 + w, sh.y + (lines.length > 1 ? th : fs) / 2]].map((q) => place(q, tf));
        }
        if (!node) continue;
        if (sh.pattern && sh.pattern !== 'none' && node.classList.contains('ccr-cmp-s')) { node.dataset.pat = sh.pattern; node.style.setProperty('--p-pat', `url(#${pattern(sh.pattern, sh.hue || inheritHue(parent))})`); }
        if (!own.length) own = pointsOf(sh.shape === 'point' ? { ...sh, shape: 'circle', cx: sh.x, cy: sh.y, r: 7 / k } : sh).map((q) => place(q, tf));
        if (sh.hue) node.dataset.hue = sh.hue;
        parent.append(node);
      }
      if (named) {
        const pose = ctx.s('g', { class: 'ccr-cmp-pose' });
        node.replaceWith(pose); pose.append(node);
        const [pk, pl] = KIND[kind] || KIND.figure;
        const i = (copies[named] = copies[named] || []).length;
        ctx.part(node, { name: named, index: i, kind: pk, look: pl, data: { index: i, name: named } });
        if (kind === 'mark' || sh.shape === 'circle') node.style.setProperty('--p-radius', '50%');
        copies[named].push({ node, pose, pts: own });
      }
      pts.push(...own);
    }
    return pts;
  }
  drawList(v.shapes, svg, [], false);
  if (v.raw && typeof v.raw.svg === 'string') drawRaw(v.raw);
  ctx.el.append(root);

  // ---- B: the raw layer, under the shapes, sealed in the box; its CSS scoped to it. The validator warns to look at it
  // in both themes (check:compose-review); here it is cleaned again (tags off the list, handlers, outside links).
  function drawRaw(raw) {
    const win = ctx.el.ownerDocument.defaultView;
    if (!win || !win.DOMParser) return;
    const doc = new win.DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${raw.svg}</svg>`, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return;
    const layer = ctx.s('svg', { class: 'ccr-cmp-raw', x: bx, y: by, width: bw, height: bh, viewBox: `${bx} ${by} ${bw} ${bh}`, 'data-cmp-raw': uid });
    layer.dataset.ccrRaw = '';
    const clean = (n) => {
      for (const c of [...n.children]) {
        if (!RAW_TAGS.includes(c.tagName.toLowerCase()) || (ctx.reducedMotion && /^(animate|animatetransform|set)$/i.test(c.tagName))) { c.remove(); continue; }
        for (const at of [...c.attributes]) if (/^on/i.test(at.name) || (/href$/i.test(at.name) && !/^#[\w-]+$/.test(at.value)) || /javascript:|data:/i.test(at.value) || (/url\(/i.test(at.value) && !/^url\(#[\w-]+\)$/i.test(at.value.trim()))) c.removeAttribute(at.name);
        clean(c);
      }
    };
    clean(doc.documentElement);
    for (const c of [...doc.documentElement.childNodes]) layer.append(ctx.el.ownerDocument.importNode(c, true));
    svg.insertBefore(layer, svg.querySelector(':scope > :not(defs)'));
    if (raw.css || ctx.reducedMotion) {
      const scope = `[data-cmp-raw="${uid}"]`;
      const doc = ctx.el.ownerDocument;
      // in the head (a style in the board would be read as painted words); stale ones (a redrawn layer) are dropped
      for (const old of doc.head.querySelectorAll('style[data-cmp-raw-for]')) if (!doc.querySelector(`[data-cmp-raw="${old.dataset.cmpRawFor}"]`) && old.dataset.cmpRawFor !== uid) old.remove();
      const st = doc.createElement('style');
      st.dataset.cmpRawFor = uid;
      st.textContent = scopeCss(String(raw.css || ''), scope) + (ctx.reducedMotion ? `${scope} *{animation:none!important;transition:none!important}` : '');
      doc.head.append(st);
    }
  }

  // ---- A: poses (absolute, from where each copy is drawn) and timelines played by the own move play
  const POSE0 = { dx: 0, dy: 0, turn: 0, scale: 1, ax: 0, ay: 0, op: 1 };
  const poses = POSES.get(v) || {}; // name -> [pose] kept with the values, so a redraw rests the same
  POSES.set(v, poses);
  const away = new Set((v.parts || []).filter((x) => x && x.hidden).map((x) => x.name)); // hidden: waits for a timeline to fade it in
  const poseOf = (name, i) => { const l = (poses[name] = poses[name] || []); return (l[i] = l[i] || { ...POSE0, op: away.has(name) ? 0 : 1 }); };
  const tfOf = (p) => `translate(${fm(p.dx + p.ax)}px, ${fm(p.dy + p.ay)}px) rotate(${fm(p.turn)}deg) scale(${fm(p.scale)}) translate(${fm(-p.ax)}px, ${fm(-p.ay)}px)`;
  const settle = (name, i) => {
    const c = copies[name][i], p = poseOf(name, i);
    c.pose.style.transform = tfOf(p);
    c.pose.style.opacity = String(p.op);
    if (p.op === 0) { c.pose.dataset.ccrOut = ''; if (c.node.dataset.state !== 'default' || c.node.dataset.overlay || c.node.dataset.flag) ctx.state({ part: name, index: i }, 'default'); }
    else delete c.pose.dataset.ccrOut;
    if (p.hue) c.node.dataset.hue = p.hue;
    const b = (hits[name] || [])[i]; if (b) b.disabled = p.op === 0;
  };
  const dur = (pace) => (((ctx.tokens.motion || {}).durations || {})[PACE[pace || 'steady']] || 600) / (ctx.pacing || 1);
  async function beat(b) {
    const list = copies[b.part] || [];
    const idx = b.index === undefined ? list.map((_, i) => i) : [].concat(b.index);
    await Promise.all(idx.filter((i) => list[i]).map(async (i) => {
      const c = list[i], p = poseOf(b.part, i);
      const [cx, cy] = Array.isArray(b.about) ? b.about : centre(c.pts);
      // the pivot is part of the pose: set it before the start frame, or the turn would slide its pivot in between
      if ((b.do === 'turn' || b.do === 'scale') && ((b.do === 'turn' ? p.scale === 1 : p.turn === 0) || (p.ax === cx && p.ay === cy))) { p.ax = cx; p.ay = cy; }
      const from = { transform: tfOf(p), opacity: String(p.op) };
      if (b.do === 'move') { p.dx = b.to[0]; p.dy = b.to[1]; }
      else if (b.do === 'turn') { p.turn = b.to; p.ax = cx; p.ay = cy; }
      else if (b.do === 'scale') { p.scale = b.to; p.ax = cx; p.ay = cy; }
      else if (b.do === 'fade') { p.op = b.to === 'out' ? 0 : 1; if (p.op) delete c.pose.dataset.ccrOut; }
      else if (b.do === 'hue') p.hue = b.to;
      if (!ctx.reducedMotion && c.pose.animate && b.do !== 'hue') {
        await c.pose.animate([from, { transform: tfOf(p), opacity: String(p.op) }], { duration: dur(b.pace), easing: ((ctx.tokens.motion || {}).easings || {}).move || 'ease-in-out' }).finished.catch(() => {});
      }
      settle(b.part, i);
    }));
  }


  // ---- hit buttons over each asked copy (and the drag part's copies)
  const hits = {};
  let held = null; // { name, index } a picked drag copy waiting for a place
  const verbOf = (name) => { const a = asked.find((x) => x.part === name && x.verb !== 'place'); return a ? a.verb : null; };
  async function press(name, i) {
    if (v.drag && name === v.drag) { setHeld(held && held.index === i ? null : { name, index: i }); return; }
    if (held) { const r = await ctx.act('place', { name, index: i, from: held.index }); landHeld(name, i, r); return; }
    const vb = verbOf(name) || 'tap';
    await ctx.act(vb, { name, index: i });
  }
  const setHeld = (h) => {
    Object.values(hits).flat().forEach((b) => delete b.dataset.held);
    if (held) delete copies[held.name][held.index].node.dataset.held;
    held = h;
    if (h) { hits[h.name][h.index].dataset.held = ''; copies[h.name][h.index].node.dataset.held = ''; }
  };
  const shift = (name, i, dx, dy) => { const n = copies[name][i].node; n.setAttribute('transform', `${n.dataset.tf0 || ''} translate(${fm(dx)} ${fm(dy)})`); };
  const centre = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
  function landHeld(name, i, r) {
    const h = held; setHeld(null);
    if (!h) return;
    const right = r && r.result && r.result !== 'wrong';
    const [ax, ay] = centre(copies[h.name][h.index].pts), [tx, ty] = centre(copies[name][i].pts);
    shift(h.name, h.index, right ? tx - ax : 0, right ? ty - ay : 0);
  }
  for (const name of askedNames) (copies[name] || []).forEach((c, i) => {
    const xs = c.pts.map((p) => p[0]), ys = c.pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const b = ctx.h('button', { class: 'ccr-cmp-hit', type: 'button', 'aria-label': ctx.text(`${name} ${i + 1}`), onclick: () => press(name, i) });
    b.dataset.ccrHit = ''; b.dataset.name = name; b.dataset.index = String(i);
    Object.assign(b.style, { left: `${((x0 + x1) / 2 - bx) * k}px`, top: `${((y0 + y1) / 2 - by) * k}px`, width: `${(x1 - x0) * k}px`, height: `${(y1 - y0) * k}px` });
    c.node.dataset.tf0 = c.node.getAttribute('transform') || '';
    c.node.dataset.ccrApart = ''; // a part the learner must tell apart: check:compose-apart measures it
    if (v.drag && name === v.drag) dragOn(b, name, i);
    (hits[name] = hits[name] || []).push(b);
    root.append(b);
  });

  // drag: the copy follows the pointer; a drop on another hit places it there
  function dragOn(b, name, i) {
    let start = null, moved = false;
    b.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY]; moved = false; b.setPointerCapture && b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => {
      if (!start) return;
      const s = root.getBoundingClientRect().width / (bw * k) || 1; // board scale
      const dx = (e.clientX - start[0]) / s / k, dy = (e.clientY - start[1]) / s / k;
      if (Math.hypot(dx, dy) * k > 6) { moved = true; setHeld({ name, index: i }); shift(name, i, dx, dy); b.style.translate = `calc(-50% + ${fm(dx * k)}px) calc(-50% + ${fm(dy * k)}px)`; }
    });
    b.addEventListener('pointerup', async (e) => {
      if (!start) return;
      start = null;
      if (!moved) return; // a click: press() picks it up
      b.style.translate = '';
      b.style.pointerEvents = 'none';
      const under = root.ownerDocument.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains('ccr-cmp-hit') && n.dataset.name !== name && root.contains(n));
      b.style.pointerEvents = '';
      if (under) { const r = await ctx.act('place', { name: under.dataset.name, index: Number(under.dataset.index), from: i }); landHeld(under.dataset.name, Number(under.dataset.index), r); }
      else { setHeld(null); shift(name, i, 0, 0); }
    });
    b.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
  }

  for (const name of away) (copies[name] || []).forEach((_, i) => poseOf(name, i));
  for (const name of Object.keys(poses)) (poses[name] || []).forEach((_, i) => copies[name] && copies[name][i] && settle(name, i));

  // ---- verbs
  const shaded = {};
  const onPart = (expect) => (expect && isObj(expect.on) && expect.on.part) || (asked[0] && asked[0].part);
  const setShade = (name, i, on) => {
    const s = (shaded[name] = shaded[name] || new Set());
    if (on) s.add(i); else s.delete(i);
    const st = copies[name][i].node.dataset.state;
    if (st === 'default' || st === 'selected') ctx.state({ part: name, index: i }, on ? 'selected' : 'default');
    const b = (hits[name] || [])[i]; if (b) b.setAttribute('aria-pressed', String(on));
  };
  const one = (d, { expect } = {}) => { const name = d.name || onPart(expect); return { value: { index: d.index, name }, target: { part: name, index: d.index } }; };
  const listOf = (a) => (isObj(a) ? a.shaded : Array.isArray(a) ? a : null);
  let lastShade = null;
  return {
    verbs: {
      tap: one, pick: one,
      place: (d, x) => one(d, x),
      shade: (d = {}, { expect } = {}) => {
        const name = d.name || onPart(expect); lastShade = name;
        const s = (shaded[name] = shaded[name] || new Set());
        if (Array.isArray(d.set)) { [...s].forEach((i) => setShade(name, i, false)); d.set.forEach((i) => setShade(name, i, true)); }
        else setShade(name, d.index, !s.has(d.index));
        const now = [...s].sort((a, b) => a - b), ans = expect && expect.answer;
        const value = { count: now.length, shaded: now };
        const last = Array.isArray(d.set) ? d.set[d.set.length - 1] : d.index;
        const target = { part: name, index: last };
        const want = listOf(ans);
        if (want) {
          if (now.length === want.length && want.every((i) => s.has(i))) return { value, target };
          if (!Array.isArray(d.set) && s.has(d.index) && !want.includes(d.index)) return { value, target };
          return { pending: true, value };
        }
        const count = isObj(ans) ? ans.count : typeof ans === 'number' ? ans : undefined;
        if (typeof count === 'number' && now.length < count) return { pending: true, value };
        return { value, target };
      },
    },
    judged: ({ right, target }) => {
      const name = lastShade;
      if (!name || !shaded[name]) return;
      if (right) { shaded[name].forEach((i) => ctx.state({ part: name, index: i }, 'correct')); shaded[name].clear(); }
      else if (target && target.index !== undefined) shaded[name].delete(target.index);
    },
    candidates: (verb, answer) => {
      const name = (asked.find((a) => a.verb === verb) || {}).part;
      const n = (copies[name] || []).length;
      if (verb === 'shade') {
        const want = listOf(answer) || Array.from({ length: (isObj(answer) ? answer.count : answer) || 1 }, (_, i) => i);
        const wrong = [...Array(n).keys()].filter((i) => !want.includes(i)).slice(0, 2);
        return [{ set: want }, ...(listOf(answer) ? wrong.map((i) => ({ index: i })) : [])];
      }
      const idx = isObj(answer) ? answer.index : answer;
      return [{ index: idx }, ...[...Array(n).keys()].filter((i) => i !== idx).slice(0, 3).map((i) => ({ index: i }))];
    },
    moves: {
      // play: the timeline's beats in order; a beat with with: true runs together with the one before it
      async play(args = {}) {
        const beats = ((v.timelines || {})[args.timeline]) || [];
        const runs = [];
        for (const b of beats) { if (b.with && runs.length) runs[runs.length - 1].push(b); else runs.push([b]); }
        for (const r of runs) await Promise.all(r.map(beat));
      },
    },
    reveal: (answer) => {
      const a = asked[asked.length - 1] || {};
      const list = a.verb === 'shade' ? listOf(answer) || Array.from({ length: (isObj(answer) ? answer.count : answer) || 0 }, (_, i) => i) : [isObj(answer) ? answer.index : answer];
      return list.filter((i) => i !== undefined).map((i) => ({ part: a.part, index: i }));
    },
  };
}

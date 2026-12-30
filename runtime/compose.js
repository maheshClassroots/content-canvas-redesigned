// compose.js - the open slot's grammar (SPEC tier 4), pure: no DOM. A compose model is a list of shapes in a model
// box; the validator (static checks) and components/compose/draw.js (drawing) both walk it through expandShapes().
//
// A shape: { shape, part?, hue?, look?, ...geometry }. shape is one of SHAPES. part names an entry of `parts`
// (declared once: { name, kind }); every drawn copy of a named shape is one index of that part, in drawing order.
// Geometry is in model units of the box; nothing else is free: no colour, no stroke width, no font size.
//   rect {x,y,w,h}   circle {cx,cy,r}   ellipse {cx,cy,rx,ry}   polygon {points:[[x,y],...]}   path {d} (any SVG path)
//   line {x1,y1,x2,y2}   arrow {x1,y1,x2,y2,bend?,ends?} (bend: how far the middle bows out; ends: end | both)
//   arc {cx,cy,r,from,to} (degrees clockwise from 12 o'clock)   point {x,y}
//   text|label {x,y,text,size?,anchor?: start|middle|end} (size: a role of the type ladder, or a number of board units;
//          a line break in text starts a new line)
//   group {x?,y?,turn?,children:[...]}  (turn: degrees clockwise about the group's own x,y)
//   repeat {of, count, step:[dx,dy]} a row; {of, cols, rows, step:[dx,dy]} a grid;
//          {of, count, ring:[cx,cy,r], turn?: true} a ring (copy k at k/count of a turn from 12 o'clock);
//          a repeat may hold a repeat;
//          texts?: [one string per copy] replaces a text's words in each copy.

export const SHAPES = ['rect', 'circle', 'ellipse', 'polygon', 'path', 'line', 'arrow', 'arc', 'text', 'label', 'point', 'group', 'repeat'];
export const KINDS = ['figure', 'line', 'label', 'mark'];
export const LOOKS = ['shaded', 'unshaded', 'dashed'];
// text roles (base/type.json components composeLabel, composeNumeral, composeFigure -> label, numeral, figure)
export const TEXT_ROLES = ['label', 'numeral', 'figure', 'title', 'statement', 'body', 'action', 'hero', 'micro'];
export const TEXT_SIZE = [12, 160]; // a size of the author's own, in board units
const WORDY = /[A-Za-z]{2,}/; // a run of two letters is a word (x, n, cm-free maths stays maths)
export const MAX_DRAWN = 240; // drawn primitives after every repeat is expanded: past it a warning
export const MOST_DRAWN = 1500; // past this a board gets slow: an error
const GEO = {
  rect: ['x', 'y', 'w', 'h'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], polygon: ['points'], path: ['d'], line: ['x1', 'y1', 'x2', 'y2'], arrow: ['x1', 'y1', 'x2', 'y2'],
  arc: ['cx', 'cy', 'r', 'from', 'to'], point: ['x', 'y'], text: ['x', 'y', 'text'], label: ['x', 'y', 'text'],
  group: ['children'], repeat: ['of'],
};
const OPT = { arrow: ['bend', 'ends'], text: ['size', 'anchor'], label: ['size', 'anchor'], group: ['x', 'y', 'turn'], repeat: ['count', 'cols', 'rows', 'step', 'ring', 'turn', 'texts'] };
const COMMON = ['shape', 'part', 'hue', 'look', 'weight', 'tone', 'pattern'];
// paint choices beyond kind, hue and look (A: bounded overrides; every one is a token, so the drawn checks still hold)
export const PAINT = { weight: ['thin', 'normal', 'bold'], tone: ['light', 'mid', 'deep'], pattern: ['none', 'hatched', 'dotted'] };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const PATH_RE = /^\s*[Mm][\sMmLlHhVvQqTtCcSsAaZz0-9.,eE+-]*$/;

/** The kind a shape takes when its part does not say: words are labels, strokes are lines, a point is a mark. */
export const kindOf = (sh) => (sh.shape === 'text' || sh.shape === 'label' ? 'label' : sh.shape === 'point' ? 'mark' : ['line', 'arrow', 'arc', 'path'].includes(sh.shape) && !/[Zz]/.test(sh.d || '') ? 'line' : 'figure');

/** The points an SVG path passes through (curves and arcs sampled), relative commands and shorthand included. */
export function pathPoints(d) {
  const out = [], tok = String(d || '').match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
  const N = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = 'M', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, was = '';
  const bez = (p) => { for (let k = 1; k <= 8; k++) { let q = p; const t = k / 8; while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + (b[0] - q[j][0]) * t, q[j][1] + (b[1] - q[j][1]) * t]); out.push(q[0]); } };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const C = cmd.toUpperCase(), rel = cmd !== C, n = N[C];
    if (n === undefined) break;
    const a = tok.slice(i, i + n).map(Number);
    if (a.length < n || a.some((v) => !Number.isFinite(v))) break;
    i += n;
    const P = (j) => [a[j] + (rel ? x : 0), a[j + 1] + (rel ? y : 0)];
    let to = [x, y];
    if (C === 'Z') to = [sx, sy];
    else if (C === 'H') to = [a[0] + (rel ? x : 0), y];
    else if (C === 'V') to = [x, a[0] + (rel ? y : 0)];
    else to = P(n - 2);
    const mirror = (set) => (set.includes(was) ? [2 * x - px, 2 * y - py] : [x, y]);
    if (C === 'C') { bez([[x, y], P(0), P(2), to]); [px, py] = P(2); }
    else if (C === 'S') { bez([[x, y], mirror('CS'), P(0), to]); [px, py] = P(0); }
    else if (C === 'Q') { bez([[x, y], P(0), to]); [px, py] = P(0); }
    else if (C === 'T') { const m = mirror('QT'); bez([[x, y], m, to]); [px, py] = m; }
    else if (C === 'A') out.push(...arcPoints([x, y], a, to));
    out.push(to);
    if (C === 'M') { [sx, sy] = to; cmd = rel ? 'l' : 'L'; }
    [x, y] = to; was = C;
    if (C === 'Z' && i < tok.length && !/[a-zA-Z]/.test(tok[i])) break;
  }
  return out;
}
// SVG's endpoint form of an elliptical arc, sampled (the W3C centre conversion)
function arcPoints([x1, y1], [rx0, ry0, deg, large, sweep], [x2, y2]) {
  let rx = Math.abs(rx0), ry = Math.abs(ry0);
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [];
  const f = (deg * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const u = c * dx + s * dy, v = -s * dx + c * dy, big = (u * u) / (rx * rx) + (v * v) / (ry * ry);
  if (big > 1) { rx *= Math.sqrt(big); ry *= Math.sqrt(big); }
  const den = rx * rx * v * v + ry * ry * u * u;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - den) / den));
  const cu = (k * rx * v) / ry, cv = (-k * ry * u) / rx, cx = c * cu - s * cv + (x1 + x2) / 2, cy = s * cu + c * cv + (y1 + y2) / 2;
  const a0 = Math.atan2((v - cv) / ry, (u - cu) / rx);
  let da = Math.atan2((-v - cv) / ry, (-u - cu) / rx) - a0;
  if (sweep && da < 0) da += 2 * Math.PI; else if (!sweep && da > 0) da -= 2 * Math.PI;
  return Array.from({ length: 16 }, (_, j) => { const t = a0 + (da * (j + 1)) / 16; return [cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c]; });
}
/** Where an arrow's curve is pulled to: its middle, moved sideways by twice the bend (a quadratic passes half way). */
export const arrowPull = (sh) => { const dx = sh.x2 - sh.x1, dy = sh.y2 - sh.y1, l = Math.hypot(dx, dy) || 1, b = 2 * (sh.bend || 0); return [(sh.x1 + sh.x2) / 2 + (dy / l) * b, (sh.y1 + sh.y2) / 2 - (dx / l) * b]; };

/** Points on a shape's outline (model units, before any group transform): for the box check. */
export function pointsOf(sh) {
  switch (sh.shape) {
    case 'rect': return [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h]];
    case 'circle': case 'arc': return [[sh.cx - sh.r, sh.cy - sh.r], [sh.cx + sh.r, sh.cy + sh.r]];
    case 'polygon': return sh.points || [];
    case 'ellipse': return [[sh.cx - sh.rx, sh.cy - sh.ry], [sh.cx + sh.rx, sh.cy + sh.ry]];
    case 'path': return pathPoints(sh.d);
    case 'arrow': { const [qx, qy] = arrowPull(sh); return pathPoints(`M${sh.x1} ${sh.y1}Q${qx} ${qy} ${sh.x2} ${sh.y2}`).concat([[sh.x1, sh.y1]]); }
    case 'line': return [[sh.x1, sh.y1], [sh.x2, sh.y2]];
    default: return [[sh.x, sh.y]];
  }
}

const rot = ([x, y], t, [ox, oy]) => { const a = (t * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]; };

/**
 * expandShapes(shapes) -> [{ sh, path, tf: [{dx,dy,turn,ox,oy}], text?, children? }] one entry per drawn primitive or
 * group, in drawing order; a repeat yields its copies. visit(entry) is called for every entry (groups too).
 */
export function expandShapes(shapes, visit, path = '$.values.shapes', tf = []) {
  (Array.isArray(shapes) ? shapes : []).forEach((sh, i) => {
    const p = `${path}[${i}]`;
    if (!isObj(sh)) return;
    if (sh.shape === 'repeat') {
      const of = isObj(sh.of) ? sh.of : null;
      if (!of) return;
      const st = Array.isArray(sh.step) ? sh.step : [0, 0];
      const copies = [];
      if (Array.isArray(sh.ring)) {
        const [cx, cy, r] = sh.ring, n = sh.count || 0;
        for (let k = 0; k < n; k++) { const a = (360 * k) / n, rad = ((a - 90) * Math.PI) / 180; copies.push({ dx: cx + r * Math.cos(rad), dy: cy + r * Math.sin(rad), turn: sh.turn ? a : 0, ox: 0, oy: 0 }); }
      } else if (sh.cols) {
        for (let rI = 0; rI < (sh.rows || 1); rI++) for (let c = 0; c < sh.cols; c++) copies.push({ dx: c * (st[0] || 0), dy: rI * (st[1] || 0), turn: 0, ox: 0, oy: 0 });
      } else for (let k = 0; k < (sh.count || 0); k++) copies.push({ dx: k * (st[0] || 0), dy: k * (st[1] || 0), turn: 0, ox: 0, oy: 0 });
      copies.forEach((c, k) => {
        const one = Array.isArray(sh.texts) && sh.texts[k] !== undefined ? { ...of, text: sh.texts[k] } : of;
        const withPart = sh.part && !one.part ? { ...one, part: sh.part, hue: one.hue || sh.hue, look: one.look || sh.look } : { ...one, hue: one.hue || sh.hue, look: one.look || sh.look };
        expandShapes([withPart], visit, `${p}.of`, [...tf, c]);
      });
      return;
    }
    const entry = { sh, path: p, tf };
    if (visit) visit(entry);
    if (sh.shape === 'group') {
      const own = { dx: sh.x || 0, dy: sh.y || 0, turn: sh.turn || 0, ox: 0, oy: 0 };
      const kids = (sh.children || []).map((k) => ({ ...k, hue: k.hue || sh.hue, look: k.look || sh.look }));
      expandShapes(kids, visit, `${p}.children`, [...tf, own]);
    }
  });
}

/** A point through a transform list (inner first). */
export function place(pt, tf) {
  let q = pt;
  for (let i = tf.length - 1; i >= 0; i--) { const t = tf[i]; q = rot(q, t.turn || 0, [t.ox || 0, t.oy || 0]); q = [q[0] + t.dx, q[1] + t.dy]; }
  return q;
}

/** The room a text takes, in board units: its lines at about 0.58 of the size a character. */
export const textRoom = (text, size) => { const l = String(text ?? '').split('\n'); return [Math.max(...l.map((x) => x.length)) * size * 0.58, l.length * size * 1.25]; };

/**
 * autoBox(values, W, H, sizeOf) -> the box drawn when the author gives none: just what is drawn, timelines included, so the
 * model fills its slot. Words keep their board-unit size, so the box and the scale settle together.
 */
export function autoBox(values = {}, W = 600, H = 300, sizeOf = () => 16) {
  const pts = [], words = [];
  const moves = {};
  for (const beats of Object.values(isObj(values.timelines) ? values.timelines : {})) for (const b of Array.isArray(beats) ? beats : []) if (isObj(b) && b.do === 'move' && Array.isArray(b.to)) (moves[b.part] ||= []).push(b.to);
  expandShapes(values.shapes, (e) => {
    if (e.sh.shape === 'group') return;
    const go = [[0, 0], ...(moves[e.sh.part] || [])];
    if (e.sh.shape === 'text' || e.sh.shape === 'label') { const q = place([e.sh.x, e.sh.y], e.tf); go.forEach((d) => words.push([q[0] + d[0], q[1] + d[1], e.sh])); }
    else for (const q of pointsOf(e.sh)) { const z = place(q, e.tf); go.forEach((d) => pts.push([z[0] + d[0], z[1] + d[1]])); }
  });
  let k = 1, box = [0, 0, 440, 280];
  for (let n = 0; n < 12; n++) {
    const all = [...pts];
    for (const [x, y, sh] of words) {
      const [w, h] = textRoom(sh.text, sizeOf(sh.size)).map((v) => v / k), x0 = sh.anchor === 'start' ? x : sh.anchor === 'end' ? x - w : x - w / 2;
      all.push([x0, y - h / 2], [x0 + w, y + h / 2]);
    }
    const ok = all.filter((q) => q.every(Number.isFinite));
    if (!ok.length) return box;
    const xs = ok.map((q) => q[0]), ys = ok.map((q) => q[1]), m = 4 / k;
    const x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m;
    box = [x0, y0, Math.max(1 / k, Math.max(...xs) + m - x0), Math.max(1 / k, Math.max(...ys) + m - y0)];
    k = (k + Math.min(W / box[2], H / box[3])) / 2;
  }
  return box;
}

/** namedParts(values) -> { name: count } over the drawn copies (a named group is one copy; its children are not counted again). */
export function namedParts(values = {}) {
  const out = {};
  for (const p of Array.isArray(values.parts) ? values.parts : []) if (isObj(p) && p.name) out[p.name] = 0;
  expandShapes(values.shapes, (e) => { if (e.sh.part && out[e.sh.part] !== undefined) out[e.sh.part]++; });
  return out;
}

/**
 * composeProblems(values, { hues, path }) -> [{ check, path, message, fix }]: the static checks of the open slot.
 *   check:compose-parts  part names unique, each with a kind; every shape's part is declared; every declared part is drawn
 *   check:compose-box    every shape lies inside the box (group and repeat placements included)
 *   check:compose-count  at most MAX_DRAWN drawn primitives
 *   check:compose-shape  a known shape with its geometry (numbers), no unknown fields, hue from the menu, look from LOOKS
 * Notation of the words is the validator's (check:notation), through textsOf().
 */
export function composeProblems(values = {}, { hues = [], path = '$.values' } = {}) {
  const E = [];
  const add = (check, p, message, fix, severity = 'error') => E.push({ check: `check:${check}`, severity, path: p, message, fix });
  const parts = Array.isArray(values.parts) ? values.parts : [];
  const names = new Set();
  parts.forEach((pt, i) => {
    if (!isObj(pt) || typeof pt.name !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(pt.name)) return add('compose-parts', `${path}.parts[${i}]`, 'a part is { name, kind } with a lower-case name (letters, digits, hyphens)', 'Name it like "left-pan".');
    if (names.has(pt.name)) add('compose-parts', `${path}.parts[${i}].name`, `part "${pt.name}" is named twice`, 'Give each part its own name.');
    names.add(pt.name);
    if (!KINDS.includes(pt.kind)) add('compose-parts', `${path}.parts[${i}].kind`, `"${pt.kind}" is not a part kind`, `Use one of: ${KINDS.join(', ')}.`);
    for (const k of Object.keys(pt)) if (!['name', 'kind', 'hidden'].includes(k)) add('compose-parts', `${path}.parts[${i}].${k}`, `"${k}" is not a part field`, 'A part is { name, kind, hidden? }; hue and look go on its shapes.');
    if (pt.hidden !== undefined && typeof pt.hidden !== 'boolean') add('compose-parts', `${path}.parts[${i}].hidden`, 'hidden is true or false', 'true keeps the part away until a timeline fades it in.');
  });
  const box = Array.isArray(values.box) ? values.box : null; // none: the box is what is drawn (autoBox)
  const [bx, by, bw, bh] = box || [];
  let drawn = 0;
  const used = new Set();
  const shapeCheck = (sh, p) => {
    if (!SHAPES.includes(sh.shape)) { add('compose-shape', `${p}.shape`, `"${sh.shape}" is not a shape`, `Use one of: ${SHAPES.join(', ')}.`); return false; }
    const allowed = [...COMMON, ...GEO[sh.shape], ...(OPT[sh.shape] || [])];
    for (const k of Object.keys(sh)) if (!allowed.includes(k)) add('compose-shape', `${p}.${k}`, `"${k}" is not a field of ${sh.shape}`, `A ${sh.shape} takes: ${allowed.join(', ')}. Colours and strokes come from kind, hue, look, weight, tone and pattern; for anything else draw it in raw { svg, css }.`);
    for (const k of GEO[sh.shape]) if (sh[k] === undefined) add('compose-shape', `${p}.${k}`, `${sh.shape} needs ${k}`, `Give ${k}.`);
    for (const k of [...GEO[sh.shape], ...(OPT[sh.shape] || [])]) {
      if (['points', 'd', 'text', 'children', 'of', 'size', 'anchor', 'step', 'ring', 'texts', 'turn', 'ends'].includes(k) || sh[k] === undefined) continue;
      if (!num(sh[k])) add('compose-shape', `${p}.${k}`, `${k} is not a number`, 'Give a number in model units.');
    }
    if (sh.hue !== undefined && hues.length && !hues.includes(sh.hue)) add('compose-shape', `${p}.hue`, `"${sh.hue}" is not a base hue`, `Use one of: ${hues.filter((h) => h !== 'gold').join(', ')}.`);
    if (sh.hue === 'gold') add('compose-shape', `${p}.hue`, 'gold is the attention hue, never a part\'s', 'Pick another hue; attention comes from the point move.');
    for (const [k, menu] of Object.entries(PAINT)) if (sh[k] !== undefined && !menu.includes(sh[k])) add('compose-shape', `${p}.${k}`, `"${sh[k]}" is not a ${k}`, `Use one of: ${menu.join(', ')}.`);
    if (sh.look !== undefined && !LOOKS.includes(sh.look)) add('compose-shape', `${p}.look`, `"${sh.look}" is not a look`, `Use one of: ${LOOKS.join(', ')}.`);
    if (sh.shape === 'path' && (typeof sh.d !== 'string' || !PATH_RE.test(sh.d))) add('compose-shape', `${p}.d`, 'a path is SVG path data: it starts with M, then M L H V Q T C S A Z and numbers', 'Write it like "M0 0 L100 0 A50 50 0 0 1 0 0 Z".');
    if (sh.shape === 'polygon' && (!Array.isArray(sh.points) || sh.points.length < 3 || !sh.points.every((q) => Array.isArray(q) && q.length === 2 && q.every(num)))) add('compose-shape', `${p}.points`, 'a polygon has 3 or more [x, y] points', 'Give [[x, y], ...].');
    if ((sh.shape === 'text' || sh.shape === 'label') && (typeof sh.text !== 'string')) add('compose-shape', `${p}.text`, 'text is a string', 'Give the words, with a line break where a new line starts.');
    if (typeof sh.text === 'string') sh.text.split('\n').forEach((l) => { if (l.length > 60) add('compose-text', `${p}.text`, `a drawn line of ${l.length} characters does not wrap by itself`, 'Break it with a line break (\\n), or say it in a text component.', 'warn'); });
    if (sh.ends !== undefined && !['end', 'both'].includes(sh.ends)) add('compose-shape', `${p}.ends`, `"${sh.ends}" is not a choice of heads`, 'Use end or both.');
    if (sh.size !== undefined && !TEXT_ROLES.includes(sh.size) && !(num(sh.size) && sh.size >= TEXT_SIZE[0] && sh.size <= TEXT_SIZE[1])) add('compose-shape', `${p}.size`, `"${sh.size}" is not a text size`, `Use a role (label 16, body 24, statement 30, title 36, hero 48 for words; numeral 24, figure 44 for maths), or ${TEXT_SIZE[0]} to ${TEXT_SIZE[1]} board units.`);
    // check:maths-only (static): numeral and figure are for maths, never words (spec/typography.md, T2)
    if (['numeral', 'figure'].includes(sh.size)) for (const [w, q] of [[sh.text, `${p}.text`], ...(Array.isArray(sh.texts) ? sh.texts.map((x, j) => [x, `${p}.texts[${j}]`]) : [])]) {
      if (typeof w === 'string' && WORDY.test(w)) add('maths-only', q, `"${w}" is words at the ${sh.size} role: ${sh.size} is for maths only`, 'Use label, body, statement or title for words.');
    }
    if (sh.anchor !== undefined && !['start', 'middle', 'end'].includes(sh.anchor)) add('compose-shape', `${p}.anchor`, `"${sh.anchor}" is not an anchor`, 'Use start, middle or end.');
    return true;
  };
  // walk the authored tree once for shape fields (repeat's own fields too)
  const walk = (list, p) => (Array.isArray(list) ? list : []).forEach((sh, i) => {
    const q = `${p}[${i}]`;
    if (!isObj(sh)) { add('compose-shape', q, 'a shape is an object', 'Give { shape, ... }.'); return; }
    if (!shapeCheck(sh, q)) return;
    if (sh.part !== undefined && !names.has(sh.part)) add('compose-parts', `${q}.part`, `part "${sh.part}" is not declared in parts`, `Declare it in parts, or use one of: ${[...names].join(', ') || '(none)'}.`);
    if (sh.part !== undefined) used.add(sh.part);
    if (sh.shape === 'group') walk(sh.children, `${q}.children`);
    if (sh.shape === 'repeat') {
      const n = Array.isArray(sh.ring) || !sh.cols ? sh.count : sh.cols * (sh.rows || 1);
      if (!Number.isInteger(n) || n < 1 || n > 400) add('compose-shape', `${q}.count`, 'a repeat makes 1 to 400 copies (count, or cols x rows)', 'Give count (a row or a ring) or cols and rows (a grid).');
      if (Array.isArray(sh.ring) && !(sh.ring.length === 3 && sh.ring.every(num))) add('compose-shape', `${q}.ring`, 'ring is [cx, cy, r]', 'Give [cx, cy, r].');
      if (sh.step !== undefined && !(Array.isArray(sh.step) && sh.step.length === 2 && sh.step.every(num))) add('compose-shape', `${q}.step`, 'step is [dx, dy]', 'Give [dx, dy].');
      if (sh.texts !== undefined && (!Array.isArray(sh.texts) || sh.texts.length !== n)) add('compose-shape', `${q}.texts`, 'texts gives one string per copy', `Give ${n} strings.`);
      if (isObj(sh.of) && ['numeral', 'figure'].includes(sh.of.size) && Array.isArray(sh.texts)) sh.texts.forEach((w, j) => { if (typeof w === 'string' && WORDY.test(w)) add('maths-only', `${q}.texts[${j}]`, `"${w}" is words at the ${sh.of.size} role: ${sh.of.size} is for maths only`, 'Use label, body, statement or title for words.'); });
      if (isObj(sh.of)) { walk([sh.of], `${q}.of`); }
      else add('compose-shape', `${q}.of`, 'a repeat needs of: the shape to copy', 'Give of: { shape, ... }.');
    }
  });
  walk(values.shapes, `${path}.shapes`);
  for (const n of names) if (!used.has(n)) add('compose-parts', `${path}.parts`, `part "${n}" is declared but no shape draws it`, `Draw it (part: "${n}") or drop it from parts.`);
  if (E.some((e) => e.check === 'check:compose-shape')) return E;
  if (!(Array.isArray(values.shapes) && values.shapes.length) && !isObj(values.raw)) add('compose-shape', `${path}.shapes`, 'nothing is drawn', 'Give shapes, or raw { svg }.');
  expandShapes(values.shapes, (e) => {
    if (e.sh.shape !== 'group') drawn++;
    if (e.sh.shape === 'group' || !box) return;
    const out = pointsOf(e.sh).map((q) => place(q, e.tf)).find(([x, y]) => !(x >= bx - 0.5 && x <= bx + bw + 0.5 && y >= by - 0.5 && y <= by + bh + 0.5));
    if (out && !E.some((x) => x.path === e.path)) add('compose-box', e.path, `${e.sh.shape} reaches (${Math.round(out[0])}, ${Math.round(out[1])}), outside the box [${box.join(', ')}]`, 'Leave box out (it is then cropped to the drawing), move it inside, or make the box bigger.', 'warn');
  }, `${path}.shapes`);
  if (drawn > MAX_DRAWN) add('compose-count', `${path}.shapes`, `${drawn} shapes are drawn; past ${MAX_DRAWN} they are hard to tell apart${drawn > MOST_DRAWN ? `, and past ${MOST_DRAWN} the board is slow` : ''}`, 'Draw one path in place of many shapes, or fewer copies.', drawn > MOST_DRAWN ? 'error' : 'warn');
  return E;
}

/** Every word a compose model paints, with its path (for check:notation). */
export function textsOf(values = {}) {
  const out = [];
  const walk = (list, p) => (Array.isArray(list) ? list : []).forEach((sh, i) => {
    if (!isObj(sh)) return;
    const q = `${p}[${i}]`;
    if (typeof sh.text === 'string') out.push([sh.text, `${q}.text`]);
    (Array.isArray(sh.texts) ? sh.texts : []).forEach((s, j) => typeof s === 'string' && out.push([s, `${q}.texts[${j}]`]));
    if (sh.children) walk(sh.children, `${q}.children`);
    if (isObj(sh.of)) walk([sh.of], `${q}.of`);
  });
  walk(values.shapes, '$.values.shapes');
  return out;
}

// ---- A: authored motion. timelines: { name: [beat, ...] }, played by the own move play { timeline }.
// A beat: { part, index? (n or [n]; all copies when left out), do, to, about?, pace?, with? }
//   move  to [dx, dy]   the copy's offset from where it is drawn (model units; [0, 0] is home)
//   turn  to degrees    clockwise, about [x, y] (model units; default the copy's centre)
//   scale to 0.25..3    about [x, y]
//   fade  to in | out
//   hue   to a hue      (the copy's paint changes hue; never gold)
// pace: quick | steady | slow (the motion tokens enter, morph, draw); with: true plays with the beat before it.
// Poses are absolute, so a timeline lands the same however often it runs; reduced motion lands at once.
export const BEATS = ['move', 'turn', 'scale', 'fade', 'hue'];
export const PACE = { quick: 'enter', steady: 'morph', slow: 'draw' };
export function motionProblems(values = {}, { hues = [], path = '$.values' } = {}) {
  const E = [];
  const add = (p, message, fix, severity = 'error', id = severity === 'warn' ? 'compose-pace' : 'compose-motion') => E.push({ check: `check:${id}`, severity, path: p, message, fix });
  const tl = values.timelines;
  if (tl === undefined) return E;
  if (!isObj(tl)) { add(`${path}.timelines`, 'timelines is { name: [beat, ...] }', 'Give { "tip": [ { "part": "beam", "do": "turn", "to": -8 } ] }.'); return E; }
  const names = Object.keys(tl);
  if (names.length > 6) add(`${path}.timelines`, `${names.length} timelines on one model`, 'A board tells one story: 6 or fewer read best.', 'warn');
  const counts = namedParts(values);
  const [bx, by, bw, bh] = Array.isArray(values.box) ? values.box : [-1e6, -1e6, 2e6, 2e6];
  const isPoint = (q) => Array.isArray(q) && q.length === 2 && q.every(num);
  const extent = {}; // part -> [x0, y0, x1, y1] over its copies
  const groupPart = []; // [path prefix, part] of named groups: their children move with them
  expandShapes(values.shapes, (e) => {
    if (e.sh.shape === 'group') { if (e.sh.part) groupPart.push([`${e.path}.children`, e.sh.part]); return; }
    const g = groupPart.find(([pre]) => e.path.startsWith(pre));
    const part = g ? g[1] : e.sh.part;
    if (!part) return;
    const pts = pointsOf(e.sh).map((q) => place(q, e.tf));
    const b = extent[part] || [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    extent[part] = b;
  });
  for (const n of names) {
    const beats = tl[n], tp = `${path}.timelines.${n}`;
    if (!/^[a-z][a-z0-9-]{0,23}$/.test(n)) add(tp, `"${n}" is not a timeline name`, 'Name it like "tip-left".');
    if (!Array.isArray(beats) || !beats.length) { add(tp, 'a timeline is a list of beats', 'Give [ { part, do, to }, ... ].'); continue; }
    if (beats.length > 16) add(tp, `${beats.length} beats in one timeline`, 'Split it so each step plays its own part of the story.', 'warn');
    beats.forEach((b, i) => {
      const p = `${tp}[${i}]`;
      if (!isObj(b)) return add(p, 'a beat is an object', 'Give { part, do, to }.');
      for (const k of Object.keys(b)) if (!['part', 'index', 'do', 'to', 'about', 'pace', 'with'].includes(k)) add(`${p}.${k}`, `"${k}" is not a beat field`, 'A beat takes part, index, do, to, about, pace, with; timing comes from pace.');
      if (!(b.part in counts)) return add(`${p}.part`, `part "${b.part}" is not declared`, `Use one of: ${Object.keys(counts).join(', ')}.`);
      for (const i2 of b.index === undefined ? [] : [].concat(b.index)) if (!Number.isInteger(i2) || i2 < 0 || i2 >= counts[b.part]) add(`${p}.index`, `index ${JSON.stringify(i2)} is past the last ${b.part} (there are ${counts[b.part]})`, `Use 0 to ${counts[b.part] - 1}.`);
      if (!BEATS.includes(b.do)) return add(`${p}.do`, `"${b.do}" is not a beat`, `Use one of: ${BEATS.join(', ')}.`);
      if (b.pace !== undefined && !(b.pace in PACE)) add(`${p}.pace`, `"${b.pace}" is not a pace`, 'Use quick, steady or slow.');
      if (b.with !== undefined && typeof b.with !== 'boolean') add(`${p}.with`, 'with is true or false', 'true plays it with the beat before.');
      if (b.about !== undefined && !isPoint(b.about)) add(`${p}.about`, 'about is a point [x, y]', 'Give the pivot in model units.');
      const t = b.to;
      if (b.do === 'move') {
        if (!(Array.isArray(t) && t.length === 2 && t.every(num))) return add(`${p}.to`, 'a move goes to [dx, dy]', 'Give the offset from home in model units.');
        const x = extent[b.part];
        if (x && (x[0] + t[0] < bx - 0.5 || x[2] + t[0] > bx + bw + 0.5 || x[1] + t[1] < by - 0.5 || x[3] + t[1] > by + bh + 0.5)) add(`${p}.to`, `the move takes ${b.part} outside the box`, 'Leave box out (it then takes in every move), move it less, or make the box bigger.', 'warn', 'compose-box');
      } else if (b.do === 'turn' && !(num(t) && Math.abs(t) <= 360)) add(`${p}.to`, 'a turn goes to an angle in degrees (-360 to 360)', 'Give degrees, clockwise.');
      else if (b.do === 'scale' && !(num(t) && t >= 0.25 && t <= 3)) add(`${p}.to`, 'a scale goes to 0.25 to 3', 'Give a factor.');
      else if (b.do === 'fade' && !['in', 'out'].includes(t)) add(`${p}.to`, 'a fade goes to in or out', 'Give "in" or "out".');
      else if (b.do === 'hue' && (typeof t !== 'string' || t === 'gold' || (hues.length && !hues.includes(t)))) add(`${p}.to`, `"${t}" is not a part hue`, `Use one of: ${hues.filter((h) => h !== 'gold').join(', ')}.`);
    });
  }
  return E;
}

// ---- B: the escape hatch. raw: { svg, css, review: { by, on } } draws the seat's own SVG and CSS in the box,
// sealed (clipped to the box, its CSS scoped to the component). The drawn checks cannot vouch for its colours or motion,
// so check:compose-review warns: look at the PNGs in both themes. review { by, on } records who did.
// Draw with var(--h-base), var(--h-fill2), var(--h-edge), var(--ccr-ink), var(--ccr-surface): they follow the theme.
export const RAW_TAGS = ['g', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path', 'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop', 'pattern', 'clippath', 'mask', 'use', 'title', 'desc', 'animate', 'animatetransform', 'set'];
const RAW_BAD_ATTR = /^(on|xmlns:)|^(href|xlink:href)$/i;
/** rawSvgProblems(svg) -> [reason]: tags off the list, event handlers, links that are not #id, url() that is not #id. */
export function rawSvgProblems(svg) {
  const out = [];
  if (typeof svg !== 'string') return ['svg is a string of SVG elements'];
  if (svg.length > 20000) out.push('the svg is over 20000 characters');
  for (const m of svg.matchAll(/<\s*([a-zA-Z][\w:-]*)/g)) if (!RAW_TAGS.includes(m[1].toLowerCase())) out.push(`<${m[1]}> is not allowed`);
  for (const m of svg.matchAll(/\s([a-zA-Z][\w:-]*)\s*=\s*("[^"]*"|'[^']*')/g)) {
    const [k, v] = [m[1], m[2].slice(1, -1)];
    if (/^on/i.test(k)) out.push(`${k} (an event handler) is not allowed`);
    else if (RAW_BAD_ATTR.test(k) && !/^#[\w-]+$/.test(v)) out.push(`${k}="${v}" links outside the drawing`);
    else if (/url\(/i.test(v) && !/^url\(#[\w-]+\)$/i.test(v.trim())) out.push(`${k} uses url() outside the drawing`);
    else if (/javascript:|data:/i.test(v)) out.push(`${k} holds a script or data URL`);
  }
  if (/<!\[CDATA\[|<!DOCTYPE|<!ENTITY/i.test(svg)) out.push('CDATA, DOCTYPE and ENTITY are not allowed');
  return [...new Set(out)];
}
export function rawCssProblems(css) {
  const out = [];
  if (css === undefined) return out;
  if (typeof css !== 'string') return ['css is a string'];
  if (css.length > 8000) out.push('the css is over 8000 characters');
  if (/@import|@font-face|@namespace|expression\(|javascript:|behavior\s*:/i.test(css)) out.push('@import, @font-face, expression() and scripts are not allowed');
  for (const m of css.matchAll(/url\(([^)]*)\)/gi)) if (!/^\s*['"]?#[\w-]+['"]?\s*$/.test(m[1])) out.push(`url(${m[1]}) reaches outside the drawing`);
  if (/position\s*:\s*fixed/i.test(css)) out.push('position: fixed escapes the slot');
  let d = 0; for (const ch of css) { d += ch === '{' ? 1 : ch === '}' ? -1 : 0; if (d < 0) break; }
  if (d !== 0) out.push('the braces do not balance');
  return out;
}
/** scopeCss(css, scope) -> the CSS with every rule's selectors under the scope selector; @keyframes and @media kept. */
export function scopeCss(css, scope) {
  let out = '', i = 0;
  const block = (from) => { let d = 0, j = from; for (; j < css.length; j++) { if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) return j; } return css.length - 1; };
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const head = css.slice(i, open).trim(), end = block(open);
    const body = css.slice(open + 1, end);
    if (/^@(-webkit-)?keyframes/i.test(head)) out += `${head}{${body}}`;
    else if (/^@media/i.test(head)) out += `${head}{${scopeCss(body, scope)}}`;
    else if (!head.startsWith('@')) out += `${head.split(',').map((x) => `${scope} ${x.trim()}`).join(',')}{${body}}`;
    i = end + 1;
  }
  return out;
}
export function rawProblems(raw, path = '$.values.raw') {
  const E = [];
  if (raw === undefined) return E;
  const add = (check, p, message, fix, severity = 'error') => E.push({ check: `check:${check}`, severity, path: p, message, fix });
  if (!isObj(raw)) { add('compose-raw', path, 'raw is { svg, css, review }', 'Give { "svg": "<g>...</g>", "review": { "by": "...", "on": "YYYY-MM-DD" } }.'); return E; }
  for (const k of Object.keys(raw)) if (!['svg', 'css', 'review'].includes(k)) add('compose-raw', `${path}.${k}`, `"${k}" is not a field of raw`, 'Use svg, css, review.');
  for (const r of rawSvgProblems(raw.svg)) add('compose-raw', `${path}.svg`, r, 'Draw with SVG shapes only: no scripts, handlers, outside links or foreign content.');
  for (const r of rawCssProblems(raw.css)) add('compose-raw', `${path}.css`, r, 'Keep the CSS to the drawing: no imports, fonts, outside urls or fixed positions.');
  const rv = raw.review;
  if (!isObj(rv) || typeof rv.by !== 'string' || !rv.by.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(rv.on || ''))) {
    add('compose-review', `${path}.review`, 'the drawn checks cannot vouch for the colours and motion of a raw drawing', 'Look at the PNGs in both themes. Paint with var(--h-base), var(--h-fill2), var(--h-edge), var(--ccr-ink) and var(--ccr-surface), which follow the theme. review: { by, on: "YYYY-MM-DD" } records who looked.', 'warn');
  } else add('compose-review', `${path}.review`, `raw drawing: colours, contrast and motion are vouched for by ${rv.by}'s look review on ${rv.on}, not by the checks`, 'Review it again whenever raw changes.', 'warn');
  return E;
}

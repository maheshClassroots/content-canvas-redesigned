// compose.js - the open slot's grammar (SPEC tier 4), pure: no DOM. A compose model is a list of shapes in a model
// box; the validator (static checks) and components/compose/draw.js (drawing) both walk it through expandShapes().
//
// A shape: { shape, part?, hue?, look?, ...geometry }. shape is one of SHAPES. part names an entry of `parts`
// (declared once: { name, kind }); every drawn copy of a named shape is one index of that part, in drawing order.
// Geometry is in model units of the box; nothing else is free: no colour, no stroke width, no font size.
//   rect {x,y,w,h}   circle {cx,cy,r}   polygon {points:[[x,y],...]}   path {d} (M L H V Q C Z and numbers)
//   line {x1,y1,x2,y2}   arc {cx,cy,r,from,to} (degrees clockwise from 12 o'clock)   point {x,y}
//   text|label {x,y,text,size?: label|numeral,anchor?: start|middle|end}
//   group {x?,y?,turn?,children:[...]}  (turn: degrees clockwise about the group's own x,y)
//   repeat {of, count, step:[dx,dy]} a row; {of, cols, rows, step:[dx,dy]} a grid;
//          {of, count, ring:[cx,cy,r], turn?: true} a ring (copy k at k/count of a turn from 12 o'clock);
//          texts?: [one string per copy] replaces a text's words in each copy.

export const SHAPES = ['rect', 'circle', 'polygon', 'path', 'line', 'arc', 'text', 'label', 'point', 'group', 'repeat'];
export const KINDS = ['figure', 'line', 'label', 'mark'];
export const LOOKS = ['shaded', 'unshaded', 'dashed'];
export const MAX_DRAWN = 240; // drawn primitives after every repeat is expanded
const GEO = {
  rect: ['x', 'y', 'w', 'h'], circle: ['cx', 'cy', 'r'], polygon: ['points'], path: ['d'], line: ['x1', 'y1', 'x2', 'y2'],
  arc: ['cx', 'cy', 'r', 'from', 'to'], point: ['x', 'y'], text: ['x', 'y', 'text'], label: ['x', 'y', 'text'],
  group: ['children'], repeat: ['of'],
};
const OPT = { text: ['size', 'anchor'], label: ['size', 'anchor'], group: ['x', 'y', 'turn'], repeat: ['count', 'cols', 'rows', 'step', 'ring', 'turn', 'texts'] };
const COMMON = ['shape', 'part', 'hue', 'look'];
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const PATH_RE = /^[\sMmLlHhVvQqCcZz0-9.,-]+$/;

/** The kind a shape takes when its part does not say: words are labels, strokes are lines, a point is a mark. */
export const kindOf = (sh) => (sh.shape === 'text' || sh.shape === 'label' ? 'label' : sh.shape === 'point' ? 'mark' : ['line', 'arc', 'path'].includes(sh.shape) && !/[Zz]/.test(sh.d || '') ? 'line' : 'figure');

/** Points on a shape's outline (model units, before any group transform): for the box check. */
export function pointsOf(sh) {
  switch (sh.shape) {
    case 'rect': return [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h]];
    case 'circle': case 'arc': return [[sh.cx - sh.r, sh.cy - sh.r], [sh.cx + sh.r, sh.cy + sh.r]];
    case 'polygon': return sh.points || [];
    case 'path': { const n = String(sh.d || '').match(/-?\d*\.?\d+/g) || []; const out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([+n[i], +n[i + 1]]); return out; }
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
  const add = (check, p, message, fix) => E.push({ check: `check:${check}`, path: p, message, fix });
  const parts = Array.isArray(values.parts) ? values.parts : [];
  const names = new Set();
  parts.forEach((pt, i) => {
    if (!isObj(pt) || typeof pt.name !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(pt.name)) return add('compose-parts', `${path}.parts[${i}]`, 'a part is { name, kind } with a lower-case name (letters, digits, hyphens)', 'Name it like "left-pan".');
    if (names.has(pt.name)) add('compose-parts', `${path}.parts[${i}].name`, `part "${pt.name}" is named twice`, 'Give each part its own name.');
    names.add(pt.name);
    if (!KINDS.includes(pt.kind)) add('compose-parts', `${path}.parts[${i}].kind`, `"${pt.kind}" is not a part kind`, `Use one of: ${KINDS.join(', ')}.`);
    for (const k of Object.keys(pt)) if (!['name', 'kind'].includes(k)) add('compose-parts', `${path}.parts[${i}].${k}`, `"${k}" is not a part field`, 'A part is { name, kind }; hue and look go on its shapes.');
  });
  const box = Array.isArray(values.box) ? values.box : [0, 0, 440, 280];
  const [bx, by, bw, bh] = box;
  let drawn = 0;
  const used = new Set();
  const shapeCheck = (sh, p) => {
    if (!SHAPES.includes(sh.shape)) { add('compose-shape', `${p}.shape`, `"${sh.shape}" is not a shape`, `Use one of: ${SHAPES.join(', ')}.`); return false; }
    const allowed = [...COMMON, ...GEO[sh.shape], ...(OPT[sh.shape] || [])];
    for (const k of Object.keys(sh)) if (!allowed.includes(k)) add('compose-shape', `${p}.${k}`, `"${k}" is not a field of ${sh.shape}`, `A ${sh.shape} takes: ${allowed.join(', ')}. Colours, strokes and sizes come from part kind, hue and look.`);
    for (const k of GEO[sh.shape]) if (sh[k] === undefined) add('compose-shape', `${p}.${k}`, `${sh.shape} needs ${k}`, `Give ${k}.`);
    for (const k of [...GEO[sh.shape], ...(OPT[sh.shape] || [])]) {
      if (['points', 'd', 'text', 'children', 'of', 'size', 'anchor', 'step', 'ring', 'texts', 'turn'].includes(k) || sh[k] === undefined) continue;
      if (!num(sh[k])) add('compose-shape', `${p}.${k}`, `${k} is not a number`, 'Give a number in model units.');
    }
    if (sh.hue !== undefined && hues.length && !hues.includes(sh.hue)) add('compose-shape', `${p}.hue`, `"${sh.hue}" is not a base hue`, `Use one of: ${hues.filter((h) => h !== 'gold').join(', ')}.`);
    if (sh.hue === 'gold') add('compose-shape', `${p}.hue`, 'gold is the attention hue, never a part\'s', 'Pick another hue; attention comes from the point move.');
    if (sh.look !== undefined && !LOOKS.includes(sh.look)) add('compose-shape', `${p}.look`, `"${sh.look}" is not a look`, `Use one of: ${LOOKS.join(', ')}.`);
    if (sh.shape === 'path' && (typeof sh.d !== 'string' || !PATH_RE.test(sh.d))) add('compose-shape', `${p}.d`, 'a path uses only M L H V Q C Z and numbers', 'Write it with absolute or relative M, L, H, V, Q, C and Z.');
    if (sh.shape === 'polygon' && (!Array.isArray(sh.points) || sh.points.length < 3 || !sh.points.every((q) => Array.isArray(q) && q.length === 2 && q.every(num)))) add('compose-shape', `${p}.points`, 'a polygon has 3 or more [x, y] points', 'Give [[x, y], ...].');
    if ((sh.shape === 'text' || sh.shape === 'label') && (typeof sh.text !== 'string' || sh.text.length > 24)) add('compose-shape', `${p}.text`, 'a label is a string of at most 24 characters', 'Say less: a label names, a line explains.');
    if (sh.size !== undefined && !['label', 'numeral'].includes(sh.size)) add('compose-shape', `${p}.size`, `"${sh.size}" is not a text size`, 'Use label or numeral.');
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
      if (!Number.isInteger(n) || n < 1 || n > 60) add('compose-shape', `${q}.count`, 'a repeat makes 1 to 60 copies (count, or cols x rows)', 'Give count (a row or a ring) or cols and rows (a grid).');
      if (Array.isArray(sh.ring) && !(sh.ring.length === 3 && sh.ring.every(num))) add('compose-shape', `${q}.ring`, 'ring is [cx, cy, r]', 'Give [cx, cy, r].');
      if (sh.step !== undefined && !(Array.isArray(sh.step) && sh.step.length === 2 && sh.step.every(num))) add('compose-shape', `${q}.step`, 'step is [dx, dy]', 'Give [dx, dy].');
      if (sh.texts !== undefined && (!Array.isArray(sh.texts) || sh.texts.length !== n)) add('compose-shape', `${q}.texts`, 'texts gives one string per copy', `Give ${n} strings.`);
      if (isObj(sh.of)) { if (sh.of.shape === 'repeat') add('compose-shape', `${q}.of`, 'a repeat does not hold a repeat', 'Use a grid (cols, rows) instead.'); else walk([sh.of], `${q}.of`); }
      else add('compose-shape', `${q}.of`, 'a repeat needs of: the shape to copy', 'Give of: { shape, ... }.');
    }
  });
  walk(values.shapes, `${path}.shapes`);
  for (const n of names) if (!used.has(n)) add('compose-parts', `${path}.parts`, `part "${n}" is declared but no shape draws it`, `Draw it (part: "${n}") or drop it from parts.`);
  if (E.some((e) => e.check === 'check:compose-shape')) return E;
  expandShapes(values.shapes, (e) => {
    if (e.sh.shape !== 'group') drawn++;
    if (e.sh.shape === 'group') return;
    const out = pointsOf(e.sh).map((q) => place(q, e.tf)).find(([x, y]) => !(x >= bx - 0.5 && x <= bx + bw + 0.5 && y >= by - 0.5 && y <= by + bh + 0.5));
    if (out && !E.some((x) => x.path === e.path)) add('compose-box', e.path, `${e.sh.shape} reaches (${Math.round(out[0])}, ${Math.round(out[1])}), outside the box [${box.join(', ')}]`, 'Move it inside the box, or make the box bigger.');
  }, `${path}.shapes`);
  if (drawn > MAX_DRAWN) add('compose-count', `${path}.shapes`, `${drawn} shapes are drawn; the most is ${MAX_DRAWN}`, 'Draw less: a model shows one idea. Split the board, or use a repeat with fewer copies.');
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

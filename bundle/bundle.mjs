// bundle(specs, { out, minify, js }) -> one self-contained applet page holding only what the specs use.
//
// What goes in:
//   code  the runtime's module graph from runtime/index.js (static imports and literal dynamic imports),
//         the draw module of each component type the specs use (and what those import), nothing else.
//         moves-more.js only when a move the specs play lives there.
//   data  base/*.json trimmed to what the specs use (hues, layouts, moves, sounds) with prose removed,
//         the cards of the used types (no examples, presets the specs do not name, aliases, notFor, purpose),
//         materials hues when the materials pack is in, the used profiles, and the specs.
//
// How: every module becomes an async factory in one registry. Static imports become awaited registry
// reads, exports become getters (live bindings), `import()` and `import.meta.url` resolve against a
// virtual root (https://ccr.invalid/), and a scoped fetch() serves the inlined JSON for that root.
// So runtime/index.js runs unchanged: loadBase() and loadComponent() fetch and import from the registry.
// No dependencies. The minifier strips comments and leading and repeated whitespace; it renames nothing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expand } from '../runtime/expand.js';
import { fromLayout, home, isKit } from '../runtime/resolve.js';
import { fontFace } from '../runtime/style.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VROOT = 'https://ccr.invalid/';
const BASE_FILES = ['tokens', 'type', 'bands', 'states', 'layout', 'moves', 'sounds', 'verbs', 'hints', 'icons'];
// loaded on first use by runtime/index.js and never by a mounted board: specs are expanded here
const BUILD_ONLY = new Set(['runtime/validate.js', 'runtime/allow.js', 'runtime/expand.js', 'runtime/lib.js', 'runtime/expr.js']);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const bare = (id) => String(id).replace(/^[a-z-]+:/, '');
const readJSON = (root, rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const exists = (root, rel) => fs.existsSync(path.join(root, rel));

// ---------------------------------------------------------------- comment strip + minify

const WORD_BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

/** Strip comments; with minify, also leading, trailing and repeated whitespace (outside strings). */
export function strip(src, minify = true) {
  let out = '';
  let i = 0;
  const n = src.length;
  let prev = '';      // last significant code character
  let word = '';      // identifier being read / last identifier
  const modes = [];   // stack of template-literal brace depths
  let depth = 0;
  const regexOk = () => !prev || '(,=:[!&|?{};+-*%<>~^'.includes(prev) || WORD_BEFORE_REGEX.has(word) && /[\w$]/.test(prev);
  const emit = (s) => { out += s; };
  const copyTemplate = () => { // from just after ` (or after a closing } of ${ }) to the end or the next ${
    while (i < n) {
      const c = src[i];
      if (c === '\\') { emit(src.slice(i, i + 2)); i += 2; continue; }
      if (c === '`') { emit(c); i++; prev = 'a'; word = ''; return; }
      if (c === '$' && src[i + 1] === '{') { emit('${'); i += 2; modes.push(depth); depth++; prev = '{'; word = ''; return; }
      emit(c); i++;
    }
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2);
      const body = src.slice(i, e < 0 ? n : e + 2);
      i = e < 0 ? n : e + 2;
      emit(body.includes('\n') ? '\n' : ' ');
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      emit(src.slice(i, j + 1)); i = j + 1; prev = 'a'; word = '';
      continue;
    }
    if (c === '`') { emit(c); i++; copyTemplate(); continue; }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < n) {
        const x = src[j];
        if (x === '\\') { j += 2; continue; }
        if (x === '[') cls = true; else if (x === ']') cls = false;
        else if (x === '/' && !cls) break;
        else if (x === '\n') break;
        j++;
      }
      j++;
      while (j < n && /[a-z]/i.test(src[j])) j++;
      emit(src.slice(i, j)); i = j; prev = 'a'; word = '';
      continue;
    }
    if (c === '{') depth++;
    if (c === '}') {
      depth--;
      if (modes.length && modes[modes.length - 1] === depth) { modes.pop(); emit('}'); i++; copyTemplate(); continue; }
    }
    if (minify && (c === ' ' || c === '\t' || c === '\r' || c === '\n')) {
      let j = i, nl = false;
      while (j < n && /[ \t\r\n]/.test(src[j])) { if (src[j] === '\n') nl = true; j++; }
      // a lone space stays only between two word characters, or between + and - signs (a - -b)
      const lc = out[out.length - 1] || '', nc = src[j] || '';
      if (out.length && !out.endsWith('\n')) {
        // after ; { , ( a newline carries nothing (a line of import or export keeps its own: rewrite reads them by line)
        if (nl) { if (!(';{,('.includes(lc) && lc) || /^(import|export)\b/.test(src.slice(j, j + 7)) || !nc) emit('\n'); }
        else if ((/[\w$\\]/.test(lc) && /[\w$\\]/.test(nc)) || ('+-'.includes(lc) && '+-'.includes(nc))) emit(' ');
      }
      i = j;
      continue;
    }
    if (/[\w$]/.test(c)) word = /[\w$]/.test(prev) ? word + c : c;
    else if (!/\s/.test(c)) word = '';
    if (!/\s/.test(c)) prev = c;
    emit(c); i++;
  }
  if (minify) out = out.replace(/ +\n/g, '\n').trim() + '\n';
  return out;
}

// ---------------------------------------------------------------- module rewrite

const rel = (from, spec) => path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));

/** Parse a module: its static deps, literal dynamic deps, and the factory body. */
function rewrite(key, src) {
  const deps = [];
  const dyn = [];
  const exp = []; // [name, expression]
  let k = 0;
  const id = () => `__i${k++}`;
  const need = (spec) => { const r = rel(key, spec); deps.push(r); return JSON.stringify(r); };
  let code = src;
  // import ... from '...'
  code = code.replace(/^[ \t]*import\s*([\w$*{][^'";]*?)\s*from\s*(['"])([^'"]+)\2\s*;?/gm, (_, clause, q, spec) => {
    const ref = need(spec);
    const out = [];
    let ns = null;
    let rest = clause.trim();
    const def = /^([\w$]+)\s*(?:,|$)/.exec(rest);
    if (def && !rest.startsWith('*')) { ns = id(); out.push(`const ${def[1]} = ${ns}.default;`); rest = rest.slice(def[0].length).trim(); }
    const star = /^\*\s*as\s+([\w$]+)/.exec(rest);
    const named = /^\{([^}]*)\}/.exec(rest);
    const head = ns || (star ? star[1] : id());
    const lines = [`const ${head} = await __req(${ref});`];
    if (named) {
      const parts = named[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/^([\w$]+)\s+as\s+([\w$]+)$/, '$1: $2'));
      lines.push(`const { ${parts.join(', ')} } = ${head};`);
    }
    return lines.concat(out).join(' ');
  });
  code = code.replace(/^[ \t]*import\s*(['"])([^'"]+)\1\s*;?/gm, (_, q, spec) => `await __req(${need(spec)});`);
  // export { a, b as c } from '...'
  code = code.replace(/^[ \t]*export\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2\s*;?/gm, (_, list, q, spec) => {
    const v = id();
    for (const s of list.split(',').map((x) => x.trim()).filter(Boolean)) {
      const [a, b] = s.split(/\s+as\s+/);
      exp.push([b || a, `${v}.${a}`]);
    }
    return `const ${v} = await __req(${need(spec)});`;
  });
  code = code.replace(/^[ \t]*export\s*\*\s*from\s*(['"])([^'"]+)\1\s*;?/gm, (_, q, spec) => {
    const v = id();
    exp.push([`...${v}`, null]);
    return `const ${v} = await __req(${need(spec)});`;
  });
  // export { a, b as c }
  code = code.replace(/^[ \t]*export\s*\{([^}]*)\}\s*;?/gm, (_, list) => {
    for (const s of list.split(',').map((x) => x.trim()).filter(Boolean)) {
      const [a, b] = s.split(/\s+as\s+/);
      exp.push([b || a, a]);
    }
    return '';
  });
  // export default
  code = code.replace(/^([ \t]*)export\s+default\s+(?:((?:async\s+)?function\s*\*?\s*|class\s+)([\w$]+))?/gm, (_, ind, kw, name) => {
    if (kw) { exp.push(['default', name]); return `${ind}${kw}${name}`; }
    exp.push(['default', '__default']);
    return `${ind}const __default = `;
  });
  // export function / class / const / let / var
  code = code.replace(/^([ \t]*)export\s+((?:async\s+)?function\s*\*?\s*|class\s+|const\s+|let\s+|var\s+)([\w$]+)/gm, (_, ind, kw, name) => {
    exp.push([name, name]);
    return `${ind}${kw}${name}`;
  });
  if (/^[ \t]*export\b/m.test(code)) throw new Error(`${key}: an export form the bundler does not read`);
  // dynamic import and import.meta.url
  code = code.replace(/\bimport\s*\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*\)/g, (_, q, spec) => { dyn.push(rel(key, spec)); return `import(${q}${spec}${q})`; });
  code = code.replace(/\bimport\.meta\.url\b/g, '__url');
  code = code.replace(/\bimport\s*\(/g, '__imp(__url, ');
  const getters = exp.map(([name, expr]) => (expr === null ? name : `get ${name}() { return ${expr}; }`));
  const body = `__m[${JSON.stringify(key)}] = async (__url) => {\n${code}\n;return { ${getters.join(', ')} };\n};\n`;
  return { key, deps, dyn, body };
}

// ---------------------------------------------------------------- what the specs use

function walk(o, fn) {
  if (Array.isArray(o)) { for (const x of o) walk(x, fn); return; }
  if (!isObj(o)) return;
  fn(o);
  for (const v of Object.values(o)) walk(v, fn);
}

// Prose keys never read by the runtime (checked against runtime/*.js and the draw modules).
const PROSE = new Set(['about', 'says', 'meaning', 'does', 'why', 'when', 'voice', 'soundText', 'channels', 'intent', 'purpose', 'notFor', 'note', 'notes', 'lightOklch', 'darkOklch']);
function unprose(o, skipUnder = new Set(['args', 'aliasArgs', 'play', 'keys', 'values', 'slots', 'arrangements', 'zones'])) {
  if (Array.isArray(o)) return o.map((x) => unprose(x, skipUnder));
  if (!isObj(o)) return o;
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    if (PROSE.has(k) && (typeof v === 'string' || Array.isArray(v) && v.every((x) => typeof x === 'string'))) continue;
    if (k === 'text' && typeof v === 'string' && ('ms' in o || 'token' in o || 'value' in o)) continue; // "enter 340ms" style labels
    r[k] = skipUnder.has(k) ? v : unprose(v, skipUnder);
  }
  return r;
}

function trimCard(card, presetsUsed) {
  const c = {};
  for (const [k, v] of Object.entries(card)) {
    // tier stays: the runtime reads it (board.js fit and height caps, the figure element; layout.js). card.moves documents own-move args for check only
    if (['examples', 'aliases', 'notFor', 'purpose', 'serves', 'rules', 'status', 'about', 'moves'].includes(k)) continue;
    if (k === 'presets') {
      const keep = Object.fromEntries(Object.entries(v || {}).filter(([id]) => presetsUsed.has(id)));
      if (Object.keys(keep).length) c.presets = keep;
      continue;
    }
    if (k === 'variants') {
      c.variants = Object.fromEntries(Object.entries(v).map(([id, va]) => {
        const { purpose, aliases, about, ...keep } = va;
        return [id, keep];
      }));
      continue;
    }
    if (k === 'params' && isObj(v)) {
      c.params = Object.fromEntries(Object.entries(v).map(([id, d]) => {
        if (!isObj(d)) return [id, d];
        const { why, purpose, about, desc, description, note, ...keep } = d;
        return [id, keep];
      }));
      continue;
    }
    c[k] = v;
  }
  return c;
}

/** Normalise the input: one spec, a list, file paths; widget instances are expanded. */
function boardsOf(specs, root, kits = {}) {
  const list = Array.isArray(specs) ? specs : [specs];
  return list.map((s, i) => {
    let spec = typeof s === 'string' ? JSON.parse(fs.readFileSync(path.resolve(s), 'utf8')) : s;
    if (!isObj(spec)) throw new Error(`spec ${i}: not an object`);
    if (spec.widget) {
      const rel0 = `${home('widget', spec.widget)}/widget.json`;
      if (!exists(root, rel0)) throw new Error(`spec ${i}: widget "${spec.widget}" has no ${rel0}`);
      const w = readJSON(root, rel0);
      // a chapter kit widget's version is baked into the applet's record (a shipped applet never changes)
      if (isKit(spec.widget)) kits[bare(spec.widget)] = w.version;
      spec = expand(w, spec);
    }
    return spec;
  });
}

// ---------------------------------------------------------------- bundle

/**
 * bundle(specs, { out, minify = true, js, root }) ->
 *   { ok, out, js, bytes: { total, js, css, data, specs, components: { type: { js, card } }, modules }, kept, ... }
 * out: write the page there (an .html path). js: also write the core as an ES module (a .js path),
 * or true for out with .js. Without out, the page is returned as `html`.
 */
// audit(board) -> { version, failures: [{ rule, detail }], warnings, pending }: the drawn checks' in-page measures
// (check/measure.js) on a mounted board at rest, in the shape a packaging gate reads. What needs a screenshot
// (check:contrast-graphic) or a run of the whole spec (the ladder, reduced motion, hit-reachable) is listed as pending.
const AUDIT_EXPORT = `export const audit = async (board) => {
  const { measure } = await __ccr.req('check/measure.js');
  const t = board.base.tokens || {};
  const decorative = ((t.lines || {}).decorative || []).map((k) => ((t.neutrals || {})[board.theme] || {})[k]).filter(Boolean);
  const r = measure(board, { hitPx: board.hitPx(), decorative });
  const row = (f) => ({ rule: String(f.check || '').replace(/^check:/, ''), detail: (f.path ? f.path + ': ' : '') + f.message });
  return {
    version: 'ccr ' + Canvas.version,
    failures: r.findings.filter((f) => f.severity === 'error').map(row),
    warnings: r.findings.filter((f) => f.severity !== 'error').map(row),
    pending: ['contrast of graphics against their ground (check:contrast-graphic: ccr check render)', 'the whole ladder and reduced motion (ccr check render)'],
  };
};\n`;

export async function bundle(specs, { out, minify = true, js, audit = false, root = REPO } = {}) {
  // old "layout" boards are written out in the new form (frame, flow, slots), so the applet ships no presets
  const layoutJson = exists(root, 'base/layout.json') ? readJSON(root, 'base/layout.json') : null;
  const kitsUsed = {};
  const boards = boardsOf(specs, root, kitsUsed).map((b) => fromLayout(b, layoutJson));
  if (!boards.length) return { ok: false, error: 'no specs given' };
  const oldForm = boards.find((b) => b.layout !== undefined);
  if (oldForm) return { ok: false, error: `layout "${oldForm.layout}" is not defined` };
  const specText = JSON.stringify(boards);

  // --- component types (text always: the board renders its text slots with it)
  const types = new Set(['text']);
  const presetsUsed = new Map();
  // a Practice board with a learner step adds its Check button (button preset check)
  for (const b of boards) if (b.profile === 'practice' && (b.steps || []).some((st) => st.by === 'learner')) {
    types.add('button'); presetsUsed.set('button', new Set([...(presetsUsed.get('button') || []), 'check']));
  }
  for (const b of boards) for (const c of b.components || []) {
    const t = bare(c.type);
    types.add(t);
    if (c.preset) { if (!presetsUsed.has(t)) presetsUsed.set(t, new Set()); presetsUsed.get(t).add(bare(c.preset)); }
  }
  const missing = [...types].filter((t) => !exists(root, `${home('component', t)}/draw.js`) || !exists(root, `${home('component', t)}/card.json`));
  if (missing.length) return { ok: false, error: `no component folder for: ${missing.join(', ')}` };

  // --- base
  const base = Object.fromEntries(BASE_FILES.map((f) => [f, exists(root, `base/${f}.json`) ? readJSON(root, `base/${f}.json`) : undefined]));

  // --- moves the specs play (resolved through names and aliases)
  const movesJson = base.moves || { moves: [] };
  const alias = {};
  for (const m of movesJson.moves || []) {
    const id = bare(m.id);
    for (const a of [m.id, id, String(m.name || '').toLowerCase(), ...(m.aliases || []), ...(m.aliases || []).map(bare)]) alias[a] ??= id;
  }
  const specMoves = new Set();
  const unknownMoves = new Set();
  // a component's own moves (its variant's "moves" in the card) are played by its draw module, not moves.js
  const ownMoves = (b, o) => {
    const ref = typeof o.target === 'string' ? o.target : o.target && o.target.id;
    const c = (b.components || []).find((x) => x.id === ref);
    if (!c) return [];
    const card = readJSON(root, `${home('component', c.type)}/card.json`);
    const vs = card.variants || {};
    const v = vs[c.variant ? bare(c.variant).replace(`${card.type}.`, '') : Object.keys(vs)[0]] || {};
    return (v.moves || []).map(bare);
  };
  for (const b of boards) walk([b], (o) => {
    if (typeof o.move !== 'string') return;
    if (ownMoves(b, o).includes(bare(o.move))) return;
    const id = alias[o.move] || alias[bare(o.move)];
    if (id) specMoves.add(id); else unknownMoves.add(o.move);
  });
  // a waiting reminder points with the system's hand (verbs.remind)
  if (boards.some((b) => (b.steps || []).some((st) => st && st.wait))) specMoves.add(alias.point);

  // --- the module graph
  const coreSrc = fs.readFileSync(path.join(root, 'runtime/moves.js'), 'utf8');
  const coreMoves = new Set([...coreSrc.matchAll(/^M(?:\.([\w$]+)|\[['"]([\w-]+)['"]\])\s*=/gm)].map((m) => m[1] || m[2]));
  const withMore = new Set([...coreSrc.matchAll(/^M\.([\w$]+)\s*=\s*\{[^\n]*\n\s*more:/gm)].map((m) => m[1]));
  // moves the runtime and the kept components play themselves ({ move: 'frame' } in verbs.js), not only the specs' moves
  const played = new Set();
  for (const f of [...fs.readdirSync(path.join(root, 'runtime')).map((x) => `runtime/${x}`), ...[...types].map((t) => `${home('component', t)}/draw.js`)]) {
    if (!f.endsWith('.js') || !exists(root, f)) continue;
    for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/\bmove:\s*['"]([\w-]+)['"]/g)) played.add(m[1]);
  }
  const needMore = [...specMoves, ...played].some((id) => !coreMoves.has(id) || withMore.has(id));
  const mods = new Map();
  const order = [];
  const visit = (key, stack = []) => {
    if (stack.includes(key)) throw new Error(`import cycle: ${[...stack, key].join(' -> ')}`);
    if (mods.has(key)) return;
    if (!exists(root, key)) throw new Error(`${stack[stack.length - 1] || 'entry'} imports ${key}, which is not there`);
    const raw = fs.readFileSync(path.join(root, key), 'utf8');
    const m = rewrite(key, strip(raw, minify));
    m.raw = raw.length;
    mods.set(key, m);
    for (const d of m.deps) visit(d, [...stack, key]);
    for (const d of m.dyn) if ((d !== 'runtime/moves-more.js' || needMore) && !BUILD_ONLY.has(d)) visit(d, [...stack, key]);
    order.push(key);
  };
  visit('runtime/index.js');
  for (const t of types) visit(`${home('component', t)}/draw.js`);
  // --audit: the drawn checks' in-page measures ship with the module, as audit(board) (a host's packaging gate)
  if (audit) visit('check/measure.js');
  const code = order.map((k) => mods.get(k).body).join('');

  // --- trim the base
  const tokens = unprose(base.tokens || {});
  const allHues = Object.keys(tokens.hues || {});
  const kept = { hues: new Set(['violet']), frames: new Set(), moves: new Set(specMoves), sounds: new Set() };
  // moves the move code itself reads (J.by.enter, spec('bounce', ...))
  for (const m of code.matchAll(/J\.by\.([\w$]+)|J\.by\[['"]([\w-]+)['"]\]|\bspec\(\s*['"]([\w-]+)['"]|\bmove:\s*['"]([\w-]+)['"]/g)) kept.moves.add(m[1] || m[2] || m[3] || m[4]);
  const moves = unprose({ ...movesJson, moves: (movesJson.moves || []).filter((m) => kept.moves.has(bare(m.id))) });
  delete moves.rules;
  for (const m of moves.moves) { delete m.rules; delete m.endState; } // the author's side of a move: nothing on the page reads it
  // layout: the grammar's numbers the solver reads (frames, flows, kinds and presets stay behind: the specs are new form)
  const { frames: _fr, flows: _fl, zones: _zo, kinds: _ki, words: _wo, context: _co, heights: _he, presets: _pr, ...layout } = unprose(base.layout || {});
  for (const b of boards) kept.frames.add(`${b.frame || 'stack'}/${b.flow || 'one'}`);
  // hues: each component's hue (its own, its role's, or its info's), plus hue words the kept code and data name
  const roles = tokens.roles || {};
  for (const b of boards) {
    for (const c of b.components || []) {
      if (c.hue) { const r = roles[bare(c.hue)]; kept.hues.add(bare(r ? r.hue : c.hue)); continue; }
      const m = /^([vec]|header|footer|relation)/.exec(c.slot || '');
      const info = c.role || ((layout.slots || {})[m ? m[1] : ''] || 'explanation');
      const h = (tokens.infoHues || {})[info];
      if (h) kept.hues.add(h);
    }
  }
  const states = unprose(base.states || {});
  // the matrix cut to the looks a kept module or a spec names (quoted), plus each kind's default look
  const named = (l) => ['plain', 'part', 'option'].includes(l) || new RegExp(`['"\`]${l}['"\`]`).test(code + specText);
  if (isObj(states.matrix)) states.matrix = Object.fromEntries(Object.entries(states.matrix).map(([k, looks]) => [k, Object.fromEntries(Object.entries(looks).filter(([l]) => named(l)))]));
  const type = unprose(base.type || {});
  delete type.rank; delete type.marks?.about; // the rank table is for checks, not the page
  const bands = unprose(base.bands || {});
  const { hues: _h, hueOrder: _o, roles: _r, infoHues: _i, families: _f, ...tokRest } = tokens;
  // moves.paint is left out: style.js defines each paint's --ccr-* var from the paint's own values when no hue does.
  const scan = [specText, code, JSON.stringify([states, type, tokRest])].join('\n');
  for (const h of allHues) {
    const re = new RegExp(`--ccr-${h}-|['"\`]${h}['"\`]|\\b${h}\\.[a-z]`);
    if (re.test(scan)) kept.hues.add(h);
  }
  const tokensOut = { ...tokens, hues: Object.fromEntries(Object.entries(tokens.hues || {}).filter(([h]) => kept.hues.has(h))) };
  delete tokensOut.platform; // the product's palette, for reference: nothing on the page reads it
  if (Array.isArray(tokens.hueOrder)) tokensOut.hueOrder = tokens.hueOrder.filter((h) => kept.hues.has(h));
  if (isObj(tokens.families)) tokensOut.families = Object.fromEntries(Object.entries(tokens.families).map(([k, v]) => [k, Array.isArray(v) ? v.filter((h) => kept.hues.has(h)) : v]));
  // sounds: the verdict pair, and every sound the specs, the kept moves and the kept code name
  const soundsJson = base.sounds || { sounds: [] };
  const salias = {};
  for (const s of soundsJson.sounds || []) {
    for (const a of [s.id, bare(s.id), ...(s.aliases || []).map((x) => (typeof x === 'string' ? x : x.id))]) salias[a] ??= s.id;
  }
  for (const [name, x] of Object.entries(soundsJson.nearest || {})) salias[name] ??= x.to;
  const askSound = (n) => { const id = salias[n] || salias[bare(n)]; if (id) kept.sounds.add(id); };
  ['right', 'wrong'].forEach(askSound);
  const sscan = [specText, code, JSON.stringify(moves)].join('\n');
  for (const m of sscan.matchAll(/sound:[\w-]+/g)) askSound(m[0]);
  walk(boards, (o) => { if (typeof o.sound === 'string') askSound(o.sound); });
  for (const m of code.matchAll(/\b(?:sound|snd|play)\(\s*(?:r\s*,\s*)?['"]([\w:-]+)['"]/g)) askSound(m[1]);
  const sounds = unprose({
    ...soundsJson,
    sounds: (soundsJson.sounds || []).filter((s) => kept.sounds.has(s.id)),
    nearest: Object.fromEntries(Object.entries(soundsJson.nearest || {}).filter(([, x]) => kept.sounds.has(x.to))),
  });
  delete sounds.rules;

  // --- the files the runtime fetches
  const files = {};
  // verbs: the answer table the judge reads (runtime/resolve.js answerEntry), only the verbs the specs ask
  const asked = new Set();
  walk(boards, (o) => { if (o && o.expect && typeof o.expect.verb === 'string') asked.add(bare(o.expect.verb)); });
  const slim = (e) => Object.fromEntries(['answer', 'bare'].filter((k) => e[k] !== undefined).map((k) => [k, e[k]]));
  const verbs = base.verbs ? { verbs: Object.fromEntries(Object.entries(base.verbs.verbs || {}).filter(([k]) => asked.has(k))
    .map(([k, e]) => [k, { ...slim(e), ...(e.by ? { by: Object.fromEntries(Object.entries(e.by).map(([t, o]) => [t, slim(o)])) } : {}) }])) } : undefined;
  // icons (base/icons.json): every applet keeps the set, paths only (the stylesheet draws badges and keys from it)
  const ic = base.icons || {};
  const icons = { grid: ic.grid, stroke: ic.stroke, icons: Object.fromEntries(Object.entries(ic.icons || {}).map(([k, v]) => [k, { d: v.d }])) };
  const baseOut = { tokens: tokensOut, type, bands, states, layout, moves, sounds, verbs, icons, hints: specMoves.has(alias.point) ? base.hints : undefined }; // the hand's gestures, only when something points
  for (const f of BASE_FILES) if (base[f] !== undefined && baseOut[f] !== undefined) files[`base/${f}.json`] = baseOut[f];
  const cardBytes = {};
  for (const t of types) {
    const card = trimCard(readJSON(root, `${home('component', t)}/card.json`), presetsUsed.get(t) || new Set());
    files[`${home('component', t)}/card.json`] = card;
    cardBytes[t] = JSON.stringify(card).length;
  }
  if (mods.has('packs/materials/index.js') && exists(root, 'packs/materials/hues.json')) files['packs/materials/hues.json'] = unprose(readJSON(root, 'packs/materials/hues.json'));
  const profiles = {};
  for (const b of boards) {
    for (let p = b.profile || 'learn'; p && exists(root, `profiles/${bare(p)}.json`) && !profiles[bare(p)];) {
      profiles[bare(p)] = unprose(readJSON(root, `profiles/${bare(p)}.json`));
      p = profiles[bare(p)].extends; // practice ships with learn under it
    }
  }
  for (const [p, j] of Object.entries(profiles)) files[`profiles/${p}.json`] = j;

  // --- assemble
  const safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const dataJs = `const __files = ${safe(JSON.stringify(files))};\n`;
  const specsJs = `const __specs = ${safe(JSON.stringify(boards))};\n`;
  const shell = [
    `const __V = ${JSON.stringify(VROOT)};`,
    'const fetch = (u, o) => {',
    '  const s = String(u && u.href ? u.href : u);',
    '  if (!s.startsWith(__V)) return globalThis.fetch(u, o);',
    '  const k = s.slice(__V.length), hit = Object.prototype.hasOwnProperty.call(__files, k);',
    '  return Promise.resolve({ ok: hit, status: hit ? 200 : 404, url: s, json: async () => { if (!hit) throw new Error(`not bundled: ${k}`); return __files[k]; } });',
    '};',
    'const __m = {}, __c = {};',
    'const __req = (k) => (__c[k] ||= __m[k] ? __m[k](__V + k) : Promise.reject(new Error(`not bundled: ${k}`)));',
    'const __imp = (b, s) => {',
    '  s = String(s);',
    '  if (s.startsWith("node:")) return Promise.reject(new Error(`${s} is not in a browser`));',
    '  const u = new URL(s, b).href;',
    '  return u.startsWith(__V) ? __req(u.slice(__V.length)) : import(s);',
    '};',
  ].join('\n') + '\n';
  const coreBody = `${dataJs}${specsJs}${shell}${safe(code)}return { specs: __specs, files: __files, canvas: () => __req("runtime/index.js"), req: __req };\n`;
  const core = `const __ccr = await (async () => {\n${coreBody}})();\n`;
  const template = fs.readFileSync(path.join(REPO, 'bundle/applet-template.html'), 'utf8');
  const title = boards.map((b) => b.key).filter(Boolean).join(', ') || 'ccr applet';
  // the font (T1): inlined once in the page, so it never comes from the network; counted apart from the code budget
  const fontFile = type.font && path.join(root, 'base', type.font.file);
  const fontCss = fontFile && fs.existsSync(fontFile) ? fontFace(base, `data:font/woff2;base64,${fs.readFileSync(fontFile).toString('base64')}`) : '';
  const fontTag = fontCss ? `<style data-ccr-font>${fontCss}</style>` : '';
  // what this applet baked in: the ccr version and each chapter kit widget's version (read back to rebuild it)
  const stamp = JSON.stringify({ ccr: (exists(root, 'package.json') ? readJSON(root, 'package.json').version : null), kits: kitsUsed }).replace(/[<&'"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const html = template.replace('__CCR_TITLE__', () => title.replace(/[<&]/g, '')).replace('__CCR_FONT__', () => fontTag).replace('__CCR_CORE__', () => core)
    .replace('</head>', () => `<meta name="ccr-build" content="${stamp}">\n</head>`);
  const moduleJs = `${core}export const specs = __ccr.specs;\nexport const Canvas = await __ccr.canvas();\nexport const mount = (host, spec = 0, opts) => Canvas.mount(host, typeof spec === 'number' ? specs[spec] : spec, opts);\nexport default Canvas;\n` + (audit ? AUDIT_EXPORT : '');

  // --- bytes
  const enc = (s) => Buffer.byteLength(s, 'utf8');
  const pageCss = (/<style>([\s\S]*?)<\/style>/.exec(template) || [, ''])[1];
  const components = {};
  for (const t of types) {
    const m = mods.get(`${home('component', t)}/draw.js`);
    components[t] = { js: enc(m.body), card: cardBytes[t] };
  }
  const modules = Object.fromEntries(order.map((k) => [k, { js: enc(mods.get(k).body), source: mods.get(k).raw }]));
  const bytes = {
    total: enc(html),
    font: enc(fontTag),
    code: enc(html) - enc(fontTag),
    js: enc((/<script type="module">([\s\S]*)<\/script>/.exec(html) || [, ''])[1]) - enc(dataJs) - enc(specsJs),
    css: enc(pageCss),
    data: enc(dataJs),
    specs: enc(specsJs),
    base: Object.fromEntries(BASE_FILES.filter((f) => files[`base/${f}.json`]).map((f) => [f, JSON.stringify(files[`base/${f}.json`]).length])),
    components,
    modules,
  };

  const result = {
    ok: true,
    boards: boards.map((b) => b.key),
    bytes,
    kept: {
      types: [...types], modules: order, hues: [...kept.hues], layouts: [...kept.frames],
      moves: (moves.moves || []).map((m) => bare(m.id)), sounds: [...kept.sounds].map(bare), profiles: Object.keys(profiles),
      movesMore: needMore,
      kits: kitsUsed,
    },
    notes: [
      'css: the page shell only; the board stylesheet is built at run time from base data (runtime/style.js), and each draw module carries its own css string (counted in js).',
      ...(unknownMoves.size ? [`unknown moves (not in base/moves.json nor the target's own moves): ${[...unknownMoves].join(', ')}`] : []),
    ],
  };
  if (out) {
    const file = path.resolve(out);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    result.out = file;
    if (js) {
      const jsFile = typeof js === 'string' ? path.resolve(js) : file.replace(/\.html?$/i, '') + '.js';
      fs.writeFileSync(jsFile, moduleJs);
      result.js = jsFile;
      result.bytes.module = enc(moduleJs);
    }
  } else {
    result.html = html;
    if (js) result.module = moduleJs;
  }
  return result;
}

export default bundle;

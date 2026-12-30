// The one stylesheet, built from base/*.json (architecture §4, §5).
// buildCss(base) -> string. ensureStyle(base) injects it once per document.
// addComponentCss(type, css) injects a draw module's own css once.
//
// Names:
//   --ccr-*   every base value (light on .ccr-board/.ccr-page, dark under [data-theme=dark])
//   --h-*     the hue locals of the nearest [data-hue] (violet by default)
//   --p-*     the paint locals of one part, set from the state matrix:
//             fill, text, border, border-w, dash, edge, edge-draw (drawn), edge-h (room kept), width, weight
// Components read --p-* and --h-*; they never pick a colour themselves.

const kebab = (s) => String(s).replace(/_.*$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const px = (n) => (typeof n === 'number' ? `${n}px` : n);

// Hue stops -> the short local names under --h-*.
export const HUE_STOPS = {
  tint1: 'tint1', fill: 'fill', fill2: 'fill2', base: 'base', edge: 'edge', text: 'text',
  groupFill: 'group', cardFill: 'card', cardEdge: 'card-edge', secondaryButtonEdge: 'sec-edge',
  optionSelectedFace: 'sel-face', baseHover: 'hover', basePressed: 'pressed', huedPart: 'part',
};

/** A colour word from states.json -> a CSS value. */
export function colourVar(word, theme) {
  if (word && typeof word === 'object') return colourVar(word[theme] || word.light, theme);
  if (word == null || word === 'none') return 'transparent';
  if (word === 'inherit') return 'inherit';
  if (HUE_STOPS[word]) return `var(--h-${HUE_STOPS[word]})`;
  return `var(--ccr-${String(word).split('.').map(kebab).join('-')})`;
}

function themeVars(base, theme) {
  const t = base.tokens || {};
  const v = {};
  for (const [k, hex] of Object.entries((t.neutrals || {})[theme] || {})) v[`--ccr-${kebab(k)}`] = hex;
  for (const [hue, lad] of Object.entries(t.hues || {})) {
    for (const [stop, hex] of Object.entries(lad[theme] || {})) v[`--ccr-${hue}-${kebab(stop)}`] = hex;
  }
  for (const k of ['correct', 'wrong']) {
    for (const [stop, hex] of Object.entries(((t.verdict || {})[k] || {})[theme] || {})) v[`--ccr-${k}-${kebab(stop)}`] = hex;
  }
  if (t.select) v['--ccr-select'] = t.select[theme];
  const att = t.attention || {};
  if (att.ring) v['--ccr-ring'] = v['--ccr-attention-ring'] = att.ring[theme];
  if (att.highlight) {
    v['--ccr-highlight'] = v['--ccr-highlight-tint'] = att.highlight[theme].tint;
    v['--ccr-highlight-ink'] = att.highlight[theme].ink;
  }
  for (const [k, hex] of Object.entries((t.fact || {})[theme] || {})) v[`--ccr-fact-${kebab(k)}`] = hex;
  for (const [k, val] of Object.entries((t.shadows || {})[theme] || {})) v[`--ccr-shadow-${kebab(k)}`] = val;
  const paints = (base.moves || {}).paint || {}; // colours the motion layer reads, when tokens do not already name them
  for (const p of Object.values(paints)) if (p && p.css && p[theme] && !(p.css in v)) v[p.css] = p[theme];
  return v;
}

function sharedVars(base) {
  const t = base.tokens || {};
  const ty = base.type || {};
  const v = {};
  const put = (prefix, obj) => { for (const [k, val] of Object.entries(obj || {})) if (typeof val !== 'object') v[`--ccr-${prefix}-${kebab(k)}`] = px(val); };
  put('radius', t.radii);
  put('stroke', t.strokes);
  put('edge', t.edges);
  put('space', t.spacing);
  put('size', t.sizes);
  for (const [k, val] of Object.entries(t.dash || {})) v[`--ccr-dash-${kebab(k)}`] = val;
  for (const [k, [y, x]] of Object.entries(t.pads || {})) { v[`--ccr-pad-${kebab(k)}-y`] = px(y); v[`--ccr-pad-${kebab(k)}-x`] = px(x); }
  for (const [k, val] of Object.entries(t.opacity || {})) if (typeof val === 'number') v[`--ccr-opacity-${kebab(k)}`] = val;
  // icons (base/icons.json): one stroke, one thickness, as CSS masks drawn in currentColor
  const ic = base.icons || {};
  for (const [k, val] of Object.entries(ic.icons || {})) {
    const g = ic.grid || 20, svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${g} ${g}'><path d='${val.d}' fill='none' stroke='black' stroke-width='${ic.stroke || 2.6}' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
    v[`--ccr-icon-${kebab(k)}`] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }
  const m = t.motion || {};
  for (const [k, val] of Object.entries(m.durations || {})) v[`--ccr-dur-${kebab(k)}`] = `${val}ms`;
  for (const [k, val] of Object.entries(m.easings || {})) v[`--ccr-ease-${kebab(k)}`] = val;
  const att = t.attention && t.attention.ring;
  if (att) { v['--ccr-ring-w'] = px(att.width); v['--ccr-ring-gap'] = px(att.gap); v['--ccr-ring-out'] = px(att.outer); }
  const fam = ty.families || {};
  if (fam.text) v['--ccr-font'] = fam.text;
  if (fam.variable) v['--ccr-font-variable'] = fam.variable;
  const role = (prefix, r) => {
    v[`--ccr-type-${prefix}`] = px(r.size);
    v[`--ccr-weight-${prefix}`] = r.weight;
    v[`--ccr-line-${prefix}`] = r.line;
    if (r.track) v[`--ccr-track-${prefix}`] = r.track === '0' ? '0em' : r.track;
    if (r.ink) v[`--ccr-ink-${prefix}`] = `var(--ccr-${kebab(r.ink)})`;
  };
  // one ladder (T2): components, older role names and marks point at a ladder role (a name, or { of, ...overrides })
  const L = ty.ladder || {};
  const of = (r) => (typeof r === 'string' ? L[r] : r && r.of ? { ...L[r.of], ...r } : r);
  for (const [k, r] of Object.entries(L)) role(k, r);
  for (const [k, r] of Object.entries(ty.aliases || {})) if (of(r)) role(kebab(k), of(r));
  for (const [k, r] of Object.entries(ty.components || {})) if (of(r)) role(`c-${kebab(k)}`, of(r));
  for (const [k, r] of Object.entries(ty.marks || {})) if (r && r.size) role(`c-${kebab(k)}`, r);
  for (const [k, w] of Object.entries(ty.weights || {})) v[`--ccr-w-${kebab(k)}`] = w; // content, option, control, destination
  const near = ty.near || {};
  if (near.words) { v['--ccr-weight-near'] = near.words; v['--ccr-weight-near-num'] = near.numerals || near.words; }
  if (ty.microFloor) v['--ccr-type-floor'] = px(ty.microFloor);
  if (ty.supScale) v['--ccr-sup-scale'] = ty.supScale;
  v['--ccr-hit'] = '52px'; // replaced per board on mount and resize
  return v;
}

const decl = (vars) => Object.entries(vars).map(([k, val]) => `${k}:${val};`).join('');

function hueRules(base) {
  const hues = Object.keys((base.tokens || {}).hues || {});
  const locals = (hue) => Object.values(HUE_STOPS).map((s) => `--h-${s}:var(--ccr-${hue}-${kebab(Object.keys(HUE_STOPS).find((k) => HUE_STOPS[k] === s))});`).join('') + `--h-tint:var(--ccr-${hue}-fill);`;
  let css = `.ccr-board{${locals('violet')}}\n`;
  for (const hue of hues) css += `.ccr-board [data-hue="${hue}"],.ccr-board[data-hue="${hue}"]{${locals(hue)}}\n`;
  return css;
}

// One look's state entry -> --p-* declarations.
// An edge height is an edge token's name (base/tokens.json edges) or a number of px.
const edgeH = (h) => (typeof h === 'string' ? `var(--ccr-edge-${kebab(h)})` : px(h));

// isDefault: the look's rest state. Its edge is also the room the control keeps below it (--p-edge-h), so a
// state that draws less edge (flat when disabled, selected or judged) never moves the layout.
function paint(look, theme, kind, isDefault = false) {
  const d = {};
  if ('fill' in look) d['--p-fill'] = colourVar(look.fill, theme);
  if ('text' in look) d['--p-text'] = colourVar(look.text, theme);
  if (kind === 'figure') {
    if ('outline' in look) d['--p-edge'] = colourVar(look.outline, theme);
    if ('width' in look) d['--p-width'] = look.width;
    d['--p-dasharray'] = look.dash ? 'var(--ccr-dash-revealed-thing)' : 'none';
  } else {
    const [bw, bc] = look.border || [0, 'none'];
    d['--p-border-w'] = px(bw);
    d['--p-border'] = colourVar(bc, theme);
    d['--p-dash'] = look.dash ? 'dashed' : 'solid';
    if (look.edge) {
      d['--p-edge-draw'] = edgeH(look.edge[0]);
      if (look.edge[1] !== undefined) d['--p-edge'] = colourVar(look.edge[1], theme);
      if (isDefault) d['--p-edge-h'] = edgeH(look.edge[0]);
    }
  }
  if ('weight' in look) d['--p-weight'] = look.weight;
  if (look.outline && kind === 'text') d.outline = `${px(look.outline[0])} solid ${colourVar(look.outline[1], theme)}`;
  return d;
}

// Merge a state onto the default: fill, text, edge, outline and width carry over; border, dash and badge do not.
function merged(def, st) {
  const keep = {};
  for (const k of ['fill', 'text', 'edge', 'outline', 'width']) if (k in def) keep[k] = def[k];
  return { ...keep, ...st };
}

function matrixRules(base) {
  const states = base.states || {};
  const m = states.matrix || {};
  let light = '', dark = '';
  const themed = (sel, kind, look, isDefault = false) => {
    const l = paint(look, 'light', kind, isDefault), dk = paint(look, 'dark', kind, isDefault);
    light += `${sel}{${decl(l)}}\n`;
    const diff = Object.fromEntries(Object.entries(dk).filter(([k, val]) => l[k] !== val));
    if (Object.keys(diff).length) dark += `.ccr-board[data-theme="dark"] ${sel}{${decl(diff)}}\n`;
  };
  for (const [kind, looks] of Object.entries(m)) {
    for (const [lookId, table] of Object.entries(looks)) {
      const at = `[data-cc-kind="${kind}"][data-look="${lookId}"]`;
      const def = table.default || {};
      const full = kind === 'figure' || kind === 'text' ? def : { fill: 'none', text: 'inherit', edge: [0, 'none'], ...def };
      if (kind !== 'text' || Object.keys(def).length) themed(at, kind, full, true);
      for (const [st, look] of Object.entries(table)) {
        if (['default', 'hover', 'pressed', 'emphasis', 'revealed', 'complete'].includes(st)) continue;
        themed(`${at}[data-state="${st}"]`, kind, merged(full, look));
      }
      if (table.emphasis) themed(`${at}[data-state="default"][data-overlay~="emphasis"]`, kind, merged(full, table.emphasis));
      const rev = table.revealed || (table.correct && { ...table.correct, dash: true });
      if (rev) themed(`${at}[data-state][data-flag~="revealed"]`, kind, merged(full, rev));
      if (table.complete) themed(`${at}[data-state][data-flag~="complete"]`, kind, merged(full, table.complete));
      // hover and press only while a learner step asks for this component (its root carries data-ccr-armed)
      if (table.hover) light += `@media (hover:hover){[data-ccr-armed] ${at}[data-state="default"]:not([data-flag]):hover{${decl(paint(table.hover, 'light', kind))}}}\n`;
      if (table.hover) dark += `@media (hover:hover){.ccr-board[data-theme="dark"] [data-ccr-armed] ${at}[data-state="default"]:not([data-flag]):hover{${decl(paint(table.hover, 'dark', kind))}}}\n`;
      if (table.pressed) light += `[data-ccr-armed] ${at}[data-state="default"]:active{${decl(paint(table.pressed, 'light', kind))}}\n`;
    }
  }
  // Badge sizes per look.
  for (const size of Object.values(states.badgeSize || {})) {
    const sel = (size.looks || []).map((l) => {
      const [k, lk] = l.split('.');
      return lk === '*' ? `[data-cc-kind="${k}"]` : `[data-cc-kind="${k}"][data-look="${lk}"]`;
    }).join(',');
    if (sel) light += `:is(${sel}){--ccr-mark-size:${size.size}px;--ccr-mark-at:${size.at}px;--ccr-mark-glyph:${size.glyph}px}\n`;
  }
  for (const [k, b] of Object.entries(states.badges || {})) {
    light += `.ccr-mark[data-mark="${k}"]{background:${colourVar(b.fill, 'light')}}\n`;
  }
  return light + dark;
}

const FIXED = `
.ccr-board{position:absolute;left:0;top:0;transform-origin:0 0;font-family:var(--ccr-font);color:var(--ccr-ink);
  -webkit-font-smoothing:antialiased;font-synthesis:none;background:none;overflow:visible;contain:layout style}
.ccr-board *,.ccr-board *::before,.ccr-board *::after{box-sizing:border-box}
.ccr-page{background:var(--ccr-page);color:var(--ccr-ink);font-family:var(--ccr-font)}
/* host chrome, never on the board (rule 30): the board panel the frame draws, the tutor line, the player bar */
.ccr-panel{position:relative;background-color:var(--ccr-room);border-radius:var(--ccr-radius-panel);box-shadow:0 0 0 1px var(--ccr-line)}
.ccr-line{min-height:1.4em;max-width:760px;margin:0;text-align:center;font:500 18px/1.4 var(--ccr-font);color:var(--ccr-ink)}
.ccr-line[data-kind="right"]{color:var(--ccr-correct-ink)}
.ccr-bar{--bar-hit:44px;display:flex;flex-wrap:wrap;align-items:center;gap:var(--ccr-space-tight);box-sizing:border-box;
  font-family:var(--ccr-font);color:var(--ccr-muted)}
.ccr-bar .ccr-bar-gap{flex:1 1 var(--ccr-space-region)}
.ccr-bar button{min-height:var(--bar-hit);min-width:var(--bar-hit);margin:0 0 var(--ccr-edge-small-control);padding:0 18px;border:0;
  border-radius:var(--ccr-radius-row);font:var(--ccr-weight-c-button) 15px/1.2 var(--ccr-font);cursor:pointer;
  background:var(--ccr-surface);color:var(--ccr-ink);
  box-shadow:inset 0 0 0 1px var(--ccr-line2),0 var(--ccr-edge-small-control) 0 0 var(--ccr-line2);-webkit-tap-highlight-color:transparent}
.ccr-bar button[data-primary]{background:var(--ccr-violet-base);color:var(--ccr-on-base);box-shadow:0 var(--ccr-edge-small-control) 0 0 var(--ccr-violet-edge)}
.ccr-bar button:not(:disabled):active{transform:translateY(var(--ccr-edge-small-control));box-shadow:inset 0 0 0 1px var(--ccr-line2)}
.ccr-bar button[data-primary]:not(:disabled):active{box-shadow:none}
.ccr-bar button:disabled{background:var(--ccr-surface2);color:var(--ccr-faint);box-shadow:inset 0 0 0 1px var(--ccr-line);cursor:default}
.ccr-bar button:focus-visible{outline:var(--ccr-ring-w) solid var(--ccr-ring);outline-offset:var(--ccr-ring-gap)}
.ccr-bar [hidden]{display:none}
.ccr-dots{display:flex;align-items:center;gap:6px;margin:0 4px}
.ccr-dots i{width:8px;height:8px;border-radius:50%;background:var(--ccr-line2)}
.ccr-dots i[data-done]{background:var(--ccr-violet-base)}
.ccr-dots i[data-now]{background:var(--ccr-violet-base);box-shadow:0 0 0 3px var(--ccr-violet-fill)}
.ccr-where{font:500 14px/1.3 var(--ccr-font);color:var(--ccr-muted);white-space:nowrap}
.ccr-slot{position:absolute;display:flex;align-items:center;justify-content:center;overflow:visible}
.ccr-zone{position:absolute;display:flex;align-items:center;justify-content:center;overflow:visible}
/* slot boxes and component hosts let taps through to what is drawn (packed slots may overlap an empty one) */
.ccr-slot,.ccr-zone,.ccr-c{pointer-events:none}
.ccr-c>*{pointer-events:auto}
/* in a drawing only a learner target takes the pointer: a side, label or picture over a target never swallows its tap (check:hit-reachable) */
.ccr-c svg :not([data-ccr-hit]):not([data-ccr-hit] *):not([data-ccr-grab]):not([data-ccr-grab] *){pointer-events:none}
.ccr-c svg [data-ccr-hit]{pointer-events:all}
.ccr-overlay{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:20}
[data-ccr-out]{visibility:hidden}
[data-ccr-dropped]{display:none}
/* paint: blocks. The border is an inset outline; when there is one it also bleeds 1px outward over the edge, so border and
   edge overlap instead of meeting on one anti-aliased line (a pale seam at the corners, worst on a scaled board). */
.ccr-board :is([data-cc-kind="surface"],[data-cc-kind="control"]):not(svg *){
  --p-edge-show:var(--p-edge-draw, var(--p-edge-h));
  background-color:var(--p-fill);color:var(--p-text);
  outline:calc(var(--p-border-w) + min(var(--p-border-w), 1px)) var(--p-dash) var(--p-border);outline-offset:calc(var(--p-border-w) * -1);
  box-shadow:0 var(--p-edge-show) 0 0 var(--p-edge)}
.ccr-board [data-ccr-armed] [data-cc-kind="control"]:not(svg *){cursor:pointer}
.ccr-board [data-cc-kind="control"]:not(svg *){-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.ccr-board [data-ccr-armed] :is([data-cc-kind="control"],[data-look="card"],[data-look="tappable"]):not(svg *):not([data-state="disabled"]):active{
  --p-edge-show:0px;transform:translateY(var(--p-edge-draw, var(--p-edge-h)))}
.ccr-board :is([data-state="disabled"],[data-flag~="complete"],[data-flag~="revealed"],[data-ccr-judged]){pointer-events:none}
.ccr-board [data-state="disabled"]{cursor:not-allowed}
.ccr-board [data-cc-kind="surface"][data-state="disabled"] :is(img,svg){filter:grayscale(1);opacity:var(--ccr-opacity-rest)}
/* paint: text */
.ccr-board [data-cc-kind="text"][data-state]:not([data-state="default"]),.ccr-board [data-cc-kind="text"][data-overlay~="emphasis"]{color:var(--p-text)}
.ccr-board [data-cc-kind="text"][data-overlay~="emphasis"]{font-weight:var(--p-weight)}
.ccr-board [data-cc-kind="text"][data-state="selected"]{outline-offset:var(--ccr-space-tight);border-radius:var(--ccr-radius-shape)}
.ccr-board [data-cc-kind="text"][data-flag~="complete"]::before{content:"";display:inline-block;width:0.8em;height:0.8em;margin-right:0.3em;vertical-align:-0.05em;background:currentColor;-webkit-mask:var(--ccr-icon-tick) center/contain no-repeat;mask:var(--ccr-icon-tick) center/contain no-repeat}
/* paint: figures (SVG) */
.ccr-board [data-cc-kind="figure"]{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-dasharray:var(--p-dasharray)}
/* verdict badge */
.ccr-mark{position:absolute;top:var(--ccr-mark-at);right:var(--ccr-mark-at);width:var(--ccr-mark-size);height:var(--ccr-mark-size);
  border-radius:50%;color:var(--ccr-on-base);font:800 var(--ccr-mark-glyph)/1 var(--ccr-font);display:flex;align-items:center;justify-content:center;
  pointer-events:none;z-index:2}
.ccr-mark[data-mark="complete"]{background:var(--h-base)}
/* icons (base/icons.json): <span class="ccr-icon" data-icon="tick"> or a ::before naming --ccr-i */
.ccr-icon{display:inline-block;flex:none;width:1em;height:1em;background:currentColor;-webkit-mask:var(--ccr-i) center/contain no-repeat;mask:var(--ccr-i) center/contain no-repeat}
[data-icon="tick"]{--ccr-i:var(--ccr-icon-tick)}[data-icon="cross"]{--ccr-i:var(--ccr-icon-cross)}[data-icon="plus"]{--ccr-i:var(--ccr-icon-plus)}[data-icon="minus"]{--ccr-i:var(--ccr-icon-minus)}
.ccr-mark::before{content:"";width:62%;height:62%;background:currentColor;-webkit-mask:var(--ccr-i) center/contain no-repeat;mask:var(--ccr-i) center/contain no-repeat}
.ccr-mark[data-mark="correct"],.ccr-mark[data-mark="complete"]{--ccr-i:var(--ccr-icon-tick)}.ccr-mark[data-mark="wrong"]{--ccr-i:var(--ccr-icon-cross)}
/* attention ring: 3 wide at a 4 gap, round the face and its edge */
.ccr-ring{position:absolute;left:calc(var(--ccr-ring-gap) * -1);top:calc(var(--ccr-ring-gap) * -1);right:calc(var(--ccr-ring-gap) * -1);
  bottom:calc(var(--ccr-ring-gap) * -1 - var(--p-edge-h, 0px));border-radius:calc(var(--p-radius, 0px) + var(--ccr-ring-gap));
  outline:var(--ccr-ring-w) solid var(--ccr-ring);outline-offset:0;pointer-events:none;z-index:1}
:active>.ccr-ring{visibility:hidden}
.ccr-overlay .ccr-ring,.ccr-overlay .ccr-mark{position:absolute}
/* the outcome slot beside a control (chapter 06): the verdict, never on the control */
.ccr-overlay .ccr-outcome{width:var(--ccr-size-outcome);height:var(--ccr-size-outcome);font-size:var(--ccr-size-badge-glyph)}
/* a figure's badge may sit on its drawing: a surface halo keeps it apart */
.ccr-overlay .ccr-mark{box-shadow:0 0 0 3px var(--ccr-surface)}
/* keyboard focus: the same ring, held still */
.ccr-board [data-cc-kind]:not(svg *):focus{outline-color:var(--p-border)}
.ccr-board [data-cc-kind]:not(svg *):focus-visible::after{content:"";position:absolute;pointer-events:none;
  left:calc(var(--ccr-ring-gap) * -1);top:calc(var(--ccr-ring-gap) * -1);right:calc(var(--ccr-ring-gap) * -1);
  bottom:calc(var(--ccr-ring-gap) * -1 - var(--p-edge-h, 0px));border-radius:calc(var(--p-radius, 0px) + var(--ccr-ring-gap));
  outline:var(--ccr-ring-w) solid var(--ccr-ring)}
/* highlight run: gold tint, one at a time */
.ccr-hl{background:var(--ccr-highlight);color:var(--ccr-highlight-ink);font-weight:var(--ccr-w-destination);border-radius:var(--ccr-radius-highlight);
  padding:0 .32em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
@media (prefers-reduced-motion:reduce){.ccr-board *{scroll-behavior:auto}}
`;

/** buildCss(base) -> the whole stylesheet as a string. base = { tokens, type, states, ... } */
export function buildCss(base) {
  const shared = sharedVars(base);
  const light = themeVars(base, 'light');
  const dark = themeVars(base, 'dark');
  return `/* ccr base stylesheet (built, never committed) */\n` +
    `.ccr-board,.ccr-page{${decl(shared)}${decl(light)}}\n` +
    `.ccr-board[data-theme="dark"],.ccr-page[data-theme="dark"]{${decl(dark)}}\n` +
    hueRules(base) + matrixRules(base) + typeRules(base) + FIXED;
}

// The early band's sentences (type.early) and the numerals in a near answer set (type.near).
function typeRules(base) {
  const ty = base.type || {};
  const e = (ty.early || {}).sentence;
  let css = '';
  if (e) css += `.ccr-board[data-band="early"]{--ccr-type-body:${px(e.size)};--ccr-line-body:${e.line};--ccr-weight-body:${e.weight}}\n`;
  return css;
}

/** The font face (base/type.json font, ruling T1): from the system's own file, never a CDN. src: a URL or a data: URL. */
export function fontFace(base, src) {
  const f = (base.type || {}).font;
  if (!f || !src) return '';
  const w = f.weights || [100, 900];
  return `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${w[0]} ${w[1]};font-display:swap;` +
    `src:url('${src}') format('woff2');${f.unicodeRange ? `unicode-range:${f.unicodeRange};` : ''}}\n`;
}

const injected = new WeakMap();

/** ensureStyle(base, doc) injects the base stylesheet once per document. */
export function ensureStyle(base, doc = globalThis.document) {
  if (!doc) return null;
  let rec = injected.get(doc);
  if (rec) return rec.el;
  const el = doc.createElement('style');
  el.id = 'ccr-base';
  // the font: a bundle puts its own inlined face in the page (style[data-ccr-font]); otherwise the repo's file
  const f = (base.type || {}).font;
  const own = f && !doc.querySelector('style[data-ccr-font]') ? fontFace(base, new URL(`../base/${f.file}`, import.meta.url).href) : '';
  el.textContent = own + buildCss(base);
  doc.head.appendChild(el);
  injected.set(doc, { el, types: new Set() });
  return el;
}

/** addComponentCss(type, css, doc) injects one draw module's css once. */
export function addComponentCss(type, css, doc = globalThis.document) {
  if (!doc || !css) return;
  const rec = injected.get(doc);
  if (!rec || rec.types.has(type)) return;
  rec.types.add(type);
  const el = doc.createElement('style');
  el.dataset.ccrComponent = type;
  el.textContent = css;
  doc.head.appendChild(el);
}

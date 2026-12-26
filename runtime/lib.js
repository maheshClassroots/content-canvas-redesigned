// The library a validator, router and tools read: base data, cards, widgets, profiles.
// shapeLib(raw) is browser-safe. loadLib(root) reads files (Node only).
// Every part is optional: a missing base file leaves that collection undefined,
// and checks that need it are skipped.

const META = new Set(['about', 'version', '$schema', 'notes', 'note', 'source', 'sources', 'why']);
const BASE_FILES = ['tokens', 'type', 'bands', 'states', 'layout', 'moves', 'sounds', 'verbs', 'hints', 'icons'];
// Authoring guidance (ruling D1): read by the guide, the MCP server and the CLI; never by the runtime or a bundle.
const DESIGN_FILES = ['design', 'rules', 'patterns', 'use'];

import { bare } from './resolve.js';

export { bare };

/** Turn an array of records, or an object keyed by id, or { <kind>: ... }, into { id: record }. */
export function byId(x, kind) {
  if (x == null) return undefined;
  if (!Array.isArray(x) && typeof x === 'object' && kind && x[kind] != null) return byId(x[kind]);
  const out = {};
  if (Array.isArray(x)) {
    for (const r of x) {
      if (typeof r === 'string') out[bare(r)] = {};
      else if (r && (r.id || r.name)) out[bare(r.id || r.name)] = r;
    }
    return out;
  }
  if (typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) if (!META.has(k)) out[bare(k)] = v ?? {};
  }
  return out;
}

// States, overlays and flags, in whatever form states.json uses.
function shapeStates(raw) {
  if (raw == null) return undefined;
  const out = {};
  const add = (list, group) => {
    const m = byId(list);
    for (const k of Object.keys(m || {})) out[k] = { group, ...(typeof m[k] === 'object' ? m[k] : {}) };
  };
  if (Array.isArray(raw)) add(raw, 'state');
  else {
    if (raw.states) add(raw.states, 'state');
    if (raw.overlays) add(raw.overlays, 'overlay');
    if (raw.flags) add(raw.flags, 'flag');
    if (!raw.states && !raw.overlays && !raw.flags) add(raw, 'state');
  }
  return out;
}


// Hue names from tokens.json, wherever it keeps them.
function shapeHues(tokens) {
  if (!tokens) return undefined;
  const src = tokens.hues || tokens.hue || (tokens.colour && tokens.colour.hues) || (tokens.color && tokens.color.hues);
  const m = byId(src);
  return m ? Object.keys(m) : undefined;
}

/** shapeLib({ base: { file: json }, cards: [card], widgets: [widget], profiles: { id: json }, rules, version }) */
export function shapeLib(raw = {}) {
  const base = raw.base || {};
  const cards = {};
  for (const c of raw.cards || []) if (c && c.type) {
    // a card may give its variants' states once (card.states); a variant's own list wins
    if (Array.isArray(c.states)) for (const v of Object.values(c.variants || {})) if (v && !v.states) v.states = c.states;
    cards[bare(c.type)] = c;
  }
  const widgets = {};
  for (const w of raw.widgets || []) if (w && w.widget) widgets[bare(w.widget)] = w;
  return {
    version: raw.version || '0.0.0',
    base,
    cards,
    widgets,
    kits: raw.kits || {},
    profiles: raw.profiles,
    bands: byId(base.bands, 'bands'),
    layout: base.layout,
    presets: base.layout ? byId(base.layout.presets) : undefined,
    states: shapeStates(base.states),
    moves: byId(base.moves, 'moves'),
    sounds: byId(base.sounds, 'sounds'),
    verbs: byId(base.verbs, 'verbs'),
    hues: shapeHues(base.tokens),
    rules: raw.rules,
    design: raw.design || {},
  };
}

/** loadLib(root) -> lib. Reads base/*.json, components/*\/card.json, widgets/*\/widget.json, profiles/*.json, router/rules.json. */
export async function loadLib(root) {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (p) => {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) {
      if (e.code === 'ENOENT') return undefined;
      throw new Error(`${p}: ${e.message}`);
    }
  };
  const dirs = (d) => {
    try { return fs.readdirSync(path.join(root, d), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(); }
    catch { return []; }
  };
  const files = (d) => {
    try { return fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.json')).sort(); } catch { return []; }
  };
  const base = {};
  for (const f of BASE_FILES) {
    const j = read(path.join(root, 'base', f + '.json'));
    if (j !== undefined) base[f] = j;
  }
  const design = {};
  for (const f of DESIGN_FILES) {
    const j = read(path.join(root, 'base', f + '.json'));
    if (j !== undefined) design[f] = j;
  }
  const cards = dirs('components').map((d) => read(path.join(root, 'components', d, 'card.json'))).filter(Boolean);
  const widgets = dirs('widgets').map((d) => read(path.join(root, 'widgets', d, 'widget.json'))).filter(Boolean);
  // chapter kits: kits/<CHAPTER>/<name>/ holds widget.json, and card.json + draw.js when the kit draws its own picture
  const kits = {};
  for (const ch of dirs('kits')) {
    const kit = read(path.join(root, 'kits', ch, 'kit.json'));
    if (!kit) continue;
    kits[ch] = kit;
    for (const name of dirs(path.join('kits', ch))) {
      const w = read(path.join(root, 'kits', ch, name, 'widget.json'));
      if (w) widgets.push(w);
      const c = read(path.join(root, 'kits', ch, name, 'card.json'));
      if (c) cards.push(c);
    }
  }
  let profiles;
  for (const f of files('profiles')) (profiles ||= {})[f.replace(/\.json$/, '')] = read(path.join(root, 'profiles', f));
  const pkg = read(path.join(root, 'package.json'));
  const rules = read(path.join(root, 'router', 'rules.json'));
  return shapeLib({ base, cards, widgets, kits, profiles, rules, design, version: pkg && pkg.version });
}

// the first clause of a purpose (up to its first colon or full stop), cut on a word at n
const line = (s, n = 64) => {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  const stop = t.search(/[:.](\s|$)/);
  if (stop > 12) t = t.slice(0, stop);
  if (t.length <= n) return t;
  const cut = t.slice(0, n - 3);
  return cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : cut.length) + '...';
};

/** pointer(lib) -> the short list a seat reads first (budget under 10 KB). */
export function pointer(lib) {
  // grouped by tier; status only when it is not core (the pointer stays under 10 KB as the library grows)
  const components = {};
  for (const c of Object.values(lib.cards)) {
    if (c.kit) continue; // a kit's own picture is reached through its kit widget
    (components[c.tier] ||= []).push({
      id: bare(c.type), ...(c.status && c.status !== 'core' ? { status: c.status } : {}), line: line(c.purpose),
      variants: Object.keys(c.variants || {}),
    });
  }
  const widgets = Object.values(lib.widgets).filter((w) => w.tier !== 'kit').map((w) => ({
    id: bare(w.widget), tier: w.tier || 'widget', status: w.status, line: line(w.purpose),
  }));
  // chapter kits: used only when a person names one; the pointer lists their ids by chapter
  const kits = {};
  for (const w of Object.values(lib.widgets)) if (w.tier === 'kit') (kits[bare(w.widget).split('/')[0]] ||= []).push(bare(w.widget));
  return {
    version: lib.version,
    how: 'Plan first: canvas://design/plan. Widget first: route { widget, object }. Else route a need. Then schema, fill, check, check --render, and look at every picture.',
    grammar: 'tint = read-only; border + edge = tappable; solid face + deep edge = do this now; gold ring = look now (one); verdict border + badge = judged; grey = not available',
    design: 'canvas://design/{plan|teach|words|layout|elements|states|colour|tutor}: the why and when of each choice; canvas://rules/by-eye: what to check by looking',
    widgets, components,
    ...(Object.keys(kits).length ? { kits: { how: 'Chapter kits: name one (widget kit:<CHAPTER>/<name>) and it is the choice; route { ..., chapter } puts that chapter\'s serving kit first, and lists fitting kits from other chapters in kits; find { q } searches kits by idea. A classic kit says so (old look, larger applet). schema kit:<CHAPTER>/<name>; read kits/registry.json.', chapters: kits } } : {}),
    layout: lib.layout ? { frames: Object.keys(lib.layout.frames || {}), flows: Object.keys(lib.layout.flows || {}), slots: 'header, footer, v1-v4, e1-e4, c1-c4, relation', kinds: Object.keys(lib.layout.kinds || {}), presets: Object.keys(lib.presets || {}), read: 'canvas://base/layout' } : undefined,
  };
}

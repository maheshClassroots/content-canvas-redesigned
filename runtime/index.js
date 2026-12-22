// Content Canvas redesigned - the public API.
//   Canvas.mount(host, spec, opts) -> Promise<board>
//   Canvas.validate(spec, lib)     -> Promise<errors> (runtime/validate.js, loaded on first use)
//   Canvas.expand(widget, inst)    -> Promise<board spec> (runtime/expand.js, loaded on first use)
//   Canvas.version
//
// opts: { theme: 'light'|'dark', pacing: 1, reducedMotion: null|true|false, sounds: true|false|[names],
//         base: { tokens, type, bands, states, layout, moves, sounds, verbs, hints }   (fetched from base/ when absent)
//         root: URL of the repo root (default: next to runtime/), loader: async (type) -> { card, module } }
// Nothing here touches the DOM at import time, so Node can import it. The validator, expand and lib are
// imported on first use only, so a bundle of expanded specs ships none of them.

import { home } from './resolve.js';

export const version = '0.1.0';
const BASE_FILES = ['tokens', 'type', 'bands', 'states', 'layout', 'moves', 'sounds', 'verbs', 'hints', 'icons'];
const ROOT = new URL('../', import.meta.url);

const cache = { base: new Map(), comps: new Map() };

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

/** loadBase(root) -> { tokens, type, ... } fetched once per root. */
export function loadBase(root = ROOT) {
  const key = String(root);
  if (!cache.base.has(key)) {
    cache.base.set(key, Promise.all(BASE_FILES.map((f) => getJson(new URL(`base/${f}.json`, root)).catch(() => undefined)))
      .then((list) => Object.fromEntries(BASE_FILES.map((f, i) => [f, list[i]]))));
  }
  return cache.base.get(key);
}

/** loadComponent(type, root) -> { card, module }: card.json fetched, draw.js imported, once. */
export function loadComponent(type, root = ROOT) {
  const key = `${root}|${type}`;
  if (!cache.comps.has(key)) {
    cache.comps.set(key, Promise.all([
      getJson(new URL(`${home('component', type)}/card.json`, root)),
      import(new URL(`${home('component', type)}/draw.js`, root).href),
    ]).then(([card, module]) => ({ card, module })));
  }
  return cache.comps.get(key);
}

/** loadProfile(name, root) -> the profile file with what it extends under it (practice over learn); {} if missing. */
export async function loadProfile(name, root = ROOT) {
  const p = await getJson(new URL(`profiles/${String(name).replace(/^profile:/, '')}.json`, root)).catch(() => ({}));
  if (!p.extends) return p;
  const under = await loadProfile(p.extends, root);
  const out = { ...under };
  for (const [k, v] of Object.entries(p)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && under[k] && typeof under[k] === 'object' ? { ...under[k], ...v } : v;
  return out;
}

/** loadLib(root) -> a shaped lib for validate(), built from fetched files (browser). */
export async function loadLibBrowser(types, root = ROOT) {
  const [base, { shapeLib }] = await Promise.all([loadBase(root), import('./lib.js')]);
  const cards = await Promise.all(types.map((t) => loadComponent(t, root).then((c) => c.card).catch(() => null)));
  return shapeLib({ base, cards: cards.filter(Boolean), version });
}

/** validate(spec, lib) -> Promise<errors>; expand(widget, instance) -> Promise<board spec>. */
export const validate = async (spec, lib) => (await import('./validate.js')).validate(spec, lib);
export const expand = async (w, inst) => (await import('./expand.js')).expand(w, inst);

// The motion layer and the sound player, loaded once; they take their data from the board's base.
let motion;
function loadMotion() {
  motion ||= Promise.all([
    import('./moves.js').catch(() => ({})),
    import('./sound.js').catch(() => ({})),
  ]);
  return motion;
}

/** mount(host, spec, opts) -> the board (see runtime/board.js for its methods). */
export async function mount(host, spec, opts = {}) {
  const root = opts.root ? new URL(opts.root, globalThis.location?.href) : ROOT;
  if (spec && spec.widget) {
    const w = opts.widget || await getJson(new URL(`${home('widget', spec.widget)}/widget.json`, root));
    spec = await expand(w, spec);
  }
  const [base, [mo, so], { Board }, profile] = await Promise.all([opts.base || loadBase(root), loadMotion(), import('./board.js'),
    opts.profile || loadProfile(spec.profile || 'learn', root)]);
  if (base.moves && mo.useMoves) mo.useMoves(base.moves);
  if (base.sounds && so.useSounds) so.useSounds(base.sounds);
  const board = new Board(host, spec, {
    ...opts,
    base,
    profile,
    loader: opts.loader || ((type) => loadComponent(type, root)),
    run: opts.run || mo.run || null,
    soundPlay: opts.soundPlay || so.play || null,
  });
  await board.mount();
  return board;
}

export const Canvas = { mount, validate, expand, version, loadBase, loadComponent, loadProfile, loadLib: loadLibBrowser };
export default Canvas;

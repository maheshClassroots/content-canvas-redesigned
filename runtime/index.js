// Content Canvas redesigned - the public API.
//   Canvas.mount(host, spec, opts) -> Promise<board>
//   Canvas.validate(spec, lib)     -> errors (runtime/validate.js)
//   Canvas.expand(widget, inst)    -> board spec (runtime/expand.js)
//   Canvas.version
//
// opts: { theme: 'light'|'dark', pacing: 1, reducedMotion: null|true|false, sounds: true|false|[names],
//         base: { tokens, type, bands, states, layouts, moves, sounds }   (fetched from base/ when absent)
//         root: URL of the repo root (default: next to runtime/), lib: a shaped lib for widget specs }
// Nothing here touches the DOM at import time, so Node can import it.

import { validate } from './validate.js';
import { expand } from './expand.js';
import { shapeLib } from './lib.js';

export const version = '0.1.0';
const BASE_FILES = ['tokens', 'type', 'bands', 'states', 'layouts', 'moves', 'sounds'];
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
      getJson(new URL(`components/${type}/card.json`, root)),
      import(new URL(`components/${type}/draw.js`, root).href),
    ]).then(([card, module]) => ({ card, module })));
  }
  return cache.comps.get(key);
}

/** loadLib(root) -> a shaped lib for validate(), built from fetched files (browser). */
export async function loadLibBrowser(types, root = ROOT) {
  const base = await loadBase(root);
  const cards = await Promise.all(types.map((t) => loadComponent(t, root).then((c) => c.card).catch(() => null)));
  return shapeLib({ base, cards: cards.filter(Boolean), version });
}

// The motion layer and the sound player belong to their own builders; they are loaded here once.
let motion;
function loadMotion() {
  motion ||= Promise.all([
    import('./moves.js').catch(() => ({ run: null })),
    import('./sound.js').catch(() => ({ play: null })),
  ]).then(([m, s]) => ({ run: m.run || null, play: s.play || null }));
  return motion;
}

/** mount(host, spec, opts) -> the board (see runtime/board.js for its methods). */
export async function mount(host, spec, opts = {}) {
  const root = opts.root ? new URL(opts.root, globalThis.location?.href) : ROOT;
  if (spec && spec.widget) {
    const w = opts.widget || await getJson(new URL(`widgets/${spec.widget.replace(/^widget:/, '')}/widget.json`, root));
    spec = expand(w, spec);
  }
  const [base, mo, { Board }] = await Promise.all([opts.base || loadBase(root), loadMotion(), import('./board.js')]);
  const board = new Board(host, spec, {
    ...opts,
    base,
    loader: (type) => loadComponent(type, root),
    run: opts.run || mo.run,
    soundPlay: opts.soundPlay || mo.play,
  });
  await board.mount();
  return board;
}

export { validate, expand };
export const Canvas = { mount, validate, expand, version, loadBase, loadComponent, loadLib: loadLibBrowser };
export default Canvas;

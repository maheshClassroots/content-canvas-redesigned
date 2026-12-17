# bundle - one self-contained applet page for a set of specs

```
node bin/ccr.mjs bundle check/examples/ask-pick.json --out out/ask-pick.html [--js] [--no-minify]
```

`bundle(specs, { out, js, minify })` in `bundle.mjs` (also the MCP `bundle` tool). The specs are board specs or widget instances (expanded with `runtime/expand.js`). The page opens from `file://` and makes no request.

## What goes in

- **Code:** the module graph of `runtime/index.js` (static imports and literal `import('./x.js')`), the draw module of each used type (and what it imports, such as `maths-text` or the materials pack). `text` is always in: the board draws its text slots with it. `moves-more.js` is in only when a played move lives there (or is `move` with a `more` form).
- **Data:** `base/*.json` with prose keys removed (`about`, `says`, `meaning`, `does`, `why`, `intent` ...); hues cut to the used ones (each component's hue, role or info hue, violet, and hue words named in kept code, states or type); layouts cut to the used ones; moves cut to the played ones plus those the move code reads (`J.by.x`, `spec('x')`); sounds cut to right, wrong and those named by kept moves, code or specs; cards without examples, aliases, notFor, purpose, serves, rules, or presets no spec names; the used profiles; the specs.
- **Not trimmed yet:** `states.json` (the matrix, about 14 KB) and `validate.js` (about 26 KB minified). See below.

## How

Each module becomes an async factory in one registry. `import ... from` becomes an awaited registry read; exports become getters (live bindings); `import()` and `import.meta.url` resolve against a virtual root `https://ccr.invalid/`; a `fetch` scoped to the bundle serves the inlined JSON for that root and passes every other URL to the real fetch. So `runtime/index.js` runs unchanged. Top-level await (the materials pack) works because factories are async. The minifier strips comments and leading and repeated whitespace; it renames nothing.

`applet-template.html` is the page shell: one board at a time, `?theme=dark`, `?board=<n|key>`, `?play`, `?bare` (no bar). It posts every board event to a parent frame as `{ source: 'ccr', event, detail }` and exposes `window.ccr = { specs, show(i), board }`. With `--js` a module is written beside the page: `export { Canvas, specs, mount(host, i|spec, opts) }`.

## Suggested runtime changes (not made: runtime/ belongs to its builders)

1. **`mount()` should honour `opts.loader`.** `runtime/index.js` sets `loader: (type) => loadComponent(type, root)` after `...opts`, so a host cannot supply components. Change to `loader: opts.loader || ((type) => loadComponent(type, root))`. The bundle does not need it (it serves `fetch` and `import()` from its registry), but a host with its own component store would.
2. **Move `resolveComponent` and `paramDefs` out of `validate.js`** (into `lib.js` or a small `resolve.js`). `board.js` imports `validate.js` only for `resolveComponent`, which pulls in all of validation plus `expr.js`: about 30 KB of a 190 KB page.
3. **`moves.js` and `sound.js` should take their data from the board** (`ctx.moves` / `useSounds(base.sounds)` at mount) rather than fetching `../base/*.json` beside themselves. The bundle covers this with its scoped fetch.
4. **Profiles:** `profiles/*.json` are data now; the board still reads only `bands.profiles[profile].hit`. When it reads the profile file, the bundle already ships it.

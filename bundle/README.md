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

## Runtime changes the bundle relies on (made)

1. `mount()` honours `opts.loader` (a host can supply its own components).
2. `resolveComponent`, `paramDefs` and `bare` live in `runtime/resolve.js`; `validate`, `expand` and `lib` load lazily and the bundler leaves them out of the page.
3. `moves.js` and `sound.js` take their data from the board (`useMoves(base.moves)`, `useSounds(base.sounds)` at mount).
4. Profiles: `mount()` reads `profiles/<name>.json` along its `extends` chain and the board uses it (hit size, practice Check); the bundle ships the chain.

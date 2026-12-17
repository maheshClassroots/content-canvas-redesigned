# mcp - the Canvas tools for seats

`server.mjs` is a dependency-free MCP server over stdio (JSON-RPC 2.0, one JSON message per line, protocol `2025-06-18`). `tools.mjs` holds the five tools; `bin/ccr.mjs` uses the same functions.

```
node mcp/server.mjs            # or: node bin/ccr.mjs mcp
CCR_ROOT=check/fixtures/lib node mcp/server.mjs   # serve another library (tests use this)
```

| Tool | In | Out |
|---|---|---|
| `find` | facets: model, visual, idea, info, tier, status, kind, band, q | ranked results: id, kind, tier, status, line, uri |
| `route` | `{ need }` | `{ choice, why, skeleton, fill }` or `{ refused: { reason, ask } }` |
| `schema` | `{ id }`: `fraction`, `fraction.bar`, `widget:question-and-answer` or `board` | JSON Schema, draft 2020-12 |
| `check` | `{ spec, render }` | `{ ok, errors, warnings, board?, render? }` |
| `bundle` | `{ specs, out }` | from `bundle/bundle.mjs`, or `{ error }` until it exists |

Resources: `canvas://pointer`, `canvas://card/<type>`, `canvas://widget/<id>`, `canvas://base/<file>`, `canvas://check/<id>` (parsed from `spec/acceptance.md`). Prompts: `build-board`, `build-phase`. Every answer carries `version` from `package.json`.

## Decisions (where the architecture was silent)

**Server**
- The library is re-read on every call, so cards edited while a server runs are seen at once.
- A tool answer with `error` is returned with `isError: true`. An unknown resource is JSON-RPC error `-32002`.
- Router rules always come from this repo's `router/rules.json` when the library root has none.

**Library (`runtime/lib.js`)**
- Base files may be an array of records with `id`, an object keyed by id, or `{ <kind>: ... }`. Id prefixes (`move:`) are stripped. `states.json` may split `states`, `overlays` and `flags`. Hues are read from `tokens.json` `hues` (or `hue`, `colour.hues`).
- A missing base file leaves its collection undefined and the checks that need it are skipped. States fall back to the D4 list.

**Validation (`runtime/validate.js`)**
- Board fields: `ccr key band profile layout layoutSettings moment claim header footer components steps`, plus any text slot name of the layout. Component fields: `id slot type variant values preset role focus hue compare`. Step fields: `id by line do expect ladder right`. Anything else is `check:spec-shape`.
- A variant's `params` is a list of names, or an object of per-variant overrides (`{ "denominator": { "max": 12 } }`).
- A variant may give `counts: { part: "<expr>" }` so `index` can be range-checked statically; `where` is only checked for shape (matching is a render check).
- A string param with `"maths": true` (and every `maths-text` value) is checked as maths text; other text as prose.
- `check:ladder-ends`: a learner step needs `ladder.reply`; at most 2 hints; `show` defaults to `"auto"`, which needs `expect.answer`.
- `check:claim`: one sentence means no `.`, `!` or `?` followed by a space before the end.
- `check:focus-one`: a board with one component needs no `focus`; with more, exactly one.
- `check:gold-one`: counted per phase (`do`, `right.do`, `ladder.show`). Gold acts are `state: attention` and moves flagged `gold: true` (or `attention: true`) in `moves.json`; if none is flagged, `highlight`, `ring`, `flash` (D13). Gold on the step's judged component, or a component hue of `gold`, is an error.
- `check:density` (warn): band `density.words` / `density.items` if given, else Early 8/5, Middle 20/8, Upper 28/12, Senior 38/16; header and footer at most 12 words; table `rows` at most 5 (D15).
- `check:one-scale`: components with the same `compare` key that give `unit` must give the same `unit`.

**Notation (`runtime/text.js`)**
- A hyphen before a digit is a minus at the start, after a space, an operator or `(`. A hyphen inside a word is never touched.
- `7-3` (digits, no spaces) is a minus in maths text; in prose only when the text has `=`, since it may be a range (`pages 2-4`).
- `x`, `X` or `*` between numbers is times; any `*` in maths text is an error; `.5` needs a leading 0.

**Widgets (`runtime/expand.js`)**
- `$if: "!hole"` keeps an object only when the hole is not given; `{ "$index": true }` gives the entry's index inside `$each`.
- A hole is required unless `optional: true`. An `object` hole needs all its `keys` unless listed in `optional`, and refuses other keys.
- In `{ "$hole": "model", "slot": "model" }` the template's keys win over the seat's value, so a fixed slot cannot be moved.

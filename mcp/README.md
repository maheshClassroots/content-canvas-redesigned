# mcp - the Canvas tools for seats

`server.mjs` is a dependency-free MCP server over stdio (JSON-RPC 2.0, one JSON message per line, protocol `2025-06-18`). `tools.mjs` holds the tools, `author.mjs` the two plain-text reads; `bin/ccr.mjs` uses the same functions.

```
node mcp/server.mjs            # or: node bin/ccr.mjs mcp
CCR_ROOT=check/fixtures/lib node mcp/server.mjs   # serve another library (tests use this)
```

| Tool | In | Out |
|---|---|---|
| `start` | nothing | the author's guide as plain text: steps, rules, board shape, moves, the menu (under 26 KB; generated from `base/author.json` and the cards) |
| `open` | `{ ids: [..] }`: `fraction.bar`, `next-step` | plain text for each: purpose, values or holes, parts, verbs, an example that passes |
| `find` | facets: model, visual, idea, info, tier, status, kind, band, q | ranked results: id, kind, tier, status, line, uri |
| `route` | `{ need }` | `{ choice, why, skeleton, fill }` or `{ offer: { reason, ask, nearest: [{ id, purpose, useWhen, notFor, need }] } }` when nothing fits exactly, or `{ refused: { reason, ask } }` |
| `schema` | `{ id, variant? }`: `fraction`, `fraction.bar` (or `fraction` + `bar`), `widget:question-and-answer` or `board` | JSON Schema, draft 2020-12 |
| `check` | `{ spec, render }` | `{ ok, errors, warnings, board?, render? }`; with `render` the drawn checks run for real (every frame and theme, PNGs under `check/out/render/<key>-<hash>/`): a drawn error sets `ok: false`, and no Playwright is the error `check:render`, never a silent pass |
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
- `check:ladder-ends`: a learner step needs `ladder.reply`, unless every wrong option has its own entry in `replies`; at most 2 hints; `show` defaults to `"auto"`, which needs `expect.answer`.
- `check:claim`: one sentence means no `.`, `!` or `?` followed by a space before the end.
- `check:focus-one`: a board with one component needs no `focus`; with more, exactly one.
- `check:gold-one`: counted per phase (`do`, `right.do`, `ladder.show`). Gold acts are `state: attention` and moves flagged `gold: true` (or `attention: true`) in `moves.json`; if none is flagged, `highlight`, `ring`, `flash` (D13). Gold on the step's judged component, or a component hue of `gold`, is an error.
- `check:answer-shape`: `base/verbs.json` gives each verb (with overrides per `type` or `type.variant` under `by`) the keys its answer may use, each with a kind (`index:<part>`, `int`, `num`, `text`, `true`, `bool`, `indices:<part>`, `ints`, `one:a|b`), a `bare` key a bare answer stands for, and `reach` tests (expr over the values, `nparts.<part>` and `ans.<key>`). An answer key the verb never returns, a wrong kind, an index past the part count or a failed reach test is an error; the fix shows the exact shape. `runtime/resolve.js` `answerEntry` + `matchAnswer` judge with the same table at run time (num keys by value: "3/4" = "6/8" = 0.75), so what check passes the board judges right.
- `check:answer-hidden` (heuristic): for a verb marked `leak` (choose, key, fill, count), no text shown before or during the step may state the answer: header, footer, slot texts, other components' text values, and the lines, text acts and set values of the steps up to it. The ladder, `right` and the claim (the board's sentence of learning) are not read. Forms: `a/b` as "a/b", "a of b", "a out of b", "a over b" and in words ("two fifths", "a fifth"); a whole number on its own (not inside 12 or 2/5) and its word up to twenty; text as its words. For options it leaks only when no wrong option is named too.
- An empty hint is `check:ladder-ends`.
- `check:density` (warn): band `density.words` / `density.items` if given, else Early 8/5, Middle 20/8, Upper 28/12, Senior 38/16; header and footer at most 12 words; table `rows` at most 5 (D15).
- `check:one-scale`: components with the same `compare` key that give `unit` must give the same `unit`.

**Notation (`runtime/text.js`)**
- A hyphen before a digit is a minus at the start, after a space, an operator or `(`. A hyphen inside a word is never touched.
- `7-3` (digits, no spaces) is a minus in maths text; in prose only when the text has `=`, since it may be a range (`pages 2-4`).
- `x`, `X` or `*` between numbers is times; any `*` in maths text is an error; `.5` needs a leading 0.

**Moves with args (`check:move-args`)**
- A card lists its own moves once, `card.moves.<id>: { means, args: { name: { type, min, max, values, maxLength, maths, required, means } }, reach: [ { test, says, needs, without, warn } ] }`; a variant lists the ones it takes (`moves: ["hop"]`). Arg type `num` is a number or `"a/b"`. A move act's args are checked against it: an unknown arg, a missing required one, a type or bound, notation for maths strings, and reach tests (`runtime/expr.js` over the values, `variant` and `args.<k>`; a test runs only when its `needs` are given and its `without` are not). `schema <type>.<variant>` lists them as `x-moves`.
- A base move's `args.form` must be one of its forms; the words a base move shows (`value` as maths, `text`, `label`) pass the notation check.
- A card may give its variants' `states` once at card level (`card.states`); a variant's own list wins.

**Answer hidden, acts**
- Besides texts, `check:answer-hidden` reads the acts of the steps before the ask (`do`, and earlier `right.do`): a move whose `args.to` or `args.value` is the answer (a hop parked on it), a state (selected, correct, emphasis, attention, revealed, complete) or a gold move on the answer's own part, and a set that puts the answer on as a point. Predict first, then show: the move goes in `right.do` (question-and-answer: the `then` hole).

**Widgets (`runtime/expand.js`)**
- `$if: "!hole"` keeps an object only when the hole is not given; `{ "$index": true }` gives the entry's index inside `$each`; `{ "$if": "h", "$value": a, "$else": b }` is a scalar (sequence-strip: `moment` is `try` when `asks` is given, else `model`).
- Notation is checked on the expanded board (component values and the strings of `set` acts, e.g. a `worked` line), and the error is reported at the hole (`$.holes.worked[1]`).
- A hole is required unless `optional: true`. An `object` hole needs all its `keys` unless listed in `optional`, and refuses other keys.
- In `{ "$hole": "model", "slot": "model" }` the template's keys win over the seat's value, so a fixed slot cannot be moved.
- `expand` records where each part of the board came from; errors found on the expanded board are reported at the seat's hole (`$.holes.working[0]`) with the board path in `board`, and a too-long text names its length and the limit.
- `atLeastOne: [{ holes: [a, b] }]` on a widget: one of these holes must be given and not empty (claim-and-judge: `evidence` may be `[]` to judge first and show why in `later`).

**Schema answers**
- `schema <widget>` gives the holes only; a component hole lists its `fits` and refers to `schema <type>.<variant>` for the values (under 6 KB). `schema <type>` lists the shared params once (`$defs.params`); `schema <type>.<variant>` (or `variant`) gives one variant (under 4 KB).
- `find q`: every word (hyphen and space the same, small words skipped) must be in the id, line, aliases or variant names.

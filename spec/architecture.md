# Architecture - the contract every part of the build follows

Content Canvas redesigned (ccr). Spec v0 decisions D1-D22 are accepted as recommended (SPEC.md §9). This file is binding for every builder. Where it is silent, choose the simplest thing and write it down in that folder's README.

## 0. Principles

1. **Data first.** A component is a card (JSON, the single authored home) plus a draw module. A widget is a JSON file. The base is JSON. Docs, the pointer list and the catalogue are produced on demand from these, never committed.
2. **Seats write specs only** (D1). There is no style or motion surface for a seat: no CSS, no colours, no sizes, no durations. The only freedom is the open slot (`open` tier), and it is still checked.
3. **Components never paint their own states.** A component marks each drawn part with its element kind. The runtime paints states from the base state matrix.
4. **One way to do each thing:** one board spec format, one check runner, one error shape, one router.
5. **No dependencies at runtime.** No framework. ES modules, SVG and HTML. Node 18+ for the tools. Playwright is used only by the drawn checks, found through `NODE_PATH`, never installed into this repo.
6. **Hyphens only** in all copy. Real minus (U+2212) and times (U+00D7) in maths text.

## 1. Repo layout

```
base/                tokens.json, type.json, bands.json, states.json, layout.json, moves.json, sounds.json
runtime/             index.js (the public API), board.js, style.js, parts.js, moves.js, verbs.js, ladder.js,
                     validate.js, expand.js, expr.js (the tiny rule language), text.js (notation)
components/<type>/   card.json, draw.js, README.md (optional), test.json (examples that must validate and draw)
widgets/<id>/        widget.json, boards/*.json (reference holes)
profiles/            learn.json, practice.json
packs/materials/     material drawings (food, paper) as pattern modules
kits/<CHAPTER>/         a chapter kit: kit.json, one folder per kit widget (widget.json, optional card.json + draw.js, presets/), presets/ for the chapter's boards on shared widgets; kits/registry.json (generated)
router/              rules.json, route.js
check/               static.js (wraps runtime/validate), render.mjs (Playwright), harness.html, checks.json
mcp/                 server.mjs (stdio MCP, no dependencies), tools.mjs (shared by the server and the CLI)
bin/ccr.mjs          the CLI: pointer, find, route, schema, check, bundle, serve
bundle/bundle.mjs    the minimal build for a set of specs
tools/serve.mjs      the dev server (static files + /api/components listing)
player.html          plays one spec: ?spec=<path>&frame=988|776&theme=light|dark&play
catalogue.html       draws every component's examples, live from the cards
bench/               targets.json, status-quo/, rebuild/, results/, tools/
spec/                architecture.md (this), acceptance.md, visual-reference.*, component-reference.md, motion-reference.*
taxonomy/            status-quo-ids.json (reference), map.json (old kinds -> new), ids.md (produced on demand)
```

There is no shared list of components. The dev server, the bundler and the tools discover components by listing `components/`. The browser loads `components/<type>/card.json` and `draw.js` on demand. Adding a component means adding a folder.

## 2. Ids (taxonomy held close)

- Kinds kept from the status quo keep their prefixes: `type:`, `variant:`, `param:`, `part:`, `interaction:`, `move:`, `layout:`, `slot:`, `state:`, `role:`, `info:`, `moment:`, `band:`, `by:`, `widget:`, `check:` and the rest. See `taxonomy/map.json`.
- New kinds: `tier:`, `status:`, `hole:`, `event:`, `preset:`, `sequence:`, `ladder:`, `facet:`, `profile:`, `pack:`, `rule:`.
- In specs, short forms are used where the kind is obvious: `"type": "fraction"`, `"variant": "bar"`, `"preset": "stage"`.
- An old id that maps to a new one is listed in the card's `aliases`, for example `"aliases": ["variant:fraction.strip-stack"]`.

## 3. Board space, frames, bands

- **The board is 924 x 520 board units.** One board unit is one CSS px inside the unscaled board element. The runtime scales the whole board with a CSS transform to fit its host: `scale = min(hostW / 924, hostH / 520)`.
- **Player frames are 988 x 555 and 776 x 437** (D16).
- **Bands** (`base/bands.json`) are early, middle, upper and senior. Each band carries:
  - its hit target in **screen px**: 56, 56, 44, 44 (D12);
  - its type step;
  - its density ceilings.
- **Hit targets.** The runtime sets `--ccr-hit` to `hitPx / scale` (in board units) on every mount and resize. Every learner target's hit area is at least `var(--ccr-hit)` in both dimensions; the hit area may extend beyond the drawn part.

## 4. Style

- **`runtime/style.js` builds one stylesheet from `base/*.json`** and the `css` strings exported by the draw modules in use, and injects it once per document. The stylesheet is never committed.
- **Every value is a custom property named `--ccr-*`**, for example `--ccr-ink`, `--ccr-violet-base`, `--ccr-type-body`, `--ccr-dur-move`. Light values sit on `.ccr-board`; dark values on `.ccr-board[data-theme=dark]`.
- **Hue.** An element with `data-hue="<hue>"` gets the local variables `--h-base`, `--h-fill`, `--h-tint`, `--h-edge` and `--h-text` from that hue's ladder. With no `data-hue`, the info role's hue applies: explanation is violet.
- **Component CSS** (`export const css` in `draw.js`) may use only `var(--ccr-*)` and `var(--h-*)` values, plus `0`, `100%`, `auto`, `none`, `inherit`, `currentColor`, unitless numbers and `em`. `check:css-tokens-only` enforces this.

## 5. Parts and states

- **Registering parts.** A draw module registers every element a step may address:
  `ctx.part(node, { name, index, kind, data })`
  - `name` is a `part:` name from the card's `parts` list for that variant;
  - `index` counts from 0 within that name, in drawing order;
  - `kind` is one of `text | surface | figure | control`;
  - `data` holds the part's own fields, for example `{ value: 3 }`.

  The runtime writes `data-part`, `data-index` and `data-cc-kind` onto the node.
- **States** (`base/states.json`, D4):
  - `default | selected | correct | wrong | muted | disabled`, plus the overlays `emphasis` and `attention`;
  - flags: `revealed` (correct, drawn with a dashed edge) and `complete` (checked and inert).
- **Painting states.** The runtime sets `data-state` (and `data-flag`). The stylesheet paints the look from the matrix element kind x state. For SVG figure parts it sets the local variables `--p-fill`, `--p-edge`, `--p-text` and `--p-width`. Figure parts must draw with `fill: var(--p-fill)` and `stroke: var(--p-edge)`, and so on.
- **Verdict marks** (tick and cross) are drawn by the runtime as a badge at the part's top-right corner. Components never draw them.
- **Each variant lists its allowed states** in its card. Setting any other state is refused with `check:state-not-allowed`.

## 6. The component module

```js
// components/<type>/draw.js
export const css = `...`;                 // optional, tokens only
export function draw(ctx) {               // ctx: see below
  // build DOM or SVG into ctx.el using ctx.values (already defaulted and validated)
  // register parts with ctx.part(...)
  return {
    update(values) {},                    // redraw in place for new values (optional; default: full redraw)
    verbs: { shade(act) {}, ... },        // learner verbs this variant accepts; each returns { value } for judging
    moves: { split(args) {}, ... }        // component-specific moves, only where a base move cannot express it
  };
}
```

**`ctx` gives:**

| Field | What it is |
|---|---|
| `el` | the host element (an HTML div sized to the slot box, in board units) |
| `box` | the slot box `{ w, h }` |
| `variant`, `values` | the variant and its values |
| `band`, `theme`, `profile` | the board's settings |
| `part(...)` | registers a part (§5) |
| `svg(w, h)` | makes a scaled SVG that fills the box |
| `h(tag, attrs, ...kids)` and `s(tag, attrs, ...kids)` | DOM and SVG element helpers |
| `text(str)` | notation-safe text: U+2212 minus, U+00D7 times |
| `tokens` | read-only token values for geometry maths only, never for paint |
| `emit(event, detail)` | sends an event to the board |

**The card** (`components/<type>/card.json`):

```json
{
  "type": "fraction", "tier": "domain", "status": "core",
  "purpose": "one line", "notFor": ["... (use x)"],
  "info": ["explanation"],
  "aliases": ["type:..."],
  "params": { "numerator": { "type": "integer", "min": 0, "max": 24, "default": 3, "means": "..." } },
  "variants": {
    "bar": {
      "purpose": "one line", "params": ["numerator", "denominator"],
      "parts": ["whole", "piece", "label"],
      "verbs": ["shade"],
      "states": ["default", "selected", "correct", "wrong", "muted", "disabled", "emphasis", "attention"],
      "aliases": ["variant:fraction.bar"]
    }
  },
  "rules": [ { "id": "rule:fraction.part-of-whole", "test": "numerator <= denominator * wholes",
               "message": "...", "fix": "..." } ],
  "serves": { "maths-model": ["part-whole"], "visual-model": [], "idea": [] },
  "presets": { "three-quarters": { "variant": "bar", "values": { "numerator": 3, "denominator": 4 } } },
  "examples": [ { "title": "...", "variant": "bar", "values": {} } ]
}
```

- **Budget:** a card under 5 KB.
- **Own moves** a variant lists (`"moves": ["hop"]`) are described once in `card.moves.<id>`: `{ means, args: { <name>: { type, min, max, values, maxLength, maths, required, means } }, reach: [ { test, says, needs, without, warn } ] }` (arg type `num`: a number or `"a/b"`). `check:move-args` checks a move act against it.
- **States** may be given once at card level (`card.states`) for every variant that lists none.
- **Fit:** a domain component draws any in-bounds values inside its box; the runtime scales a domain drawing that still runs past its box (`check/fit-test.mjs`).
- **Param types:** `integer`, `number`, `string`, `boolean`, `enum` (with `values`), `list` (with `of` and `maxItems`), `fraction` (`"3/4"`) and `hue` (one of the base hues).
- **Cross rules** use `runtime/expr.js`. Its grammar:
  - numbers, strings and param names;
  - `+ - * / %`, comparisons, `&& || !`, parentheses;
  - `len(x)`, `sum(x)`, `min(a, b)`, `max(a, b)`, `int(x)`.

  Nothing else. It is safe to evaluate.

## 7. The board spec (seats write this, or widget holes)

```json
{
  "ccr": 1, "key": "roti-in-quarters", "band": "middle", "profile": "learn",
  "kind": "content", "frame": "stack", "flow": "one",
  "moment": "try", "claim": "Four equal parts of one roti are quarters.",
  "header": { "title": "...", "eyebrow": "..." },
  "footer": { "cue": "..." },
  "components": [
    { "id": "roti", "slot": "v1", "type": "fraction", "variant": "circle",
      "values": { "denominator": 4, "material": "roti" }, "role": "explanation", "focus": true }
  ],
  "steps": [
    { "id": "look", "by": "app", "line": "Here is one roti.",
      "do": [ { "move": "enter", "target": { "id": "roti" } } ] },
    { "id": "shade", "by": "learner", "line": "Shade three quarters.",
      "expect": { "verb": "shade", "on": "roti", "answer": { "count": 3 } },
      "ladder": { "reply": "Count the parts you shaded.", "hints": ["..."], "show": "auto" },
      "right": { "line": "Yes, three of four equal parts.", "do": [] } }
  ]
}
```

**Acts** (inside `do`):

| Act | Form |
|---|---|
| move | `{ "move": "<move id>", "target": <ref>, "args": {} }` |
| state | `{ "state": "<state>", "target": <ref> }` |
| set values | `{ "set": { "id": "...", "values": {} } }` |
| text | `{ "text": { "slot": "footer", "cue": "..." } }` |
| sound | `{ "sound": "<id>" }` |
| relayout | `{ "relayout": { "id": "...", "to": "<slot>" } }` or `{ "relayout": { "frame": "...", "flow": "...", "frameSettings": {}, "flowSettings": {} } }` |
| play together | `{ "together": [ acts ] }` |

- **A target ref** is `{ "id": "<component id>", "part": "<part>", "index": n | [n] | { "where": { "field": value } } }`.
- **Learner steps.** A learner step has `expect: { verb, on, answer }`.
- **The ladder** (D6) is fixed:
  - right: the right line plus `right.do`;
  - not yet, try 1: `reply`;
  - then up to two `hints` in the order given;
  - then `show`: the demonstration. `"auto"` derives it from `expect`.
  - A kept wrong attempt stays marked until solved.
  - Each entry is judged once.
- **Text shorthands** `header: { title, statement, eyebrow }` and `footer: { cue }` render with the text component before any component in that zone; text acts name `header`, `footer` or an `eK`. Frame, flow, zones and slots: `spec/layout.md`.
- **A widget instance** is `{ "ccr": 1, "widget": "question-and-answer", "band": "middle", "holes": { ... } }`. `runtime/expand.js` turns it into a board spec using `widgets/<id>/widget.json`.

### 7.1 Widget files

`widgets/<id>/widget.json`:

```json
{
  "widget": "question-and-answer", "tier": "widget", "status": "core",
  "purpose": "one line", "notFor": ["..."], "aliases": ["widget:question-and-answer"],
  "holes": {
    "model":   { "means": "the model the question is about", "kind": "component",
                 "fits": ["fraction.bar", "number-line.point"] },
    "options": { "means": "2 to 4 answer options", "kind": "list", "of": "string", "min": 2, "max": 4 },
    "right":   { "means": "index of the right option", "kind": "integer", "min": 0, "max": 3 },
    "lines":   { "means": "what the tutor says at each step", "kind": "object", "keys": ["look", "ask", "right", "reply"] }
  },
  "template": { "ccr": 1, "frame": "stack", "flow": "one", "components": [ { "$hole": "model", "slot": "v1" } ], "steps": [ ] },
  "events": ["event:act", "event:judged", "event:rung"],
  "rules": ["check:gold-one", "..."]
}
```

- **Placeholders.** In `template`, `{ "$hole": "a.b" }` is replaced by that hole's value. `"$if": "hole"` on an object or step keeps it only when the hole is given. `"$each": "hole"` repeats an item per list entry, with `{ "$item": "field" }` inside.
- **`expand.js`** is a pure function `(widget, instance) -> board spec`. It checks the holes against `holes` first and errors with `check:hole`.
- **Fixed parts.** The widget's step spine, layout and fixed behaviour live in the template; a seat cannot change them.

## 8. Layout

The contract is `spec/layout.md` (rulings L1-L10 in `spec/rulings.md`). In short:

- A board is a **frame** (`stack`, `beside`), the **zones** in view (`header`, `vis`, `footer`) and the **flow** of the
  visualisation (`one`, `across`, `down`). Components name slots: `header`, `footer`, `v1`-`v4`, `e1`-`e4`, `c1`-`c4`, `relation`.
- `runtime/layout.js` is the pure solver: `plan(cur, members, inView)` then `solve(L, G, measure, hug)` gives every box in
  board units. Measurements are injected (the DOM in the runtime, estimates in `validate.js`, fixed numbers in tests).
- `base/layout.json` holds the grammar (board, padding, sides, gaps, header cap, vis floor), the board kinds and their fill,
  and 12 presets (old layout ids) with old-to-new slot maps. Old `"layout"` boards load through `runtime/resolve.js`
  (`fromLayout`) with a `check:alias` warn.
- **Over time.** Zone presence is per step. Before a step's acts, the board glides (Web Animations, `ease-move`) into
  the boxes of what is about to be in view; a `relayout` act moves one component or re-frames; reduced motion lands at once.

## 9. Moves

- `base/moves.json` holds the 22 moves, each with:
  - its meaning and the channels it changes;
  - duration and easing tokens;
  - an optional stressed form (D14);
  - its sound;
  - its end state, and its reduced-motion end state.
- `runtime/moves.js` implements them with the Web Animations API on parts.
- Host settings: `pacing` (a rate), `reducedMotion` (true, false or null to follow the device) and `sounds` (allowed names).
- A move returns a promise that resolves when the move rests.

## 10. Errors and checks

- **One error shape everywhere:** `{ check: "check:<id>", path: "$.steps[2].expect", message: "...", fix: "..." }`.
- **`runtime/validate.js` (no DOM)** checks:
  - schema and known ids;
  - params within bounds, and cross rules;
  - slots exist in the layout;
  - each step's parts are in the variant's parts list;
  - allowed states;
  - notation in every text;
  - one claim; one focus; moment vs who acts;
  - gold or attention at most once per step;
  - each learner step has `expect` and the ladder can end.
- **`check/render.mjs` (Playwright)** mounts the spec at both frames and both themes, plays to each step's rest, and measures:
  - text size floor;
  - hit targets;
  - contrast;
  - inside slot, and no overlap;
  - painted text within 2 px of its box;
  - one gold.

  It writes a PNG per frame, theme and step, and a JSON report.
- Every check id is listed with its rule and test in `spec/acceptance.md`.

## 11. MCP and CLI

`mcp/tools.mjs` exports five functions, used by the MCP server and by `bin/ccr.mjs`:

| Function | Returns |
|---|---|
| `find(facets)` | ranked cards: id, one line, tier, status |
| `route(need)` | a widget + its holes schema, or a component skeleton, or a refusal with the reason and the ask |
| `schema(id)` | a JSON schema with enums and bounds, for a component, a widget or a board |
| `check(spec, { render })` | errors, plus the render report when Playwright is present |
| `bundle(specs, { out })` | the minimal runtime + data for those specs, with byte counts |

- **`mcp/server.mjs`** is a dependency-free MCP server over stdio (JSON-RPC 2.0). It handles `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list`, `resources/read`, `prompts/list` and `prompts/get`.
- **Resources:** `canvas://pointer`, `canvas://card/<type>`, `canvas://widget/<id>`, `canvas://base/<file>`, `canvas://check/<id>`.
- **Every answer carries `version`.**

## 12. Testing

- **`node bin/ccr.mjs test` runs:**
  - static validation of every card's examples, every widget reference board and every bench target spec;
  - the expression and router tests;
  - `check:css-tokens-only` over the draw modules.
- **`node bin/ccr.mjs check --render <spec>`** runs the drawn checks. It is used by builders on what they build.
- **Definition of done for a component:**
  - the card is valid and under 5 KB;
  - every example validates and draws at both frames and both themes with zero drawn-check errors;
  - the states draw from the matrix;
  - its verbs emit acts that judge.

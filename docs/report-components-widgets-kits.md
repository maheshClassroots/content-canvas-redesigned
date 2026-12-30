# Report: components, widgets and chapter kits in ccr

How the three kinds of piece in Content Canvas redesigned (ccr) connect, where each one lives, and the
ways to build one. State as of 23 Dec 2026 (main at `c371632`). Field-by-field definitions are in
[definitions.md](definitions.md); the step-by-step build guide is in
[handoff-kits-and-components.md](handoff-kits-and-components.md).

## 1. The short answer

- A **component** is one thing drawn on a board: a number line, a fraction bar, a button. It is
  code plus data.
- A **widget** is a ready-made board: components, words and steps already put together and tested,
  with **holes** for the numbers and words. It is data only, with no drawing code.
- A **chapter kit** is a set of widgets made for one chapter of the book. When no shared component
  can draw what the chapter needs, a kit widget may bring its own picture.

All three rest on the **primitives** in `base/` (colours, type, states, moves, verbs, layout). They
all end up as a **board spec**, which the bundler bakes into one offline applet page.

## 2. How they connect

```
base/*.json  primitives: tokens, type, bands, states, moves, verbs, layout, sounds, icons, rules
    │  every component draws with these and nothing else (tokens only, states painted by the runtime)
    ▼
components/<type>/           card.json + draw.js            69 components, 156 variants
    │  placed by type and variant
    ├──────────────► board spec (JSON a seat writes: components, values, words, steps)
    │                       ▲             ▲
    │   template fills ─────┘             │
widgets/<id>/widget.json     8 shared widgets: a board spec with holes
    │
kits/<CHAPTER>/<name>/       29 kit widgets in 9 chapters: the same shape as a widget, tier "kit",
    widget.json              versioned; may add its own card.json + draw.js (its own picture)
    presets/*.json           the book's own numbers and lines (a filled widget = a board spec)
                                    │
                                    ▼
             check (static + drawn) ─► bundle ─► one offline applet .html
```

What points at what:

| From | Points at | How |
|---|---|---|
| Board spec | components | `components: [{ type, variant, values, slot }]`, and `steps` that run moves or wait for a learner verb on them |
| Widget | components | its `template` is a board spec with `{ "$hole": ... }`, `{ "$if": ... }` and `{ "$each": ... }`; `runtime/expand.js` fills it |
| Widget preset | widget | `{ "widget": "<id>", "holes": { ... } }` |
| Kit widget | shared components, or its own picture | its template names `fraction`, `sequence` and so on, or `"<CHAPTER>/<name>"` (its own `card.json` + `draw.js`) |
| Kit preset | kit widget | `{ "widget": "kit:<CHAPTER>/<name>", "holes": { ... } }` |
| Classic kit widget | the `classic` bridge component | `classic.piece` runs an old Content Canvas 2.5.0 piece; `classic.page` shows an old teacher page (ruling K7) |
| Router | components, widgets, kits | by `serves` tags: maths-model, visual-model, idea (section 5) |
| Bundle | everything a spec uses | inlines the runtime, the components it uses and any kit pictures, and records each kit version in `<meta name="ccr-build">` |

## 3. Where they live

| Folder | Holds |
|---|---|
| `base/` | primitives (JSON): `tokens`, `type`, `bands`, `states`, `moves`, `verbs`, `layout`, `sounds`, `icons`, `hints`, `rules`, `design`, `patterns`, `use` |
| `runtime/` | the engine: `board.js` (plays a board), `expand.js` (fills widget holes), `validate.js`, `moves*.js`, `verbs.js`, `layout.js`, `style.js`, `lib.js` (loads everything) |
| `packs/` | shared helpers components draw with: `materials` (food and paper faces), `motion` (pieces a component's own moves are built from) |
| `components/<type>/` | `card.json` (under 5 KB) + `draw.js`, one folder per component |
| `widgets/<id>/` | `widget.json` + `boards/` (reference boards) |
| `kits/<CHAPTER>/` | `kit.json`, one folder per kit widget (`widget.json`, `presets/`, optional `card.json` + `draw.js`), and `presets/` for the chapter's boards on shared widgets |
| `kits/registry.json`, `kits/serves.json` | the generated list of every kit; what each kit widget serves |
| `vendor/content-canvas/`, `vendor/content-kit/` | the old 2.5.0 runtime and the old teacher pages, copied unchanged for classic kits |
| `router/` | `route.js` + `rules.json`: need to choice |
| `mcp/` | the MCP server an agent uses: `pointer`, `find`, `route`, `schema`, `check`, `bundle` |
| `bundle/` | builds the offline applet page |
| `check/` | tests, render checks, fit test, fixtures |
| `tools/` | `kits.mjs` (registry), `classic-*.mjs` (bring old kits in), `serve.mjs` (dev server) |
| `guide/` | the guide pages (`/guide/`, `/guide/kits.html`) and their pictures |
| `spec/` | rulings (`rulings.md`, K1-K7 for kits), architecture, layout, states, references |

## 4. What is there today

**Components: 69, with 156 variants.**

| Tier | Count | What | Examples |
|---|---|---|---|
| `basic` | 20 | building blocks with no maths of their own | text, list, button, option, input, slider, pad, pill, table, callout, toggle |
| `domain` | 48 | a picture of one maths idea | number-line, fraction, tape, place-value, base-ten, area-model, working, dot-field, sequence, venn, charts, shapes |
| `open` | 1 | draw-your-own from shapes, still checked | compose |

One domain component is a bridge, not a model: `classic` (status `lab`). Only classic kits use it.

**Shared widgets: 8**, all `core`: claim-and-judge, column-sum, growing-picture, place-and-read,
question-and-answer, sequence-strip, story-scene, zoom-to-place.

**Chapter kits: 9 chapters, 29 kit widgets**, in three kinds:

| Kind | Chapters | Widgets | Look | Applet |
|---|---|---|---|---|
| Rebuilt in ccr | CBG06P1C01 (Patterns) | figure-row, picture-table, virahanka-spiral, cube-to-hexagon | ccr | normal size |
| Classic piece (old 2.5.0 piece on `classic.piece`) | CBG04P1C05, CBG08P1C01, CBG08P1C02, CBG08P2C01, BOOKS | 16 (power-line, locker-board, hundred-grid, cube-layer ...) | old Content Canvas | about 2 MB larger (carries the old runtime) |
| Classic page (old teacher page on `classic.page`) | CBG07P1C01, CBG07P1C03, CBG07P2C04 | 9 (place-value-table, column, place, run-row, between, lands, point-line, lines-of-working, long-division-approach-2) | old teacher page, light only | not yet bundled offline |

## 5. How an agent finds the right piece

```
need ─► route
          ├─ need names a widget or kit (widget: "kit:CBG07P1C03/column") ─► that is the choice, no routing
          ├─ need has chapter, and that chapter has a kit that serves it      ─► that kit first  (rule:kit-chapter-first)
          ├─ a component serves it                                            ─► the component, after gates and defaults;
          │                                                                     fitting kits from other chapters listed in "kits"
          ├─ only a kit serves it                                             ─► that kit        (rule:kit-other-chapter)
          └─ nothing serves it                                                ─► the nearest components offered, with the compose way on
```

- Tags: every component and every kit widget has `serves` (maths-model, visual-model, idea).
- Rebuilt kits rank before classic ones, and a classic kit's reason says which kind it is.
- `find` lists components, widgets and kits by tag, tier, status or `chapter`. Its text search
  (`q`) also covers kit holes and tags, so a kit can be found by an idea without its chapter code.

## 6. Ways to build

### A. Deciding what to build

Ask: **would another chapter use it?** Prefer, in order:

1. **A preset** on something that exists: only new numbers and words.
2. **A new variant** of an existing component.
3. **A kit widget built from shared components.**
4. **A kit widget with its own picture** (`card.json` + `draw.js` in the kit folder).
5. **A new shared component or widget.**

When unsure, start it in a kit and promote it when a second chapter needs it.

### B. Using what exists: a build seat (per applet)

| Step | MCP | CLI |
|---|---|---|
| 0. Read the short list | `canvas://pointer` | `node bin/ccr.mjs pointer` |
| 1. Need to choice | `route { need }` | `ccr route need.json` |
| 2. Exact fields | `schema { id }` | `ccr schema <id>` |
| 3. Write the spec (or fill a preset's holes) | - | JSON in the journey folder |
| 4. Static check | `check { spec }` | `ccr check spec.json` |
| 5. Drawn check | `check { spec, render: true }` | `ccr check spec.json --render` |
| 6. Applet page | `bundle { specs, out }` | `ccr bundle spec.json --out a.html` |

A build seat fills holes and writes specs only. It never edits a component, widget or kit folder.

### C. Building a component or a variant (a design-system session)

1. Capture the reference (old Content Canvas or a book page): every step at rest, light and dark.
2. `components/<type>/card.json`: type, tier, status `lab`, purpose, notFor, params with bounds,
   variants (parts, verbs, moves, states), its own moves, `serves`, presets, examples, aliases.
3. `draw.js`: `css` with tokens only, and `draw(ctx)`. It marks every part with `ctx.part`, sends all
   words through `ctx.text`, sends learner input through `ctx.act`, never paints a state, and honours
   `ctx.reducedMotion` in its own moves.
4. Done when `ccr test`, `check/fit-test.mjs` and a render check pass, and its examples draw in
   `/catalogue.html` in both themes.

### D. Building a shared widget

1. Write the board spec once by hand and get it to pass `check --render`.
2. Turn it into `widgets/<id>/widget.json`: `holes` (what a seat gives), `template` (the spec with
   `$hole`, `$if` and `$each`), `fixed` (what a seat cannot change), plus `events` and `rules`.
3. Keep reference boards in `widgets/<id>/boards/`, then run the tests and render each board.

The widget has no animation code: its steps name shared moves or the components' own moves.

### E. Building a chapter kit widget: three routes

| Route | When | How |
|---|---|---|
| **Rebuild** (as CBG06P1C01) | a piece worth bringing into the ccr look | write `kits/<CH>/<name>/widget.json`, plus its own `card.json` + `draw.js` only if no component can draw it, and presets; compare side by side with the old piece |
| **Bring in an old piece as it is** (ruling K7) | the old Content Canvas 2.5.0 chapter kits | `node tools/classic-vendor.mjs` copies the old runtime; `node tools/classic-kits.mjs` writes one kit widget per old piece on `classic.piece`, with presets from the old samples |
| **Bring in an old teacher page as it is** (K7) | the posted content-kit chapters (Grade 7) | `node tools/classic-pages-vendor.mjs` copies the pages and every file they load; `node tools/classic-pages.mjs` plays each page to record its steps and writes one kit widget per page on `classic.page` |

Then, for every route:

1. Set its tags in `kits/serves.json` (the generators copy them into `widget.json`).
2. `node bin/ccr.mjs kits` writes the registry; `kits --check` validates it.
3. `node bin/ccr.mjs test` and `ccr check` on every preset; play them in both themes.
4. `node bin/ccr.mjs guide` redraws `/guide/kits.html`.
5. Commit locally; push once the human has looked.

### F. After shipping

- **Version:** once an applet using a kit has shipped, raise the kit widget's `version` on any change.
  Shipped applets keep what they baked in.
- **Promote:** when a second chapter needs a kit piece, move it to `components/` or `widgets/`, keep
  the kit id as an alias, and set `status: "core"`.
- **Replace a classic kit:** rebuilding it in ccr replaces its classic widget and raises its version.

## 7. Open points

- Classic page kits (Grade 7) do not yet go into an offline applet: the bundler does not pack the
  copied teacher-page files.
- Classic kits keep the old look, and their applets are about 2 MB larger.
- `widgets/cube-to-hexagon/` is an empty folder left from the move of that piece into
  `kits/CBG06P1C01/`. It is harmless and can be removed.

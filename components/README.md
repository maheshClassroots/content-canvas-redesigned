# How to write a component

A component is a folder: `components/<type>/card.json` + `draw.js`. Nothing else lists it. Copy `button` (one control), `option` (a set of controls with a verb) or `surface` (a read-only block that can become pressable).

## card.json (under 5 KB, the single authored home)

- `type`, `tier`, `status`, `purpose` (one line), `notFor` (each with "use x"), `info`, `aliases`.
- `params`: the menu. Each has a `type` (integer, number, string, boolean, enum, list, fraction, hue), bounds and a `default`, and `means`.
- `variants.<id>`: `purpose`, `params` (names from the menu), `parts` (the first is what a whole-component ref paints), `verbs`, `states` (from the matrix kind of its parts), optional `counts` (`{ "choice": "len(options)" }` so a step's index is checked).
- `rules`: cross rules in `runtime/expr.js` (`"test": "len(options) <= 4"`), with `message` and `fix`.
- `presets`, `examples` (every example must validate and draw with zero drawn-check errors at 988, 776 and phone, light and dark).

## draw.js

```js
export const css = `...`;   // only var(--ccr-*), var(--h-*), var(--p-*), 0, 100%, auto, none, inherit, currentColor, unitless, em
export function draw(ctx) {
  const face = ctx.h('button', { class: 'ccr-x', type: 'button', onclick: () => ctx.act('tap', {}) });
  ctx.part(face, { name: 'face', kind: 'control', look: 'button-primary', hit: true });
  ctx.el.append(face);
  return { verbs: { tap: () => ({ value: { tapped: true }, target: { part: 'face', index: 0 } }) } };
}
```

Rules:

1. **Never paint a state.** Mark each part with a `kind` (`text | surface | figure | control`) and a `look` (a row of `base/states.json` matrix). The runtime writes `data-state` and the stylesheet sets `--p-fill`, `--p-text`, `--p-border`, `--p-border-w`, `--p-edge`, `--p-edge-h` (and `--p-width` for SVG figures). Blocks get their fill, text, inset border and bottom edge from those for free; SVG figure parts draw with `fill: var(--p-fill); stroke: var(--p-edge); stroke-width: var(--p-width)`.
2. **Never draw a verdict badge or a ring.** The runtime adds the 26 disc at -12/-12 and the gold ring. Give a part `--p-radius` so the ring follows its corners.
3. **Hue comes from `--h-*`** (the nearest `data-hue`; violet by default). Neutrals from `--ccr-*`.
4. **Hit size:** a learner target gets `hit: true` and `min-width`/`min-height` of `max(<its own minimum>, var(--ccr-hit))`. `--ccr-hit` is the band's screen size divided by the board scale.
5. **The edge is the affordance:** reserve it with `margin-bottom: var(--p-edge-h)` so the slot holds face and edge; the runtime presses the face down by its edge.
6. **Words:** pass every string through `ctx.text()` (real minus and times). Words never shrink; a word that does not fit is the author's to cut.
7. **Verbs:** call `ctx.act(verb, detail)` on input. `verbs[verb](detail)` returns `{ value, target }`; the runtime judges, marks and climbs the ladder. Optional: `judged({ right })` (e.g. option dims the others after a right answer), `reveal(answer)` for show-it, `update(values)` to redraw in place.
8. **Hyphens only** in copy.

Check a component with `node check/render.mjs <a spec using it> --out <dir>` and look at the PNGs. The catalogue (`catalogue.html`, served by `node tools/serve.mjs`) draws every example in both themes.

## Shared pieces and runtime hooks (added with pill, list, table, maths-text, blank, pad, callout, media)

- **Fractions in words (V12).** `import { mathsInline, fraction, css as mathsCss } from '../maths-text/draw.js'`. `mathsInline(ctx, str)` returns nodes with every `n/d` drawn stacked (the rest through `ctx.text()`); append them with `...`. A module that uses it adds `mathsCss` to its own css (`` export const css = `...` + mathsCss; ``), so the fraction and blank-box rules are there even when no maths-text is on the board. option, text (statement, body, caption, aside), pill, list, table and callout use it.
- **`ctx.peer(id)`** (runtime/board.js): another component on the board, read when used (not at draw time): `{ id, type, values, api, set(values) }` or null. The pad fills its linked blank with `peer(blank).set({ value })`; the blank's `api.field()` names the part that carries the verdict.
- **`target.id`** (runtime/verbs.js): a verb may return `target: { id, part, index }` so the verdict lands on another component (the pad judges into its blank). `reveal(answer)` refs may carry `id` the same way.
- **`api.candidates(verb, answer)`** (already read by verbs.js): a component whose answer is a typed value (pad, blank) returns the test entries `[right, ...wrong]` for the drawn checks and the ladder run.
- **New looks in `base/states.json`:** surface `blank`, `blank-filled`, `fact`, `pointer`, `claim`, `highlight`, `media`; control `key`, `key-put`, `box`, `fact-tap`.

## Domain models: fraction, number-line (and the materials pack)

- **Model space.** Both draw one SVG in a fixed model space (fraction 440 x 280; number-line figure 440 x 300, wide 760 x 180) scaled whole into the slot. Model text is sized so it is never under 12 after that scale.
- **Rest look by value, not by state.** The matrix has one figure look (`part`). Each model's css sets only the *default* rest of a part from its value (shaded or not, cut or not, a material face, a tick or a point), always behind `[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag])`, so every state still comes from the matrix.
- **`ctx.reducedMotion`, `ctx.pacing`, `ctx.set(values)`** (runtime/board.js, additive): a component's own moves (fraction `split`, `merge`; number-line `hop`) read the motion settings, and may redraw with new values. Own moves also write their end values into `ctx.values`, so a later `set` redraws the same picture.
- **`{ wait: true }` from a verb** (runtime/verbs.js, additive): a verb may say the learner is still building an answer; nothing is judged and no try is spent (fraction `shade` waits until the shaded count reaches the asked count). Verbs also receive `{ expect }` as a second argument.
- **Hit strip.** A number line takes taps on an HTML strip over the axis, `max(var(--ccr-hit), ...)` high, carrying `data-ccr-hit`; the tap snaps to the nearest tick (place, pick). Fraction parts are their own hit areas (`shadeable`, `pickParts`).
- **packs/materials/index.js:** `material(name)` returns a drawing (roti, paper) or null (plain). Material hues (cocoa, apple) come from `packs/materials/hues.json` and are set as `--h-*` locals under `[data-hue]` by `ensureMaterialCss(doc)`.

## Domain models: counting, tape, sequence, dot-field, figure, story (and packs/materials/things.js)

- Rest-look pattern: a part at `[data-state="default"]:not([data-overlay]):not([data-flag])` paints the component's own
  rest look (hue or neutral tokens); every other state paints from `var(--p-fill)/var(--p-edge)/var(--p-width)`. Gold
  only ever comes from moves (`highlight`, release with `args: { release: true }`).
- Hit rects that should not show use `fill:var(--ccr-surface);fill-opacity:0` (the token check refuses `transparent`).
- Runtime edits (small, additive):
  - `runtime/verbs.js` judge: a verb may return `{ pending: true, value }` for a multi-tap entry; it emits `judged`
    with `result: 'pending'` and does not climb the ladder (counting pick builds a group tap by tap).
  - `runtime/board.js` ctxFor: `ctx.hitUnits()` = the band hit size in board units at the current scale.
  - `runtime/validate.js` gold(): a move with `args.release` (or form release/off) is not a gold thing.
- counting owns the move `deal` (declared in the variant's `moves`); `packs/materials/things.js` draws dot, cookie, plain.
- figure captions and dot-field labels stay inside the slot (V9); sequence muted text holds 4.5:1 (V8).
- story is context only: no attention, no emphasis states.

## Controls and drag: target, slider, counter, toggle, arrange, card-turn

- **Held acts.** These verbs read `{ expect }` (second argument) and return `{ pending: true }` for an act that is not a try: a counter press or a slider arrow that moves towards the answer without reaching it, a right pick of several (target `pick`), a right drop that does not finish a full arrangement (arrange with `{ assign }` or `{ order }`). A press away from the answer, a let-go slider value, or a wrong drop is judged.
- **`{ quiet: true, value }` from a verb** (runtime/verbs.js, additive): the ladder closes the act but no verdict mark is painted (card-turn `flip`, `commit`: "not judged").
- **Test entries.** Each has `api.candidates(verb, answer)`; arrange's right entry is the whole arrangement at once (`{ assign }`), its wrong entries are single drops, so `check/render.mjs` plays drags without a pointer.
- **Free play.** With no question open, `ctx.act` returns null and the control still acts (the switch switches, the counter counts, a card turns, a thing is placed).
- **Drag (arrange).** Pointer events lift the pill (`data-held`: tilt, held shadow), seat it in the slot under the pointer (FLIP glide), and send a drop on nothing home unmarked; a wrong drop goes home with a shake, its wrong mark kept, and stays live (its `data-ccr-judged` is cleared in `judged`). Keyboard and tap: Enter or tap picks (lifts), then Enter or tap on a slot places; the tray takes it back.
- **SVG rings** (runtime/parts.js, additive): an SVG part's overlay ring copies the part's `--p-radius` (a point or a thumb gives `50%`).
- **Taps pass through slot boxes** (runtime/style.js, additive): `.ccr-slot`, `.ccr-zone` and `.ccr-c` hosts take no pointer events, only what is drawn in them; packing can slide a slot over an empty one.
- **New looks in `base/states.json`:** figure `target` (dashed tint zone at rest) and `thumb` (slider thumb); surface `slot` (dashed place to drop into; bins too).

## Domain chart and the widget tier: fraction-chart; question-and-answer, claim-and-judge, story-scene, sequence-strip, growing-picture, cube-to-hexagon

- **fraction-chart.rows**: rows of one bar each (parts, shaded, hue, label, cut); parts `row` (figure), `piece`, `label`. It owns the moves `split` (a knife on the scores, then the shading fades in) and `lay` (pieces travel from row `from` and shade row `onto`); both write their end values into `ctx.values`, so a reduced-motion run rests the same. `shown` hides the later rows (data-ccr-out) until an `enter`.
- **Widgets** are templates with holes (`widgets/<name>/widget.json`); each keeps reference boards in `boards/`. A chapter's boards on these widgets live in its kit, `kits/<CHAPTER>/presets/` (sequence-strip and growing-picture for CBG06P1C01). **Chapter kit widgets** (`kits/<CHAPTER>/<name>/`, e.g. CBG06P1C01/cube-to-hexagon) are named by a person and never routed; see `kits/README.md`.
- Runtime and base edits (small, additive):
  - `runtime/expand.js`: `{ "$each": "<list hole>", "$group": [ ... ] }` emits several items per entry (a grow, count, drop step per picture).
  - `runtime/board.js` runAct: `args.to` may be a target ref; its nodes join the targets and `args.to` becomes the first node, so `carry` goes from a source to a target (a refused ref fails with check:part-exists).
  - `runtime/board.js` snapshot and `runtime/parts.js` snapshot: sorted by component id, because components mount in parallel and the order of a Map or the part list is not fixed (it made check:reduced-motion fail on boards with several component types).
  - `base/layout.json` (was `base/layouts.json`): the claim board is stack with the header as the anchor column (the claim card), the model in `v1`, the working in `e1` and the verdicts in the footer; the entry board puts the pad in the footer (the pad is too wide beside the model at the phone hit size); a row of pictures is `across` with each option `cK` under its picture. See `spec/layout.md`.
- A muted option (control `option`) takes a border in the muted ink (4.5:1 as text), so it holds 3:1 in both themes (V10: an option still presses, so its edge carries meaning and is measured).

## Look pass (17 Dec): model words, focus fill, host chrome

- **`ctx.modelText()`** (runtime/board.js): the board-unit size a model's own words land at after its scale (`base/type.json` `modelText`, the label step, 16). A model draws its labels at `modelText() / scale` model units, never at the micro floor. fraction and number-line use it; fraction-chart keeps 12.5 (its stacked labels fit a row's height).
- **A focus model fills its slot.** fraction crops its view to the drawing (plus room for a label under it, reserved so the size never changes) widened to the slot's shape; `check:focus-fills` (warn) flags a drawn focus model under 60% of its slot's width and height.
- **Host chrome is not the board** (rule 30): the frame takes `.ccr-panel` (room surface, `radius.panel` 16, a 1 px line edge; the page is `neutrals.page`), and the applet and player.html draw `.ccr-line` and the `.ccr-bar` (Back, step dots, Step n of N, Start over, Play to the end, Next as the primary) from runtime/style.js; bar buttons are at least the band's hit size.
- Practice: once the last question is solved, the spent Check leaves (board.showCheck).

## Fit pass (seat trial 2): every domain model fits its box, moves with args, numerals

- **Draw-time fit** (runtime/board.js `fitComp`): after a domain component draws (or redraws), what it draws, hidden parts included, is measured; if it runs past its host box the host is scaled down and nudged until it fits. Words shrink with it, so `check:text-floor` and `check:hit-target` still say when a box is too small. `check/fit-test.mjs` draws every domain card and variant at defaults, examples, presets, each param at its bounds and seeded random in-bounds values, in the ask, stage, row and scene model slots at 988 and phone, and fails on any `check:inside-slot`. An svg's own box is not ink in the measures (its shapes are).
- **counting.groups lays out to fit:** groups go in rows of groups, each group in columns, and the pitch shrinks until the collection fits (to 24 when no learner step taps the things; never under the hit size when one does). `ctx.asked` (runtime/board.js) lists the verbs the board's learner steps ask of a component; things are hit targets only when asked.
- **Own moves list their args** in `card.moves` (see mcp/README, `check:move-args`). number-line `hop` names each hop in the line's own parts (2 eighths is −2/8).
- **Numerals** (ruling 17 Dec): `base/type.json` `numeral` (22 board units, 700, ink) is the size of a model's naming numbers: dot-field stage labels and notes, and the label under a fraction bar, through `ctx.numeralText()`.

## The open slot: compose (SPEC tier 4)

- **compose.model** (tier `open`) draws a model the library lacks from shapes in a box (`runtime/compose.js` is the grammar, pure: `expandShapes`, `namedParts`, `composeProblems`, `textsOf`). Parts are declared once (`{ name, kind }`); each drawn copy of a named shape is one index, so steps, moves, hints (`args.gesture`) and the ladder address it like any part. It serves no facet: the router reaches it only when asked by name, and its refusals carry `compose` when no model fits.
- **Paint:** kind x look x hue sets the rest look only; every other state comes from the matrix (figure look `part`, label look `plain`). No raw colour or stroke. Words and strokes keep their own look whatever kind their part has.
- **Runtime edits (additive):** `runtime/validate.js` reads a variant with `named` (its parts come from the values: `partsOf`, `partCount`) and runs the compose checks; `runtime/board.js` ctx `askedParts` (the verbs and parts the learner steps name on this component); `base/verbs.json` `by.compose` for tap, pick, shade, place.
- **Checks:** static `check:compose-shape`, `-parts`, `-box`, `-count` (+ `check:notation` on its words); drawn `check:compose-apart` (`check/measure.js`). Fixtures in `check/fixtures/compose/`, tests in the `compose` group. Review: `review/compose.html`.
- **Bounded overrides (A):** shapes also take `weight` (thin, normal, bold), `tone` (light, mid, deep) and `pattern` (hatched, dotted: SVG patterns inked in the shape's hue). `values.timelines` is authored motion: beats move, turn, scale, fade or rehue a part to an absolute pose at a token pace, played by the own move `play { timeline }`; every named copy sits in a `.ccr-cmp-pose` group that carries the pose, poses survive a redraw, reduced motion lands at once, a faded-out part drops its state and its hit. `check:compose-motion`.
- **The raw hatch (B):** `values.raw { svg, css, review }` draws the seat's own SVG (allowed tags only) under the shapes, clipped to the box, its CSS scoped to the layer (in the head) and stilled under reduced motion. `check:compose-raw` refuses scripts, handlers, foreign content and outside links; `check:compose-review` always warns and asks for a look in both themes; a `review: { by, on }` is recorded, not required (ruling F4).
- **Type (T2, F4):** compose text takes a ladder role (`label`, `body`, `statement`, `title`; `numeral` and `figure` for maths) or a size of its own, 12 to 160 units. The first roles are mapped in `base/type.json` components (`composeLabel`, `composeNumeral`, `composeFigure`). The model draws it at `ctx.typeSize(role) / scale`, so it lands on the ladder; weight and ink come from `--ccr-weight-c-compose-*` and `--ccr-ink-c-compose-*`. Static `check:maths-only` refuses words at numeral or figure; drawn `check:type-role` measures composed SVG text too.

## Tested sizes and hard limits (ruling F2)

A param's `max`, `maxLength` or `maxItems` is the size the card was tested at. Past it, up to 3 times, the board draws and `check:past-tested` asks for a look at the picture. Mark the param `"hard": true` when the drawing ignores a larger value, breaks or drops items. Mark a capacity rule `"soft": true` when a fuller picture still draws whole: it warns up to 3 times its limits, then errs. Write the limit as a number on the right of `<` or `<=`, since that number is what the ceiling multiplies. A kit's own pictures keep their limits as written.

# ccr definitions: primitives, components, widgets, kits

What each kind of piece in Content Canvas redesigned (ccr) is, where it lives, and what defines it.
Counts as of 22 Dec 2026. The files named here are the single source; this page only explains them.

## The layers at a glance

```
primitives (base/*.json)            colours, type, bands, states, moves, verbs, layout, sounds
   used by
components (components/<type>/)     things drawn on a board: building blocks, maths models, compose
   placed by
board spec (JSON a seat writes)     which components, their values, words and steps
   or filled from
widgets (widgets/<id>/)             ready-made board recipes with holes
chapter kits (kits/<CHAPTER>/)      widgets (and pictures) made for one chapter, named by a person
   baked by
bundle                              one offline applet page
```

A seat (the person or agent building a journey) writes only the board spec. It never writes CSS,
colours, sizes or timings. Everything visual comes from the layers below.

## 1. Primitives: the base

Files in `base/`. Plain JSON, no drawing code. Every component and widget is made from them, and the
checks hold everyone to them.

| Primitive | File | What it defines |
|---|---|---|
| Colours | `tokens.json` | 8 hues (violet, blue, orange, teal, pink, grape, gold, azure), each with light and dark values, plus surfaces and ink. Used in code only as `--ccr-*`, `--h-*`, `--p-*` CSS variables |
| Type | `type.json` | the font (Roboto) and the type ladder of 9 roles (title, statement, body, action, hero, figure, numeral, label, micro), each with size, weight, line height |
| Bands | `bands.json` | 4 age bands (early, middle, upper, senior) that change sizes, spacing and wording |
| States | `states.json` | 6 states (default, selected, correct, wrong, muted, disabled), 2 overlays (emphasis, attention), 2 flags (revealed, complete), and the matrix that says how each kind of drawn part looks in each state |
| Moves | `moves.json` | 22 shared animations (enter, exit, move, draw, count, shade, carry, judge, point ...) with their timings |
| Verbs | `verbs.json` | 17 things a learner can do (tap, pick, place, sort, match, order, shade, count, fill, slide, toggle, flip, commit ...) |
| Layout | `layout.json` | frames (stack, beside), flows (one, across, down) and zones (header, vis, footer) |
| Sounds, icons, hints | `sounds.json`, `icons.json`, `hints.json` | 20 sounds, the icons, and the interaction hints shown to a learner (tap to choose, drag into a blank, slide to open ...) |
| Rules | `rules.json`, `design.json`, `patterns.json`, `use.json` | the 38 visual rules and the design guidance the checks enforce |

**Rule:** a component never chooses its own colours for states. It marks each part with its kind,
and the runtime paints the state from `states.json`.

## 2. Components: what gets drawn

A component is a **folder** `components/<type>/` with two files:

- `card.json` (under 5 KB): everything about the component as data.
- `draw.js`: one function `draw(ctx)` that draws it in SVG or HTML, plus its `css` (tokens only).

What a `card.json` holds:

| Field | Meaning |
|---|---|
| `type`, `tier`, `status` | its id, which tier it is in, and whether it is ready (`core`) or still in the `lab` |
| `purpose`, `notFor` | what it is for and what it is not for (used by the router and the guide) |
| `params` | the values a spec can give it |
| `variants` | its forms. Each variant names its params, its drawn `parts`, the `verbs` a learner can use on it, its `moves` and the `states` it can take |
| `moves` | its own animations, beyond the 22 shared ones (for example dice `roll`) |
| `serves` | the maths it serves: `maths-model`, `visual-model`, `idea` tags (how routing finds it) |
| `presets`, `examples` | ready values, and examples that must validate and draw (the tests run them) |
| `rules`, `aliases` | its own checks, and old Content Canvas ids it replaces |

Components come in three **tiers**:

| Tier | Count | What it is | Examples |
|---|---|---|---|
| `basic`: building blocks | 20 | general pieces any board uses, no maths of their own | text, list, button, option, input, slider, pad, pill, table, callout, toggle, target |
| `domain`: maths models | 47 | a picture of one maths idea | number-line, fraction, tape, place-value, base-ten, area-model, dice, venn, chart-bar, shape-polygon |
| `open`: compose | 1 | draw-your-own from shapes and named parts, still checked | compose |

Altogether 68 components with 154 variants.

## 3. Board spec: one board

The JSON a seat writes. It names the frame and flow, the components (each with a slot, type,
variant and values), the words (claim, title, lines) and the **steps**. A step is either:

- `by: "system"`: runs moves (enter, draw, count, point ...), or
- `by: "learner"`: waits for a verb on a component and judges the answer.

The checks read the spec (`ccr check`), draw it (`--render`) and say what to fix.

## 4. Widgets: ready-made boards

A widget is `widgets/<id>/widget.json`: a board recipe whose steps are already worked out and
tested. The seat fills only its **holes**.

| Field | Meaning |
|---|---|
| `widget`, `tier`, `status`, `purpose`, `notFor` | as for components |
| `holes` | what the seat gives (claim, numbers, words, options ...), each with what it means and whether it is optional |
| `template` | the board spec with `{"$hole": ...}` and `{"$if": ...}` in it; `runtime/expand.js` fills it |
| `fixed` | what the widget always does and the seat cannot change (slots, how the answer travels ...) |
| `events`, `rules` | what it reports, and its own checks |

There are 8 shared widgets: claim-and-judge, column-sum, growing-picture, place-and-read,
question-and-answer, sequence-strip, story-scene, zoom-to-place. Each keeps reference boards in
`widgets/<id>/boards/`. The router can pick a shared widget for a need.

**Widgets and animation:** a widget has no animation code. Its steps name moves (shared or the
component's own), so the motion comes from the base and the components.

## 5. Chapter kits: widgets for one chapter

A chapter kit is `kits/<CHAPTER>/`: widgets (and, when needed, their own pictures) made for one
chapter of the book. The rules are K1-K6 in `spec/rulings.md`; the format is in `kits/README.md`.

```
kits/CBG06P1C01/
  kit.json                    the chapter: title, grade, curriculum, its widget list
  virahanka-spiral/           one kit widget
    widget.json               tier "kit", id "CBG06P1C01/virahanka-spiral", version, holes, template
    card.json + draw.js       its own picture, only if no shared component can draw it
    presets/six.json          the book's own numbers and lines
  presets/                    the chapter's boards on shared widgets
kits/registry.json            generated by `node bin/ccr.mjs kits`
```

- **Named or found.** A person points at one (`"widget": "kit:CBG06P1C01/virahanka-spiral"`) and it is
  the choice. Or an agent finds one: kit widgets carry `serves` like components, `route` puts the need's own
  chapter's kit first and lists kits from other chapters after the components, and `find { q }` searches them.
- **Versioned.** Each shipped applet records the kit versions it used, and stays as it was shipped.
- **Promoted by reuse.** When a second chapter needs a kit piece, it moves to `components/` or
  `widgets/`.

Today: 8 chapters with 28 kit widgets. CBG06P1C01 (Grade 6, Patterns) is rebuilt in ccr; the rest are
brought in as they are on the `classic` component (ruling K7). See them all at `/guide/kits.html`.

## Which one to use

1. A shared **widget** fits the need: fill its holes.
2. A person named a **chapter kit**: fill its holes, or start from its preset.
3. Otherwise **compose the board** from components (building blocks and maths models).
4. Nothing draws it: the **open** tier (`compose`), still checked.
5. Still missing: write it in friction notes; a design-system session adds a component, widget or kit.

## Where to look

- Live: `node bin/ccr.mjs serve`, then `/guide/`, `/guide/kits.html`, `/catalogue.html`, `/player.html?spec=...`
- Tools: `find`, `route`, `schema`, `check`, `bundle` (MCP or `node bin/ccr.mjs`)
- Binding contract: `spec/architecture.md`; decisions: `SPEC.md`, `spec/rulings.md`

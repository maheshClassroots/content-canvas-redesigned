# ccr workflows

How a person working with Claude (or another agent) builds with Content Canvas redesigned (ccr).
The guide shows the same steps as diagrams: `/guide/index.html#workflows`. Hyphens only.

## What ccr is

| Layer | Defines | Where | A board may |
|---|---|---|---|
| Primitives | colours (8 hues), type ladder, bands, states, moves, learner verbs, layout, sounds | `base/*.json` | nothing (locked) |
| Components | things drawn on a board: building blocks and maths models; `card.json` (menu, bounds, variants, parts, verbs) + `draw.js` | `components/<type>/` | pick values within bounds |
| Widgets | a teaching pattern with fixed steps and holes | `widgets/<id>/` | fill holes |
| Chapter kits | widgets and presets made for one chapter | `kits/<CHAPTER>/` | fill holes, when the chapter is named |

A board spec names components, values, words and steps. It never says a colour, font size, pixel
or duration. Take the highest rung that fits: widget or kit, then components, then compose, then
the raw layer (look at it in both themes).

## Tools

The same tools run from the command line (`node bin/ccr.mjs <tool>`) and over MCP (`node bin/ccr.mjs mcp`).

| Tool | Use |
|---|---|
| `start` | the author's guide in one read: steps, rules, the shape of a board, the menu. Read first, once. |
| `open <id> <id> ...` | everything you picked, in one call: what it is for, its values or holes, an example that passes |
| `pointer` | the short list as data, for tools |
| `find` | search components and widgets by model, visual, idea, band; `{ chapter }` lists a kit |
| `route need.json` | a need in; one choice and a board skeleton out; the nearest components when nothing fits exactly; or a refusal with the reason |
| `schema <id>` | the holes of a widget, or the values of a component variant (`fraction.bar`) |
| `design [stage]` | the decisions behind a board: plan, teach, words, layout, elements, states, colour, tutor. `design elements '<need>'` gives the few variants that could fit; `design elements tape` or `design layout D18` opens one; `--all` gives everything |
| `check spec.json --render` | errors `{ check, path, message, fix }`; drawn at 988, 776 and phone, light and dark |
| `rules --by-eye` | the rules no check covers: answer them by looking |
| `bundle spec.json --out a.html` | one offline applet page |

## A. Build a board from a teaching intent

```
1 teaching intent  ->  2 start ->  3 open   ->  4 fill  ->  5 check --render
                                                 ^              |
                                                 +-- errors: ---+   (apply each fix)
                                                                |
                                         7 bundle  <-  6 look  <+   (0 errors)
```

1. **Say the intent** in the terms below: claim, intent, moment, what the learner does, model,
   numbers, band. Name a chapter code only if a kit should be used.
2. **start** once per session, and pick from its menu. Not sure which model fits: `route` the need in a
   sentence; it chooses, or offers the nearest. Take one only if it can carry the claim.
3. **open** everything you picked, in one call.
4. **fill** the holes or values, the words, the steps.
5. **check --render** until 0 errors. Every error carries its fix.
6. **look** at the pictures in both themes and answer `rules --by-eye`.
7. **bundle** and hand the page to the journey build.

Example request:

> Grade 5, middle band. Intent: catch-mistake. Claim: 3/4 is more than 2/3. Moment: try. The
> learner picks the larger fraction on a fraction bar. Use ccr: start, open, fill, check --render,
> then show me both themes.

## Terms that carry teaching intent

| Term | Means | Values |
|---|---|---|
| claim | the one thing the board teaches, one sentence | "Four equal parts of one roti are quarters." |
| intent | the teaching pattern; picks the widgets (`widgets/intents.json`) | recall, catch-mistake, show-and-build, explore, worked-steps, compare, word-problem, pattern, practice, sum-up |
| moment | who acts: the app shows, or the learner tries | model, try |
| asks | the learner verb (`base/verbs.json`) | choose, tap, pick, place, sort, match, order, shade, count, deal, key, fill, slide, step, toggle, flip, commit |
| model / visual | the maths model and its picture | part-whole, equal-groups, number-line; fraction.bar, fraction.grid |
| numbers | values read into the model | "3/4", [12, 3] |
| band / grade | age band: sizes, spacing, word load | early (K-2), middle (3-5), upper (6-8), senior (9-10) |
| focus | the one component that carries the claim | a component id on the board |
| chapter | names a chapter kit | CBG06P1C01, CBG07P1C03 ... |

## B. Build a component or a kit

```
library falls short  ->  would another chapter use it?  ->  prefer, in order:
                         yes: components/ or widgets/        preset, variant or kind of a component,
                         no:  kits/<CHAPTER>/                kit widget from shared parts, kit picture,
                                                             new component
            +-----------------------------+-----------------------------+
            build on a component                          fresh creation
            +-----------------------------+-----------------------------+
                  test, guide board, check --render 0 errors, play it, compare, review, commit
```

**Build on a component** (most new needs):
1. Read its `card.json` and `draw.js`.
2. Add a param value, a kind or a variant, with bounds and a cross rule if needed; keep `card.json`
   under 5 KB.
3. Branch in `draw()`; existing examples and boards must still draw the same.
4. Add the old catalogue ids to `aliases`, and a `useWhen` in `base/use.json` for a new variant.
5. Add an example to the card and a board under `guide/boards/`.

**Fresh creation**:
1. Capture the reference: every step, light and dark (the old catalogue or a book page).
2. `components/<type>/card.json` (purpose, notFor, params with bounds, variants with parts, verbs,
   states; serves, examples, aliases) and `draw.js` (`css` with `--ccr-*`, `--h-*`, `--p-*` only;
   `draw(ctx)`).
3. Mark every part with `ctx.part`, send input through `ctx.act`, words through `ctx.text`; never
   paint a state. Targets are at least the hit size.
4. List it in a group in `guide/catalogue.json`.
5. For a kit: `kits/<CHAPTER>/kit.json`, `<name>/widget.json`, presets; then `ccr kits` and
   `ccr kits --check`. Full format: `kits/README.md`.

**Done when**: `node bin/ccr.mjs test` passes; every example and guide board gives 0 errors with
`check --render`; it has been played with real clicks and drags in both themes; the human has seen
it. Build and verify locally; push only on their OK. Promote a kit piece to `components/` when a
second chapter needs it.

More: [definitions.md](definitions.md), [handoff-kits-and-components.md](handoff-kits-and-components.md),
[components/README.md](../components/README.md).

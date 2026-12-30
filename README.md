# Content Canvas redesigned (ccr)

A design system for maths learning applets, rebuilt from scratch. It took only the **intent** of the current Content Canvas (journey_studio_mcpiser, 2.5.0), never its code. Why and how: [CHARTER.md](CHARTER.md). The spec and its decisions: [SPEC.md](SPEC.md). Using it from a relay seat on another machine: [HANDOFF.md](HANDOFF.md).

## Tiers

| Tier | What | Where | An author can change |
|---|---|---|---|
| 0 Base | board space, bands, type, colour (8 hues), states, layout (frames, flows, presets), moves, sounds, verb answer shapes | `base/*.json` | where a thing sits, its size, words, turn and layer (`at`, `scale`, `text`, `turn`, `layer`); colours, states, moves and sounds go by name |
| 1 Basic | surface, text, button, option, pill, focus-frame, list, table, maths-text, blank, pad, callout, media, target, slider, counter, toggle, arrange, card-turn | `components/<type>/` | values; past the tested size draws with a warning |
| 2 Domain (tuned) | fraction, fraction-chart, number-line, counting, tape, sequence, dot-field, figure, story | `components/<type>/` | values; past the tested size draws with a warning |
| 3 Widgets | question-and-answer, claim-and-judge, story-scene, sequence-strip, growing-picture, cube-to-hexagon | `widgets/<id>/` | holes, and anything inside with `change` |
| Packs | materials (roti, paper, cookie, sweets; cocoa and apple hues); chapter CBG06P1C01 presets | `packs/` | choose a preset |

What no component draws, `compose` draws from shapes. A check that is a judgement can be released with a reason (`allow`); see F1 to F5 in [spec/rulings.md](spec/rulings.md).

**Profiles.** Learn is the base. Practice holds answers until Check (`profiles/`).

## A component is a folder

`components/<type>/card.json` is the single authored home, under 5 KB: purpose, notFor, menu with bounds, variants (parts, verbs, states), cross rules, presets and examples. Next to it sits `draw.js`.

Components never paint their own states. They mark parts with a kind, and the runtime paints states from `base/states.json`.

Nothing else lists components. To add one, add a folder; the catalogue, router, MCP server and bundler find it. See [components/README.md](components/README.md).

## Seats: route, fill, check, bundle

```
node bin/ccr.mjs start                        # the author's guide, read once: steps, rules, board shape, menu
node bin/ccr.mjs open fraction.bar next-step  # everything you picked, in one call
node bin/ccr.mjs route need.json              # widget + holes, or a board skeleton with a learner step
node bin/ccr.mjs schema question-and-answer   # holes (about 6 KB); schema fraction bar for one variant
node bin/ccr.mjs check spec.json [--render]   # one error shape: {check, path, message, fix}
node bin/ccr.mjs bundle spec.json --out a.html  # one self-contained applet page
node bin/ccr.mjs mcp                          # the same tools over MCP (stdio), plus canvas:// resources and prompts
```

Seats write specs only, so no style or motion can be written wrong. Every rule is a check: [spec/acceptance.md](spec/acceptance.md).

## Builders

```
node bin/ccr.mjs test                         # static suite (rules, notation, validator, router, cards, widgets, css tokens, MCP, bundle)
node check/render.mjs <spec> --out <dir>      # drawn checks at 988, 776, phone x light, dark, every step + the wrong-answer ladder
node check/ui-test.mjs                        # real pointer and keyboard input
node check/moves-test.mjs                     # 22 moves, timing, reduced motion
node check/kits-preview-test.mjs              # every chapter kit board fills its preview on guide/kits.html, at every step
node tools/serve.mjs                          # then /catalogue.html and /player.html?spec=...
node bench/tools/compare.mjs                  # both systems on the 15 bench targets
```

The drawn checks need Playwright, found through `NODE_PATH`; see `check/render.mjs`.

## Where things are

| Path | Holds |
|---|---|
| [report/content-canvas-report.html](report/content-canvas-report.html) | what Content Canvas is, how it works, how to extend it, with example applets in `report/test-applets/` (download the folder and open it in a browser) |
| [docs/rules-and-guide.md](docs/rules-and-guide.md) | how to turn a storyboard into an applet, and the rules every board follows. Start here to build |
| `kits/` | chapter kits: ready-made boards named for one chapter, and `registry.json` (generated); how to use and grow them: [HANDOFF.md](HANDOFF.md#chapter-kits) |
| `spec/` | architecture (binding), acceptance, rulings, visual, component and motion references |
| `study/` | the intent studies the rebuild came from |
| `taxonomy/` | the map from old id kinds to new; old ids live on as `aliases` |
| `bench/` | targets, status-quo screenshots, rebuild specs, results ([REPORT.md](bench/results/REPORT.md)), seat trials |

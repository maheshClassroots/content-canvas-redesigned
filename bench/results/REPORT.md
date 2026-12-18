# Bench: ccr against the status quo Content Canvas

Measured 2026-12-18 07:30 UTC by `bench/tools/compare.mjs`, median of 1 runs. Raw numbers: `results.json`.

How: ccr (content-canvas-redesigned) against the status quo Content Canvas (design-system/content_canvas, black box) for the bench targets. Both opened from file:// in Chromium (Playwright) at a 1280x800 viewport; ccr applet with its frame at 988 px wide, status quo Board-Player at frame=988 (kits: Chapter-Kits, which draws the chapter's six kits). Times are from navigation start: firstDrawMs = first svg shape drawn in the board root; restMs = board drawn and no finite animation for two frames (kits: chapter page at rest plus the preset's click-to-rest; routed intents: the router build to rest). scriptMs and taskMs: CDP Performance ScriptDuration and TaskDuration at rest; heapAfterGc: CDP JSHeapUsedSize after a forced GC at rest. Each measure is the median of 1 runs (light). ccr is then played to the end, each learner step answered right through board.verbs.autoAnswer, and shot light and dark; the status quo end shots are the earlier captures in bench/status-quo.

Read the bytes column with care: the status quo has no per-board applet, so its number is the whole page a seat or player opens (Board-Player.html holds every reference board and the full runtime; Chapter-Kits.html the whole chapter). ccr's is a self-contained applet for that one board, tree-shaken.

## Per target

| target | sys | bytes | JS | data | first draw ms | rest ms | board nodes | heap (after GC) | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|---|
| target-option-states | ccr | 193.8 KB | 143.6 KB | 46.4 KB | 32 | 56 | 54 | 1872.2 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 97 | 136 | 44 | 4991.4 KB | 28 | 0 |
| target-zone-states | ccr | 205.2 KB | 155.9 KB | 45.2 KB | 40 | 72 | 22 | 1785.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 80 | 108 | 27 | 4875.5 KB | 24 | 0 |
| three-quarters-keyed | ccr | 194.7 KB | 147.6 KB | 44.5 KB | 27 | 50 | 47 | 1806.8 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 86 | 115 | 23 | 4843.1 KB | 27 | 1 |
| roti-in-quarters | ccr | 182.0 KB | 138.5 KB | 41.3 KB | 27 | 59 | 152 | 1772.6 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 108 | 43 | 4812.1 KB | 22 | 0 |
| cookies-one-dealt-group | ccr | 177.8 KB | 133.4 KB | 42.0 KB | 28 | 55 | 114 | 1831.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 82 | 111 | 71 | 4914.0 KB | 25 | 0 |
| mo-12-hundred-grid | ccr | 182.8 KB | 138.5 KB | 42.1 KB | 28 | 56 | 206 | 1776.9 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 99 | 109 | 4820.8 KB | 22 | 0 |
| question-and-answer-number-line | ccr | 213.5 KB | 164.0 KB | 46.6 KB | 31 | 63 | 81 | 1832.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 100 | 133 | 67 | 5082.4 KB | 29 | 0 |
| story-scene | ccr | 216.2 KB | 164.7 KB | 48.0 KB | 30 | 54 | 29 | 1808.7 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 88 | 116 | 121 | 5090.8 KB | 27 | 0 |
| claim-and-judge-fraction-chart | ccr | 182.1 KB | 131.9 KB | 46.1 KB | 34 | 63 | 158 | 1862.3 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 105 | 138 | 55 | 5153.8 KB | 34 | 0 |
| sequence-strip-odd-numbers | ccr | 178.7 KB | 132.1 KB | 42.5 KB | 25 | 49 | 45 | 1760.2 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 95 | 160 (preset 18) | 27 | 3393.0 KB | 25 | 0 |
| sequence-strip-rule-on-the-steps | ccr | 178.4 KB | 132.1 KB | 42.5 KB | 29 | 53 | 50 | 1760.3 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 93 | 165 (preset 18) | 23 | 3431.8 KB | 25 | 0 |
| growing-picture-squares-as-dots | ccr | 191.4 KB | 138.9 KB | 44.5 KB | 28 | 56 | 133 | 1861.6 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 88 | 172 (preset 29) | 96 | 3468.6 KB | 24 | 0 |
| cube-to-hexagon-side-4 | ccr | 187.6 KB | 139.7 KB | 44.4 KB | 31 | 53 | 115 | 1810.7 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 90 | 149 (preset 18) | 135 | 3380.9 KB | 24 | 0 |
| intent-i6 | ccr | 182.0 KB | 138.5 KB | 41.3 KB | 27 | 52 | 17 | 1723.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 96 | 167 | 12 | 5178.4 KB | 26 | 0 |
| intent-i10 | ccr | 166.3 KB | 125.3 KB | 39.1 KB | 30 | 55 | 29 | 1736.8 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 83 | 157 | 25 | 5027.5 KB | 24 | 0 |

## Totals and ratios

| | bytes | JS | data | first draw ms | rest ms | board nodes | heap | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|
| ccr | 2832.5 KB | 2124.7 KB | 656.6 KB | 447 | 846 | 1252 | 27000.1 KB | 15 | 0 |
| status quo | 40484.4 KB | 24443.2 KB | 11802.1 KB | 1337 | 2034 | 878 | 68464.0 KB | 386 | 1 |
| status quo / ccr | 14x | 12x | 18x | 3.0x | 2.4x | 0.7x | 2.5x | 26x | |

### Errors seen

- status quo three-quarters-keyed: fit-hit The smallest part the learner plays on answer is 52.4 board units; band:middle needs 56

## Discovery cost: bytes a seat reads to build a board

| path | what | bytes |
|---|---|---|
| status quo, widget path | content-canvas.needs.json | 13.9 KB |
| status quo, widget path | relay docs/APPLET-DESIGN-GUIDE.md (snapshot 2026-12-17) | 28.2 KB |
| **status quo, widget path** | **total** | **42.1 KB** |
| status quo, no widget fits | content-canvas.needs.json | 13.9 KB |
| status quo, no widget fits | content-canvas.plan.json | 319.5 KB |
| status quo, no widget fits | content-canvas.index.json | 19.8 KB |
| status quo, no widget fits | content-canvas.components.json | 761.8 KB |
| status quo, no widget fits | source/components/limits.json | 280.2 KB |
| status quo, no widget fits | source/guidance/08-content.html | 3.7 KB |
| status quo, no widget fits | source/guidance/07-diagrams.html | 2.6 KB |
| status quo, no widget fits | source/guidance/06-components.html | 56.4 KB |
| status quo, no widget fits | source/guidance/05-states.html | 40.8 KB |
| status quo, no widget fits | source/guidance/12-interaction.html | 107.5 KB |
| status quo, no widget fits | source/guidance/13-targets.html | 7.0 KB |
| status quo, no widget fits | source/guidance/02-layout.html | 20.1 KB |
| status quo, no widget fits | source/contracts/canvas-contract.json | 60.7 KB |
| status quo, no widget fits | relay docs/APPLET-DESIGN-GUIDE.md (snapshot 2026-12-17) | 28.2 KB |
| **status quo, no widget fits** | **total** | **1722.1 KB** |
| ccr, live answer | pointer (`node bin/ccr.mjs pointer`) | 8.5 KB |
| ccr, live answer | route (T1 need) (`node bin/ccr.mjs route '{"widget":"question-and-answer","object":"fraction.bar","grade":4}'`) | 2.4 KB |
| ccr, live answer | schema fraction.bar (`node bin/ccr.mjs schema fraction.bar`) | 4.0 KB |
| ccr, live answer | schema board (`node bin/ccr.mjs schema board`) | 17.9 KB |
| ccr, live answer | schema question-and-answer (whole widget) (`node bin/ccr.mjs schema question-and-answer`) | 6.0 KB |
| **ccr, typical** | **pointer + route + one type.variant schema** | **14.8 KB** |
| ccr, seat trial T1 | Grade 4: 2/5 strip shaded, pick the fraction from three options (question-and-answer) (3 check loops) | 36.6 KB read (87.1 KB returned) |
| ccr, seat trial T2 | Grade 6: place 3/4 on a 0-1 line in quarters; wrong-try hint 'count the jumps from 0' (2 check loops) | 10.0 KB read (12.6 KB returned) |
| ccr, seat trial T3 | Grade 5: 12 counters dealt into 3 equal groups; tap the group that is one third (6 check loops) | 12.8 KB read (31.5 KB returned) |
| ccr, seat trial T4 | Grade 7: claim 2/3 > 3/5, learner judges, then the fraction chart shows why (2 check loops) | 8.9 KB read (9.6 KB returned) |
| **ccr, seat trial** | **per task, orientation shared in** | **21.2 KB** |

- BUILD-GUIDE stage 4 phase study step 2, when a widget takes the need: needs.json whole, then the widget reference board and example mini are played (not bytes), then APPLET-DESIGN-GUIDE sections 1 to 9.
- Step 2 when no widget fits, as instructed: plan, needs, index, components.json and limits.json, the read files of concerns layout-library, interaction, interactive, content-components, data-maths-diagrams, model-library, then APPLET-DESIGN-GUIDE. plan.json is told to be read by group, so this is the upper bound of what the guide sends a seat to.
- On demand, not counted: content-canvas.vocabulary.json 1952.0 KB, source/components/component-specs.json 837.8 KB, source/components/routes.json 98.0 KB.
- Ratio: status quo widget path / ccr seat trial per task = 2.0x; no-widget path / ccr seat trial per task = 81x; no-widget path / ccr typical = 116x.
- Caveat: `schema question-and-answer` returns 6.0 KB (it inlines every fitting model schema); a seat that reads it whole pays that. The seat trial filtered it.

## Library size

| | code bytes | code lines | css bytes | data bytes | data lines | files | total bytes | total lines |
|---|---|---|---|---|---|---|---|---|
| status quo | 1636.5 KB | 8556 | 257.3 KB | 1545.0 KB | 55082 | 16 | 3438.8 KB | 65223 |
| ccr | 474.4 KB | 8450 | 0.0 KB | 227.7 KB | 6058 | 80 | 702.1 KB | 14508 |
| status quo / ccr | 3.4x | 1.0x | | 6.8x | | | 4.9x | 4.5x |

- Status quo: source/runtime canvas.js board.js router.js predicates.js; source/assets/canvas.css; source/components/*.json. canvas.js is a built file (1.5 MB); its lines are long.
- ccr: runtime/*.js, components/*/draw.js and card.json, base/*.json. Not counted above: router 32.4 KB, widgets 50.0 KB, packs 17.4 KB, profiles 3.3 KB.

## Files a contributor touches to add one component

Measured on `dot-field`, a component both systems have. grep -rlwF 'dot-field' over each repo (ccr without bench/ and study/): every file that names the component's id.

- Status quo: 29 files name it, 20 of them authored: `tools/limits.mjs`, `tools/gestures.mjs`, `tools/check-kits.mjs`, `tools/reference/catalogue.js`, `tools/reference/browser.js`, `source/guidance/12-interaction.html`, `source/contracts/canvas-contract.json`, `source/runtime/canvas.js`, `source/components/plan.json`, `source/components/limits.json`, `source/components/component-specs.json`, `source/components/parts.json`, `source/components/changes.json`, `source/manifest.json`, `source/assets/canvas.css`, `reference/kits/CBG08P1C01/chapter.json`, `reference/kits/CBG06P1C01/chapter.json`, `reference/kits/CBG06P1C01/TOKEN-PROPOSALS.md`, `reference/kits/CBG06P1C01/growing-picture.kit.js`, `reference/kits/CBG06P1C01/growing-picture.kit.json`; the rest generated: `content-canvas.components.json`, `Board-Player.html`, `content-canvas.index.json`, `content-canvas.plan.json`, `Interaction-Catalogue.html`, `content-canvas.vocabulary.json`, `Chapter-Kits.html`, `Content-Canvas.html`, `Vocabulary.html`. study/intent-system-routing.md: a component is spread across plan, component-specs, limits, routes serves, parts, vocabulary; its code is in canvas.js and canvas.css; then 9 generators regenerate the root files and pages.
- ccr: the component is one folder of 2 files (`components/dot-field/card.json`, `components/dot-field/draw.js`); 32 files in the repo name it in all: `runtime/board.js`, `spec/motion-reference.md`, `spec/component-reference.md`, `spec/motion-reference.json`, `README.md`, `packs/chapters/CBG06P1C01/chapter.json`, `packs/chapters/CBG06P1C01/presets/growing-picture-squares-as-dots.json`, `components/counting/card.json`, `components/README.md`, `components/sequence/card.json`, `components/dot-field/card.json`, `components/dot-field/draw.js`, `taxonomy/status-quo-ids.json`, `check/out/full/dot-field-growing-squares/report.json`, `check/out/full/dot-field-square/report.json`, `check/out/full.log`, `check/out/ex/dot-field-growing-squares/report.json`, `check/out/ex/dot-field-square/report.json`, `check/out/all/dot-field-growing-squares/report.json`, `check/out/all/dot-field-square/report.json`, `check/out/before/results.json`, `check/out/ex2/dot-field-growing-squares/report.json`, `check/examples/dot-field-square.json`, `check/examples/dot-field-growing-squares.json`, `check/tests.mjs`, `base/verbs.json`, `base/type.json`, `widgets/growing-picture/widget.json`, `widgets/growing-picture/boards/squares-as-dots.json`, `widgets/sequence-strip/widget.json`, `widgets/claim-and-judge/widget.json`, `widgets/question-and-answer/widget.json`.

## Side by side, end state

Columns: status quo light, ccr light, status quo dark, ccr dark (kits: the status quo stage crop).

![sheet-1.png](sheet-1.png)

![sheet-2.png](sheet-2.png)

![sheet-3.png](sheet-3.png)

![sheet-4.png](sheet-4.png)

## Where ccr's teaching picture is worse

<!-- verdicts -->
Re-judged on 17 Dec (final round) by looking at every row of sheet-1 to sheet-4 and at the ccr end shots at full size (story-scene, cube-to-hexagon-side-4, growing-picture-squares-as-dots, intent-i6, target-option-states, intent-i10). This is how a learner would see the end state. Both systems play their own spec, so content differences are named too.

**Headline (median of 3 runs, 15 targets, status quo / ccr):**
- Speed and memory: first draw 2.9x, rest 2.3x, script 22x, heap 2.6x.
- Size: bytes 15x, JS 13x, data 18x.
- Board nodes: 0.7x, so ccr draws more nodes.
- Errors: ccr 0, status quo 1.

**ccr still worse:**
- **Board nodes (all targets):** ccr draws more DOM nodes than the status quo in 12 of 15 targets. The gap is about 3x on roti-in-quarters (152 vs 43) and claim-and-judge-fraction-chart (157 vs 55), and about 2x on mo-12-hundred-grid (206 vs 109). Rest time is still 2.3x faster.
- **intent-i10, slightly worse:**
  - The stage labels 1, 2, 3, 4 are smaller than the status quo's: 16 board units, about 17 px at 988, against about 24 px.
  - In this round, dot-field labels and notes take `ctx.modelText()`. Their line height and gap scale with it, and every dot-field spec renders with 0 errors.
  - modelText is the label step (16), the same size as the old `--ccr-type-label`, so the drawn size did not change. Making the labels bigger needs a larger modelText role or a dot-field-specific step.
  - The status quo also frames the model with a hue outline. The 4th box is empty in both.
- **intent-i6, slightly worse:** the 3/4 label under the wide bar is at the label step, which is small next to a 760 px bar. The status quo's is a little larger.
- **target-option-states, about even:** "one third" sits under the options rather than at the board foot, because the Practice Check zone keeps its place.

**Now even (were worse in the last report):**
- **story-scene:** the box is drawn as four 12-sweet packs with the first pack's sweets shown. The working boxes (1/4 x Total = 12, Total = 12 x 4 = 48, the answer box) and the "A quarter of the sweets = 12 sweets" fact are back. The earlier verdict (vertical tape, bullet list) is out of date.
- **cube-to-hexagon-side-4:** the cube and the hexagon of dots now take the top half of the stage (about 190 px), with "27 cubes left" and "37 dots" under them. The strip and the sum sit below. The "80 px" verdict is out of date.
- **growing-picture-squares-as-dots:** the closing sum 1 + 3 + 5 + 7 + 9 = 25 = 5 times 5 is shown under the strip. The claim is said at the top and in the line, as in the status quo (top and Max line).
- **three-quarters-keyed:** 3/4 is shown once, in the keyed box. The status quo puts the key beside the bar; ccr puts it under the bar.

**Even or ccr better:**
- target-zone-states: ccr shows the chosen quarter judged.
- roti-in-quarters: plainer roti, with the judged part marked.
- cookies-one-dealt-group: the right group is framed green.
- mo-12-hundred-grid.
- question-and-answer-number-line: stacked fractions.
- claim-and-judge-fraction-chart: the chart is a little smaller.
- sequence-strip-odd-numbers and sequence-strip-rule-on-the-steps: in the sheets the ccr strip draws smaller than the status quo's stage crop, because that crop zooms the kit.

**Across all ccr boards:**
- The host draws the board panel and the player bar in both themes.
- Model words (fraction, number-line and now dot-field labels) land at the label step (16/700).
- Remaining text gap: the status quo embeds Roboto. ccr names Roboto but falls back to Helvetica Neue here, which reads slightly smaller and lighter.

## Seat trial 2 (after the tooling fixes)

There are four new needs (U1 to U4). The tools are the same: `bin/ccr.mjs` and `mcp/server.mjs` only. Details are in `bench/seat-trial-2/README.md` and `log.json`. Trial 1 is the T1 to T4 rows above.

| | trial 1 | trial 2 |
|---|---|---|
| bytes read, all tasks + orientation | 76.6 KB | 57.8 KB |
| bytes read per task (avg) | 17.1 KB | 11.0 KB |
| check iterations | 13 | 16 |
| render errors in final specs | 1 | 7 (U3) |
| boards that teach the need at 988 | 4 of 4 | 3 of 4 |
| error fixes judged exact | 2 of 4 | 5 of 7 |

- **Worked:**
  - Widget errors now name the hole and the limit.
  - Raw route returns a learner step skeleton with its answer shape and binds the numbers.
  - check:answer-shape exists.
  - Multi-word find works.
- **Defects found:**
  - counting.groups overflows its slot: U3's 5 groups of 3 draw off the board at 988, and inside-slot is still render-only.
  - `check --render` is skipped silently and still returns ok: true.
  - A guessed `hop` move passes and draws one -1/4 hop that lands on the answer before the ask.
  - Route proposes `{count: 3}`, which check refuses.
  - The sequence-strip `asks` hole can never pass: the widget forces moment model.
  - No check catches labels colliding inside a model, and a small focus model does not trip focus-fills.
  - The notation check skips `worked`.
- **Still open:**
  - Route has no free-text need field.
  - `bundle` stdout is still about 3.3 KB.
  - Cards do not list answer shapes or move args.

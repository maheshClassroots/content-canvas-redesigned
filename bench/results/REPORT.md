# Bench: ccr against the status quo Content Canvas

Measured 2026-12-17 16:22 UTC by `bench/tools/compare.mjs`, median of 3 runs. Raw numbers: `results.json`.

How: ccr (content-canvas-redesigned) against the status quo Content Canvas (design-system/content_canvas, black box) for the bench targets. Both opened from file:// in Chromium (Playwright) at a 1280x800 viewport; ccr applet with its frame at 988 px wide, status quo Board-Player at frame=988 (kits: Chapter-Kits, which draws the chapter's six kits). Times are from navigation start: firstDrawMs = first svg shape drawn in the board root; restMs = board drawn and no finite animation for two frames (kits: chapter page at rest plus the preset's click-to-rest; routed intents: the router build to rest). scriptMs and taskMs: CDP Performance ScriptDuration and TaskDuration at rest; heapAfterGc: CDP JSHeapUsedSize after a forced GC at rest. Each measure is the median of 3 runs (light). ccr is then played to the end, each learner step answered right through board.verbs.autoAnswer, and shot light and dark; the status quo end shots are the earlier captures in bench/status-quo.

Read the bytes column with care: the status quo has no per-board applet, so its number is the whole page a seat or player opens (Board-Player.html holds every reference board and the full runtime; Chapter-Kits.html the whole chapter). ccr's is a self-contained applet for that one board, tree-shaken.

## Per target

| target | sys | bytes | JS | data | first draw ms | rest ms | board nodes | heap (after GC) | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|---|
| target-option-states | ccr | 182.8 KB | 130.8 KB | 48.1 KB | 30 | 58 | 54 | 1823.5 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 106 | 44 | 4991.5 KB | 23 | 0 |
| target-zone-states | ccr | 190.3 KB | 141.0 KB | 45.2 KB | 22 | 52 | 22 | 1743.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 73 | 96 | 27 | 4875.3 KB | 21 | 0 |
| three-quarters-keyed | ccr | 181.2 KB | 132.6 KB | 46.0 KB | 29 | 56 | 46 | 1772.1 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 106 | 23 | 4843.0 KB | 21 | 1 |
| roti-in-quarters | ccr | 167.3 KB | 123.4 KB | 41.7 KB | 23 | 48 | 152 | 1734.7 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 71 | 96 | 43 | 4812.0 KB | 20 | 0 |
| cookies-one-dealt-group | ccr | 162.1 KB | 117.7 KB | 42.0 KB | 26 | 57 | 114 | 1753.6 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 71 | 98 | 71 | 4914.6 KB | 21 | 0 |
| mo-12-hundred-grid | ccr | 168.2 KB | 123.4 KB | 42.4 KB | 28 | 54 | 206 | 1740.1 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 71 | 97 | 109 | 4820.8 KB | 20 | 0 |
| question-and-answer-number-line | ccr | 203.2 KB | 151.2 KB | 49.1 KB | 30 | 59 | 80 | 1799.2 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 80 | 106 | 67 | 5082.6 KB | 24 | 0 |
| story-scene | ccr | 201.2 KB | 149.8 KB | 48.0 KB | 26 | 52 | 28 | 1774.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 78 | 106 | 121 | 5090.8 KB | 24 | 0 |
| claim-and-judge-fraction-chart | ccr | 168.3 KB | 117.1 KB | 47.2 KB | 30 | 55 | 157 | 1803.2 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 81 | 107 | 55 | 5153.8 KB | 27 | 0 |
| sequence-strip-odd-numbers | ccr | 163.8 KB | 117.2 KB | 42.5 KB | 26 | 54 | 45 | 1722.7 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 84 | 150 (preset 20) | 27 | 3392.8 KB | 22 | 0 |
| sequence-strip-rule-on-the-steps | ccr | 163.4 KB | 117.2 KB | 42.5 KB | 28 | 56 | 50 | 1722.9 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 84 | 151 (preset 17) | 23 | 3431.5 KB | 23 | 0 |
| growing-picture-squares-as-dots | ccr | 176.9 KB | 123.7 KB | 45.1 KB | 29 | 53 | 133 | 1817.0 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 84 | 160 (preset 29) | 96 | 3468.6 KB | 24 | 0 |
| cube-to-hexagon-side-4 | ccr | 173.0 KB | 124.9 KB | 44.6 KB | 29 | 55 | 114 | 1774.1 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 84 | 147 (preset 19) | 135 | 3380.9 KB | 23 | 0 |
| intent-i6 | ccr | 169.5 KB | 125.6 KB | 41.7 KB | 28 | 55 | 17 | 1694.5 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 145 | 12 | 5178.4 KB | 21 | 0 |
| intent-i10 | ccr | 153.4 KB | 112.3 KB | 39.1 KB | 25 | 51 | 29 | 1702.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 76 | 145 | 25 | 5027.6 KB | 21 | 0 |

## Totals and ratios

| | bytes | JS | data | first draw ms | rest ms | board nodes | heap | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|
| ccr | 2624.5 KB | 1908.0 KB | 665.1 KB | 409 | 815 | 1247 | 26376.5 KB | 15 | 0 |
| status quo | 40484.4 KB | 24443.2 KB | 11802.1 KB | 1168 | 1816 | 878 | 68464.1 KB | 335 | 1 |
| status quo / ccr | 15x | 13x | 18x | 2.9x | 2.2x | 0.7x | 2.6x | 22x | |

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
| ccr, live answer | pointer (`node bin/ccr.mjs pointer`) | 8.1 KB |
| ccr, live answer | route (T1 need) (`node bin/ccr.mjs route '{"widget":"question-and-answer","object":"fraction.bar","grade":4}'`) | 2.3 KB |
| ccr, live answer | schema fraction.bar (`node bin/ccr.mjs schema fraction.bar`) | 4.0 KB |
| ccr, live answer | schema board (`node bin/ccr.mjs schema board`) | 15.9 KB |
| ccr, live answer | schema question-and-answer (whole widget) (`node bin/ccr.mjs schema question-and-answer`) | 6.0 KB |
| **ccr, typical** | **pointer + route + one type.variant schema** | **14.4 KB** |
| ccr, seat trial T1 | Grade 4: 2/5 strip shaded, pick the fraction from three options (question-and-answer) (3 check loops) | 36.6 KB read (87.1 KB returned) |
| ccr, seat trial T2 | Grade 6: place 3/4 on a 0-1 line in quarters; wrong-try hint 'count the jumps from 0' (2 check loops) | 10.0 KB read (12.6 KB returned) |
| ccr, seat trial T3 | Grade 5: 12 counters dealt into 3 equal groups; tap the group that is one third (6 check loops) | 12.8 KB read (31.5 KB returned) |
| ccr, seat trial T4 | Grade 7: claim 2/3 > 3/5, learner judges, then the fraction chart shows why (2 check loops) | 8.9 KB read (9.6 KB returned) |
| **ccr, seat trial** | **per task, orientation shared in** | **21.2 KB** |

- BUILD-GUIDE stage 4 phase study step 2, when a widget takes the need: needs.json whole, then the widget reference board and example mini are played (not bytes), then APPLET-DESIGN-GUIDE sections 1 to 9.
- Step 2 when no widget fits, as instructed: plan, needs, index, components.json and limits.json, the read files of concerns layout-library, interaction, interactive, content-components, data-maths-diagrams, model-library, then APPLET-DESIGN-GUIDE. plan.json is told to be read by group, so this is the upper bound of what the guide sends a seat to.
- On demand, not counted: content-canvas.vocabulary.json 1952.0 KB, source/components/component-specs.json 837.8 KB, source/components/routes.json 98.0 KB.
- Ratio: status quo widget path / ccr seat trial per task = 2.0x; no-widget path / ccr seat trial per task = 81x; no-widget path / ccr typical = 119x.
- Caveat: `schema question-and-answer` returns 6.0 KB (it inlines every fitting model schema); a seat that reads it whole pays that. The seat trial filtered it.

## Library size

| | code bytes | code lines | css bytes | data bytes | data lines | files | total bytes | total lines |
|---|---|---|---|---|---|---|---|---|
| status quo | 1636.5 KB | 8556 | 257.3 KB | 1545.0 KB | 55082 | 16 | 3438.8 KB | 65223 |
| ccr | 441.5 KB | 7951 | 0.0 KB | 237.6 KB | 6573 | 79 | 679.1 KB | 14524 |
| status quo / ccr | 3.7x | 1.1x | | 6.5x | | | 5.1x | 4.5x |

- Status quo: source/runtime canvas.js board.js router.js predicates.js; source/assets/canvas.css; source/components/*.json. canvas.js is a built file (1.5 MB); its lines are long.
- ccr: runtime/*.js, components/*/draw.js and card.json, base/*.json. Not counted above: router 32.0 KB, widgets 50.2 KB, packs 17.4 KB, profiles 3.3 KB.

## Files a contributor touches to add one component

Measured on `dot-field`, a component both systems have. grep -rlwF 'dot-field' over each repo (ccr without bench/ and study/): every file that names the component's id.

- Status quo: 29 files name it, 20 of them authored: `tools/limits.mjs`, `tools/gestures.mjs`, `tools/check-kits.mjs`, `tools/reference/catalogue.js`, `tools/reference/browser.js`, `source/guidance/12-interaction.html`, `source/contracts/canvas-contract.json`, `source/runtime/canvas.js`, `source/components/plan.json`, `source/components/limits.json`, `source/components/component-specs.json`, `source/components/parts.json`, `source/components/changes.json`, `source/manifest.json`, `source/assets/canvas.css`, `reference/kits/CBG08P1C01/chapter.json`, `reference/kits/CBG06P1C01/chapter.json`, `reference/kits/CBG06P1C01/TOKEN-PROPOSALS.md`, `reference/kits/CBG06P1C01/growing-picture.kit.js`, `reference/kits/CBG06P1C01/growing-picture.kit.json`; the rest generated: `content-canvas.components.json`, `Board-Player.html`, `content-canvas.index.json`, `content-canvas.plan.json`, `Interaction-Catalogue.html`, `content-canvas.vocabulary.json`, `Chapter-Kits.html`, `Content-Canvas.html`, `Vocabulary.html`. study/intent-system-routing.md: a component is spread across plan, component-specs, limits, routes serves, parts, vocabulary; its code is in canvas.js and canvas.css; then 9 generators regenerate the root files and pages.
- ccr: the component is one folder of 2 files (`components/dot-field/card.json`, `components/dot-field/draw.js`); 22 files in the repo name it in all: `runtime/board.js`, `spec/motion-reference.md`, `spec/component-reference.md`, `spec/motion-reference.json`, `README.md`, `packs/chapters/CBG06P1C01/chapter.json`, `packs/chapters/CBG06P1C01/presets/growing-picture-squares-as-dots.json`, `components/counting/card.json`, `components/README.md`, `components/sequence/card.json`, `components/dot-field/card.json`, `components/dot-field/draw.js`, `taxonomy/status-quo-ids.json`, `check/examples/dot-field-square.json`, `check/examples/dot-field-growing-squares.json`, `base/verbs.json`, `base/type.json`, `widgets/growing-picture/widget.json`, `widgets/growing-picture/boards/squares-as-dots.json`, `widgets/sequence-strip/widget.json`, `widgets/claim-and-judge/widget.json`, `widgets/question-and-answer/widget.json`.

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

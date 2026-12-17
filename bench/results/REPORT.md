# Bench: ccr against the status quo Content Canvas

Measured 2026-12-17 15:53 UTC by `bench/tools/compare.mjs`, median of 1 runs. Raw numbers: `results.json`.

How: ccr (content-canvas-redesigned) against the status quo Content Canvas (design-system/content_canvas, black box) for the bench targets. Both opened from file:// in Chromium (Playwright) at a 1280x800 viewport; ccr applet with its frame at 988 px wide, status quo Board-Player at frame=988 (kits: Chapter-Kits, which draws the chapter's six kits). Times are from navigation start: firstDrawMs = first svg shape drawn in the board root; restMs = board drawn and no finite animation for two frames (kits: chapter page at rest plus the preset's click-to-rest; routed intents: the router build to rest). scriptMs and taskMs: CDP Performance ScriptDuration and TaskDuration at rest; heapAfterGc: CDP JSHeapUsedSize after a forced GC at rest. Each measure is the median of 1 runs (light). ccr is then played to the end, each learner step answered right through board.verbs.autoAnswer, and shot light and dark; the status quo end shots are the earlier captures in bench/status-quo.

Read the bytes column with care: the status quo has no per-board applet, so its number is the whole page a seat or player opens (Board-Player.html holds every reference board and the full runtime; Chapter-Kits.html the whole chapter). ccr's is a self-contained applet for that one board, tree-shaken.

## Per target

| target | sys | bytes | JS | data | first draw ms | rest ms | board nodes | heap (after GC) | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|---|
| target-option-states | ccr | 180.6 KB | 128.6 KB | 48.1 KB | 26 | 51 | 54 | 1820.5 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 84 | 115 | 44 | 4991.3 KB | 24 | 0 |
| target-zone-states | ccr | 190.3 KB | 141.0 KB | 45.2 KB | 24 | 57 | 22 | 1743.0 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 73 | 104 | 27 | 4875.4 KB | 21 | 0 |
| three-quarters-keyed | ccr | 181.2 KB | 132.6 KB | 46.0 KB | 23 | 49 | 46 | 1772.1 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 80 | 108 | 23 | 4843.1 KB | 22 | 1 |
| roti-in-quarters | ccr | 167.3 KB | 123.4 KB | 41.7 KB | 21 | 52 | 152 | 1734.7 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 75 | 100 | 43 | 4812.0 KB | 21 | 0 |
| cookies-one-dealt-group | ccr | 162.1 KB | 117.7 KB | 42.0 KB | 22 | 49 | 114 | 1753.6 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 77 | 102 | 71 | 4915.0 KB | 22 | 0 |
| mo-12-hundred-grid | ccr | 168.2 KB | 123.4 KB | 42.4 KB | 26 | 57 | 206 | 1740.1 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 74 | 105 | 109 | 4820.8 KB | 21 | 0 |
| question-and-answer-number-line | ccr | 200.1 KB | 149.2 KB | 47.9 KB | 26 | 52 | 80 | 1792.9 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 81 | 111 | 67 | 5083.0 KB | 23 | 0 |
| story-scene | ccr | 191.8 KB | 142.2 KB | 46.2 KB | 25 | 56 | 29 | 1777.8 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 79 | 106 | 121 | 5090.8 KB | 24 | 0 |
| claim-and-judge-fraction-chart | ccr | 168.3 KB | 117.1 KB | 47.2 KB | 26 | 53 | 157 | 1803.2 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 84 | 113 | 55 | 5153.8 KB | 27 | 0 |
| sequence-strip-odd-numbers | ccr | 155.1 KB | 109.4 KB | 41.9 KB | 25 | 49 | 36 | 1711.4 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 86 | 148 (preset 18) | 27 | 3392.7 KB | 22 | 0 |
| sequence-strip-rule-on-the-steps | ccr | 154.9 KB | 109.4 KB | 41.9 KB | 22 | 48 | 50 | 1712.6 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 90 | 159 (preset 18) | 23 | 3431.5 KB | 25 | 0 |
| growing-picture-squares-as-dots | ccr | 168.2 KB | 115.8 KB | 44.5 KB | 26 | 55 | 119 | 1803.3 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 92 | 168 (preset 28) | 96 | 3468.6 KB | 26 | 0 |
| cube-to-hexagon-side-4 | ccr | 165.3 KB | 114.7 KB | 46.9 KB | 24 | 50 | 125 | 1798.5 KB | 1 | 0 |
| | status quo | 2089.0 KB | 1590.2 KB | 158.2 KB | 91 | 160 (preset 18) | 135 | 3380.9 KB | 25 | 0 |
| intent-i6 | ccr | 167.3 KB | 123.4 KB | 41.7 KB | 22 | 47 | 17 | 1689.6 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 78 | 147 | 12 | 5178.6 KB | 21 | 0 |
| intent-i10 | ccr | 151.0 KB | 110.0 KB | 39.0 KB | 22 | 54 | 29 | 1698.5 KB | 1 | 0 |
| | status quo | 2920.8 KB | 1643.8 KB | 1015.4 KB | 78 | 145 | 25 | 5027.6 KB | 21 | 0 |

## Totals and ratios

| | bytes | JS | data | first draw ms | rest ms | board nodes | heap | script ms | errors |
|---|---|---|---|---|---|---|---|---|---|
| ccr | 2571.6 KB | 1858.1 KB | 662.6 KB | 360 | 779 | 1236 | 26351.8 KB | 15 | 0 |
| status quo | 40484.4 KB | 24443.2 KB | 11802.1 KB | 1222 | 1891 | 878 | 68465.1 KB | 345 | 1 |
| status quo / ccr | 16x | 13x | 18x | 3.4x | 2.4x | 0.7x | 2.6x | 23x | |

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
| ccr, live answer | route (T1 need) (`node bin/ccr.mjs route '{"widget":"question-and-answer","object":"fraction.bar","grade":4}'`) | 2.2 KB |
| ccr, live answer | schema fraction.bar (`node bin/ccr.mjs schema fraction.bar`) | 3.5 KB |
| ccr, live answer | schema board (`node bin/ccr.mjs schema board`) | 15.9 KB |
| ccr, live answer | schema question-and-answer (whole widget) (`node bin/ccr.mjs schema question-and-answer`) | 5.7 KB |
| **ccr, typical** | **pointer + route + one type.variant schema** | **13.8 KB** |
| ccr, seat trial T1 | Grade 4: 2/5 strip shaded, pick the fraction from three options (question-and-answer) (3 check loops) | 36.6 KB read (87.1 KB returned) |
| ccr, seat trial T2 | Grade 6: place 3/4 on a 0-1 line in quarters; wrong-try hint 'count the jumps from 0' (2 check loops) | 10.0 KB read (12.6 KB returned) |
| ccr, seat trial T3 | Grade 5: 12 counters dealt into 3 equal groups; tap the group that is one third (6 check loops) | 12.8 KB read (31.5 KB returned) |
| ccr, seat trial T4 | Grade 7: claim 2/3 > 3/5, learner judges, then the fraction chart shows why (2 check loops) | 8.9 KB read (9.6 KB returned) |
| **ccr, seat trial** | **per task, orientation shared in** | **21.2 KB** |

- BUILD-GUIDE stage 4 phase study step 2, when a widget takes the need: needs.json whole, then the widget reference board and example mini are played (not bytes), then APPLET-DESIGN-GUIDE sections 1 to 9.
- Step 2 when no widget fits, as instructed: plan, needs, index, components.json and limits.json, the read files of concerns layout-library, interaction, interactive, content-components, data-maths-diagrams, model-library, then APPLET-DESIGN-GUIDE. plan.json is told to be read by group, so this is the upper bound of what the guide sends a seat to.
- On demand, not counted: content-canvas.vocabulary.json 1952.0 KB, source/components/component-specs.json 837.8 KB, source/components/routes.json 98.0 KB.
- Ratio: status quo widget path / ccr seat trial per task = 2.0x; no-widget path / ccr seat trial per task = 81x; no-widget path / ccr typical = 125x.
- Caveat: `schema question-and-answer` returns 5.7 KB (it inlines every fitting model schema); a seat that reads it whole pays that. The seat trial filtered it.

## Library size

| | code bytes | code lines | css bytes | data bytes | data lines | files | total bytes | total lines |
|---|---|---|---|---|---|---|---|---|
| status quo | 1636.5 KB | 8556 | 257.3 KB | 1545.0 KB | 55082 | 16 | 3438.8 KB | 65223 |
| ccr | 429.8 KB | 7778 | 0.0 KB | 235.0 KB | 6539 | 79 | 664.9 KB | 14317 |
| status quo / ccr | 3.8x | 1.1x | | 6.6x | | | 5.2x | 4.6x |

- Status quo: source/runtime canvas.js board.js router.js predicates.js; source/assets/canvas.css; source/components/*.json. canvas.js is a built file (1.5 MB); its lines are long.
- ccr: runtime/*.js, components/*/draw.js and card.json, base/*.json. Not counted above: router 21.1 KB, widgets 49.9 KB, packs 17.4 KB, profiles 3.3 KB.

## Files a contributor touches to add one component

Measured on `dot-field`, a component both systems have. grep -rlwF 'dot-field' over each repo (ccr without bench/ and study/): every file that names the component's id.

- Status quo: 29 files name it, 20 of them authored: `tools/limits.mjs`, `tools/gestures.mjs`, `tools/check-kits.mjs`, `tools/reference/catalogue.js`, `tools/reference/browser.js`, `source/guidance/12-interaction.html`, `source/contracts/canvas-contract.json`, `source/runtime/canvas.js`, `source/components/plan.json`, `source/components/limits.json`, `source/components/component-specs.json`, `source/components/parts.json`, `source/components/changes.json`, `source/manifest.json`, `source/assets/canvas.css`, `reference/kits/CBG08P1C01/chapter.json`, `reference/kits/CBG06P1C01/chapter.json`, `reference/kits/CBG06P1C01/TOKEN-PROPOSALS.md`, `reference/kits/CBG06P1C01/growing-picture.kit.js`, `reference/kits/CBG06P1C01/growing-picture.kit.json`; the rest generated: `content-canvas.components.json`, `Board-Player.html`, `content-canvas.index.json`, `content-canvas.plan.json`, `Interaction-Catalogue.html`, `content-canvas.vocabulary.json`, `Chapter-Kits.html`, `Content-Canvas.html`, `Vocabulary.html`. study/intent-system-routing.md: a component is spread across plan, component-specs, limits, routes serves, parts, vocabulary; its code is in canvas.js and canvas.css; then 9 generators regenerate the root files and pages.
- ccr: the component is one folder of 2 files (`components/dot-field/card.json`, `components/dot-field/draw.js`); 19 files in the repo name it in all: `spec/motion-reference.md`, `spec/component-reference.md`, `spec/motion-reference.json`, `packs/chapters/CBG06P1C01/chapter.json`, `packs/chapters/CBG06P1C01/presets/growing-picture-squares-as-dots.json`, `components/counting/card.json`, `components/README.md`, `components/sequence/card.json`, `components/dot-field/card.json`, `components/dot-field/draw.js`, `taxonomy/status-quo-ids.json`, `check/examples/dot-field-square.json`, `check/examples/dot-field-growing-squares.json`, `base/verbs.json`, `widgets/growing-picture/widget.json`, `widgets/growing-picture/boards/squares-as-dots.json`, `widgets/sequence-strip/widget.json`, `widgets/claim-and-judge/widget.json`, `widgets/question-and-answer/widget.json`.

## Side by side, end state

Columns: status quo light, ccr light, status quo dark, ccr dark (kits: the status quo stage crop).

![sheet-1.png](sheet-1.png)

![sheet-2.png](sheet-2.png)

![sheet-3.png](sheet-3.png)

![sheet-4.png](sheet-4.png)

## Where ccr's teaching picture is worse

<!-- verdicts -->
Looked at every row of the sheets (and the ccr end shots at full size). Judged as a learner would see the end state; both systems play their own spec, so content differences are named too.

**ccr worse:**
- **cube-to-hexagon-side-4** - clearly worse. The cube and the hexagon of dots, the picture the idea rests on, are drawn about 80 px tall at the top of the board; the status quo gives them most of the stage. The number strip below dominates instead.
- **story-scene** - worse. The concrete picture (a box of sweets drawn as twelve-sweet packs) is replaced by a vertical tape; the header "A box of sweets" floats alone at top right, far from the tape; "12 sweets" is written on every part and again on the brace; the green key-idea note sits low-left, detached. The status quo's working boxes (1/4 x Total = 12, Total = 12 x 4 = 48 with the answer box) become a plain bullet list.
- **target-option-states** - now about even (look pass 17 Dec). The bars draw at about 225 px wide (their unit), centred in their slots, and the spent Check leaves once the last question is solved. Still different: "one third" sits under the options rather than at the board foot, because the Practice Check zone keeps its place.
- **growing-picture-squares-as-dots** - somewhat worse. The closing sum (1 + 3 + 5 + 7 + 9 = 25 = 5 x 5) is gone, so the end state does not show the odd numbers adding to the square; the claim text is said twice (top and line).
- **three-quarters-keyed** - now about even (look pass 17 Dec). 3/4 is shown once, in the keyed box, which is drawn at the input size (about 95 px); the bar fills its slot. The status quo puts the key beside the bar, ccr under it.

**Even or ccr better:** target-zone-states (ccr shows the chosen quarter judged; the status quo end shows none), roti-in-quarters (plainer roti, judged part marked), cookies-one-dealt-group (the right group framed green), mo-12-hundred-grid, question-and-answer-number-line (stacked fractions), claim-and-judge-fraction-chart (chart a little smaller), sequence-strip-odd-numbers, sequence-strip-rule-on-the-steps, intent-i6, intent-i10 (dot labels small, the 4th box empty in both).

**Across all ccr boards:** since the look pass of 17 Dec the host draws the board panel (room surface, radius 16, a 1 px line edge, the page colour around it) in both themes, and a player bar under it (Back, step dots, Step n of N, Start over, Play to the end, Next). Model words (fraction and number-line labels) land at the label step (16/700) after the model scale, and captions are 16/700 as the status quo label. Remaining text gap: the status quo embeds Roboto; ccr names it but falls back to Helvetica Neue here, which reads slightly smaller and lighter at the same size. The story-scene and kit rows (other builder) were not re-shot in this pass.

# Upstream sync log

ccr follows the intent of the current Content Canvas (`classrootsedu/journey_studio_mcpiser`, `sources/content_canvas`), never its code (CHARTER clean-room rule 1). Each sync reads the upstream change log (`source/components/changes.json`) and commit messages since the last synced commit, and decides each change: synced, already held, recorded for when the component is built, or not Canvas design.

| Sync | Upstream range | Date |
|---|---|---|
| Study baseline | up to `c16b8849` (Canvas 2.5.0; includes #889 to #893) | 17 Dec 2026 |
| Sync 1 | `c16b8849..c1d7d072` (38 commits, through #906) | 21 Dec 2026 |

**The next sync starts from `c1d7d072`.**

## Sync 1 (c16b8849..c1d7d072)

### Synced

| Upstream | ccr |
|---|---|
| #906 numpad: put in is the primary button; remove is a number key with its x in the base violet; neither wears a verdict tint | pad: put in already rested as the primary key and no key took a verdict; remove's x now takes `--h-base` (faint when disabled or muted) |
| fraction circle holds up to 16 wholes; past 4 they stand in rows, every circle the same size (Books G5 M06) | fraction: `wholes` max 16; a circle lays out in rows of 4, the last row centred; a bar keeps 4 stacked and 6 in a row (`rule:fraction-wholes`) |
| fraction bar: a kept before copy (up to 2, same length and edge), and group (2/6 in twos is 1/3) (Books G5 M02) | fraction bar: own move `group { by, keep }`. The score lines that go fade, the shaded amount stays, and with `keep` the bar as it was rises to stand over it (part `before`). The kept bars are an end value, not a menu entry, so the `fraction.bar` schema stays under 4 KB. Example `fraction-bar-group` |
| Fraction chart: a dot half way along a piece, with a name under it (Books G5 M08) | fraction-chart: `dots: [{ row, at, label }]`; `at` counts pieces and snaps to a half; a named dot gives its row a band for the name. Parts `dot`, `dot-label`; verb `pick` (`base/verbs.json` by `fraction-chart`); a clear tap disc the band's hit size across; `rule:chart-dots`. The rule language gains `each(list, 'field')`, and `min`/`max` take a list |
| #904 Typography, #905 Roboto (Canvas 2.5 section 04) | already synced as T1 and T2 (`f7fd401`) |
| #903 interaction hints from primitives (hintHand, tapRipple, ghostHint) | already held: M7 (`base/hints.json`, `runtime/hint.js`) |

### Already held (checked, no change)

- **A quick tap during a fill is never lost** (Shade e46b5185; Board 3c8c74a7, 8c5ffdbe; Books G5 M06 A03). With real pointer clicks at full motion, three shades on a quarter bar 400, 60 and 15 ms apart all count, and the step ends judged once.
- **Shaded parts read on a dark board** (57e40ef7). Shaded fraction parts pass the contrast checks in dark.

### Recorded for when the component is built

| Upstream | Waits for |
|---|---|
| Fraction chart: circles side by side (`lay: row`) carry their names under them | a circle lay on fraction-chart (ccr's chart has rows of bars only) |
| fraction repeat: past four copies, a run takes the time of four | a repeat move (none in ccr yet) |
| Unit grid inside a shape: hairlines (0.6, muted, 22%), no grid line under a cut or the outline, and cuts over a grid solid at 2.25 (0f55dc92, #894) | a unit grid in `fraction.shape` or a `figure.cut-shape` |
| unit-walk line wraps so its ticks keep 44 apart (905efd7a, bc0cf305) | unit-walk (not built) |
| reference-compare pair: each fraction's wholes under its card (1d854827) | reference-compare (not built) |

### Not Canvas design (no action)

Chapter kits and Posted kits pages (#896, f6ea2909, 504a8e46, 58b7f694, 0823e108, b18dc9a7), tropes (#897 to #902), and BUILD-GUIDE lint (cef92df9). These are the relay's and the kit tools' pages, not the design system.

# Orchestrator rulings (binding for builders)

These rulings settle questions the reference files left open. They are dated 17 Dec 2026.

## Visual

| # | Ruling |
|---|---|
| V1 | **The supporting-referent role is orange,** as `role:support`, which replaces `role:attention`. Gold is only the "look now" signal (attention overlay, highlight), one per step. The claim card rests in the support role (orange) with its "?" badge. |
| V2 | **Base hues are 8:** violet, blue, orange, teal, pink, grape, gold and azure. Cocoa and apple live in `packs/materials/hues.json`. |
| V3 | **These keep the status quo's look:** superscripts at 0.7 and the cue weight at 600. |
| V4 | **The light attention ring gets a deeper gold stop,** so it meets 3:1 against white. |
| V5 | **The footer cue uses the cue size**, so it fits the footer box. |
| V6 | **Frames:** 988 x 555, 776 x 437, and the phone check frame 667 x 375. |
| V7 | **Options:** "box" is the default look; "raised" is a surface setting. |
| V8 | **Muted sequence-box text is raised to the 4.5:1 floor** (D17). |
| V9 | **Labels never fall past the board foot.** This fixes the status quo's cube-to-hexagon labels. |

| V10 | **Which graphics count for the 3:1 floor** (`check:contrast-graphic`). It applies to graphics that carry meaning: state edges, verdict badges, the ring, figure parts a learner must tell apart (shaded vs unshaded, a point, an axis, a piece edge), and control faces that are the only sign something can be pressed. Rest tints and neutral group borders are grouping cues; the WCAG non-text exemption covers them, so they are not measured. |
| V11 | **Option box:** use the component reference's geometry (radius 10, type 18/600). The visual reference's 16 and 16/800 are the raised look. |
| V12 | **Fractions in options and labels are drawn as stacked maths text,** not "1/3", whenever the maths-text component is available. |

## Motion and feedback

| # | Ruling |
|---|---|
| M1 | **22 moves: 14 primitives + 8 system moves.** D13 folds Sheen into Ring and Pulse into Flash; the two places freed go to `point` (tap hint, first cue) and `carry` (a value travels from its source to where it was asked). |
| M2 | **The ladder** (D6, #890). Each entry is judged once. The kept wrong attempt stays marked until solved. A control never flashes on failure. |

M2's sequence of tries:

| Event | What happens |
|---|---|
| Wrong try 1 | The reply (its kind: `reply`, `moves` or `stays`) |
| Wrong try 2 | Hint 1, if given |
| Wrong try 3 | Hint 2 if given; otherwise show-it |
| After that | Show-it (the demonstration, with the right answer beside the kept wrong attempt) |

Show-it comes **at the 4th wrong try at the latest**, and sooner when there are fewer hints.

| # | Ruling |
|---|---|
| M3 | **Flash pops to 1.08.** |
| M4 | **Idle prompts belong to the host,** not Canvas. |
| M5 | **A sound named but not in the palette** maps to the nearest palette sound. Missing sounds are never invented. |
| M6 | **The Practice profile** shows a Check button under the answer area. A Learn board never shows Check after an act. |

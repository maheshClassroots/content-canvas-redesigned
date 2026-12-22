# Visual reference - human summary

17 Dec 2026. This is the short form of `visual-reference.json`; the JSON holds the exact values. Both describe the status quo's look (Content Canvas 2.5.0, c16b8849) with decisions D1-D22 applied.

**Sources:** guidance 02-layout, 03-type, 04-colour and 05-states; canvas-contract.json; the token values in canvas.css; the layout slot boxes in content-canvas.components.json.

No selectors or rules were copied.

**Colours:** the authored OKLCH value is canonical. Each hex is computed sRGB with chroma reduced into gamut, so it can differ from a browser by 1-4 per channel. Sizes are board units (bu) unless marked px.

## 1. Board

| Item | Value |
|---|---|
| Canonical board | 924 x 519.75 bu, 16:9. Transparent: the host's room shows through |
| Safe area | padding top 24, sides 34, bottom 20, giving box [34, 24, 856, 475.75] |
| Centred column | [82, 24, 760, 475.75] |
| Gaps | block 20, region 40, zone to visualisation 12 |
| Scaling | uniform, s = min(W/924, H/519.75); type never shrinks to fit |
| Frame 988 x 555 (D16) | s = 1.0678 (height-limited); a 56 px target is 52.44 bu, a 44 px target 41.21 bu; micro draws at 12.81 px |
| Frame 776 x 437 (D16) | s = 0.8398 (width-limited); a 56 px target is 66.68 bu, a 44 px target 52.39 bu; micro draws at 10.08 px |
| Phone check (D16) | size not stated anywhere: to decide |

## 2. Bands

| Band | Grades | Hit px | Sentence step | Re-read words | Elements | Visible steps | Passage |
|---|---|---|---|---|---|---|---|
| early | K-2 | 56 | title 36 | 8 | 5 | 1 | none |
| middle | 3-5 | 56 | body 24 | 20 | 8 | 3 | 30 words |
| upper | 6-8 | 44 | body 24 | 28 | 12 | 5 | 30 words |
| senior | 9-10 | 44 | body 24 | 38 | 16 | 7 | 30 words |

Practice profile (D5): tap target 47.6 px. A zone target obeys the band floor (D12).

## 3. Type

**Families:** text is Roboto (embedded variable font, weights 500/700/800), then Helvetica Neue, Arial, sans-serif. Unknowns: Times New Roman, Tinos, Liberation Serif, Georgia, serif, at 700 italic.

| Role | Size | Weight | Line height | Tracking | Ink |
|---|---|---|---|---|---|
| hero | 48 | 800 | 1.05 | -0.025em | ink |
| title | 36 | 800 | 1.2 | -0.015em | ink |
| statement | 30 | 500 | 1.3 | -0.01em | body |
| body | 24 | 500 | 1.5 | 0 | body |
| cue | 24 | 600 (flag: propose 500) | 1.35 | 0 | body, centred |
| label | 16 | 700 | 1.3 | 0 | muted |
| figure (maths only) | 44 | 800 | 1.1 | 0, tabular | ink |
| micro (maths only, the floor) | 12 | 700 | 1.3 | 0 | muted |

**Component text:** buttons and options 16/800; chips 16/700; inputs 44/800; numpad keys 26/800, tabular; working 44, or 36 when compact.

**Maths:** tabular numerals; true minus and the named glyph set; formulas on one line; stacked fraction bar 1.5 (HTML) or 2 (SVG), neutral. Superscripts and subscripts are 0.5 of the parent, never under 12 (flag: canvas.css draws them at 0.7; decide which).

## 4. Colour

**Neutrals:**

| Token | Light | Dark |
|---|---|---|
| room | #F8F5FE | #1A1526 |
| surface | #FFFFFF | #262038 |
| surface2 | #F1F3F5 | #2E2745 |
| line | #E9ECEF | #3D3459 |
| line2 | #CED4DA | #4D4666 |
| ink | #212529 | #CDC7DE |
| ink-2 (body) | #495057 | #B8B1CA |
| muted | #626975 | #AAA2BD |
| faint | #ADB5BD | #6B6485 |
| onBase | #FFFFFF | #1A1526 |
| mutedEdge | #A2A7AD | #29223F |

**Ladder:** every hue has six core stops per theme: tint1 (the dark theme's text), fill (tint 2), fill2 (the border step), base (the colour), edge (darker) and text.

Eight derived stops sit beside them: groupFill, cardFill, cardEdge, secondaryButtonEdge, optionSelectedFace, baseHover, basePressed, huedPart.

- **Light:** fill L 88.9%, fill2 L 78%. Gold is lifted to 95.5% and 85.5%. Each base carries white at 4.8:1 or better.
- **Dark:** shared L: fill 33, fill2 43, base 74, edge 62, text 96.6 (C 0.017).

| Hue | Angle | Light fill / fill2 / base / edge | Dark fill / fill2 / base / edge |
|---|---|---|---|
| violet (concept, default) | 295 | #E7CFFF #D09EFD #5E33B2 #472885 | #3B2567 #573A93 #B296FD #8D72D2 |
| blue (action) | 250 | #C0DEFE #7EBDFD #1374C3 #07467A | #023762 #06528D #63B0FC #368AD8 |
| orange (support, D3) | 55 | #FED0B1 #FD9C55 #AE5C12 #693506 | #542802 #793D06 #F88A2F #C66B1C |
| teal | 190 | #8FEEE8 #1DD2CA #137F7A #084E4B | #043E3C #075C58 #1BC3BC #139A94 |
| pink | 350 | #FEC9E1 #FD8DC5 #C43B88 #7C1652 | #5C153D #84255A #F57BB9 #C45E92 |
| grape | 320 | #F4C9FE #E88FFC #A74ABC #682377 | #4D1D58 #702F7E #D885EB #AB67BB |
| gold (look-now only) | 95 | #FFF0BA #F2CD20 #857013 #504206 | #403502 #5F4F05 #C8A919 #9E840E |
| azure | 220 | #A0E7FE #1DCBF4 #167C96 #094B5B | #043C4A #07596C #1ABDE4 #1195B4 |
| cocoa | 55 | #FCD5BC #EBAF86 #844F27 #55341C | #542700 #7B3C00 #F28E42 #C16E2D |
| apple | 40 | #FFD7CA #FFAD90 #A94620 #692F1A | #5D1D03 #843312 #F9875E #C66846 |

The 04-colour doc table's fill2 and tint1 hexes predate the 3 Dec ladder change. The token values win; the old hexes are kept in the JSON for comparison.

**Roles:** concept is violet; action (result) is blue; support is orange, per D3. Support replaces the gold "Attention" role, so gold is only the look-now signal.

**Why orange:** it is the only free hue outside both close families (violet, grape and pink would blur with concept; teal, azure and blue would blur with action). Orange sits 120 from violet, 165 from blue and 40 from gold, and is clear of both verdict arcs.

**Attention signals:**

| Signal | Value |
|---|---|
| Attention ring | light oklch(84% 0.155 95) #EAC93B; dark oklch(80% 0.15 95) #DCBC33 |
| Ring geometry | 3 wide at a 4 gap; outer offset 7 |
| Highlight tint | light #FFF0BA with ink #403100; dark #382D00 with ink #F6E8B3 |

Flag: the light ring is 1.63:1 on white, under the 3:1 floor.

**Verdict** (all values light / dark):

| | Tint | Mark | Ink | Glyph |
|---|---|---|---|---|
| correct (145) | #D3F7D3 / #193C1B | #00721B / #409D48 | #044B11 / #CDF0CD | ✓ |
| wrong (25) | #FFE4E1 / #551F1D | #B00A1D / #D15C56 | #831A1D / #FFDBD7 | ✕ |

Reserved arcs: 15-40 and 130-170; apple at 40 touches the wrong arc (flag). Select blue: light #1374C3, dark #5AA3EC. Fact flash: fixed teal tokens, 2 bu dotted border.

**Geometry:**
- Radii: chip 8, row 12, media 16, control 16, shape 20, pill 999, circle 50%, highlight 6.
- Edges: button 5, card 4; tappable pill, surface, group and option 1.
- Strokes: geometry 2.5, emphasis 3, selected 2, border 2, judgement border 3, ring 3.
- Dash patterns: hidden 6 4, construction 2 6, ghost 4 4.
- Spacing: 8, 14, 20, 26, 40.

**Shadows:** none on controls, surfaces or type. Raised (overlay): light 0 10 24 -12 rgba(70,46,146,.30), dark 0 18 44 rgba(0,0,0,.40). Held (dragged): light 0 10 22 rgb(33 37 41/.22), dark 0 10 22 rgb(0 0 0/.5).

**Opacity:** surfaces are opaque; resting stage objects 0.4, recede 0.2; material rest 0.4 light, 0.55 dark. Alpha only on graph bands, text-free ripples and resting objects.

**Fill windows (L, max C):** light tint 74-96, 0.18; dark tint 28-46, 0.14; dark hued part 45-58, 0.13; dark gold part 60-68, 0.13.

## 5. States (D4)

**States:** default, selected, correct, wrong, muted, disabled.

**Overlays:** emphasis (one stop brighter); attention (the gold ring, pulsing twice).

**Flags:** revealed is correct with a dashed border, fading in over 600 ms, inert. Complete is the checked look (own fill, a 3 bu border in base, a tick badge in base), then inert.

**Merged:** excluded into muted; checked into complete; highlight is a tint, not a state.

**Allowed per element kind:**

| Kind | States |
|---|---|
| text | default, muted, emphasis, complete |
| surface | all except revealed; selected only on a card |
| figure | all; revealed only in the practice profile |
| control | all |

**Looks:**

| | Default | Selected | Correct / wrong | Muted | Disabled | Emphasis |
|---|---|---|---|---|---|---|
| Tap pill | fill, 2 fill2 border, 1 fill2 edge | fill, 2 select border, edge spent | verdict tint + ink, 2 mark border, no edge, 22 badge at -10/-10 | surface2, muted | surface2, faint, 2 line border, 1 line2 edge | fill2, 2 base border, 1 base edge |
| Answer option | surface, body, 2 line2, 1 line2 edge, 16/800 | optionSelectedFace, 3 base border, edge spent | as the tap pill | surface2, muted | as the tap pill | not on one option |
| Button | primary: base face, onBase, 5 edge; secondary: fill, 5 derived edge | fill, 3 fill2 inset | 3 mark inset, edge kept | line2 face, ink, 5 mutedEdge | surface2, faint, 5 line2 edge | solid base face |
| Surface | fill, no border, no edge; tappable adds 2 fill2 + 1; card 2 fill2 + 4 cardEdge | card: 3 select, edge 1 | own fill, 3 mark border, 26 badge at -12/-12 | surface2, muted | contents faint | fill2, 2 base border |
| Figure part | huedPart face, 2.5 outline | face fill, stroke 2 | judged ladder face, base stroke 3, glyph beside it | no face, faint 1.5 stroke; resting at 0.4 | no face, line2 stroke | face fill2, stroke 3 |
| Input | surface, 2 fill2, 44/800 | - | role fill, 3 mark, 26 badge | - | fill, no border: reads as a surface | 2 base border |

**Attention on any of them:** a ring 3 bu wide, 4 bu out, around the whole element including its edge; corners follow the element's radius plus 7. It moves 4 bu out and back over 1.4 s, ease-out, twice, then holds; it hides while pressed; reduced motion holds it still. Keyboard focus shows the same ring, still. On a stage object the stroke swells 2.5, 5, 2.5 instead.

## 6. Motion tokens

**Durations (ms):** fast 150, enter 340, morph 600, draw 900; beat 450, beat-quick 120, hold 1800; stagger 70, press 70, restate 180; pulse 1400, cue 3800, settle 1200, wiggle 320, swell 900; about 20 move-specific timings more in the JSON.

**Easings:** move cubic-bezier(.65,0,.35,1); in (.32,0,.67,0); out (.33,1,.68,1). **Distances:** rise 10, drop 16, lift 8, tilt 2.5 deg, shake 3, snap 48. **Physics:** gravity 2600, restitution .32, damping .9, friction .25.

`--cc-ring-gap` is 60 ms, a timing, not the ring's gap. Rename it.

## 7. Layout

**Zones** (in reading order; only the visualisation is required):
- Header: 44 high at y 24, for context.
- Visualisation: at least 55% of the usable height (475.75).
- Footer: 36 high at y 463.75, one line, for instruction. Flag: a statement line at 30 x 1.3 = 39 overflows the 36 bu box.
- The gap between a zone and the visualisation is 12.
- The visualisation's top is 80 with a header and 24 without. Its bottom is 451.75 with a footer and 499.75 without.
- Fixed slots keep their height; the others share what is left in proportion.

**Skeletons:** stack (the default): header, visualisation, footer. Beside (mirrorable): the imagery holds a 489.6 column at full height; the text column (326.4) stacks header, explanation and footer.

**Frames:**

| Frame | Columns |
|---|---|
| Centred | 82 / 760 |
| Full | 34 / 856 |
| Half | 408 + 40 + 408, or 418 + 20 + 418 |
| Thirds | 272 x 3, gap 20 (centred 240) |
| Quarters | 199 x 4 (centred 175) |
| Major | 489.6 + 40 + 326.4 |
| Relation | 320 / 80 / 320 |

**The 12 layouts by intent.** Boxes are [x, y, w, h], from the status quo's own slot geometry.

| Layout | From | Main slots |
|---|---|---|
| single-model | S01, S03 | model [82,24,760,419.75] explanation; label [82,463.75,760,36] |
| two-models-relation | S02, D18 | model-1 [82,24,320,419.75]; same [422,24,80,419.75]; model-2 [522,24,320,419.75]; label |
| row-of-pictures | S04, S05 | 3 x model 240 x 315.75 at y 24; 3 x control 84 high at y 359.75; label (4-up: 175 wide; 2-up derived: 370) |
| column-of-cases | E05, F05 | title [82,24,760,44]; 3 x case 123.92 high from y 88 (derived) |
| model-beside-explanation | D01, G03, M09 | diagram [34,24,489.6,475.75]; list [563.6,24,326.4,475.75] |
| model-control-readout | I01, I02 | title; diagram [82,88,760,149.88]; control [82,257.88,760,72]; body [82,349.88,760,149.88] |
| stem-and-answer | P05, P02, P04 | model [82,24,760,231.75]; stem [82,275.75,760,120]; option row [82,415.75,760,84] |
| working | L01, L02 | lines [34,24,856,475.75]; multi-step: nudge, givens, model, knowns rail [563.6,24,326.4,475.75] |
| story-scene | W01 | model [34,24,408,419.75]; callout [34,463.75,408,36]; body [482,24,408,475.75] |
| text-page | E01, E12, E09, T01, T07 | title [82,24,760,44]; body [82,88,760,411.75] |
| recap-closing | T05 | title; list [82,88,760,275.75]; badge row 40; action 56 |
| feedback-hint | F01, C01 | label-1, label-2 (36 each); body [82,136,760,287.75]; action 56; hint slot 48 |

**Fill:** content covers at least 55% of the usable height; ceilings: intro and section 60%, divider 40%, feedback 50%.

## 8. Visual rules that are not values

Each rule has its check after the arrow.

1. **One meaning per visual property:** tint = grouping, read-only; border = can act; solid edge = pressable depth; gold ring = look now; judgement border + badge = judged; grey = unavailable. -> A read-only element has no border and no edge. Anything with a border is tappable. Nothing that is not judged carries a verdict border.
2. **Depth means touch:** a deeper edge is a stronger action. Pressing or selecting spends the edge; a settled pill or option has none; a button keeps its edge. -> The edge in each state matches the matrix (1 / 4 / 5, or 0).
3. **Pressability is geometry, never hue.** -> No rule depends on blue to mean "can press". Each control draws a border or an edge.
4. **One gold thing at a time:** one attention target per step, or one highlight. Gold never names a role, a referent, a group or a category, and is never a default fill. The warning surface is the only gold surface. -> At most one gold ring or gold tint per step. No gold in the board's hue ledger.
5. **Attention goes on the next control, the whole choice group or the stage object;** never on a single answer option, never on a judged element. -> The attention target is not an option child and its state is not correct or wrong.
6. **Green and red mean judged right and not yet right, and nothing else.** Completion is a neutral or own-hue tick. -> Verdict hues appear only on correct, wrong or revealed elements. No palette hue sits in 15-40 or 130-170.
7. **A verdict is never colour alone:** a tick or cross goes on the element, or once in its outcome slot, model or group. -> Every correct or wrong element has a badge, or points to a mark drawn elsewhere.
8. **A wrong mark stays until the question is solved; a correct mark until the stage changes.** -> A wrong state never clears while the item is unsolved.
9. **A state never changes size or position.** No scale-to-highlight; points never resize. -> The bounding box is identical across states.
10. **Muted and disabled are the same in every hue;** muted still presses, disabled does not. -> The rendered face is the same for all hues. A disabled element has no hover and no press.
11. **One hue per learning group, kept for the journey;** never reassigned, never shared. Violet is the default and needs no binding. -> The ledger maps each group to one hue and each hue to at most one group.
12. **Resolve colour in a fixed order:** judgement, then ledger binding, then neutral ink. Never recolour context to make emphasis. -> Unbound text is neutral ink.
13. **Hue budget:** at most 4 hues on a board, fills and strokes counted, at least 25 deg apart. A pie may use 6 slices; place value may use 5 hues. To tell two quantities apart, pick hues from different families. -> Count the distinct hues and their angular gaps.
14. **Contrast in both themes:** text 4.5:1 (3:1 at 24 bu, or 18.66 bu at weight 600 or more); meaningful lines and part boundaries 3:1; white on base 4.8:1. Disabled is exempt unless the value still informs. -> A contrast run in light and dark.
15. **Text on any fill is readable where it is drawn;** the ink is re-picked after every fill change. -> The ink is sampled at render and after every fill-changing move.
16. **Fills do not glare:** large fills stay inside their L/C window per theme. In dark, base is never a part's face. -> L/C window check per fill class.
17. **Every part of one picture shares one outline whatever its state;** the fill carries the state. -> The outline colour and width are equal across parts.
18. **Survives greyscale:** state and grouping also show by label, symbol, dash or geometry. -> A greyscale render still tells the states apart.
19. **Surfaces are opaque.** Alpha appears only on graph bands, text-free ripples and resting stage objects, whose text is muted, not faded. A mock-up's translucency becomes the opaque stop. -> No alpha on a surface fill.
20. **A grouping container is opaque and lighter than what it groups.** -> The group fill's L is higher than its children's fill L.
21. **Nothing on controls, surfaces or type:** no glow, looping pulse, bounce, gradient, bevel, inner highlight or text shadow. Press travel is the only self-motion. -> A style audit.
22. **Role chooses the type:** every run uses a ladder role; at most 3 principal steps per board; hero never with title or figure; figure and micro are for maths only. -> The type roles used on a board.
23. **A sentence is body or larger** (title in Early). -> No sentence is set at label or micro size.
24. **Weight carries role:** 500 for content, 700 for labels, 800 for titles, results and button-family labels, plus one focal span. No other bold. -> Weights by role; at most one focal span at 800.
25. **Numbers shrink to fit their cell, down to 12; words never shrink:** a word that does not fit is refused. -> The fitted size is at least 12. A word that does not fit returns a refusal.
26. **Real notation:** true minus and glyphs, variable letters only in serif italic, a formula on one line, units outside boxes. -> A notation lint.
27. **Nothing is drawn under micro (12 bu) after scaling into its slot.** -> Render measure.
28. **Hit targets meet the band floor in screen px at every frame, both dimensions,** without growing into a neighbour. If they cannot, simplify or split. -> Measure at 988 and 776.
29. **Fit by cutting or splitting, never by shrinking type or clipping.** -> No overflow on either axis at both frames, and no clip.
30. **The board is transparent and carries no host chrome** (no progress, logos or navigation). -> The board's background is none.
31. **Zones are roles, not panels:** drawn by position and spacing. The footer is one line (two at most), never the spoken line; a printed question is only a phrase or a question expression (L11). -> Footer line count; no panel behind a zone.
32. **Reading order follows the narration;** each zone keeps the centre line; a dropped zone gives its room to the visualisation. -> Slot order matches the step order.
33. **One board per applet:** later states arrive by moves. An anchor keeps its place, size and colour until its beat ends; nothing glides after a step comes to rest (D7). -> No remount. Anchor geometry is stable across states.
34. **One explanatory visual per content board;** two compared visuals are one composed visual with a common caption naming the relation; things compared share one scale. -> Count the visuals; check the shared scale.
35. **Nothing meaningful overlaps** except intended overlays (an outline over its fill, ripples, control anatomy); one block gap between siblings. -> Overlap and gap audit.
36. **Options are fair:** same rest style and width, none singled out (no emphasis on one option). -> All options in a set have the same width and state at rest.
37. **One callout per board; lists at most 5 rows; tables at most 5 columns and 5 rows (D15), with horizontal rules only.** -> Counts.
38. **Dark mode changes the palette only, never layout or meaning.** -> The layout diff between themes is empty.

## 9. Open flags

1. The light attention ring is under 3:1 on white.
2. The cue line is set at weight 600.
3. Superscript scale: 0.5 in the doc, 0.7 in the CSS.
4. A footer statement line overflows the 36 bu box.
5. Cocoa shares angle 55 with orange, and apple (40) touches the wrong arc. Move both to the materials pack (D18).
6. The phone frame size is unstated.
7. `--cc-ring-gap` names a timing.
8. The status quo has two different muted-button looks. The documented one is kept.
9. The 2-up row and the column of cases are derived; no status quo slot box exists for them.

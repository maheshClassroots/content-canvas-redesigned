# Intent study: chapter kits, widgets and reference boards (the rebuild target list)

Source: Content Canvas 2.5.0 at c16b8849 (read-only). Intent only: no code, CSS, file layouts or data structures are carried over. Ids are the status-quo taxonomy names so migration is a mapping. Values appear only as stated requirements.

## 1. Summary

- **Chapter kits** are the chapter-specific teaching pieces that seats built for one chapter (G06 patterns, G08 squares and powers, G04 and Books fractions) and that Canvas absorbed as components, variants and interactions; a kit spec adds the teacher's view: ideas, presets, the step sequence by app or learner, the learner's questions, and the named moments.
- **Widgets** are whole board patterns named by use (a question and its answer, a story's scene, a claim judged): a layout, the components in its slots, and a fixed step spine with holes for the seat; each is kept as reference boards built on different model objects.
- **Reference boards** are complete, playable boards that show one idea working on one component, or one rule (target states, a gesture judged); **intents** are plain-language learning requests that must route to exactly one board.
- Relation: kits and origins give domain components and their interactions; boards and widgets compose components (plus basic controls) into steps; intents prove the router picks the right board. The rebuild must redraw all three on the new tiers and be judged against the old renderings.

## 2. Kit targets

Common frame for every kit target (stated once, applies to all blocks below):

- **Board**: one design board, 16:9, 924 by 519.75 units, scaled to the viewport with learner hit targets kept at the band's size (charter: 56 px in Early and Middle bands). Light and dark themes both pass contrast.
- **Players**: each step is played by the app (by:app) or asked of the learner (by:learner). A kit's "by learner" toggles decide which questions are inserted; each learner question sits *before* the app step that would show the answer, so the learner answers first and the app then shows it.
- **Learner question shape**: a line, one right answer (a whole number unless options are given), a reply (the hint said after a wrong try), and where the answer is typed: on the board at the blank or spot it fills, or an automatic place.
- **Moments**: named runs of steps for "how much to show"; "Stage setup" is always first.
- **Colour grammar (chapter look, see the CBG06P1C01 look block)**: resting terms violet, the one new thing gold, old parts grey; at most one gold thing per frame except the reviewed exceptions listed.

### 2.1 Chapter CBG06P1C01 (G06C01) "Patterns in Mathematics"
Curriculum place: CBSE, Grade 6, thread algebra, strand patterns. Six kit specs, all in the kit page order: sequence-strip, growing-picture, figure-row, picture-table, virahanka-spiral, cube-to-hexagon.

#### K1. sequence-strip (journey key G06C01ST1J1, also ST3J1)
- **Teaches**: a number sequence goes on by a rule you can see as the step between terms; steps can be fixed, multiplied, growing, or made from the two before; a rule must be tested on every term; a sequence can be added up line by line into a new sequence.
- **Components**: type:sequence, variant:sequence.strip and variant:sequence.sums. Interactions: sequence.spread, stepOn, growStep, fillNext, makeSum, testRule, ruleBreaks, ruleHolds, sumLine, sumsRow (and lightNew from the origin). Reveals: the board, the rule.
- **Ideas** (all idea:pattern):
  - add: the same step added (odd, even, counting numbers; all 1's is a step of 0).
  - multiply: the same number multiplied (powers of 2).
  - growing: a step that itself grows by a fixed amount (triangular numbers).
  - virahanka: each term the sum of the two before.
  - rule: a learner's rule tried on every term or every step; where does it hold?
  - sums: add a sequence up line by line (odd numbers to squares; hexagonal numbers to cubes).
- **Settings menu (params)**: first and second term (virahanka); start; first step or multiplier; how much the step grows (0 to 4); terms shown (2 to 8); empty boxes (0 to 3); lines for sums (2 to 5) and the sums' step growth (0, 1, 2, 6); for a rule, whether it is about terms or steps, its start and its increase. One part toggle: the numbers come in first as a plain list, then spread into boxes.
- **Presets**:
  - Odd numbers: start 1, step 2, four shown, two blanks for the learner (9, 11).
  - All 1's: start 1, step 0, five shown, no blanks.
  - Powers of 2: start 1, times 2, five shown, one blank (32).
  - Triangular: start 1, first step 2 growing by 1, four shown, one blank (15).
  - Virahanka: 1 and 2, five shown, one blank.
  - Rule on the steps: triangular numbers, rule "step starts at 2, goes up by 1"; it holds, and the rule makes the next term.
  - Rule on every term: triangular numbers, rule "start 1, add 2"; it breaks at the third term.
  - Odd numbers add up to squares: four lines.
  - Hexagonal numbers add up to cubes: start 1, step 6 growing by 6, four lines.
- **Sequence** (in order; app unless marked):
  1. Setup: the terms come in. With the list toggle, they come first as a plain comma list, then the line comes into focus, the numbers spread apart and each gets its box; empty boxes wait for the next numbers.
  2. add, multiply, growing: one step per pair of terms, the step drawn on an arc from term i to term i+1 ("+ 2" or "x 2"). Learner first: "what is added?" or "multiplied by what?" (judged on the number).
  3. growing: the steps grow; the step between steps is shown on each pair of arcs. Learner: each step, then how much the step grows (judged).
  4. virahanka: from the third term on, the two before light, their sum is made under the row and flies into the box. Learner: "a + b = ?" (judged).
  5. Fill: for each blank, the board writes the next term from the step or sum. Learner first: "what comes after n?", typed into that blank box (judged).
  6. rule: the rule is written with blank slots, the first slot selected for the learner (gold). Then for each place, the board tries the rule under that term or step. Learner: "what does the rule give?" (judged number), then "the same?" as a two-option choice (judged). Each place where it matches is marked correct on the rule's number; the first place that differs is marked wrong and the run stops ("the rule breaks at ..."). If it holds on steps and there is room, the rule makes the next step and next term (learner may give it), then the result frames the rule as holding.
  7. sums: line k is the line above brought down plus the next term; learner gives each line's total (judged). Result: the sums drop box by box into a new row.
- **Moments**: setup; spread; steps (each on its arc); make (each from the two before); grow; rule written; test (tried under each term or step); lines; next (the next terms written, or the rule makes the next term); result (new row; or where the rule holds or breaks).
- **Watch-fors the board must make visible**: the step is not the next term; a growing step is not fixed; a rule that fits two terms only; say "6 times 6", never "squared".
- **Acceptance**:
  - Every box in a row is one width: wide enough for the widest term, never under one touch target.
  - A box is drawn only when its number comes: blanks are dashed empties; the new row under sums appears box by box as each sum drops; a rule's next term box appears only when the rule makes it, whether reached by Next or Back.
  - Arcs are violet; the gold passes along one box at a time.
  - Learner answers are typed in the blank they fill, judged on the number.
  - A judged rule number takes the verdict's own fill and edge (green or red) with no corner badge.
  - Up to 8 terms plus 3 blanks fit the board width at design size.
  - Both themes.

#### K2. growing-picture (G06C01ST2J1, also ST3J1, ST4J1)
- **Teaches**: each picture is the last one plus a new part; count only the new part and add it to the old total (counting by parts), so the step of the sequence is the new part.
- **Components**: type:dot-field, variant:dot-field.growing. Interactions: dot-field.growPart, countInto, sumPart, equalRows, shellAlone, rejoinShell, restPicture, showSquares, showClaim, openL, sumL. It reuses the dot square, dot triangle and area-model tile as created pieces.
- **Ideas**:
  - odd: two rows, one dot more (1, 3, 5, 7; + 2).
  - triangular: a row one longer each time.
  - squares: each adds an L, and the L's are the odd numbers. Four pictures: dots, tiles, stacked triangles, dot pyramid.
  - hexagonal: a ring of 6 more (6, 12, 18).
  - cubes: each new shell, counted by parts, is a hexagonal number.
  - lcut: a square cut into its L's, 1 + 3 + 5 + 7 + 9 = 25.
- **Settings**: the picture for squares (4 kinds); the square's side for lcut (2 to 7); how many pictures (2 to 8).
- **Presets**:
  - Odd as two rows, 4 pictures.
  - Triangular, 4.
  - Squares as dots, 5.
  - Stacked squares (tiles), 4.
  - Stacked triangles, 4.
  - Dot pyramid, 4.
  - Hexagonal, 4.
  - Cubes, 4.
  - L-cut of a 5 by 5 square.
- **Sequence**:
  1. Picture 1 and its count; the running sum starts at 1 (odd: the caption "two equal rows and one more").
  2. 1 drops into box 1.
  3. For k = 2 onward:
     1. The old part greys and the new part comes in gold, its size on the strip's arc. Learner first: the size of the new part (judged).
     2. odd: two equal rows of k-1 and one more.
     3. cubes: the smaller cube steps out grey, and the shell lights by parts (corner 1, three edges, three faces), then all of it gold; it rejoins.
     4. The running sum grows, old total + new part. Learner first: the total (judged).
     5. The total drops into box k.
  4. lcut instead: the whole square; then for each L, the cut opens and the L's outside slide apart along the diagonal, the L lights with its count beside it, and earlier L's grey; then a stacked sum line. Learner: each L's count, and each line's sum (judged).
  5. Result: the pictures at rest in the hue of their numbers. Squares: "these are squares" with side 1, 2, 3 under each. The claim in one sentence.
- **Moments**: setup; grow; rows; shell; count; drop; cut; line; result; squares; what it shows.
- **Acceptance**:
  - The new part and only it is gold. Reviewed exception: the new part, its count and its arc may be gold together.
  - The old part is grey.
  - The running sum line sits under the picture.
  - Each total flies as its own surface in the ledger hue and lands violet in its box; one strip box is lit at a time.
  - Pictures for up to 8 terms fit the picture area at design size, with the strip below.
  - Slides (L's, shells) use the kit's one travel curve: a small dip back and a run-on.

#### K3. figure-row (G06C01ST4J1, also ST2J1)
- **Teaches**: figures give numbers and the numbers make sequences.
  - Polygon sides equal corners: the counting numbers.
  - Complete-graph lines: a new point joins all before it, so triangular numbers.
  - Koch sides: each side becomes 4, so times 4.
  - Powers of 2: each picture is two copies of the last, joined.
- **Components**: type:figure with variant:figure.polygon-row, complete-graph, koch, doubling, over a sequence strip. Interactions: figure.drawFigure, walkRound, closeUp, countInto, settleRow.
- **Ideas**:
  - polygons: up to 3 to 10 sides.
  - complete-graphs: up to 2 to 7 points.
  - koch: 1 to 4 shapes.
  - powers-of-2: 1 to 5 pictures.

  One preset each: polygons to 8 sides; K2 to K6; Koch 4 shapes; powers of 2, 5 pictures.
- **Sequence**: per figure k, in a row with figure k over box k:
  - polygons: draw it with a tick on every side; walk round it (sides light 1 to n, then corners 1 to n); the count drops into box k.
  - complete graphs: the previous graph's lines come in grey; the new point joins every earlier point; the count drops.
  - koch (k > 1): one side close up, its middle third lifting into a bump (1 side becomes 4); then the whole shape; the count drops (times 4).
  - powers of 2: the last picture is copied, the copy slides out and every point joins its copy; the count drops (times 2).

  Learner first, before the count is shown: the figure's count, typed in its own empty box on the strip (judged). Result: the row settles, figures and numbers together.
- **Moments**: setup; bump (close-up); draw; walk; drop (count into box, step on arc); result.
- **Acceptance**:
  - Every figure uses one scale. The Koch row makes room for its close-up at the right.
  - A count flies as plain ink, not a box.
  - The landing box is not lit by the landing; the arc under the pair lights the box it leaves and the one it reaches, and that box stays lit until the next arc.
  - The new part is gold (several edges may be gold together), the old part grey.
  - At settle, boxes return to violet.
  - The doubling copy glides with a small back-step and run-on.
  - Known defect kept in the old Canvas: arc labels fall past the board foot. The rebuild should decide whether to fix it (see open questions).

#### K4. picture-table (G06C01ST1J1)
- **Teaches**: every number sequence has a picture (the book's Table 1); name a sequence from its numbers, then see that each step is the new part of its picture.
- **Components**: type:sequence, variant:sequence.table. Interactions: sequence.tableRow, comeForward, growPicture, toStrip, stripSteps.
- **Ideas**:
  - table: row by row, each row's pictures, then its numbers, then its name.
  - forward: one row comes forward, grows picture by picture, and goes onto the strip.
- **Settings**: which rows (any of all 1's, counting, odd, even, triangular, squares, cubes, kept in book order); pictures per row (3 to 5); which row comes forward.
- **Presets**:
  - All seven rows, 5 pictures.
  - Odd, triangular and squares, with triangular coming forward.
- **Sequence**:
  1. Rows come in one by one: pictures, numbers, name.
  2. forward only:
     1. Learner first: "which row is this?", a choice among up to 4 row names in rotated order (judged).
     2. The row comes forward and the others grey.
     3. For each picture: the previous picture in grey plus the new part in gold. Learner first: "how many?" (judged).
     4. The numbers drop into the strip.
     5. The steps appear on arcs: each one is the new part.
- **Moments**: setup; rows; forward; grow; strip; steps.
- **Acceptance**:
  - Each row draws in the hue of its numbers.
  - The strip under the table stays violet whatever the row's hue.
  - The table shortens when a row comes forward to make room for the strip.
  - Gold appears only on the new part. Reviewed exception: several gold dots form one new part.

#### K5. virahanka-spiral (G06C01ST1J1, book p.3)
- **Teaches**: Virahanka's numbers as squares; each new side is the sum of the two before; each square is laid on the long side of the rectangle so far, and quarter circles make a spiral.
- **Components**: type:figure, variant:figure.square-spiral with a strip beneath. Interactions: figure.laySquare, drawSpiral, sumIntoStrip, stripCard.
- **Ideas and settings**: one idea (spiral); squares 4 to 8. Preset: 6 squares (1, 1, 2, 3, 5, 8).
- **Sequence**:
  1. Squares 1 and 2, side 1.
  2. Each next square on the long side, turning round; the new square is gold and its side travels into its strip box as plain ink. Learner first: "what is its side?", typed on the new square's side where it will be written, before the square is drawn (judged).
  3. The spiral: a quarter circle in each square, joining up.
  4. For each square from the third: a + b = c written in the strip (+ and = between boxes); the two addends stay and the others mute; the new box turns gold with a bounce.
  5. End: the strip becomes a card titled with the sequence's name.
- **Moments**: setup; squares; spiral; sums; result.
- **Acceptance**:
  - Squares never land on the short side.
  - The answer field stands on the square's side, not in a blank box.
  - Gold stays on the newest square until the next step.
  - When a sum forms, the gold passes from square to box: one gold thing per frame.
  - The whole picture fits the upper board, with the strip below it.

#### K6. cube-to-hexagon (G06C01ST3J1, book p.9)
- **Teaches**: a cube seen from its corner shows a shell of corner + 3 edges + 3 faces, which is a hexagonal number; each cube is the previous cube plus a hexagonal number (for example 64 = 27 + 37).
- **Components**: type:figure, variant:figure.cubes in corner view. Interactions: figure.cornerView, lightShell, sumShell, toHexagon, peelShell, closeShell.
- **Ideas and settings**: one idea (shell); cube side 3 to 5. Preset: side 4.
- **Sequence**:
  1. The cube from its corner, n x n x n.
  2. The corner lights (1).
  3. The three edges light (3 x (n-1)). Learner first (judged).
  4. The three faces light (3 x (n-1)^2). Learner first (judged).
  5. The sum: 1 + edges + faces. Learner first (judged).
  6. The colour of each shell cube travels to its own dot of a hexagon: corner to centre, edges to spokes, faces to diamonds.
  7. The shell is taken away and the (n-1) cube is left. Learner first: how many are left (judged).
  8. Close: n^3 = (n-1)^3 + shell, and the strip of cubes with its hexagonal steps.
- **Moments**: setup; parts; sum; travel; peel; close.
- **Acceptance**:
  - The cube and hexagon stand side by side, the same pitch.
  - Faces are shaded in three stops of one hue (lit top, darker sides).
  - Numbers in the sum line are hued chips.
  - Dots travel on one curve, staggered.
  - The last strip box is blank until the close.
  - Known defect kept in the old Canvas: step labels fall below the board foot.

#### CBG06P1C01 chapter look (TOKEN-PROPOSALS), as intent
Reviewers asked for a quieter, lighter card look and a clear "one gold thing" grammar. The old Canvas kept every change scoped to these components; none changed a global token.
- **Lighter resting cards**: hued surfaces at rest read one tint lighter than the global default, with no edge. Reviewers said "apply these changes generally", but it was kept local. A global form was proposed: separate card tokens read only by card-drawing components.
- **Pulled pair one stop deeper**: terms being summed read one stop deeper than resting terms, not two.
- **Muted box with a trace of hue and faint text**: it measures about 1.84:1, below any text floor, and is kept pending review. The rebuild must not inherit this silently.
- **Gold is the highlight**: gold surfaces use the global highlight tint, not a pale beige.
- **Component-local geometry**: row lines, margins and table and strip positions are fixed numbers for these components, not tokens.
- **Type**: boxes at title size, bold, always edged, one width per row. Chips at body size. Sum lines show operators muted and addends in term ink.
- **Dark theme**: every override falls back to the global dark ladder so contrast holds. The kit itself was light only.
- **Motion**: the kit's own travel curve (small back-step, run-on) and its own bounce were kept in place of the global ones. The rebuild should decide one curve (open question).

### 2.2 Chapter CBG08P1C01 (G08P1C01) "A Square and A Cube"
Curriculum place: CBSE, Grade 8 part 1, thread numbers, strand exponents-and-roots. Six absorbed origins. No kit spec, no reference board. These targets are derived from the origin's stated purpose and the meanings of the interactions it gave; compare against the old Canvas rendering of each interaction.

| Id (key) | Teaches | Components / interactions | Steps (who) | Acceptance |
|---|---|---|---|---|
| K7 locker-board (ST1J4) | The locker puzzle. Person k touches every kth locker, and the lockers left open are the squares (they have an odd number of factors). | variant:counting.switches; counting.walk, walkAll, setTo, showCounts, showWho, mark | App: walk one person at a time, run the rest quickly, start part way, show touch counts, ask who touched a card, mark the squares. Learner: which cards stay open or who touched (judged on the tap). | 1 to 100 numbered cards, open or closed, all on one board at design size. Every touch lands visibly. Counts toggle. Squares can be marked. |
| K8 c01-kit-core (ST1J4) | A growing board stays centred. | move:recentre | App only: before each step the whole board glides once to where it will sit with the step in, then the step comes in. | No jump. The first step opens centred. One glide per step. |
| K9 rectangle-board (ST2J1) | The rectangles of one area (28 as 4 x 7, 2 x 14, 1 x 28): factors as sides. | variant:area-model.tile; area-model.resize, reshape | App resizes from a corner. Learner sets rows and columns by dragging the corner (judged on the area or shape asked). | Up to 28 x 42 on one tile size. The drag handle is at least a hit target. |
| K10 dot-field (ST3J1) | Square and triangular numbers as dots, and the turn of a whole figure. | variant:dot-field.square, dot-field.triangle; move:turn | App: grow, split and turn on corner. Learner: a cut, judged then coloured. | A square up to 12 a side; a triangle up to 8 rows. The turn ratchets every 15 degrees, and nothing inside moves. |
| K11 pair-mark (ST5J3) | Grouping a number's prime factors into pairs (square roots) or triplets (cube roots). | type:working; op:underline | App underlines a pair or triplet on the working line, each group in its own hue. | Several groups on one line, each underlined at the foot of its tokens with a scratch draw, in a distinct hue. |
| K12 cube-layer (ST6J1) | Cubes built from unit cubes, layer by layer; volume to edge. | variant:figure.cubes; figure.addCube, fillLayer, addLayer, build, countLayers, marks, fill, lightBlock | App builds cube by cube and layer by layer, counts layers, names edges, fills a ghost, lights a corner block. Learner: the edge or count (judged). | Side 1 to 10. Cubes compared on one scale. The ghost target is visible. Shared with K6 (same variant, different view). |

### 2.3 Chapter CBG08P1C02 (G08P1C02) "Power Play"
Curriculum place: CBSE, Grade 8 part 1, numbers, exponents-and-roots. Five absorbed origins; none has a kit spec or a reference board.

| Id (key) | Teaches | Components / interactions | Steps (who) | Acceptance |
|---|---|---|---|---|
| K13 choice-tree (ST1J5) | Choices that multiply: a tree grown a level at a time (7 x 2 x 3), and the fan of every member of one set to every member of another. | variant:structure.choice-tree, structure.fan; structure.openLevel, growLevel, statement, light, lightAll | App opens each level as one group with its name and count, and writes the counting statement with a raised power. Fan: one member's joins lit, then all. Learner: how many before a level grows (judged). | 1 to 4 levels, up to 81 leaves, legible at design size. The power is raised. |
| K14 power-line (ST3J1) | The powers of one base on a vertical line. Multiplying by the base is one rung up, dividing is one rung down, and negative powers come in below. | variant:number-line.power; number-line.showRungs, hideRungs, arcBetween, fan, addMarker, drop, seat, climb, rungRole, clear | App: rungs, arcs, fans, climbs, seats, rung roles (given or found). Learner drags a marker onto its rung (judged on the rung). | Rungs at one pitch. The negative side comes in below without re-layout. A window scrolls a long line. Drag works by pointer and keys. |
| K15 c02-kit-core (ST3J1) | Shared plumbing: drag a token onto places (one drag for the board and for control drag-drop); one line of maths with raised exponents and stacked fractions; an arc between points; reduced motion. | number-line.drop, control.drop | Learner drags (judged on the drop place). | One drag behaviour everywhere. Exponents raise and fractions stack inline. Reduced motion is honoured. |
| K16 place-value-powers (ST4J1) | Place value as powers of ten (10^4 to 10^-3): each place is ten times the one on its right. Digits go into places. Expanded form. The same places stood upright as the table of powers. | variant:place-value.chart, place-value.table; place-value.enter, arcs, addCard, drop, seat, write, terms, writeLine, readout, shift, clear | App: chart in, arcs, seat, write zeros, expanded form, readout, shift by 10. Learner drags each digit card to its place (judged). | Each place has its own hue. The point sits in the gap after the ones. x 10 arcs are above and / 10 arcs below. The table builds row by row. |
| K17 working boards (ST4J2) | Colour-anchored working lines for powers, centred as they grow. The learner drags the decimal point along the digits. | type:working; op:grab, op:ungrab; working.place | Learner drags the point into a gap (judged). App releases it. | The point can sit in any gap or at either end. It is keyboard reachable. Lines stay centred. |

### 2.4 Chapter CBG08P2C01 (G08P2C01) "Fractions in Disguise"
CBSE, Grade 8 part 2, numbers, fractions-and-decimals.

| Id (key) | Teaches | Components | Steps | Acceptance |
|---|---|---|---|---|
| K18 hundred-grid (ST1) | Per cent and hundredths on a 10 x 10 grid. | variant:fraction.grid (hundred) | App rules, shades and reads out. | 100 equal cells. It can stand uncut or in tenths until ruled. Read-outs. Compare with board mo-12 (section 4). |

### 2.5 Chapter CBG04P1C05 (G04P1C05) "Sharing and Measuring"
CBSE (Mela), Grade 4, numbers, fractions-and-decimals. Three origins from Books' Grade 4 visual models.

| Id (key) | Teaches | Components / interactions | Steps | Acceptance |
|---|---|---|---|---|
| K19 books-mo06 (MO-06) | A fraction of a collection: things in equal groups, one group is a fraction of the set. | variant:counting.groups; counting.groups, shade, ring, check, pickHolder, dot, join | App deals into columns or rings groups in place. Learner shades one group's things, picks a holder, checks holders, or joins dots (judged). | Up to 24 things drawn as themselves (icons), scattered, in rows or in printed holders. Boards: mo-06, cookies-one-dealt-group, cookies-which-third, laddoos-ringed-a-third, laddoos-15-among-4, a-third-written-beside-its-group, story-scene. |
| K20 books fraction chart (MO-07) | Equivalence by laying runs on runs. | variant:fraction.strip-stack; fraction.layOn | App lays two quarters on a half. | 1 to 12 equal wholes, pieces named, runs laid from the same edge. Boards mo-07, halves-and-quarters, claim-and-judge-fraction-chart. |
| K21 books repeat a piece (MO-08) | n pieces of 1/n make a whole. | fraction.repeat | App lays the piece end to end, naming each landing. | Each landing is labelled. It stops exactly at the whole. Board mo-08. |

### 2.6 Books practice origins (no chapter record)

| Id (key) | Teaches | Components / interactions | Acceptance (board) |
|---|---|---|---|
| K22 MO-03 area square | A fraction of a fraction: columns for one, rows for the other, and the doubly shaded part is the product. | variant:figure.cut-shape; figure.cutAt, figure.tint | mo-03: the half is shaded first, then the thirds cut across, then two of six cells tinted. |
| K23 MO-11 common unit grid | Two equal wholes, each cut for its own fraction and then the other way, dashed, onto one common unit. | variant:figure.cut-shape | mo-11: two squares side by side, each with dashed cross-cuts, both reading in sixths. |
| K24 MO-12 hundred grid | A decimal as tenths then hundredths, each in its own hue. | fraction.rule, fraction.addShare | mo-12: ruled into tenths, three tenths shaded, then ruled into hundredths and seven more shaded in a second hue; reads 0.37. |

## 3. Widget targets

All three widgets are boards and nothing more: a layout, slots, a fixed step spine, and holes. Each takes any model or story object that fits its model slot at the board's least type size; an object that does not fit is refused, naming the limit it breaks. Acts the object cannot take are dropped and named. Each widget is a teacher-review outcome (11 Dec 2026).

**Feedback ladder, shared by all judged steps.**
- Wrong try 1: the reply line (after-wrong:reply: words only, nothing moves), or a wrong version of a move (after-wrong:moves).
- After two wrong tries: the tutor demonstrates. On option widgets this reveals the right option.
- Right: the right line plus the closing moves.

| | W1 question-and-answer | W2 story-scene | W3 claim-and-judge |
|---|---|---|---|
| Use | A question with one answer, picked or typed. | A word problem opened as its scene. | A claim someone in the story makes, judged on itself. |
| Layout and slots | layout:P05. The model at full width (a wide band, 760 x 232). The working (stem) is a fixed 120 tall, with "= ?" where the answer goes. The option row is a fixed 84, with unlettered option cards, no badge and no panel behind them. A typed answer is judged as its boxes fill. No Check. | layout:W01. The model slot (408 x 420) holds the story object. The callout holds the clue as a fact card under the object. The body holds the working lines and a numpad. No printed question, no Step row, no "Given / To find" card. | layout:P05. The model (760 x 232). The claim card (content.claim) in the Attention role with a "?" badge, never written into the working. The option row: "X is right" / "X is not right". |
| Objects it takes | Any wide model. Examples: fraction.bar, number-line.point (parts line or integer line, wide frame). | Any story object or model. Examples: counting.groups (box of sweets), story.road, story.tank. | Any model. Examples: fraction.bar, fraction.strip-stack (chart). |
| Step spine | Look (the app shows the quantities, braces with labels in referent hues) → [optional app acts on the model, such as hops on the line] → the learner picks. | Scene → the known part → ask (the unknown as a label on the object, "Total = ?") → clue → every part the same → part equation → whole equation → found (the value fills the working's ?) → label (the value travels into the label on the object, where it is judged) → [optional closing act, such as the bus drives on]. | Claim (app) → evidence built on the model (app) → the learner judges → [optional further evidence, kept beside the judged card]. |
| Judged step | The learner's pick (answer:choose). | The label on the object: correct is shown there. In the reference boards the found value is played by the app; the numpad has no Check. | The learner's choice (answer:choose); the verdict is then shown on the claim card. |
| On right | The picked value travels into the ? (move:fillUnknown); the options leave; the board ends on the complete working. The right card gets its tick, the others are disabled. | The label completes and is marked correct (move:fillLabel, then move:judge). | The claim card takes the wrong (or right) border and the cross (or tick) badge. It is never struck through and stays marked while later evidence builds. The right option gets its tick, the others dim. |
| Holes a seat fills | The model and its values, the referents and hues, the working items, the option labels and which one is right, every line, the reply, the demonstrate line. | The story object and values, the clue text, the working items, the label text, the answer, every line. | The claim text and who says it, the model and the evidence acts, the right option, the lines, the extra evidence rows. |
| Fixed | Slot order and sizes; no letters on options; the ? always shown; the fill-and-leave ending; no Check. | Scene-first order; the clue as a fact card; the answer lands on the object label; no separate answer card. | The claim on its own card; the verdict on the card; never struck through; the card stays. |

Widget reference boards:

| Board | Widget | Teaches | Steps by who | Judged | Acceptance |
|---|---|---|---|---|---|
| question-and-answer | W1 | 2/5 + 1/5 = 3/5 on a bar | look (app), pick (learner) | choose 3/5 | The braces over parts 1 and 2 and over part 3 are in two referent hues. 3/5 flies into the ? and the cards leave. |
| question-and-answer-number-line | W1 | 6/7 - 4/7: four hops back on a sevenths line | start, back (app); pick (learner) | choose 2/7 | Wide frame. The fractions are under the line, 0 and 1 over it. The hops are visible. |
| question-and-answer-integer-line | W1 | -3 + 5: five hops right on -5..5 | start, add (app); pick (learner) | choose 2 | The numbers are over the line and the hops under it, away from them. |
| story-scene | W2 | A quarter of the sweets is 12, so the box holds 48 | 9 app steps | label judged correct | One holder opens. "Total sweets = ?" sits under the box. Each quarter is labelled "12 sweets". 48 travels into the box label. |
| story-scene-road | W2 | A third of the way is 120 km, so 120 / (1/3) = 360 km | 12 app steps | label | The road is in thirds, the travelled part dashed. The bus drives on at the end. |
| story-scene-tank | W2 | 3/8 of 40 L = 15 L | 10 app steps | label | The tank is in eighths with water to 3. Part labels are thinned to every second part. |
| claim-and-judge | W3 | 2/6 + 3/6 is 5/6, not 5/12 | claim, evidence (app); judge (learner) | choose "not right" | The card stays marked wrong after the judge. |
| claim-and-judge-fraction-chart | W3 | 2/3 + 1/4 is 11/12, not 3/7 | claim, Spark's row (app); judge (learner); thirds, quarters, add, sum (app) | choose "not right" | The 3/7 row on the same whole is visibly shorter than 2/3. The card stays wrong while 8/12 + 3/12 = 11/12 is worked. |

## 4. Reference board and intent targets

All boards are on the design board, band middle unless noted. "S" means steps form (asked); "see" means told only.

### 4a. Reference boards (25)

| Key | Teaches | Components | Steps (who) | Judged | Acceptance |
|---|---|---|---|---|---|
| roti-in-quarters | 1 of 4 equal parts is a quarter | fraction.circle (pizza look); S01 | cut (app), take (learner) | shade one part, on model | Slices into 4 equal parts. The tap shades one part. Wrong gets the reply. A label is written on right. |
| three-quarters-keyed | 3 of 4 shaded is 3/4 | fraction.bar + control.fraction-pad; P03 | look (app), write (learner) | top 3, bottom 4 | The pad stacks top over bottom. Each box opens the pad. Judged as the boxes fill. |
| pick-parts-by-tap | 2/6 = 1/3 by picking | fraction.bar | pick (learner) | 2 parts picked | A tap toggles a part. Tapping again releases it. |
| tap-lifts-the-piece | each piece is a quarter | fraction.bar | show (app), tap (learner) | any piece | The tapped piece lifts. |
| tap-judges-shade-untouched | the third piece is the third quarter | fraction.bar | tap (learner) | piece 3 | The tap is judged on the piece. The existing shade does not change. Wrong plays moves. |
| tap-the-whole-that-fills | two copies fill one whole exactly | figure.cut-shape | tap (learner) | the whole whose fit is "fills" | Each candidate shows gap, overrun or both. The copies are laid after. |
| quarter-copied-to-a-whole | 4 quarters make a whole | fraction.bar | look, copy, whole (app) | none | The quarter is copied along, one after another. |
| halves-and-quarters | 2/4 covers 1/2 | fraction.strip-stack | look, same (app) | none | Two rows on the same whole. Comparison verb. |
| fifth-folded-into-three | 1/5 = 3/15 | sheet.grid (paper strip) | fold (app) | none | The coloured fifth lifts, a third flips across and back, and every part takes the same creases. |
| fill-whole-sixths-and-twelfths | mixed pieces fill one whole | fill-whole.drop | 4 app steps | none | Five sixths leave a gap; two twelfths fill it exactly. |
| fill-whole-free-filling | the same, the learner's own way | fill-whole.drop with tray | empty (app), fill (learner) | exactly one whole, both sizes used | A piece that does not fit comes back out. An undo arrow takes back the last piece. |
| multiplier-pair-two-fifths | multiply top and bottom by the same number | multiplier-pair.pair | 4 app steps | none | The bottom x2, then the top x2, then the verdict "equivalent". |
| reference-compare-through-one | 7/8 < 1 < 8/6 | reference-compare.pair | 6 app steps | none | Each side finds its own whole card; the references meet at 1. |
| unit-walk-ants-quarter-cm | 16 quarters = 4 | unit-walk.line (ants, cm) | 4 app steps | none | One ant ends at 1/4. Four reach 1. Sixteen reach 4. |
| cookies-one-dealt-group | one of 3 groups is a third | counting.groups (cookies, dealt) | deal, count (app); take (learner) | shaded = exactly one dealt group | Wrong plays moves. Groups are the collection's own. |
| cookies-which-third | 2 of 6 is a third | 3x counting.groups + 3 lettered options; S04 | pick (learner) | picture B | Three pictures, one lettered option under each. |
| laddoos-ringed-a-third | ring printed columns | counting.groups in a box | ring, take (app) | none | Rings drawn round columns; one lit. |
| laddoos-15-among-4 | 15 shared among 4: 3 each, 3 left | counting.groups | look, show (app) | none | Deal until none can go round; 3 left over shown. |
| a-third-written-beside-its-group | notes placed by Canvas | counting.groups | a (app) | none | A note sits under its group; a dotted end line marks where the parts end. |
| column-addition | 478 + 365 with carries | working.column; L01 | 5 app steps | none | Each line is born from the line above. Carries are visible. |
| target-option-states | the seven target states on options | 3 fraction.bar + 3 control.option (box); S04 | 7 state steps (app), pick (learner) | picture B | Selected, correct, wrong, revealed, muted, disabled and reset each look distinct. |
| target-line-states | line targets on triangle sides | figure.polygon + target.line | states (app), tap (learner) | base | Wrong is a cross on a red disc at the corner, one wiggle, then still. A line target is at least 60 units long. |
| target-point-states | point targets on corners | figure.polygon + target.point | states, tap | top corner | At most 12 points. |
| target-thing-states | thing targets on counters | fraction.set + target.thing | states, tap | 4th counter | Each disc is 40 to 120 units across. |
| target-zone-states | zone targets over quarters | fraction.bar + target.zone | states, open from each edge, close, right, tap | 3rd quarter | A zone is at least 28 units each way. It opens from base, top, start or end. A right zone takes the right hue with no tick. |

### 4b. Visual-model boards (15, all told, see form)

| Key | Teaches | Component | Steps (all app) | Acceptance |
|---|---|---|---|---|
| mo-01-number-line | 3/4 is three quarter-steps from 0 | number-line.point | split, read | Each whole is split into 4; three steps are counted. |
| mo-01-zoom (upper) | 2.37 lies between 2.3 and 2.4 | number-line.point (decimal, 3 levels, pin) | tenths, hundredths | Two zoom levels open in place. |
| mo-02-bar-of-wholes | 5/4 = 1 1/4 | fraction.bar (3 wholes in a row) | look, take | Five pieces are shaded across wholes. |
| mo-03-area-model | 2/3 of 1/2 = 2/6 | figure.cut-shape | half, thirds, product | See K22. |
| mo-04-bar-model | 3 units = 360 km, so 1 unit = 120 | fraction.bar (bare) | known, unit, whole | Braced units are labelled. |
| mo-05-shape-with-cuts | fold to test halves | figure.cut-shape (traced kite) | fold, open | The halves cover each other exactly. |
| mo-06-equal-groups | one of 3 groups is a third | counting.groups | deal, one | See K19. |
| mo-07-fraction-chart | 2/4 covers 1/2 | fraction.strip-stack | lay | See K20. |
| mo-08-repeat-a-piece | 4 quarters make one | fraction.strip-stack | repeat | See K21. |
| mo-09-folded-paper | 1/3 = 2/6 by folding | sheet.grid | fold, open | The parts double and the colour stays. |
| mo-10-equal-parts | 3/8 of a pizza | fraction.circle | cut, take | 8 equal slices; 3 shaded. |
| mo-11-common-unit-grid (upper, G04) | 1/2 and 1/3 on sixths | 2x figure.cut-shape | other, add | See K23. |
| mo-12-hundred-grid (upper) | 0.37 = 37 hundredths | fraction.grid (hundred) | tenths, three, hundredths | See K24. |
| mo-13-percentage-bar (upper) | 25% of 80 = 20 | tape.double-scale | split, match, take | The two scales align. |
| mo-14-length-on-the-line (senior) | the root of 2 on the line | number-line.point + instrument.compass | side, long, open, arc, mark | The compass swings the hypotenuse down onto the line. |

### 4c. The 12 learning intents (each must route to exactly one board)

| # | Intent | Moment | Layout | Components (slot) | Steps (who) | Judged |
|---|---|---|---|---|---|---|
| I1 | Introduce 3/4 on a strip | introduce | S01 | fraction.bar (model, focus) | look (app) | no |
| I2 | 3/4 in Riya's story | model | W01 | fraction.bar (model) + content.fact (callout, context) | scene, look, show (app) | no |
| I3 | 3/4 beside 2/4, which is more | model | S02 | 2x fraction.bar (model-1 focus, model-2) | look, show (app) | no |
| I4 | Spark's claim 3/4 < 2/4, shown | model | W01 | fraction.bar + content.claim (callout) | scene, look, show (app) | no |
| I5 | The learner shades 3/4 | try | S03 | fraction.bar (tappable parts) | look (app), answer (learner); the instruction is said, not written | no |
| I6 | The learner's shading checked | check | S03 | same as I5 | look, answer | yes, the answer |
| I7 | Pick 6/7 - 4/7 on a sevenths line | try | P05 | number-line.point + 3 control.option (list) + stem | look (app), answer (learner) | yes |
| I8 | 0.4 x 0.03 as lines of working | model, see | L01 | working.expression | write-product, count-digits-after, 1-place-tenths, tops-multiply-bottoms, thousandths-three-zeros (app) | no |
| I9 | 156 / 12 by long division | model, see | L01 | working.column | 7 app steps, each quotient digit after its product and remainder | no |
| I10 | A pattern from 1, + 2 each time | introduce | S01 | structure.pattern (note: not sequence.strip) | look (app) | no |
| I11 | Slide: title with its model | introduce | T02 | fraction.bar (formula slot) + title text | scene, look (app) | no |
| I12 | Slide: definition with its model | model | D08 | fraction.bar (diagram) + content.key-idea (body) + title | scene, look, show (app) | no |

Intent acceptance:
- Every board has one focus.
- There is one call to the eye per step.
- The scene is at rest at the end.
- The board validates.
- The router returns this exact layout and these components; it refuses any board that differs.

## 5. Proposed first comparison set (12)

| # | Target | Tier covered | Why |
|---|---|---|---|
| 1 | target-option-states | Locked base | The seven target states, verdict colours and hit sizes, on options over pictures. The smallest test of states. |
| 2 | target-zone-states | Locked base + basic | Zone minimum size, open-from-edge motion, a right state with no tick, a judged tap. |
| 3 | three-quarters-keyed | Basic components | The fraction pad input, stem, judging as the boxes fill. |
| 4 | roti-in-quarters | Domain | A core fraction model, a slice act, an on-model judged shade, the reply ladder. |
| 5 | cookies-one-dealt-group | Domain (absorbed MO-06) | A collection drawn as things, dealt groups, a set-based judgement, a wrong-moves ladder. |
| 6 | mo-12-hundred-grid | Domain (absorbed hundred grid + MO-12) | One board covers two origins; ruling then shares in two hues. |
| 7 | question-and-answer-number-line | Widget | A wide model in the P05 slot, fillUnknown, options leave; also the I7 route. |
| 8 | story-scene | Widget | W01, label on the object, fillLabel then judge, many holes. |
| 9 | claim-and-judge-fraction-chart | Widget + sequence | Claim verdict kept on the card while more evidence builds; layOn. |
| 10 | sequence-strip, presets "Odd numbers" and "Rule on the steps" | Kit sequence (domain + learner) | The richest kit: blanks, typed answers in place, rule testing with verdict marks, kit look overrides. |
| 11 | growing-picture, preset "Squares as dots" | Kit sequence | Gold/grey grammar, running sum, flight into the strip, the reviewed gold exceptions. |
| 12 | cube-to-hexagon (side 4) | Open slot proxy | The kit's own drawing with local geometry and its own motion: the nearest status-quo case of a seat's own drawing that must still pass checks. |

Also run intents I6 and I10 through the router as a routing check. I10 is interesting because the request names the sequence strip but routes to structure.pattern.

## 6. Open questions for the human

1. **G08 origins have no spec.** None of the 11 CBG08 origins (K7 to K17) has a kit spec, presets, sequence or reference board. Should the rebuild write teacher specs for them first, or compare only per interaction against the old renderings?
2. **Chapters without records.** The curriculum lists CBG07P1C03 and CBG07P2C04, but neither has a chapter record. Intents I8 and I9 and the lighter-card source come from G07. Are they in scope as kit targets?
3. **Lighter cards: local or global?** Reviewers said "apply these changes generally", but the old Canvas kept them scoped. Should the new locked base adopt lighter resting cards, perhaps as dedicated card tokens?
4. **Muted-box contrast.** The muted box text measures about 1.84:1. Keep it as the kit has it, or raise it to the text floor in the rebuild?
5. **One travel curve and one bounce.** The kit's curve and bounce differ from Canvas's. Should the rebuild pick one, and which?
6. **Labels past the board foot.** Arc and step labels fall past the board foot (figure-row, cube-to-hexagon). Fix this in the rebuild (move the strip up, or draw the steps above it), or reproduce it for comparison?
7. **Reviewed gold exceptions.** Several exceptions to "one gold thing" exist (Virahanka sum and box, growing step, new part with count and arc). Should they stay as named exceptions, or become a general rule ("one thing may be drawn as several marks")?
8. **Duplicate gifts.** figure.cubes is given by both K6 and K12, and number-line.drop by both K14 and K15. Is one component with two views the intended model?
9. **Story-scene answer.** In the reference boards the app plays the found value and the numpad has no Check. Should the learner type it in a rebuilt story-scene, and where is the judgement then (the label)?
10. **Open slot.** There is no status-quo board for a free seat drawing. Is cube-to-hexagon an acceptable proxy, or should a new open-slot target be specified?
11. **Hit size.** Is 56 px (Early and Middle) the size to verify at a phone viewport? The board's 924 x 519.75 is scaled, and some kit parts (strip boxes, rule slots) are only one touch target wide at design size.

## 7. Size note

- **Status-quo sources read**:
  - G06 kit specs: 33.4 KB.
  - Kit functions (read for intent only): 38.7 KB.
  - Chapter records: 7.6 KB.
  - TOKEN-PROPOSALS: 16.5 KB.
  - Reference boards: 61.1 KB top level, 31.8 KB widgets, 25.0 KB visual models.
  - intents.json: 18.3 KB.
  - plan.json: 63.1 KB.
  - About 295 KB in all.
- **Targets in this file**:
  - 24 kit targets: 6 with full specs, 18 from origins only.
  - 3 widget targets with 8 widget boards.
  - 52 board and intent rows: 25 reference boards, 15 visual-model boards, 12 intents.
- **Comparison baseline**: a seat rebuilding a kit today reads the kit spec, the kit functions, the chapter look and the component docs (about 40 to 90 KB per kit). The new system should land each target from a far smaller read.

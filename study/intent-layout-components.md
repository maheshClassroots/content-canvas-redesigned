# Intent study - layout and components

Slice: guidance 02-layout, 06-components, 07-diagrams, 08-content, 13-targets; components/plan.json (purposes, for/notFor, groups, roles); components/parts.json (part names only). Status quo: Content Canvas 2.5.0 at c16b8849. Intent only; no code, CSS or data shapes carried over.

## 1. Summary

- Layout: one fixed board in canonical units, scaled whole; up to three zones (header context, visualisation, footer context) that are reading roles, not boxes; fill, reading-load and hit-target floors that must hold at every supported width.
- Components: a small kit of building blocks (surface, pill, card, button, option, blank, pad, target) sharing one state language, plus about 25 maths model families and many text styles.
- Diagrams and content: mathematical accuracy over polish; one model per module; strict caps on lists, tables, media and illustration style.
- Targets: anything tapped to answer carries its kind and state as data, so one painter and one judge serve every target.
- The status quo states the right intents but buries them in 95 layouts, 182 variants, 336 part names and chapter-kit history.

## 2. Intent table

Tiers: LB = locked base, BC = basic component, DC = domain component, WS = widget-sequence, OP = open, ST = system-tooling, CS = consumer-specific.

### Layout (I-LAY)

| id | intent (what + why) | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-LAY-01 | Author every board in one fixed coordinate space and scale it whole, so there is one type scale and no per-device maths. | 924 x 519.75 canonical, 16:9, uniform scale | LB | kind:frame | 02-layout #layout | keep |
| I-LAY-02 | A board has up to three zones read in order; only the visualisation is required; zones are drawn by position and spacing, never panels, so the learner sees content not chrome. | 3 zones, 1 required | LB | slot:header, slot:footer, slot:model, info:context, info:explanation, info:instruction | 02-layout #zones | keep |
| I-LAY-03 | Header context names what this stretch is about and changes rarely, so it can anchor. | title 36 or statement 30, anchor expression 44; at most 1/5 of height | LB | slot:header, slot:title, content heading | 02-layout #zones | keep |
| I-LAY-04 | The visualisation is the main region; the model leads and labels sit beside what they name. | at least 55% of height; labels 16 | LB | slot:model, slot:diagram, slot:label | 02-layout #zones | merge into I-LAY-14 (one fill rule) |
| I-LAY-05 | Footer context is a cue in sync with narration, never the question and never a repeat of the spoken line, so screen and voice do not duplicate. | statement 30 or body 24; 1 line, 2 max | LB | slot:footer, content cue | 02-layout #zones | keep (make it a check: line count) |
| I-LAY-06 | Items flow in a row when compared or paired, in a column when they are cases or steps; dropped zones give their space to the visualisation; all zones keep the centre line. | - | LB | kind:frame | 02-layout #zones | keep |
| I-LAY-07 | Choose one skeleton per board state: stack (default) or beside (mirrorable); moving between skeletons is a move, never a cut. | 2 skeletons | LB | frame:full, frame:half, frame:major-left, frame:major-right | 02-layout #skeletons | keep |
| I-LAY-08 | Nine drawn layout variations show zone presence and row or column combinations. | 9 figures | - | kind:layout | 02-layout #layout-variations | overkill: derivable from I-LAY-06 + I-LAY-07 as parameters |
| I-LAY-09 | Zones arrive in reading order as the narration reaches them; the board recentres before a step arrives, never after, so nothing jumps under the learner's eye. | glide before step | WS | moment:*, move recentre | 02-layout #zone-timeline | keep |
| I-LAY-10 | A persistent anchor (the expression or model being explained) keeps place, size and colour across states and boards until its beat is done, so the learner knows what the new view refers to. | moves only, never cuts; compact form in a column | WS | slot:header | 02-layout #anchors | keep |
| I-LAY-11 | Board content flows in layout, not absolute positions (except fit root and diagram internals); one block gap between siblings; no inner margins; nothing meaningful overlaps except intended overlays. | one block gap | LB | css:* (layout classes) | 02-layout Structure | make it a check (overlap + gap audit) |
| I-LAY-12 | Fit by cutting content or splitting the board, never by shrinking the type step or clipping. | test at 585 px wide (about 329 tall); no clip; check both overflow axes | LB | limit:* | 02-layout Fit without shrinking | make it a check |
| I-LAY-13 | Learner controls stay large enough for a finger after the board is scaled down; compensation also applies to diagram hit regions and never steals a neighbour's area; if it cannot fit, simplify or split. | at least 44 physical px both ways; 56 for Early and Middle bands | LB | band:early, band:middle, css hit units | 02-layout Screen-space touch targets | keep (check) |
| I-LAY-14 | Teaching content fills the board enough to be read, without inflating type or panels to fake it; structural boards have ceilings instead. | content union at least 55% of usable height; intro and section at most 60%, divider 40%, feedback 50% | LB | board-kind:intro, board-kind:section, board-kind:divider, board-kind:feedback | 02-layout Fill and reading load | keep (check) |
| I-LAY-15 | Reading load is capped per grade band; re-read labels, options and legends count; one read-once passage counts as one element with its own cap; grids and ticks do not count. | band ceilings (words/elements/steps): Early 8/5/1, Middle 20/8/3, Upper 28/12/5, Senior 38/16/7; passage 30 words; Early no passage | LB | band:early, band:middle, band:upper, band:senior | 02-layout Fill and reading load; taxonomy band:* | keep (check) |
| I-LAY-16 | A content board carries one explanatory visual or formula; structural boards may be words only. | 1 visual | LB | board-kind:* | 02-layout Fill and reading load | keep |
| I-LAY-17 | A layout catalogue of slot recipes; pick the closest and keep its reading order. | 95 layouts | ST | layout:C01...W03, slot:* | 02-layout #layout-table; taxonomy layout | overkill: about 12 distinct intents (section 4) |
| I-LAY-18 | Two compared visuals are one composed visual with a common caption naming the relation; a model bridge shows the same quantity, a common whole and an explicit equality. | - | WS | layout:D18, layout:D03, slot:same | 02-layout Layout catalogue | keep |
| I-LAY-19 | On a voice-led board the question is spoken, so the board shows no stem; on-board text names results, never the question; a stem appears only when the learner must read to answer. | - | LB | layout:S01-S05, slot:stem, slot:label | 02-layout Voice-led stage layouts | keep |
| I-LAY-20 | In a row of pictures the picture itself is the choice; an optional lettered option under it must still meet the tap minimum on a small screen. | 3 or 4 pictures; option slot 84 high | WS | layout:S04, layout:S05, target:option | 02-layout Voice-led stage layouts | merge into I-CMP-29 (targets) |
| I-LAY-21 | Multi-step problems: a short nudge and the givens on top, a rail of known values beside the working. | nudge at most 6 words | WS | layout:L02, slot:nudge, slot:givens, slot:knowns | 02-layout Voice-led stage layouts | keep |
| I-LAY-22 | An applet's board mounts once and is never cut mid-applet; later states come from objects moving; a second model enters beside the first at the same unit size; a holding tray appears only when the tray is the maths. | 1 mount per applet | LB | move:*, kind:stage | 02-layout One board per applet | keep |

### Components (I-CMP)

| id | intent (what + why) | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-CMP-01 | Every block is built from four layers (tint, border, edge, ring), each with one job, so learners read "read-only", "tappable", "now" the same everywhere. | violet default; other hue only where anchored; gold only for one element now | LB | role:concept, role:attention, state:* | 06 #building-blocks | keep |
| I-CMP-02 | A surface is a read-only tint for structure, grouping or highlight; tappable adds border and edge; a group takes a lighter opaque tint so it does not read as an object. | tappable edge 1 px | BC | variant:ui-shape.surface, css surface | 06 Surfaces | keep |
| I-CMP-03 | The focus frame marks what is being worked on and travels with it; gold where groups already use surfaces; ring when an action is due now. | ring pulses twice then holds | BC | part focus-frame, role:focus | 06 Surfaces | keep |
| I-CMP-04 | Text pill (read-only) and tap pill (tappable) name terms; tap pills share one state language everywhere. | selected = blue border, edge spent; correct green + tick; wrong red + cross, kept until solved; disabled neutral | BC | state:* | 06 #tap-pills | keep |
| I-CMP-05 | Answer options look pressable without competing with the question; selection reads as pressed in; judgement settles the edge. | white face, 2 px grey outline, 1 px bottom edge; selected 3 px bright violet + light tint | BC | variant:control.option, target:option | 06 #multiple-choice | merge into I-CMP-04 (option = tap pill drawn for choosing) |
| I-CMP-06 | Options are fair: same rest style and width, parallel form, none singled out; distractors diagnostic and similar length; no all/none of the above; rotate answer position; keep source distractors and scoring. | - | BC | variant:control.option | 06 Choices | make it a check (style) + authoring rule |
| I-CMP-07 | A judged surface keeps its own tint; judgement adds a border and a corner badge. | 3 px border, badge top right | BC | state:correct, state:wrong | 06 Judged surfaces | merge into I-CMP-04 (one judgement look) |
| I-CMP-08 | A card is one self-contained subject the learner acts on as a whole; disabled fades content to grey. | - | BC | surface card | 06 Cards | keep |
| I-CMP-09 | Buttons are for learning actions only (check, reveal, replay, an operation); solid face with darker edge; square for one symbol; secondary is the light tint. | primary, secondary; violet default | BC | variant:ui-shape.button, variant:control.button | 06 Buttons | keep |
| I-CMP-10 | Button states are functional and never carry learning meaning; muted and disabled are the same grey in every hue; muted still presses. | - | LB | state:muted, state:disabled | 06 #button-states | keep |
| I-CMP-11 | A piece of text rises through forms (plain, anchored, highlighted, pill, tap pill, card) without changing its words, one building block per step. | 6 forms | BC | content highlighted, definition | 06 #text-forms | keep (as a principle, not as variants) |
| I-CMP-12 | A blank is a "?" slot; blanks wait muted and only one takes emphasis at a time so the eye goes to one; each is judged on its own. | one in emphasis | BC | variant:content.blank, variant:content.expression | 06 #blanks, #fill-blank | keep |
| I-CMP-13 | A fact flash is a short reference aside (unit conversion, known value) in a fixed tint so it never reads as working or a referent; it stays only while needed. | fixed teal fact tint, dotted border | BC | variant:content.fact, info:context | 06 #fact-flash | keep |
| I-CMP-14 | Digit highlight points at one digit without breaking the number; read once by a screen reader with the highlight named. | gap + gold surface | BC | variant:content.digits | 06 #digit-highlight | keep |
| I-CMP-15 | All text kinds are built from the same type scale and blocks and take the same states as one element. | heading title 36; cue one line | BC | variant:content.* (30) | 06 #text-blocks | keep intent; overkill as 30 variants (section 3) |
| I-CMP-16 | A number pad lets a child without a keyboard enter a number in the line: a growing box, a pad beside it that stays inside the board, keys at hit size, function-coloured keys, one entry one verdict. | 2 rows of 6 keys; digits cap refused with shake; placement right, left, over, under | BC | variant:control.numpad, param:control.decimal, param:control.check | 06 #numpad | keep intent; simplify (modes listed in section 4) |
| I-CMP-17 | A fraction pad keys top then bottom (and whole for mixed) with auto-advance and no tap between. | boxes one step smaller than a lone box | BC | variant:control.fraction-pad | 06 #fraction-pad | merge into I-CMP-16 (one pad, fraction mode) |
| I-CMP-18 | One component interface: pick type, variant, values, state; invalid input is refused before anything is replaced; never restyle a specimen to show a new value. | refuse before replace | ST | api:createComponent, kind:param | 06 #configuration-catalogue | keep |
| I-CMP-19 | Interactive callbacks report the new value only; they never judge, navigate or own lesson logic. | - | ST | api:* | 06 #configuration-catalogue | keep |
| I-CMP-20 | A model's states (selected, emphasis) frame it without changing its geometry; fixed notation (a right angle) exposes no quantity that could change it. | - | DC | state:* | 06 #configuration-catalogue | keep |
| I-CMP-21 | Every drawn piece has a part name and place so steps, judging and taps address it the same way on every model; naming a part that is not drawn is refused. | - | ST | part:* (326), check where-index | 06 #parts; parts.json | keep intent; overkill in vocabulary (section 4) |
| I-CMP-22 | Slider readouts never double up: labels or counter, not both; many intervals drop notches; labelled stops equally spaced; test min, max and every step. | more than 12 intervals: no notches | BC | variant:slider.* | 06 Slider variants | keep (as one slider with a readout setting) |
| I-CMP-23 | Feedback appears only after judgement, explains why, keeps the wrong attempt visible beside the correct one, allows retry or show-answer; hints are secondary and expand in place; no flashing on failure. | at most 2 hints in sequence, reserved room | LB | kind:after-wrong, state:wrong | 06 Feedback | keep |
| I-CMP-24 | Sounds are synthesised live, work offline, honour host mute; the wrong sound means "not yet", never a penalty; reuse the library before making a new one. | - | LB | sound:* | 06 #sounds | keep (owned by motion/sound slice) |
| I-CMP-25 | Colour carries information role so the same kind of piece reads the same on every board: explanation violet, context teal, instruction gold ring, result blue, judgement green/red only, history grey; completion is not green. | 6 roles | LB | info:*, role:* | plan.json roles | keep |
| I-CMP-26 | Component types are grouped by what they are for (number, fractions, story, shape, algebra, data, answer, text), each naming its information roles, so routing lands on a family first. | 8 groups | ST | group:* | plan.json groups | keep (routing) |
| I-CMP-27 | Every type states what it is for and what it is not for, naming the sibling to use instead, to stop near-twin misuse. | - | ST | type:* | plan.json types for/notFor | keep (strongest routing intent) |
| I-CMP-28 | Record which chapter kit gave a component and where it sits in the curriculum. | - | ST | kit:*, origins | plan.json origins | move to consumer (provenance log, not the design system) |
| I-CMP-29 | A target is anything tapped to answer; it carries its kind and state as data so one painter and one judge treat all targets alike. | 5 kinds | BC | target:*, type:target | 13 #targets | keep |
| I-CMP-30 | Each target kind has a minimum size so a finger can hit it. | point dot 7 in ring 14, hit 44; line at least 60 long, band 44; zone at least 28 each way; thing 40-120 | LB | target:point, target:line, target:zone, target:thing | 13 #target-kinds | keep (check) |
| I-CMP-31 | A target layer sits over its drawing in the drawing's units and names each target for a screen reader. | 1-24 targets; at most 12 points or 12 zones; frame 440 x 280 for most models | BC | type:target, limit:* | 13 #target-kinds | keep |
| I-CMP-32 | Seven target states; wrong never by colour alone; nothing sets its own colour. | default, selected, correct, wrong, revealed, muted, disabled | LB | state:* | 13 #target-states | merge into I-CMP-04 (one state language) |
| I-CMP-33 | Practice product boards use different cue, wrong-mark and stagger behaviour from Learn boards. | first cue 0.5 s, again 11 s, on 3.8 s, hand 47.6 px (Learn 56); wrong disc r 10; stagger within 600 ms | CS | context:practice, board-kind:practice | 13 #target-practice | move to consumer (context profile) |
| I-CMP-34 | One reference board per target kind plays every state. | 5 boards | ST | board-spec:target-* | 13 #target-boards | make it a check |
| I-CMP-35 | Diagrams describe geometry as data and derive labels and hit areas from it; show the lattice only when it is read or counted. | - | DC | part:* | 07 Shared drawing contract | keep |
| I-CMP-36 | Stroke, text and hit sizes are judged in screen units after the diagram's real scale. | - | LB | - | 07 Shared drawing contract | make it a check |
| I-CMP-37 | Line styles mean different things and must stay distinct; arrowheads are proportional to stroke. | hidden 6 4, construction 2 6, ghost 4 4; arrow length 3x stroke, half-width 2x | LB | variant:figure.edge | 07 Shared drawing contract | keep |
| I-CMP-38 | On number lines marks carry hue and ticks stay neutral; on a plane arrowheads mean "continues", endpoint dots mean "stops". | - | DC | type:number-line, type:graph | 07 #line-demo, #graph-demo | keep |
| I-CMP-39 | Static vertices get no dot unless named or counted; draggable ones get a small dot, larger hit area and a keyboard path. | - | DC | part vertex, handle | 07 Shared drawing contract | keep |
| I-CMP-40 | Drawings are to scale with truly equal partitions; "Not to scale" only for schematic geometry, never data charts. | - | LB | - | 07 Shared drawing contract | keep (check) |
| I-CMP-41 | Each informative figure has a one-sentence description naming the answer-bearing content; decorative art is hidden from assistive tech. | 1 sentence | LB | - | 07 Shared drawing contract | keep (check) |
| I-CMP-42 | One model per module, its unit introduced once and kept; concrete to representational to symbolic; a second model only for contrast or an equivalence bridge. | 1 model per module | WS | maths-model:*, visual-model:* | 07 Model recipes | keep |
| I-CMP-43 | The drawing must be mathematically right: count factors against the picture, every question answerable from the model, bridges show both sides; never trade correct for pretty. | - | DC | - | 07 Accuracy checks | keep (review check) |
| I-CMP-44 | Prose left-aligned beyond two lines; lists left-aligned and short. | lists at most 5 rows; objectives 3-4 | BC | variant:content.prose, content list variants | 08 Content primitives | keep |
| I-CMP-45 | Tables are quiet: horizontal rules only, no zebra, no vertical grid; compared numbers right-aligned and tabular. | at most 5 columns, 6 rows (plan.json says 5 rows) | BC | variant:content.table | 08 Content primitives; plan.json content.table | keep; unclear: 5 vs 6 rows |
| I-CMP-46 | Radii come in families: surfaces, formula panels and inputs share one; chips, markers, media have their own. | - | LB | css radius | 08 Content primitives | keep |
| I-CMP-47 | One callout per board. | 1 | LB | slot:callout | 08 Content primitives | keep (check) |
| I-CMP-48 | A claim someone in the story makes is a claim card, judged on itself with a corner badge, never struck through or written into the working. | - | WS | variant:content.claim, widget:claim-and-judge | 08 Content primitives | keep |
| I-CMP-49 | Applets carry no host chrome (breadcrumbs, progress, logos, rewards, close); navigation lives outside the board. | - | LB | - | 08 Content primitives | keep (check) |
| I-CMP-50 | Media keep information: fixed box, crop only when nothing needed is lost; set ratios; equal size in comparisons; height caps; caption below, no shadow or border; overlaid captions on an opaque surface. | ratios 16:9, 4:3, 1:1, 3:4, circle; heights 200 single, 150 for 2-3, 120 for 4+ | BC | variant:content.media, layout:M* | 08 Media and illustration | keep |
| I-CMP-51 | Illustration is flat and quiet so it never competes with the maths. | 2 tones per form; at most 4 board hues; no texture or gradient; isometric only for technical solids | LB | - | 08 Media and illustration | keep |
| I-CMP-52 | Real objects and people come from approved assets; natural skin colour is never recoloured. | - | OP | - | 08 Media and illustration | keep |
| I-CMP-53 | Reveal frame, givens, one operation at a time, result; reserve geometry first; support stepping back; reduced motion never reveals withheld answers. | min 120 ms between steps | LB | moment:* | 08 Reveal | keep (owned by motion slice) |
| I-CMP-54 | Loading shows the reserved frame and names the resource after a pause; failure shows a symbol, a plain sentence and a secondary Retry; no new state names. | name after 3 s | LB | state:* | 08 Reveal, loading and failure | keep |
| I-CMP-55 | Module shape: 3-5 takeaways, each board claim mapped to one; intro, objectives, closing patterns; practice repeats one skill; recall adds no new notation. | 3-5 takeaways; objectives 3-4 rows | CS | board-kind:* | 08 Module structure | move to consumer (lesson design, not Canvas) |

Total: 22 layout + 55 component intents = 77 rows; after merges about 66 distinct.

## 3. Component inventory

32 types, 182 variants (plan.json). Tier: BC basic, DC domain, WS widget-sequence, CS consumer/one-off.

| type (variants) | tier | action | near-twins | reason |
|---|---|---|---|---|
| ui-shape (2) | BC | merge | content surfaces, control.button, counter.held | surface and button are the base blocks; one each |
| content (30) | BC | split | ui-shape surface, card, control.input | mixes text styles (prose, lead, quote, note, footnote, caption, eyebrow, status, numeral, heading, cue), lists (4), table, maths text (formula, fraction, expression, digits), answer slot (blank), asides (fact, popup, claim, warning, key-idea, definition) and media. Split into text, list, table, maths-text, blank, callout, media. key-idea, definition, warning are compositions (surface + text) |
| control (13) | BC | split | target.zone vs hotspot; ui-shape.button vs button; content.blank vs input | button/option/media-option/input/toggle are basic; numpad + fraction-pad one pad; drag-drop, bins, match, reorder one arrange family; hotspot = target zone; tool-dial is instrument domain |
| target (4) | BC | keep | control.hotspot, control.option | the clean answer-surface model; absorb hotspot and option-as-target |
| slider (5) | BC | merge | counter | 5 variants are one readout setting |
| counter (2) | BC | merge | slider | held = counter on a surface |
| card (2) | BC | keep | control.option, content.definition | flip and reveal are one "hidden face" behaviour |
| counting (8) | DC | split | dot-field, area-model.array, fraction.set, place-value vs base-ten | 7 count models keep; switches (locker puzzle) is a one-off -> CS |
| dot-field (3) | DC | split | counting, area-model, sequence.table | square and triangle keep; growing is a G06C01 sequence -> WS |
| number-line (3) | DC | merge | fraction.number-line, unit-walk, story.road | one line with ticks as whole, decimal, fraction or per cent; vertical (power) a setting |
| place-value (2) | DC | keep | counting.base-ten | chart and table |
| arithmetic (4) | DC | merge | working.column | static vs played is a state, not a type |
| area-model (2) | DC | keep | fraction.grid, figure.cut-shape grids, counting.groups | tiles and array |
| fraction (8) | DC | split | tape, sheet, fill-whole, figure.cut-shape, story.tank, instrument.beaker | bar, circle, set, grid, shape keep; number-line -> number-line; bottle -> container; strip-stack is the fraction chart (own component) |
| tape (3) | DC | keep | fraction.bar | part-whole, comparison, double-scale |
| unit-walk (1) | DC | merge | number-line | unit hops are a number-line setting with an object look |
| reference-compare (1) | WS | move | multiplier-pair | composed of fraction cards, slots, signs: a widget, one chapter |
| fill-whole (1) | DC | merge | fraction strip-stack, fraction.bar | a one-whole row filled by pieces = fraction chart mode |
| multiplier-pair (1) | WS | move | reference-compare | two fractions + arrows + verdict: widget |
| story (2) | DC | merge | number-line + parts, fraction.bottle, instrument.beaker | road = path skin of a partitioned line; tank = container |
| figure (22) | DC | split | graph, transform, sheet, fraction.shape, area-model | shape (polygon, circle, ellipse, cut-shape), primitives (point, points, segment, ray, line, edge, face, angle), solid (cuboid, cylinder, cubes, net), lattice. polygon-row, complete-graph, koch, doubling, square-spiral are G06C01 one-offs -> CS or one sequence widget |
| construction-mark (6) | DC | merge | - | one marks component, kind as a setting |
| transform (5) | DC | merge | figure, stage move turn | one transform, kind as a setting |
| instrument (7) | DC | keep, trim | story.tank, fraction.bottle (beaker); control.tool-dial | ruler, protractor, compass, set-square, clock, balance; beaker -> container |
| sheet (4) | DC | trim | figure.cut-shape fold, fraction.grid | flat, strip, ruled keep; rolled is a container for another model (one-off) |
| working (3) | DC | merge | equation, arithmetic | lines of working, equals aligned as a setting |
| equation (2) | DC | merge | working, instrument.balance | solve and substitution are scripts on working |
| graph (7) | DC | merge | figure, number-line | one coordinate plane; point/line/segment/shape/solid/scene are layers on it |
| structure (9) | DC | split | venn, sequence (pattern), content.table (sample-space) | tree (factor, probability, decision, choice), ladder, relation (mapping, fan); pattern -> sequence; sample-space -> table |
| chart (14) | DC | merge | content.table | bar (single, double, stacked), histogram, line/area, scatter, pie/donut, pictogram, dot-plot, box-plot; frequency and cumulative are tables |
| venn (3) | DC | merge | - | one venn, arrangement as a setting |
| sequence (3) | DC + WS | split | structure.pattern, dot-field.growing, figure G06C01 rows | strip is DC; sums and table are G06C01 sequences -> WS |

Counts of status quo by tier (variants): basic about 58 (content 30, control 13, target 4, slider 5, counter 2, card 2, ui-shape 2); domain about 115; chapter one-offs about 9 (switches, growing, polygon-row, complete-graph, koch, doubling, square-spiral, sums, table) plus 2 widget-shaped types.

### Proposed leaner set (by intent)

| tier | components | settings-menu entries (was variants) |
|---|---|---|
| Basic (locked) | surface (plain, group, card, judged), focus-frame, button (primary, secondary, symbol), pill (text, tap), option (text, picture), text (heading, statement, body, cue, caption, aside, numeral), list (bulleted, numbered, checklist, stepped), table (grid, key-value), maths-text (expression, fraction, digits), blank, pad (whole, decimal, fraction, mixed), callout (fact, pointer, claim), media, target (point, line, zone, thing), slider, counter, toggle, arrange (place, sort, order, match), card-turn (flip, reveal) | 19 components, 50 entries |
| Domain (tuned) | counting (7), dot-array (2), number-line (3), place-value (2), column-method (4), area-array (2), fraction-whole (5), fraction-chart (1), tape (3), container-fill (1), path (1), shape (4), geometry-primitive (5), solid (4), lattice (1), construction-marks (1), transform (1), instrument (6), paper-fold (3), working (2), coordinate-plane (1), tree (2), relation (2), chart (8), venn (1), sequence-strip (1) | 26 components, 73 entries |
| Widget-sequence | reference-compare, multiplier-pair, claim-and-judge, story-scene, growing-pattern (absorbs dot-field growing, sequence sums and table, figure G06C01 rows) | 5 widgets |
| Consumer / retire | switches (locker puzzle), sheet rolled, tool-dial (unless a second use appears) | 3 |

Result: 45 components with 123 settings entries (basic + domain), plus 5 widgets, versus 32 types and 182 variants. Each component then has a single intent and a for/notFor line.

## 4. Overkill

| finding | evidence | proposal |
|---|---|---|
| 95 layouts | 13 prefixes (D 20, E 12, I 12, M 12, G 8, T 8, F 5, P 5, S 5, W 3, C 2, L 2, R 1); most are TITLE + one block + CAPTION permutations | about 12 by intent: single model; two models + relation (bridge); row of 2-4 (pictures or options); column of cases or steps; model beside explanation (media, chart, instrument, formula legend); model + control and readout; stem + answer area (options, box, drop zones, tray); working (lines, multi-step with knowns rail); story scene; text page (title, list, table, definition); recap/closing; feedback/hint. Skeleton, mirror and zone presence become settings |
| 9 drawn layout variations | duplicate the two skeletons with zones dropped | remove; generate from settings |
| 336 part names | 212 used by exactly one variant (e.g. orange-sign-slot, ref-left-empty, water-text, zhl) | a core vocabulary (about 30: whole, part, piece, cell, mark, tick, label, value, axis, point, side, vertex, face, edge, node, branch, bar, dot, blank, total, sign, arrow, region, member, row, digit, term, outcome) plus a small per-component tail declared with the component |
| content type with 30 variants | many differ only by type step or tint | 7 basic text components; key-idea, definition, warning, note are surface + text compositions |
| figure with 22 variants | 5 are G06C01 picture rows | split into 4 shape families; move rows to one sequence widget |
| number pad spec | about 600 words for one control: check on/off, answer-as-typed, decimal, padOpen, Learn vs Practice, written | one pad with modes (whole, decimal, fraction, mixed) and one judging rule; the board decides Check |
| Learn vs Practice target behaviour | separate cue timings, hand size, wrong mark, stagger | one behaviour in the base; Practice as a consumer context profile |
| version and provenance prose in rules | "2.5, from G06C07ST6J1", "kit 0.25.0", "replaces the contradictory scrim rules", "supersede the old about 40 words rule", review dates | changelog only; rules state the current requirement |
| slider 5 variants, chart frequency/cumulative, construction-mark 6, transform 5, venn 3, graph 7 | settings dressed as variants | one component with a setting |
| origins in plan.json | curriculum codes, kit keys | provenance log outside the design system |

## 5. What a from-scratch design should do differently

- Make layout a small grammar (skeleton + zones present + arrangement + mirror), not a catalogue; board kinds pick defaults.
- Build components in two strict layers: basic blocks that own all states and colour, domain models that only compose them. A model never paints its own state.
- One state language (default, selected, correct, wrong, revealed, muted, disabled, plus emphasis and attention overlays) shared by pills, options, blanks, pads, targets and model parts.
- Every requirement with a number becomes an automated check (fill, word ceilings, hit sizes, overlap, overflow at minimum width, line count of footer, one callout, list and table caps).
- Each component ships a for/notFor line and a single intent; a near-twin needs a written reason to exist.
- Part names: a shared core list; anything else declared locally and not part of the global vocabulary.
- Chapter-specific constructions start as widgets or consumer kits and are promoted to domain only on a second real use.
- Keep history out of rule text.

## 6. Open questions for the human

1. Tables: at most 5 or 6 rows? (08-content says 6, plan.json content.table says 5.)
2. Practice vs Learn target behaviour: should the new base adopt one, with the other as a context profile? Which is the base?
3. Hit target: is 56 px for Early and Middle the locked base, with 44 elsewhere, or 56 everywhere for simplicity?
4. Are story objects (road, tank) domain components or skins on number-line and container?
5. Should the G06C01 picture sequences (koch, doubling, complete-graph, polygon-row, square-spiral, sequence table and sums) live in Canvas at all, or in that chapter's kit?
6. Is media (photos, illustrations) part of Canvas or of the consumer, given the asset and skin-tone rules?
7. Module structure (takeaways, intro, objectives, closing): keep in Canvas or move to the lesson-design guide?
8. Is a layout id still needed per board for routing, or can boards declare skeleton + arrangement directly?

## 7. Size note

- Read: guidance HTML about 92 KB (02 20 KB, 06 58 KB, 07 3 KB, 08 4 KB, 13 7 KB); plan.json 63 KB; parts.json 29 KB (names only); taxonomy greps about 15 KB. About 200 KB in all.
- Guidance text: about 420 sentences; plan.json purposes about 230 sentences; parts 336 names.
- Distinct rules found: 77 rows, about 66 after merges, of which about 40 carry a measurable requirement. Roughly 1 distinct rule per 10 sentences; the rest is demo captions, API narration, history and per-variant description.

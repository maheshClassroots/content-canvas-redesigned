# Intent study - interaction, motion, sequences

Slice: `source/guidance/12-interaction.html` (whole), `source/components/behaviour-tokens.json`, `source/components/interaction-script.schema.json` (intent only), `reference/interaction/*` (names and purposes only), `source/components/board.schema.json` (steps, expect, afterRight, afterWrong, act). Status quo: Content Canvas 2.5.0 at c16b8849. Intent only, no code.

## 1. Summary

- On a teaching board the change is the lesson: only the maths model moves, and every motion says one plain thing (here, gone, there, changed, look, yes, not yet).
- Motion is a closed vocabulary with fixed timing, so seats compose meaning and never invent animation; values are tokens, never authored numbers.
- The tutor's voice is the clock: a step's motion starts as its line starts; one focus at a time; the board grows and never cuts.
- The application judges; the board only shows the verdict, through a fixed feedback ladder (right, first wrong, tutor's move) that never penalises.
- Sequences (lines of working, multi-step problems, widgets) are data played one step per learner act, so a new use case is new data, not new animation.

## 2. Intent table

Tiers: LB locked base, BC basic component, DC domain component, WS widget-sequence, OP open, ST system-tooling, CS consumer-specific.
Source shorthand: `12` = 12-interaction.html (heading in quotes), `BT` = behaviour-tokens.json, `IS` = interaction-script.schema.json, `BS` = board.schema.json, `REF` = reference/interaction.

### Interactions and system-wide motion rules (I-INT)

| id | intent (what + why) | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-INT-01 | Stage objects change only through the closed move set, an interaction or a declared kit move, so motion stays meaningful and consistent across seats | app code writes no keyframes, opacity, filters or positions | LB | level:move, kind:motion | 12 "Scope" | keep - make it a check |
| I-INT-02 | Every timing, easing, distance, colour and stroke comes from tokens so no seat invents values and motion keeps one rhythm | 0 literal values in applet code (IR02) | LB | kind:design-token, css:--cc-* | 12 "Rules" IR02; BT primitives | keep - check |
| I-INT-03 | A move touches only a fixed channel list so motion is predictable and auditable | channels: translate, rotate, opacity, stroke draw, fill, colour role (via role/hue/state, never literal colour) (IR01) | LB | kind:behaviour | 12 "Channels" | keep - check |
| I-INT-04 | Nothing grows or shrinks to get attention; size changes only where size is the maths, so learners never misread a size change as a quantity change | scale only on a flagged element set by an interaction (dilation, overfull carry), or during Flash pop / Pulse which return to size; one whole keeps its size (IR01, IR11) | LB | move:pulse, interaction:transform.dilate | 12 "Channels", IR11 | keep - check |
| I-INT-05 | Every move and interaction resolves when at rest so steps chain without guessed delays | each call signals completion at rest (IR04) | ST | - | 12 "Build procedure", IR04 | keep |
| I-INT-06 | Reduced motion must still tell the same story without movement | everything lands on its end state at once; end sound plays once; marks keep hue and glyph; physics shown at rest; hint still; loops show still form (IR03) | LB | - | 12 "Timing", IR03; BT reducedMotion | keep - check |
| I-INT-07 | The application owns order, judgement and scoring; motion only presents, so a verdict can never be faked by animation | verdict moves are called after the app judged (IR05) | LB | kind:player | 12 "Scope", IR05 | keep |
| I-INT-08 | One attention target at a time so the learner knows where to look | at most one of: tap hint, element in attention state, sheen while playing, notice primitive, feedback recipe (IR06) | LB | state:attention, move:sheen, move:tapHint | 12 IR06, "Primitive reference" rules | keep - check |
| I-INT-09 | An interaction is the standard way a maths idea moves on a given model, named type, variant, interaction and chosen by its stated use and non-use | fill only declared values; choose by description, useWhen, notFor | DC | interaction:*, type:*, variant:* | 12 "Build procedure", "Components and their interactions" | keep |
| I-INT-10 | An interaction runs only on the variants that support it, so routed boards never ask for impossible motion | unsupported pairs dropped by router | ST | route:interaction-on-variant | 12 "Components and their interactions" | make it a check |
| I-INT-11 | Each interaction states what the learner sees, its phases, timing tokens, sound, moves, end state and a replayable sample, so it is self-describing and testable | sample: start values, args, prior interactions | DC | kind:interaction | 12 "Components and their interactions" | keep - samples become generated tests |
| I-INT-12 | A learner gesture is reported as an act; the app judges and then plays the response | gesture -> act event -> judge -> interact | ST | - | 12 "Components and their interactions" | keep |
| I-INT-13 | The learner makes the change (cut, fold, hop, order); the board never shows it already made | interactions that bring a result start with the result hidden (IR10) | LB | - | 12 IR10, "result: false" para | keep - check |
| I-INT-14 | A motion nothing covers must not block a build: build it once as a shared kit move on tokens and raise an ask so it can join the set | kit move: tokens only, reduced-motion end state, resolves at rest | OP | kind:ask, kind:kit | 12 "Scope", "Build procedure" | keep - this is the open slot, checked |
| I-INT-15 | Redesigning an old applet replaces its motion with moves, leftovers recorded as exceptions | - | CS | - | 12 "Scope" | move to consumer (adoption) |
| I-INT-16 | Drag is pick up, seat, land; a refused drop shakes and goes home with its wrong mark kept; a drop on nothing goes home unmarked | IR20 | BC | move:lift, move:snap, move:settle, move:returnHome | 12 "The moves" changing place, IR20 | keep |
| I-INT-17 | Every drag has a keyboard path so it is accessible | lift with Enter or Space, arrows move gap to gap, drop; one token dragged at a time | BC | op:grab | 12 "Scripts" (grab) | keep |
| I-INT-18 | A tap step arms only the parts that are targets so the reference piece stays inert and hit size is checked | targets listed per step; others do nothing; picks one / add / toggle (toggle plays undo) | BC | answer:on-model | BS expect.gesture, targets, picks | keep |
| I-INT-19 | A verdict is never silent, even on a model that has no right/wrong state | tick or cross drawn beside it | BC | state:correct, state:wrong | 12 "Components and their interactions" | keep |
| I-INT-20 | Choices that branch open one level at a time within readable limits | probability tree max 2 stages; choice tree 1-4 levels, max 81 leaves (IR22) | DC | limit:structure.decision, limit:structure.choice-tree | 12 IR22, interaction table | keep |
| I-INT-21 | Folding into n is shown by counting flips that share one time span, creases nest and parts stay equal; too-fine splits fold in two directions | fold into 12 takes about as long as into 2; 1/5 into 8 -> 4 along then 2 across, grid of 40 | DC | interaction:sheet.foldInto, interaction:sheet.fold, limit:sheet.grid-nest | 12 "Choreography by learning intent" | keep - move to the sheet component spec |
| I-INT-22 | A ruled sheet is coloured before it folds so the given part is built on screen | colour step before fold | DC | interaction:sheet.colour | 12 "Choreography by learning intent" | merge into I-INT-21 |
| I-INT-23 | Instruments are tools: translucent, arrive from the tool dial, leave when done; their guides exist only while visible; drawn on tokens so both themes work | IR16, IR17 | DC | type:instrument, interaction:control.pick | 12 "Tools and materials", IR16-17 | keep |
| I-INT-24 | Pieces shown together to compare a quantity share one author-set scale sized for the largest, otherwise sizes lie | stated divisors per model (compass 105, ruler 366, tape 320, area model 272 cols / 170 rows, never under 6); over-board request refused naming the max (IR30) | DC | param:unitSize | 12 "One scale, to compare", IR30 | keep - check |
| I-INT-25 | A real quantity is never refused for its size; only nonsense or unreadable is refused | IR29 | DC | kind:limit | 12 IR29 | keep (limits study) |
| I-INT-26 | Things with weight move by a seeded simulation so the end state is known | fall, swing, slide (IR18) | DC | move:physics | 12 "The moves", IR18 | unclear - few uses; keep as one domain move if used |
| I-INT-27 | Sounds come from one synthesised palette, same pitch on repeats, host mute honoured on every call | palette of 52 named; near-duplicates merged (IR08) | LB | sound:* | 12 "Sounds", IR08; BT sfx | keep - shrink palette (see 3) |
| I-INT-28 | Feedback sounds never shame: a rising pair only for correct, wrong is two level notes, never a fall | IR08 | LB | sound:right, sound:wrong | BT sfx.rule | keep |
| I-INT-29 | All waits can be paused and resumed with time left, so the host can pause a lesson | - | ST | - | 12 "Timing" | keep |
| I-INT-30 | The tap hint is a hand on what to act on, not text or speech; it never points at the answer | 56 px Learn (47.6 practice); presses 3 times then rests or stops at first tap; one per board; visits each option once in turn, never rests on one; reveal only for tutor's move | BC | move:tapHint | 12 "The moves" tapHint | keep - practice size to consumer |
| I-INT-31 | A first cue shows where to start, once | dims around start, hint for about 3.8 s; Learn plays once; practice: no scrim, targets pulse 2x, at 0.5 s and again 11 s, stops at first touch | BC | move:firstCue | 12 firstCue; BT practice | keep Learn form; practice form to consumer |
| I-INT-32 | Answer controls have a fixed small set of motions (reveal, right, wrong, listen, slide in, pop, loading); a flash always goes with its tick or cross | - | BC | move:controlMotion | 12 controlMotion | keep (merge with states study) |
| I-INT-33 | A target has a closed set of states painted by the system | 7 states; revealed only on practice | BC | move:targetState, state:* | 12 targetState | merge into states study |
| I-INT-34 | Marks on a tapped picture zone are drawn by the system; wrong is a glyph never colour alone, correct is hue plus spoken verdict; small zones get a hit-sized disc; wrong never penalises | - | DC | move:markZone, move:unmarkZone | 12 markZone | keep |
| I-INT-35 | Hover is subtle and only on the clickable part | IR09 | BC | - | 12 IR09 | merge into states study |
| I-INT-36 | Control icons are system-drawn, themed, accessible and keep the hit target | 24-unit grid; accessible name or decorative | BC | api:icon | 12 "Control icons" | move to basic components study |
| I-INT-37 | Materials are the chapter's art or plain; a few textured food shapes by name | IR28; 8 named foods | CS | param:material | 12 "Tools and materials", IR28 | move to consumer (art law) |
| I-INT-38 | Old names keep running with a warning so built applets survive renames | 10 retired move names, 13+ retired op names | ST | - | 12 "Control icons" trailer; BT retired; IS x-retired | overkill in spec - keep only as migration map |
| I-INT-39 | Chapter-by-chapter list of motion still to build | 21 chapters | CS | - | 12 "Chapter map" | move to consumer (backlog, not normative) |
| I-INT-40 | Practice boards get different values for six motion tokens | hint size, cue start, cue repeat, cue pulses, scrim, wrong wiggles | CS | context:practice | BT practice | move to consumer (theme of the consumer) |

### Moves and motion (I-MOV)

| id | intent (what + why) | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-MOV-01 | A primitive is one verb with one meaning on the fewest channels; everything else is composed from primitives, never a new kind of motion | meanings: here, gone, there, changed, look, yes, not yet | LB | level:primitive | 12 "Motion primitives" | keep |
| I-MOV-02 | The primitive set is closed | 16: Enter, Exit, Recede, Move, Displace, Replace, Transform, Flash, Highlight, Ring, Sheen, Shake, Bounce, Pulse, Draw, Count | LB | move:* | 12 "The primitives", "Primitive reference" | keep - the redesign's move set |
| I-MOV-03 | Intensity is a parameter, not a new primitive; it changes amplitude, repeats and hold, never speed, so motion keeps time with the voice | 3 levels: subtle, standard, stressed | LB | - | 12 "Motion primitives" | keep |
| I-MOV-04 | Only one stressed moment per board so the key idea stands out | max 1 stressed per board | LB | - | 12 "Motion primitives" | keep - check |
| I-MOV-05 | Side-to-side motion that is not travel stays small so it never reaches a neighbour; rotation carries the intent instead | shake within 3 px; subtle 1 cycle half amplitude 2 deg, standard 3 cycles 3 px 4 deg, stressed 4 cycles 4 px 6 deg | LB | css:--cc-shake, css:--cc-wiggle | 12 "Primitive reference" | keep - check |
| I-MOV-06 | Enter: something new arrives by rising into place as it fades in; writing goes symbol by symbol; a model can arrive faint as an offer, then full | typeIn one tick per symbol at type-gap | LB | move:appear, move:typeIn, move:fadeIn, move:bringIn | 12 "The moves" entering | keep - one primitive, 3 options |
| I-MOV-07 | Exit: nothing vanishes in a cut; leaving is the only way out and is reversible | - | LB | move:leave | 12 "The moves" | keep |
| I-MOV-08 | Move: a thing goes there; straight to make room, arc over others to travel to where it is used, anticipation for a sent object, small hops for counting steps | arc apex at arc-lift above higher end; hop per step with tick | LB | move:glide, move:arc, move:send, move:hop, move:copyMove, move:moveAway, move:turn | 12 "The moves" changing place | keep - one primitive with path option |
| I-MOV-09 | Displace: neighbours make room or close up | - | LB | move:travel (make-room), move:glyphArrive | 12 "The primitives" | keep |
| I-MOV-10 | Replace: this becomes that in one slot | leave + appear in one place | LB | move:swapGlyph | 12 "The primitives" | keep |
| I-MOV-11 | Transform: one thing opens into its parts or parts merge into one, from where it stood | split from own centre; converge then result fades in at fade-at | LB | move:splitOpen, move:converge, move:turnGlyph, move:percent, move:part | 12 "The moves" writing | keep; percent/unpercent overkill as own moves |
| I-MOV-12 | Recede: the part under study stays, the rest waits; readable text stays readable | 2 levels: rest, recede; fade once | LB | move:rest, move:unrest, move:mute, role:history | 12 "Looking at a part" | keep |
| I-MOV-13 | Highlight: gold marks the idea while the tutor says it, one term at a time, in every place it appears, released before the next | gold only for current highlight | LB | move:tint, role:focus | 12 "Choreography" explain row, "The primitives" | keep |
| I-MOV-14 | Same-thing hue: the same thing in two places takes one categorical hue so links are visible | max 4 hues per board (except place-value anchored); gold never a group hue | LB | role:same-thing | 12 tint, underline | merge into colour study |
| I-MOV-15 | Value roles carry meaning across the board: givens attention, found values action everywhere, history muted | IR25 | LB | role:given, role:known, role:history | 12 IR25; BT roles | keep - check |
| I-MOV-16 | Flash: this just changed, one gold pop then gone | only stage objects, never buttons, chips or controls | LB | move:pulse (pop) | 12 "Primitive reference" | keep |
| I-MOV-17 | Ring and Sheen: look or act here next | ring 1-2 pulses; sheen one pass; each counts as the one attention target | LB | move:setState(attention), move:sheen | 12 "Primitive reference" | merge Sheen into Ring as its stressed form |
| I-MOV-18 | Pulse: emphasis on demand, not a verdict and not attention | once or a whole number of times, never a loop, no sound, max 1 per moment | LB | move:pulse | 12 pulse | merge into Flash (both are "this one, now") |
| I-MOV-19 | Shake: not this, not yet | see I-MOV-05 | LB | op:shake, move:returnHome | 12 "The primitives" | keep |
| I-MOV-20 | Bounce: yes, this landed; lift and settle, no scale, no sound of its own | subtle 4 px, standard one overshoot, stressed 1.5x lift two overshoots | LB | move:bounce, move:settle | 12 bounce | keep |
| I-MOV-21 | Draw: connect, underline, construct, cancel, show reach | strike then leave for cancel; dotted reach before distributing | LB | move:draw, move:strike, move:reach | 12 "The moves" writing | keep |
| I-MOV-22 | Count: units numbered one beat apart, numerals give way to a label naming the result | quick pace for confirming counts; one figure per count | LB | move:countBadge | 12 countBadge | keep - drop the practice corner-tag rule (see 4) |
| I-MOV-23 | Annotate: text, braces, outlines, guide and end lines placed by the system on parts; ink never fill, never colour alone; kept through redraw | places: beside, before, over, under, inside, end | BC | move:note, move:braceParts, move:outlineParts, move:guideLine, move:endLine, move:unmark | 12 note, braceParts | keep - one Annotate move with kinds |
| I-MOV-24 | A frame shows what is being worked on and travels with it; the answer frame stays | 1 focus frame at a time | BC | move:focusFrame, move:answerFrame | 12 focusFrame | keep |
| I-MOV-25 | Shade a part with the concept fill from its natural edge or centre; mirrored in right-to-left | auto: centre for circle/sector, base for bar/rect | LB | move:shadePart | 12 shadePart | keep |
| I-MOV-26 | Judge shows a verdict on the object: hue plus glyph plus motion; held for an author-given span, never estimated from line length; wrong marks accumulate until solved; correct stays until stage changes | default hold token; on correct, siblings recede | LB | move:judge, move:unjudge | 12 judge | keep |
| I-MOV-27 | Feedback is a recipe, never its own primitive: mark + one primitive + sound, never colour alone; positive lifts, negative shakes, neither scales | 7 recipes: correct, wrong, final result, key inference, digit highlight, mismatch, refused | LB | - | 12 "Feedback recipes" | keep - fixed set |
| I-MOV-28 | Every move has one definition: channels, duration, easing, path, sound, end state, reduced-motion behaviour | 66 tokens, each fully stated | LB | behaviour:* | BT behaviours | keep intent; merge tokens and moves into one record |
| I-MOV-29 | Duration tokens are chosen by use, not by taste | enter: fades, faint entry, leave; morph: travel, parts, line-ups; draw: strokes and long travel; beat: one counted unit; hold: judgement default | LB | css:--cc-enter etc | 12 "Timing" | keep |
| I-MOV-30 | Siblings stagger by a fixed gap so they arrive in order | Learn 70 ms; practice by count: <=3 items 160 ms, <=10 600/n min 55, <=30 600/n 20-160, >30 a row at a time | LB / CS | move:staggerByCount | 12 "Timing" | keep Learn; formula to consumer |
| I-MOV-31 | Moves compose by running together; a replacement is exit plus enter, making way is exit plus move | - | LB | - | 12 "Scope" | keep |
| I-MOV-32 | Writing a numeral into a row: neighbours make room, then it arrives with one pulse | - | LB | move:glyphArrive | 12 glyphArrive | merge into I-MOV-09 + I-MOV-06 |
| I-MOV-33 | A relation glyph teeters once and agrees with the model | glyphs ?, >, <, =, not-equal | DC | move:teeter | 12 teeter | keep in compare widget |
| I-MOV-34 | Cut along a figure's own line with a tool and the material's sound | tools: knife, wheel, scissors, auto | DC | move:toolCut | 12 toolCut | keep - domain move |
| I-MOV-35 | Line pieces up edge to edge from one start line to compare size | - | DC | move:lineUp | 12 lineUp | merge into compare sequence (I-SEQ-08) |

### Sequences, steps and feedback (I-SEQ)

| id | intent (what + why) | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-SEQ-01 | The voice is the clock: a step's motion starts when its line starts, because the host only knows when speech ends | never timed to a word or to a line's expected length | LB | - | 12 "Choreography", "Build procedure" | keep |
| I-SEQ-02 | One claim, one focal element, one attention target at a time; what moves now matters now, explained things rest | - | LB | - | 12 "Choreography" | keep |
| I-SEQ-03 | The board grows, never cuts: header context first, single whole first, each given built on screen | - | WS | - | 12 "Choreography" | keep |
| I-SEQ-04 | Choreography is chosen by what the learner should do in the moment, from a fixed set of intents | 5: observe-think, build the visual, explain with highlights, compare, check | WS | moment:introduce, moment:model, moment:try, moment:check | 12 "Choreography by learning intent" table | keep - these become sequence widgets |
| I-SEQ-05 | Observe: bring one object in, a silent beat, point at what to notice, ask | silent beat = 2 beats | WS | - | 12 choreography table + sample 1 | keep |
| I-SEQ-06 | Build: whole first, each change in order one per line, symbol written from the model never before it, then the cue | - | WS | - | 12 choreography table + sample 2 | keep |
| I-SEQ-07 | Explain: each term highlighted in sentence, symbol and model together, released before the next; sentence stays | - | WS | - | 12 choreography table + sample 3 | keep |
| I-SEQ-08 | Compare: second model beside the first at the same unit, lined up on one start line, relation in its slot | one whole, one unit | WS | - | 12 choreography table | keep |
| I-SEQ-09 | Check: attention on the answer surface, learner acts, app judges, wrong mark stays until solved | - | WS | - | 12 choreography table | keep |
| I-SEQ-10 | Growing-board layout: first frame centred with no motion; recentre glide comes before a step, never after; a group is laid out once as a whole; nothing moves if already centred | anchored exception for shapes resized by their corner | ST | move:recentre, layout:* | 12 "Layout of a growing board" | keep - make automatic, not authored |
| I-SEQ-11 | A worked solution is steps, one per learner act; each changes the line once in a way the learner can follow; simultaneous changes are wrapped together | 1 op per learner act (IR27) | WS | interaction:working.step, op:together | 12 "Working-line ops", "Scripts" | keep |
| I-SEQ-12 | Steps carry no words; the tutor's line lives elsewhere keyed by step | IR27 | WS | - | 12 "Scripts"; IS description | unclear - board steps carry their line; unify (Q4) |
| I-SEQ-13 | The line above is history: each new line is carried down and the old stays readable and muted | - | WS | op:copyDown, op:newline | 12 "Working-line ops" | keep |
| I-SEQ-14 | Every line is born from the line above; every number has a visible source; no side labels | IR12 | WS | op:splitOpen, op:merge, op:insert, op:replace | 12 IR12 | keep |
| I-SEQ-15 | A closed set of line-changing ops covers written working | 19 learner-facing ops in 6 families (carry the working, change a part, move terms, brackets, fractions, column methods) | DC | op:* | 12 "Working-line ops" table | keep the ~19; drop the rest (see 3) |
| I-SEQ-16 | Equality chain: simplifying shows a hanging equals after the first line; a named chain names itself only at first and framed last line | IR13 | DC | variant:working.expression | 12 IR13 | keep - check |
| I-SEQ-17 | Multiplication and minus use the true signs | IR14 | LB | - | 12 IR14 | move to typography study (check) |
| I-SEQ-18 | Place value is unbreakable in column methods: every digit at rest centred on its column; multi-digit results written digit by digit | IR15 | DC | variant:working.column | 12 IR15 | keep - check |
| I-SEQ-19 | A run of steps plays one beat apart; a step can flow on with no beat for one continuous method | - | WS | - | 12 "Scripts"; IS steps.flow | keep |
| I-SEQ-20 | Full working scrolls up a line by itself; no op names it | - | ST | move:scroll | 12 "Scripts" | keep |
| I-SEQ-21 | A token the learner may drag along its line, answered by the app seating it | one token at a time | DC | op:grab, op:ungrab | 12 "Scripts" | keep (rare: 1 script) |
| I-SEQ-22 | A step can be played by a named learner button | 2 buttons: Rearrange, Count repeats | CS | - | 12 "Scripts"; IS steps.button | move to consumer |
| I-SEQ-23 | Multi-step problem loop: nudge plus givens chips, a knowns rail with one slot per unknown, then per part clear, new line with sources flying in, work, deposit; last slot is the answer | nudge <= 6 words (IR26); given chip text <= 24 chars | WS | layout:problem, op:statement, op:ledger, op:deposit | 12 "Multi-step problems", IR24, IR26; IS x-statement | keep |
| I-SEQ-24 | Givens are extracted and knowns recalled, never retyped, so every quantity's origin is visible | IR24 | WS | move:extract, move:recall | 12 IR24 | keep - check |
| I-SEQ-25 | A found value travels back to where it was asked (cell, blank, rail, label) | IR23 | WS | move:deposit, move:fillUnknown, move:fillLabel | 12 IR23, "Widgets" | keep |
| I-SEQ-26 | A word problem with an object opens as its scene: unknown as a label on the object, clue as a fact card, no printed question | - | WS | widget:story-scene | 12 "Multi-step problems", "Widgets" | keep |
| I-SEQ-27 | A widget is a whole board pattern named by its use; it is handed back as a skeleton whose lines a model writes; it takes only listed objects | 3 widgets: question-and-answer, story-scene, claim-and-judge | WS | level:widget, widget:*, need:widget | 12 "Widgets" | keep - the core model for the redesign |
| I-SEQ-28 | A widget board stays balanced as controls come and go | columns packed one region gap apart, centred, glide on change | WS | - | 12 "Widgets" | keep - check |
| I-SEQ-29 | Question-and-answer on a wide model keeps the model at full type size | wide frame 760 x 180; working and option row fixed height | WS | route:layout-question-on-wide-model | 12 "Widgets" | keep values inside the widget, not the chapter |
| I-SEQ-30 | Referents map what symbols stand for to hues so one thing shares one hue everywhere | - | WS | - | 12 "Widgets" | merge into I-MOV-14 |
| I-SEQ-31 | A board step says who acts (app or learner), its stage, its one tutor line, what plays, and what answer it expects | 1 line per step | WS | by:app, by:learner, stage:*, verb:*, answer:* | BS steps | keep |
| I-SEQ-32 | A learner step can need several right acts before it ends | until-condition over the model's values | WS | - | BS expect.until | keep |
| I-SEQ-33 | When it is the learner's turn they are told what to do now | one hint line | WS | - | BS expect.hint | keep |
| I-SEQ-34 | Right answer: a praise line and what follows | afterRight {line, acts} | WS | - | BS afterRight | keep |
| I-SEQ-35 | First wrong answer (rung 1) is a line plus one of three ways the model responds: line alone, the model's wrong ending, or the picture stays and the right moves replay minus anything that tells the answer | 3 kinds; default: moves if acts given, else reply | WS | after-wrong:reply, after-wrong:moves, after-wrong:stays, kind:after-wrong | BS afterWrong; 12 "Components and their interactions" | keep - simplify defaults (see 5) |
| I-SEQ-36 | After two wrong tries (rung 2) the tutor demonstrates; praise does not follow because the learner did not do it | source order: demonstrate, else the right act, else tap every right part | WS | - | BS expect.demonstrate, play, index | keep |
| I-SEQ-37 | A step that can be wrong must have a rung-2 source, so no learner is left stuck | refused otherwise | ST | - | BS demonstrate description; 12 "ladder" | keep - check |
| I-SEQ-38 | Wrong never penalises; it means "not yet" | wrong marks cleared for next try | LB | - | BT sfx.library; 12 markZone | keep |
| I-SEQ-39 | Per-tap responses on a gesture step, with right-only and wrong-only variants, replace component judging where given | respond, respondRight, respondWrong, effect none/own | WS | - | BS expect.respond* | merge into I-SEQ-34/35 (one response per verdict) |
| I-SEQ-40 | A reorder is judged in place; reveal is the last rung | IR21 | WS | - | 12 IR21 | merge into I-SEQ-36 |
| I-SEQ-41 | The same board plays as an applet (waits for the learner) or as a video (plays the expected act) | - | ST | kind:player | BS description, expect.play | keep |
| I-SEQ-42 | An idle ladder exists whose first rung is a silent tap hint | - | WS | - | 12 tapHint (defined elsewhere) | unclear - not defined in this slice |
| I-SEQ-43 | Reference scripts and recipes are examples, never authoring input; the source wins over a sample | never loaded into authoring context; never reused (IR27) | ST | script:*, recipe:* | REF README; 12 "Where each layer lives" | keep - turn them into test fixtures |
| I-SEQ-44 | Use cases per thread show which methods the ops already cover | 61 use cases, 43 play, 18 planned | CS | - | REF use-cases.json | move to consumer (planning) |
| I-SEQ-45 | Script tokens are written in a compact text notation (tight spacing, exponents, fractions, named knowns, units, labels) | sup scale .7 | DC | - | 12 "Scripts" spec table | overkill - a string mini-language; use structured tokens |

## 3. Inventory judgement

| Inventory | Today | Distinct by intent | Smallest closed set proposed | One-offs / notes |
|---|---|---|---|---|
| Moves | 68 | ~22: the 16 primitives + Annotate + Frame + Judge + Shade + Drag (lift/seat/land/home) + Recentre | **16 primitives x 3 intensities**, plus **6 system moves** (annotate, frame, judge, shade, drag, layout) = 22 | 7 are inverses (un-*) - make undo generic; percent/unpercent, fillUnknown/fillLabel, glyphArrive, copyMove/moveAway, lineUp are compositions; physics, toolCut, turn, teeter are domain moves |
| Behaviour tokens | 66 | same as moves (1:1 with move, 64 of 66 name a move) | **0 separate**: one record per move | a second catalogue of the same thing; groups (enter-exit, travel, glyph, emphasis, knowns) mix primitives with widget steps (extract, deposit, recall, clear-working) |
| Interactions | 217 ids (182 distinct verb names; 279 counting variant pairings) | ~30 verbs: cut/split, shade/pick, fold/unfold, count, group/share/bundle, place/drop/seat, hop/jump, zoom, grow/build/add, take, clear, reveal/cover, flip, translate/reflect/rotate/dilate/fit, measure/construct, plot/draw line, sort/order, match/link, fill, operate, light, name/label, open/collapse level, step/play | **~30 generic verbs** that apply to any model's parts, typed by params | ~60-80 lesson one-offs: most of dot-field (26: shell, L, staircase), sequence (16), figure (44: spiral, hexagon, peelShell, sumShell...) |
| Ops | 53 | 19 learner-facing + ~12 setup + inverses | **~19 ops + together**; setup becomes widget slots; undo generic | unused in all 45 scripts: percent, unpercent, unreach, wait, note; used once: bringDown, shake, addFrac, unfrac, slots, grab, ungrab; top 5 (merge, newline, tint, copyDown, answerFrame) are 410 of ~830 uses |
| Scripts | 45 (38 working, 7 problem; 274 steps) | ~8 method families (expression, equation, column add/sub, long division, ladder, matrix, multi-step, drag-token) | **0 in spec**; ~8 kept as test fixtures | 10 power-* variants are one family |
| Sounds | 52 | ~20: feedback 4 (right, right-small/solved, complete, wrong), prompts 2 (hint/nudge, start), interface 4 (select, toggle, open/close, blocked), motion 5 (tick, whoosh, drop/thud, pop, scratch), contact by material 5 | **~20** | many contact sounds (crunch, slap, creak, zip, rattle, whip, rumble, card-up/down) serve one interaction each |
| Recipes | 26 | 0 new: each is one op or token looped as a demo | **0 authored**; generate demos from the move/op list | pure duplicate of ops |
| Feedback recipes | 7 | 7 | 7 (keep) | - |
| Choreographies | 5 | 5 | 5 sequence widgets | - |

## 4. Overkill

| # | What | Why drop or simplify |
|---|---|---|
| 1 | Four descriptions of the same motions: primitive table, moves table, 66 behaviour tokens, 26 recipes (plus reference samples) | one fact in four places drifts; one record per move, demos generated |
| 2 | Per-model bespoke interactions (182 verb names, many used by one lesson) | seats read a huge menu; generic verbs on parts with typed params cover the intent |
| 3 | Practice-vs-Learn forks inside motion (6 token forks, cue timings, staggerByCount formula, hint 47.6 px, count-badge corner-tag algorithm, revealed state practice-only) | consumer theming leaked into the base; belongs to the consumer's profile |
| 4 | Feedback knob soup: afterWrong 3 kinds + 5 aliases, respond / respondRight / respondWrong / effect, demonstrate / play / index fallback chain, tells flag | same intent (show right, show not-yet, then demonstrate) expressed through ~10 fields |
| 5 | Retired names carried in the normative spec (10 moves, 13+ ops, after:* and bare aliases, emphasis role) | migration map, not rules |
| 6 | Script token mini-language inside strings | a second syntax to learn and validate; structured tokens are checkable |
| 7 | Setup ops as script ops (statement, figure, ledger, cells, slots, band, rule, line, note, tight, wait, clear) | they declare layout, not change; they belong to the widget's slots |
| 8 | Chapter map backlog, control icons, food materials, adoption rules in the interaction chapter | non-motion content; move out |
| 9 | Five overlapping "look here" signals (Flash, Highlight, Ring, Sheen, Pulse) | Sheen folds into Ring, Pulse folds into Flash; keep 3 (Highlight, Ring, Flash) |
| 10 | Very long single-move prose (countBadge, tapHint, judge, firstCue each a paragraph of edge cases) | most edge cases are tests, not guidance; keep intent + requirement, move the rest to checks |

## 5. What a from-scratch design should do differently

- **Sequences as widgets with holes.** Each of the 5 choreographies, the working method families, the multi-step loop and the 3 widgets is a fixed step list. An agent fills typed holes (the model and its values, givens, the tutor lines, the right-answer predicate, the wrong ending if any). It never adds, reorders or times steps.
- **Declare states, not motions.** A step declares the board state after it; the system picks the primitive from the difference (new thing = Enter, gone = Exit, changed value in place = Replace, moved = Move, split/merged = Transform) and the intensity from the step's role. Authored moves only for intent the diff cannot see (highlight, count, ring).
- **One record per move** holding meaning, channels, token timing, sound, end state and reduced-motion end state; docs, demos and checks generated from it.
- **Feedback ladder as one fixed component**: rung 0 right (praise + confirm), rung 1 not-yet (one of 3 kinds, default derived), rung 2 demonstrate (derived from the expected act unless given). Required fields: expect + line. Everything else has a derived default; a missing rung-2 source is a check failure.
- **Layout is automatic**: recentre, scroll, balance and stagger are never authored.
- **Generic interaction verbs on parts**: ~30 verbs that work on any model's named parts; a model declares which verbs it accepts. Lesson-specific motions go to the open slot as checked kit moves.
- **Working lines as structured tokens** with a source for every number (from-line, given, known), so IR12/IR24 are checkable without a string grammar.
- **Consumer profiles** (Learn, Practice) override a small named set of values; the base never mentions a consumer.
- **Every stated requirement is a check**: channel list, no scale, one attention target, one stressed moment, shake bound, reduced motion end state, tokens only, place-value centring, one scale to compare.

## 6. Open questions for the human

1. Are the Practice motion differences (cue repeats, single wiggle, smaller hint, count-by stagger) a consumer profile, or must they live in the base?
2. Can the "look here" signals drop from 5 to 3 (Highlight, Ring, Flash), folding Sheen and Pulse in?
3. Is the 3-level intensity actually used by seats, or is standard plus one stressed moment enough?
4. Board steps carry their tutor line, working scripts keep it outside (guide.steps). Which convention wins?
5. How many rungs does the ladder have: 2 (wrong, demonstrate) or 3 (with reveal as last rung, IR21)? Where is the idle ladder defined and is it in scope?
6. Sound: is the palette part of the locked base or a consumer asset? Is ~20 enough?
7. Are physics, toolCut, turn and teeter used enough to stay as domain moves, or go to the open slot?
8. Should the 60-80 lesson-specific interactions (dot-field, sequence, figure shells) migrate as kit moves in the consumer, not components?
9. Which widgets are in scope for the first rebuild beyond question-and-answer, story-scene and claim-and-judge (for example the 5 choreographies as widgets)?
10. Do the per-model compare-scale divisors (105, 366, 320, 272/170) stay as requirements, or should "fit the largest" be computed?

## 7. Size note

- Read: 12-interaction.html 110 KB (about 75 KB text, read fully), behaviour-tokens.json 64 KB (structure, all 66 ids, groups, practice, sfx, roles), interaction-script.schema.json 15 KB (all 53 op descriptions), board.schema.json 23 KB (steps, expect, after*, act), reference/interaction about 150 KB (names, counts, op usage only). Roughly 380 KB touched, about 200 KB read closely.
- Rules: 120 intent rows here (40 INT, 35 MOV, 45 SEQ); about 90 remain after the merges and moves-out marked; the chapter alone has roughly 600 sentences plus about 200 per-token notes, so about 1 distinct rule per 9-10 sentences.

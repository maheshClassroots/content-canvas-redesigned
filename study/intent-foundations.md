# Intent study - foundations

Slice: `source/guidance/00-contract.html`, `03-type.html`, `04-colour.html`, `05-states.html`, `source/contracts/canvas-contract.json` (Content Canvas 2.5.0, c16b8849). Token family names from `source/assets/canvas.css` (names only). Interaction, layout and component sections of the contract JSON are noted only where they overlap this slice; they belong to other slices.

## 1. Summary

- Foundations fix what a board looks like before any component exists: one coordinate space, age bands, a type ladder, three colour roles plus a hue ladder, and a closed set of element states.
- The core idea is that every visual property has exactly one meaning (tint = grouping, border + edge = can act, gold = look now, green/red = judged), so a child reads meaning before words.
- Contrast, fill strength, hue budget and hit size are stated as numbers and are meant to be machine-checked in both themes.
- The contract also defines conformance: closed vocabulary, prohibitions, eleven acceptance areas and a per-applet acceptance record.
- Much of the source is history, aliases and per-element demos layered on top of perhaps 60 real rules.

## 2. Intent table

Tiers: LB = locked base, BC = basic component, DC = domain component, WS = widget-sequence, OP = open, ST = system-tooling, CS = consumer-specific.

### 2.1 Contract and scope (00-contract, contract top level)

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-FND-01 | One authored source per fact; every embedded copy, table and reference page is generated from it, so nothing drifts. | - | ST | - | 00-contract "Authority and boundaries"; contract `authority` | keep |
| I-FND-02 | Conformance is never claimed from appearance or component validity alone; it needs check evidence. | - | ST | - | 00-contract intro paragraph | make it a check (acceptance record gate) |
| I-FND-03 | The room shows through: document, applet root and board stay transparent; only local content surfaces paint a fill, so the host theme owns the backdrop. | - | LB | prohibition "board background" | 00-contract principle 01; contract `acceptance` Theme | keep; make it a check |
| I-FND-04 | One claim and one focal element per board; a referent keeps its role across the module, so attention is never split. | 1 claim, 1 focal | LB | - | 00-contract principle 02; contract `acceptance` Meaning | keep |
| I-FND-05 | Depth means touch: flat tint is read-only, border + edge means actionable, a button has the deepest edge; pressing or choosing spends the edge; a settled answer has none. Pressability is carried by geometry, never by a hue. | edges in I-FND-39 | LB | - | 00-contract principle 03; 04-colour "Concept / Attention / Action" note | keep |
| I-FND-06 | A custom component may add geometry and behaviour but must use the shared vocabulary and pass the same checks; if the vocabulary cannot express it, extend and version the system first. | - | ST | - | 00-contract "Authority and boundaries" | keep |
| I-FND-07 | Canvas owns only content inside a teaching board; the host owns theme, navigation, progress, identity, audio preference and lesson events. | - | LB | - | 00-contract "Scope" | keep |
| I-FND-08 | A redesign preserves the applet's maths, state transitions, accessibility and integration contract. | - | ST | - | 00-contract "Scope"; contract `acceptance` Correctness | make it a check (behaviour regression) |
| I-FND-09 | Documentation chrome has its own styles and is never an applet template. | - | ST | - | 00-contract "Authority and boundaries" | merge into I-FND-01 |
| I-FND-10 | Adoption statistics (parsed source block counts) and retired-rulebook migration pointers. | - | ST | - | 00-contract intro, second paragraph of "Authority" | overkill: history, not a rule |
| I-FND-11 | Single board coordinate space for authoring, so geometry is portable across hosts. | 924 x 519.75, 16:9 | LB | - | contract `coordinates` | keep |
| I-FND-12 | Interactive applets are tested down to a minimum width and may not claim compliance below it; the minimum is a width, never a height. | 585 px wide | LB | - | contract `coordinates`, decision "Small-board targets" | keep; make it a check |
| I-FND-13 | Legacy 1600-wide geometry converts by a fixed factor; legacy typography is discarded. | factor 924/1600 | CS | - | contract `coordinates` legacy field; decision "Coordinate scale" | move to consumer (one-off migration tool) |
| I-FND-14 | Learner hit targets meet a band minimum in screen space after scaling, never growing into a neighbour. | 56 px Early and Middle; 44 px Upper and Senior | LB | band:early, band:middle, band:upper, band:senior | contract `coordinates.hitTargets`; decision "Small-board targets" | keep; make it a check (see open question 1) |
| I-FND-15 | Four age bands set the sentence type step and density ceilings per board. | Early K-2: title, 8 re-read words, 5 elements, 1 visible step; Middle 3-5: body, 20, 8, 3; Upper 6-8: body, 28, 12, 5; Senior 9-10: body, 38, 16, 7 | LB | band:* | contract `bands`; 03-type "A sentence is body or larger" | keep; make it a check (shared with layout slice) |
| I-FND-16 | Board kinds form a closed list (intro, teach, practice, recap and so on). | 15 kinds | WS | board-kind:* | contract `boardKinds` | unclear: no rule in this slice says what a kind changes |
| I-FND-17 | Agents may make documented design judgements inside task scope; CSS alone never proves accuracy; no human approval loop for ordinary adoption. | - | ST | - | contract decision "LLM adoption" | keep |

### 2.2 Type (03-type)

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-FND-18 | Role chooses the type: every text run uses a named type class, never a free size. | principal ladder 48 / 36 / 24 / 16 (hero, title, body, label); statement 30 at weight 500 | LB | css:hero, css:title, css:body-size, css:label, css:statement | 03-type intro; contract decision "Type conflict"; `acceptance` Typography | keep; make it a check |
| I-FND-19 | Figure and micro sizes exist only for mathematics, not as extra prose sizes. | figure 44, micro 12 | LB | css:figure, css:micro | 03-type intro paragraph | keep |
| I-FND-20 | Few steps per board keep hierarchy legible. | max 3 principal steps per board | LB | - | 03-type intro paragraph | make it a check |
| I-FND-21 | Hero never shares a board with title, and hero never shares with figure. | - | LB | - | 03-type intro paragraph | make it a check |
| I-FND-22 | A sentence is body size or larger; Early sets sentences at title size. | - | LB | band:early | 03-type intro paragraph | merge into I-FND-15 |
| I-FND-23 | Weight carries role: content regular, short labels and navigation bold, title, numerical result and button labels heaviest, plus one focal span; no other bold. | 500 / 700 / 800; one focal span at 800 | LB | - | 03-type "Weight precedence"; decision "Weight conflict" | keep |
| I-FND-24 | Answer choices are buttons and take the button weight even when the label is a sentence. | 800 | BC | - | 03-type "Weight precedence" | merge into I-FND-23 |
| I-FND-25 | Titles stay neutral ink except a named anchored term. | - | LB | - | 03-type "Weight precedence" | merge into I-FND-44 |
| I-FND-26 | A number drawn in a part or cell shrinks to fit inside its shape, keeping place and weight, so models stay legible at any count. | floor 12 px | BC | limit:fraction.bar-fits | 03-type "Numbers fit their cell" | keep |
| I-FND-27 | Words never shrink: a word too wide for its part is refused with a fix where the component knows its parts. | - | DC | limit:fraction.name-fits | 03-type "Numbers fit their cell" | keep |
| I-FND-28 | Only a lowercase letter standing for an unknown is marked as a variable, styled bold italic serif wherever it appears; numerals, operators, units, constants and point labels stay upright. Mark the glyph, not the expression. | - | LB | - | 03-type "Maths remains maths" | keep |
| I-FND-29 | Superscripts and subscripts are half the parent size, never below micro. | 0.5x; floor 12 px | LB | css:micro | 03-type "Maths remains maths" | keep; make it a check |
| I-FND-30 | A formula container stays on one line. | - | LB | - | 03-type "Maths remains maths" | make it a check |
| I-FND-31 | Use true maths glyphs (true minus, times, divide and the named set); units stay outside input boxes. | - | LB | - | 03-type "Maths remains maths"; interaction rule IR14 | keep; make it a check (also stated in IR14) |
| I-FND-32 | Stacked fractions align numerator and denominator over a neutral bar; inline prose uses slash form; equation stacks align equals; column arithmetic aligns place value with tabular numerals. | - | BC | - | 03-type "Maths remains maths" | keep |
| I-FND-33 | The font is embedded locally with verified weights; no network; a missing glyph needs a local subset and a visual check, a fallback glyph is not proof. | weights 500/700/800 available | LB | - | 03-type closing paragraph; decision "Roboto" | keep; make it a check |

### 2.3 Colour and meaning (04-colour)

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-FND-34 | Three colour roles name what a referent is: Concept (primary referent, violet), Attention (supporting referent that defines or contrasts, gold), Action (result, computed or live value, blue). | - | LB | role:concept, role:attention, role:action | 04-colour role cards; contract `roles` | keep (see open question 2) |
| I-FND-35 | Violet is the platform default: surfaces, pills, groups, cards and buttons take violet tint 2 unless a ledger binding says otherwise; unbound content stays neutral ink. | - | LB | css:fill | 04-colour#platform-hues | keep |
| I-FND-36 | Gold means "look here, now" only: attention ring or highlight; never a referent, role, group, category or default fill. Single exception is the warning surface. | - | LB | state:attention, css:attn, css:highlight | 04-colour#platform-hues | keep |
| I-FND-37 | Highlight is a gold tint behind one word, part or element, released when the narrator moves on; the text stays dark gold. | - | BC | css:highlight | 04-colour#platform-hues table | keep |
| I-FND-38 | A learning group (a quantity, its symbol, word and model part) takes one hue on first appearance and keeps it on every board of the journey; never reassigned, never shared, recorded in a colour ledger. | 1 hue per group per journey | LB | role:same-thing | 04-colour#journey-colour | keep (ledger itself is consumer data) |
| I-FND-39 | One job per visual property, everywhere: tint = grouping or highlight, read-only; border = can act; solid edge = pressable depth; gold ring = attention; judgement border + badge = judged; grey = unavailable. | border 2 px; edge 1 px pill, surface, group, option; 4 px card; 5 px button; ring 3 px at a 4 px gap following radius; judgement border 3 px | LB | css:edge-height, css:ring, css:ring-gap | 04-colour#property-jobs | keep; make it a check |
| I-FND-40 | A grouping container is opaque and lighter than what it groups. | - | LB | - | 04-colour#property-jobs, paragraph after hue rules | merge into I-FND-39 |
| I-FND-41 | Every component accepts four colour inputs (whole hue, face hue, line hue, material) so a board can colour a model as its story needs without a new component; lines follow the face unless told; a face is a material or a hue, never both. | palette of 10 hues | BC | param:hue, param:fillHue, param:strokeHue, param:material | 04-colour#component-colour | keep, simplify (drop per-hue stroke tweaks) |
| I-FND-42 | Food and paper materials are drawn as themselves; on a material whole the shaded part is full strength and unshaded parts recede (faded and desaturated). | rest .4 light / .55 dark; saturation .3 / .35 | DC | css:art-rest, css:art-sat, css:sample-* | 04-colour#component-colour | move to consumer (see section 3 and open question 4) |
| I-FND-43 | Text laid on any fill is readable where it is drawn; the runtime re-judges ink after every fill change and picks from an ordered set, with a halo when no single ink works. | 4.5:1; 3:1 for large (24 px, or 18.66 px at 600+) | LB | css:text, css:ink, css:on-base | 04-colour#readable-ink; contract `acceptance` Contrast | keep; make it a check |
| I-FND-44 | Meaning resolves in a fixed order: explicit judgement, then ledger binding, then neutral ink; the focal span takes its ledger role; never recolour context to create emphasis. | - | LB | - | 04-colour "Resolve meaning in this order" | keep |
| I-FND-45 | Exponent ledger: base ink, exponent Concept, result Action, with no board-local reassignment. | - | CS | - | 04-colour "Resolve meaning"; contract `exponentLedger`, decision "Exponent colour" | move to consumer (one chapter's ledger) |
| I-FND-46 | Identity (role), state and teaching focus are three separate properties; an anchored term can stay coloured without being focal. | - | LB | role:*, state:* | 04-colour "Identity, state and focus are separate" | keep |
| I-FND-47 | Each hue yields a fixed ladder of stops (two tints, a border step, the colour, a darker stop) tuned to match violet's lightness and chroma, so no hue is louder than another; gold tint lifted to light yellow. | colour stop carries white text at 4.8:1 or better; darker stop 7:1 or better on tint 2 | LB | css:fill, css:fill2, css:base, css:edge, css:text | 04-colour "Use the generated ladder" and #token-table | keep; make it a check |
| I-FND-48 | Mock-up translucency is converted to the matching opaque stop, never copied with alpha; ink and fill never swap. | - | LB | - | 04-colour "Use the generated ladder" | merge into I-FND-55 |
| I-FND-49 | Dark mode changes palette only (inverted ladder), never layout or meaning. | - | LB | - | 04-colour "Use the generated ladder" | keep |
| I-FND-50 | A board has a hue budget, with hues far apart and picked across the two close families so quantities stay distinguishable. | at most 4 hues per board (fills and strokes count); at least 25 deg apart; pie up to 6 slices | LB | limit:*-hues | 04-colour table footnote paragraph | keep; make it a check |
| I-FND-51 | Categorical hues are teal, pink, orange, grape, azure, always with labels or shapes; gold never categorical. | - | LB | role:same-thing | 04-colour table footnote paragraph | merge into I-FND-50 |
| I-FND-52 | Place-value boards may show one hue per power of ten. | 5 hues, 10^4 to 10^0 | DC | limit:place-value.hues | 04-colour table footnote paragraph | keep as domain exception, out of base |
| I-FND-53 | Green and red are reserved for judged right and wrong, with reserved hue arcs; completion is a neutral tick; never group, category or decoration. | arcs 15-40 deg and 130-170 deg | LB | state:correct, state:wrong, css:correct-*, css:wrong-* | 04-colour role note and footnote; contract `acceptance` Meaning | keep; make it a check |
| I-FND-54 | No new hue without both-theme contrast evidence. | - | ST | - | 04-colour footnote paragraph | keep |
| I-FND-55 | Neutral space dominates; one focal hue leads, others take smaller areas or quieter stops. | - | OP | - | 04-colour closing paragraph | unclear: not measurable; keep as review guidance only |
| I-FND-56 | Colour must survive greyscale: state and grouping also show by label, symbol, dash or geometry. | - | LB | prohibition "colour-only state" | 04-colour closing paragraph; 05-states stage-object paragraph | keep; make it a check |
| I-FND-57 | Surfaces are opaque; alpha only for graph bands, text-free ripples and resting stage objects (whose text is muted, not faded). | - | LB | - | 04-colour closing paragraph; decision "Opacity / readability" | keep |
| I-FND-58 | Every meaningful line and every boundary between parts reaches non-text contrast in both themes; decorative rules use separate quiet tokens that carry no meaning. | 3:1 | LB | css:body, css:ink, css:muted, css:line, css:line2, css:sample-line | 04-colour#line-contrast | keep; make it a check |
| I-FND-59 | All parts of one picture share the same outline whatever their state; the fill carries the state, so a shaded fill need not reach 3:1 on its own. | - | LB | - | 04-colour#line-contrast closing note | keep |
| I-FND-60 | Large fills must not glare: each fill class stays inside a lightness and chroma window per theme; in dark the bright colour stop is never a part's face. | light 74-96% L, C at most .18; dark tint 28-46%, C .14; dark hued part 45-58%, C .13; dark gold part 60-68%, C .13; material L at most 80%, C .13 | LB | css:fill, css:fill2, css:hued, css:part | 04-colour#fill-strength | keep; make it a check |

### 2.4 States (05-states, contract `states`, `allowedStates`)

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-FND-61 | A closed set of state names; no improvised treatments. | 11 names | LB | state:default ... state:revealed | 05-states heading; contract `states` | keep (see open question 3) |
| I-FND-62 | One state per element, set through one call that also syncs native disabled and choice semantics; an unsupported element/state pair fails loudly. | 1 per element | ST | - | 05-states intro | keep; make it a check |
| I-FND-63 | Each element kind accepts only its own subset of states. | text 5, surface 8, figure 11, control 10 | LB | state-kind:text, state-kind:surface, state-kind:figure, state-kind:control | contract `allowedStates` | keep |
| I-FND-64 | A state changes only tint, border, edge and ring; size and position never change (no scale-to-highlight; points never resize by state). | - | LB | prohibition "scale-to-highlight" | 05-states#state-treatments; decision "Number line / graph" | keep; make it a check |
| I-FND-65 | Two folds: functional states say what the learner can do; learning states pair an element with a mark for a teaching moment; neither changes the other's meaning, except that a judged answer is settled. | - | LB | - | 05-states#states-playbook | keep |
| I-FND-66 | Focus has no state of its own: keyboard focus shows the attention ring, held still. | - | LB | css:attn | 05-states#states-playbook; closing notes | keep |
| I-FND-67 | Attention: one target per board, on the next control, whole choice group or stage object, never a single answer option; ring pulses then holds, hides on press, respects reduced motion. | 1 per board; 2 pulses | LB | state:attention | 05-states closing notes; contract `acceptance` State | keep; make it a check |
| I-FND-68 | Emphasis: enabled and the one to use now, drawn one step brighter. | - | LB | state:emphasis | 05-states#states-playbook | keep (see open question 5) |
| I-FND-69 | Muted / excluded: enabled but not now, or out of consideration; grey face and edge, labels readable; hover brightens grey, never the hue. Use disabled when it must not be pressed. | - | LB | state:muted, state:excluded | 05-states#states-playbook; contract `states` | merge excluded into muted (same drawing) |
| I-FND-70 | Selected: chosen, not yet judged; option gets light tint and bright outline, pill or card the selection blue; edge spent; no movement. | option outline 3 px | BC | state:selected, css:select | 05-states#state-treatments | keep |
| I-FND-71 | Disabled: neutral face, faint label, same edge depth, no hover or press; exempt from the text contrast floor unless the value still informs; a not-enabled input reads as a plain surface. | - | LB | state:disabled, css:faint | 05-states#state-treatments, playbook | keep |
| I-FND-72 | Complete: finished, drawn as a check in its own colour stop, and inert so a learner cannot redo a step; outcome slots carry only judgement; a disabled control keeps its earlier outcome in a separate feedback element. | tick at top right | LB | state:complete | 05-states intro; contract `states` | keep |
| I-FND-73 | Correct / wrong: judged tint, border and badge; pill and option lose their edge (settled), a button keeps it; wrong marks stay until solved, a correct mark until the stage changes. | border 2 px pill/option, 3 px surface | LB | state:correct, state:wrong | 05-states#state-treatments; contract `interaction.persistence` | keep |
| I-FND-74 | A mark can be dropped from the element when it is drawn elsewhere (outcome slot, model, group). | - | BC | - | 05-states playbook note | merge into I-FND-73 |
| I-FND-75 | Revealed: after answering, the right answer is shown on an option the learner did not pick, as correct with a dashed edge; on a figure only on a practice board target. | - | LB (option) / CS (figure, practice) | state:revealed, context:practice | 05-states playbook; contract `states.revealed` | keep; move the practice-only figure clause to consumer |
| I-FND-76 | Hover, pressed, dragged, dropped, loading and failure are interaction conditions, not states; hover lightens one step, press travels down by the edge and hides the ring. | - | BC | - | 05-states#state-treatments and closing notes | keep |
| I-FND-77 | Controls, surfaces and type carry no glow, looping pulse, bounce, gradient, bevel, inner highlight or text shadow; press travel is the only self-motion; a state change never moves a control. | - | LB | prohibitions | 05-states closing notes; contract `prohibitions` | keep; make it a check |
| I-FND-78 | Stage objects show judgement and focus on themselves only through named stage moves, with a glyph so it is never colour alone. | - | LB | move:judge, move:rest | 05-states closing notes; decision "Stage motion" | merge into interaction slice |
| I-FND-79 | A machine runs a fixed lifecycle: waiting (run disabled), ready (attention on run), running (highlight), result judged in its slot. | 4 steps | WS | - | 05-states#states-by-element "Machines" | keep |
| I-FND-80 | Per-element state demos (container, surface, card, figure, pill, option, input, pad, button, slider, counter). | - | BC | - | 05-states#states-by-element | merge into component slice; overkill as foundations prose |
| I-FND-81 | Aliases: Attention role's older name, "highlighted" to emphasis, a negative surface tone for judged wrong. | - | ST | role:emphasis | 04-colour "Identity..."; 05-states closing notes; decision "States" | overkill: drop aliases in a fresh build |

### 2.5 Conformance and process (contract)

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-FND-82 | A short list of prohibitions (board background, gradient, text shadow, bevel, colour-only state, scale-to-highlight, hover-only affordance, unversioned assets, nearest-colour migration, silent runtime change, off-move stage motion, hint on an answer option). | 12 items | LB | - | contract `prohibitions` | make it a check; merge each into its owning rule |
| I-FND-83 | Acceptance is organised into areas, each with its evidence method. | 11 areas | ST | - | contract `acceptance` | keep; becomes the test suite index |
| I-FND-84 | A pinned version and exact resource hashes; no unauthorised token overrides. | - | ST | - | contract `acceptance` Resources | keep; make it a check |
| I-FND-85 | Every applet carries an acceptance record: version, hashes, band, claim, layout, anchors, focal, tested theme x width x state, reviews, exceptions. | - | ST | - | contract `acceptanceRecord` | keep, slimmer (generate it from check output) |
| I-FND-86 | The automated probe is not a full gate: it cannot prove content accuracy or custom SVG contrast, and the app must exercise all states. | - | ST | - | contract `probeLimitations` | merge into I-FND-83 |
| I-FND-87 | Keyboard and pointer both operate every control; no hover-only action; reduced motion honoured; no punishing failure animation. | - | LB | prohibition "hover-only affordance" | contract `acceptance` Interaction, Motion | keep; make it a check |
| I-FND-88 | Arrowheads scale with stroke. | length 3x stroke, half-width 2x | DC | - | contract decision "Arrows" | keep (diagram slice) |
| I-FND-89 | Media labels sit on an opaque plate; natural skin tones stay asset colours, never a palette hue. | - | DC | - | contract decision "Media / skin" | keep |
| I-FND-90 | Decision log and reference coverage counts (22 dated rulings, family counts). | - | ST | - | contract `decisions`, `referenceCoverage` | overkill: changelog inside the law |

### 2.6 Token families in canvas.css (names and role only)

| family (prefix) | role |
|---|---|
| room, surface, surface2, line, line2, ink, body, muted, faint, on-base | neutral backdrop, surfaces, rules and inks per theme |
| h, l, c and their -fill/-fill2/-base/-edge/-text/-part suffixes; role-h* | per-hue ladder inputs (hue angle, lightness, chroma per stop) |
| fill, fill2, base, edge, text, part, hued, card-fill | resolved ladder stops an element draws with |
| correct-*, wrong-*, tick-mark, cross-mark, judge | judgement colours and marks |
| attn, attn-*, ring, ring-gap, highlight, focus, select, selected, emphasis-stroke, sheen | attention, highlight, selection, emphasis |
| neutral-*, disabled-edge, muted-edge | disabled and muted treatments |
| hero, title, body-size, label, statement, figure, micro, sup-scale | type ladder |
| hit, hit-unit | hit target size |
| edge-height, button-edge, card-edge, small-edge, pill-b, border, r-* | depth, borders, radii |
| gap-*, w-*, design-width, design-height, problem-*, work-*, seq-*, col-* | spacing, widths, layout and working grids |
| enter, morph, beat, hold, draw, fast, restate, stagger, ease-*, rest, recede, pulse, shake, lift, settle and physics names | motion timing and levels (interaction slice) |
| sample-*, art-rest, art-sat, tool-* | material and instrument skins |
| numpad-*, thumb*, cue-*, hint-*, fact-*, ob-* | component-specific skins |
| version | stamped version |

About 296 custom properties in all; roughly a third are component or material specific rather than foundation.

## 3. Overkill

| finding | why it is overkill | action |
|---|---|---|
| Same rule stated in prose, contract data and runtime notes (attention one-per-board and two pulses appears in 04-colour, 05-states three times, contract `states`, `acceptance`, IR06) | five copies drift; a seat reads all of them | state once in spec, once as a check |
| `decisions` (22 dated rulings with section citations), adoption statistics, retired-rulebook pointers, version-tagged headings inside rules | changelog inside the law; adds tokens and no decision | move to a changelog outside the spec |
| Aliases kept alive (older role name, "highlighted", negative tone, retired move names) | a fresh build has no legacy callers | drop; mapping table only in migration |
| Food and material samples (8 Indian foods, their sub-tokens, shaded-material fade rules) inside the colour foundation | chapter art in the base palette; about 60 tokens; also contradicts IR28 which bars applets from using samples | move to a domain/material pack or consumer |
| Exponent ledger in the base contract | one chapter's colour plan generalised as law | move to that consumer's ledger |
| Place-value five-hue exception and per-family stroke tweaks (gold to mustard, cocoa to milk chocolate) in base colour prose | domain tuning written as foundation | domain component limits |
| Per-element state demos (11 element galleries) in a foundations page | component spec content; repeats the state table | component slice, generated from data |
| Legacy 1600 conversion in coordinates | one-off migration | migration tool |
| Over-precise runtime narration (which functions re-run ink, five sample points, data attributes written) | implementation detail, not intent | keep only the requirement (ink reads at 4.5:1 after any fill change) |
| Hex/OKLCH table of every stop in prose | duplicates tokens | generate the table from tokens |
| Composition guidance ("neutral space dominates", 60/30/10 note) | unmeasurable, stated as rule | review note only |
| Excluded vs muted, Checked vs Complete | same drawing under two names | one state each; a flag for inert |

## 4. What a from-scratch design should do differently

- One data file per foundation (type, colour, states, bands); prose pages and tables are generated from it; each numeric requirement has one acceptance check id.
- Separate base palette from material and art packs; base has neutral, 3 roles, categorical hues, judgement pair.
- Make the hue ladder a formula with two contrast constraints (4.8:1 white on colour stop, 7:1 darker on tint 2) and the fill windows; generate stops and verify in a test instead of hand-tuned tables.
- States as a matrix (element kind x state -> tint/border/edge/ring/mark/inert) in one place; galleries generated from it.
- Collapse to fewer state names: merge excluded into muted, complete as checked + inert flag, revealed as correct + dashed variant.
- Rename to avoid collisions: the colour role "Attention" vs the state "attention" vs the old role alias "emphasis" vs the state "emphasis".
- Bands as the single input that drives sentence step, density ceilings and hit size.
- Keep history in a changelog; no version tags inside rules.
- Fewer tokens in the base (target the families above minus component and material skins).

## 5. Open questions for the human

1. Hit target: the contract says 56 px for Early and Middle, but the hit token is 44 px. Is 56 the base value with 44 for Upper and Senior, driven by band?
2. Gold: the Attention role is gold, yet gold "never names a role, a referent or a group". Should the supporting referent role get a non-gold hue, leaving gold only for ring and highlight?
3. State count: heading says eleven, the playbook says "the ten state names stay ten", the decision says ten. Is revealed a state or a variant of correct?
4. Materials: do food and paper samples belong to Canvas at all, given IR28 says applet pictures are never Canvas samples? Practice widgets only?
5. Emphasis vs attention: both mean "the one to act on now". Keep both, or make emphasis the static form of attention?
6. Answer option edge: property table says 1 px edge plus 2 px grey border; states table says selected option outline 3 px. Confirm the option is a distinct basic component with its own depth.
7. Board kinds: what does a kind change (layout menu, allowed states, density)? If nothing in foundations, move it to the layout slice.
8. Is the contrast floor for the colour stop 4.8:1 (ladder) or 4.5:1 (acceptance)? Keep the stricter 4.8 as a design margin?

## 6. Size note

- Read: 00-contract 3.4 KB, 03-type 3.6 KB, 04-colour 29.7 KB, 05-states 41.8 KB (mostly demo markup), canvas-contract.json 62 KB (of which about 18 KB interaction, 9 KB layouts, 5 KB components out of slice); plus greps of canvas.css token names and the taxonomy. About 140 KB in, about 35 KB of it prose.
- Prose: about 400 sentences across the four guidance pages, about 380 clauses in the contract data.
- Distinct intents: 90 rows here; after merges about 60 distinct rules, of which about 35 carry a measurable requirement. Roughly one distinct rule per 13 sentences.

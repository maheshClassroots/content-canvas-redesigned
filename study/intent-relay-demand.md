# Intent study - relay demand on Content Canvas

Slice: the DEMAND side. What the relay's law (rules seats must follow) asks of Canvas.
Source: relay docs snapshot 17 Dec 2026 (`context/relay-2026-12-17/docs/`). Intent only, own words.
Rule ids are short form (`applet-canvas-03` = `applet-canvas-03-components-not-markup`). "Guide" = APPLET-DESIGN-GUIDE.md; "BG" = BUILD-GUIDE.md.

## 1. Summary

- The law treats Canvas as the single design authority: every pixel, colour, state, move, sound and layout on an applet board must come from it, and seats may only fill content.
- It expects Canvas to supply, as data: a layout catalogue, a component catalogue with limits, a router from a learning need to a board, three widgets with reference boards, a move library, and a vocabulary of ids.
- It expects Canvas to supply checkers: a board-spec validator, a rendered-board `audit()` at two frames and two themes, and (via journey-kit) a code check that bans raw values.
- About half the applet rules (57 of 125) restate or point at Canvas behaviour; many could vanish if Canvas made the wrong thing unbuildable instead of detectable.
- Gaps: the law also asks for judgement that no data can hold (which intent an item serves, what the claim is), so Canvas should make those the only fields a seat writes.

## 2. Demand table

Tiers: LB = locked base, BC = basic component, DC = domain component, WS = widget / sequence, OP = open slot, ST = system tooling.
Enforce: could Canvas enforce it by schema / check / construction instead of prose? yes / partly / no.

| id | Demand (what a seat must do or must not do) | Rule ids | Canvas must supply | Stated requirement | Tier | Enforce |
|---|---|---|---|---|---|---|
| I-DEM-01 | Mount one fixed-size board that scales as one piece to whatever frame the player gives; never set own stage size, scale or letterbox | applet-canvas-01, applet-fit-02, applet-fit-03 | `mount()`; one coordinate space; safe-area container | frames about 776x437 and 988x555; safe area 76% x 70% as an explicit centred inner box | LB / ST | yes |
| I-DEM-02 | Mount the board once per applet; move between board states, never cut, swap or remount; a layout change (S01 to S02) is reached by moves | applet-play-21, applet-canvas-02, applet-canvas-10 | layout-to-layout transition move; runtime that refuses a second mount | - | WS / ST | yes |
| I-DEM-03 | Declare per board: kind, layout, band, claim (one sentence), exactly one focal element | applet-canvas-02, applet-design-01, applet-design-19, applet-canvas-08 | required spec fields; validator `claim-missing`; audit for single `data-focal` | one claim, one focal | ST | yes |
| I-DEM-04 | Pick the closest catalogue layout; build splits with shared layout primitives, never improvised positions; a board that fits no layout is split | applet-canvas-02, applet-canvas-09, applet-canvas-15 | layout catalogue with slots by information role; voice-led stage layouts S01-S03; L01/L02 for working; P05 and W01 for widgets | tutored applets: S01-S03 (or widget layout) | LB | partly (unknown id refusable; "closest" only if router picks) |
| I-DEM-05 | Respect zones: optional header context, a large visualisation, a short footer that is never the question | Guide 2, applet-design-02, applet-fit-01 | slot proportions in each layout | header up to 1/5 height; visualisation at least 55%; footer 1-2 lines | LB | yes |
| I-DEM-06 | Every control, card, label, line, table, diagram and model is a catalogue component named by type and variant, built through Canvas, never a look-alike; one vocabulary id per part | applet-canvas-03 | component factory; component specs with "use when"; vocabulary of ids; ambiguity list | one need has one right component | BC / DC | partly (look-alikes only detectable by pattern) |
| I-DEM-07 | Route each board's need before choosing parts and take the first candidate; a departure names the rule it leaves; a refused need becomes a component ask | applet-canvas-14, applet-canvas-12 | router as data (`route(need)`), need schema in vocabulary ids, ranked candidates with the rules that chose them, refusal with reason and ask | e.g. bar is default fraction model; circle only for 2,3,4,6,8 parts | ST | yes |
| I-DEM-08 | Make a board from intent in fixed order: split into information roles (context, explanation, instruction), name the moment (introduce, model, try, check), route; layout, components, focus and moves follow | applet-canvas-15 | need fields `items`, `moment`; `toBoard` skeleton; validator codes for role, focus, attention, moment; worked-example intents | one focus = the explanation in the largest slot; no learner step at introduce/model | WS / ST | yes |
| I-DEM-09 | Use the widget where one fits: question with options, word problem as scene, drawn Spark claim; start from its reference board for the object and change only what content needs | applet-canvas-13, applet-canvas-14, applet-design-18, applet-play-27, applet-play-29, voice-spark-11 | 3 widgets (`widget:question-and-answer` on P05, `widget:story-scene` on W01, `widget:claim-and-judge`), each with `takes` objects and a reference board per object; route by `need.widget` + `need.object`; refuse untaken objects | - | WS | yes |
| I-DEM-10 | Read a component's value ranges and limits before choosing values; a refused value is never hand-drawn (bigger slot, split board or ask) | applet-canvas-13 | per-parameter range, default, unit; cross-value, capacity, fit and cross-component limits (`limit:*`) checked against runtime | error names the most allowed | DC | yes |
| I-DEM-11 | Write a board as a spec and fix its validator errors before prototyping | applet-canvas-13, BG Phase prototype 3 | board schema (layout id, slotted components with values, steps, vocabulary ids); `validate` with path + fix per error; `render` that measures | text at micro size or larger; every learner target at band hit target; component inside its slot | ST | yes |
| I-DEM-12 | Pieces shown together to compare a quantity share one scale set by the seat, sized for the largest | applet-canvas-11 | one scale param per comparable family (`unitSize`, `capacity`, `min`/`max`, `axes`, `maximum`); "one scale" reference sizes | unitSize too large is refused with the max | DC | partly (enforceable if a spec declares a comparison group) |
| I-DEM-13 | Colour, type, spacing, radius, weight only from role tokens; no hex, px, font name, derived tint; theme class must reach the board | applet-canvas-04, applet-canvas-09, Guide 3.1 | role token set; theme scope that fails loudly if missing | - | LB | yes (by construction if seats cannot write style) |
| I-DEM-14 | Light default, dark alternate, from the same tokens; no theme branch in applet; ship proven in both | applet-canvas-06, applet-trope-05 | `data-theme` switch; both themes for every token | both themes at every check | LB | yes |
| I-DEM-15 | Every visible state is the component's own; set via `setState`; interaction ends in its own end state; no applet restyling; a state changes tint, border, edge, ring only, never size or place; no glow, looping pulse, gradient, bevel, text shadow | applet-canvas-05, applet-design-24, Guide 4 | full state set per component (default, hover, focus, selected, correct, wrong, disabled, revealed, muted, excluded, complete, attention); `endState` per interaction | - | BC | yes |
| I-DEM-16 | Colour by intent: violet concept, teal fact = reference, blue = result / live value / learner pick, gold = one thing now, green/red judgement only, grey unavailable or history; completion is Checked (violet + tick), never green | applet-visual-04, applet-visual-02, Guide 3.1 | intent-named role tokens and roles per information role; selection blue; Checked state | - | LB | partly (palette yes; which intent an item serves is judgement) |
| I-DEM-17 | One hue per learning group for the whole journey (ledger); a referent's hue carries into every symbol for it, declared once | applet-visual-02, applet-visual-04 | `referents` in board spec, resolvable wherever a hue goes; categorical hues (teal, pink, orange, grape, azure) | gold never a category | ST | partly (per board yes; per journey needs a ledger file) |
| I-DEM-18 | Gold is the one thing now: one at a time, passed along, never a group, default fill, or on empty, learner or judged boxes; result goes gold when its "=" forms; focus frame exempt; skins must not kill it | applet-visual-05, Guide 5 | highlight token + ink; digit highlight; focus frame; validator `gold-one`, `gold-default`, `gold-judged` | max 1 gold | LB + ST | yes |
| I-DEM-19 | One attention target lit at a time; ring on the whole choice group, never one option | applet-design-01, applet-play-12, applet-design-27, applet-play-25 | attention state (ring, two pulses then still); validator `attention-one` | max 1 per step | BC | yes |
| I-DEM-20 | Affordance is geometry: tint = read, border + edge = act; nothing at rest has a blurred shadow | applet-play-12, Guide 3.2, Guide 4 | one job per visual property baked into components | border 2 px; edge 1/4/5 px; ring 3 px + 4 px gap; judgement border 3 px | BC | yes (by construction) |
| I-DEM-21 | A button only for a learning act; violet unless ledger anchors a hue; functional states only; one primary; finished step = complete | applet-design-26 | button with primary/secondary faces, `complete` state | - | BC | partly (purpose is judgement; check-button pattern) |
| I-DEM-22 | Options in one choice are equals: unlettered unless named in speech, same look and width, parallel form, diagnostic distractors, no all/none, answer position rotated; others dim on right; `data-mark="none"` when marked elsewhere | applet-design-27, applet-canvas-05, applet-play-29 | option card; equal-width row under the board; dim-on-right in player; mark-elsewhere flag; audit `option-lettered` | - | WS (q&a) / BC | partly (look yes; content form and rotation no) |
| I-DEM-23 | Every empty place is the Canvas blank; its turn = solid outline in hue; board-filled blank reads as surface; filled blank keeps box, edge goes clear, no resize; the asking place shows its unknown from first frame | Guide 3.4, applet-play-27, applet-design-24 | blank part with unknown / turn / filled states; audit `unknown-not-shown` | - | BC | yes |
| I-DEM-24 | A typed answer is typed in place: pad or input stands on the `?`, keeps its room from frame one, pad opens on the clear side; side box (P03) only when the model draws no `?` | applet-play-27, Guide 7, BG Wiring an answer control | `inPlace` on answer controls; validator `answer-in-place`, `in-place`, `in-place-unknown` | box at least band hit target; field at least 30 px tall | WS / BC | yes |
| I-DEM-25 | A found value travels into the place that asked (`?` or label) as one move; options leave; no answer card; no answer frame on tutored boards | applet-play-27, applet-play-29, applet-design-20 | `fillUnknown`, `fillLabel`; audit `answer-frame-tutored` | - | WS | yes |
| I-DEM-26 | No Check / Submit / Done after an act on Learn boards; construct acts judged on completion, typed answers when boxes are full; Enter submits | applet-play-03, applet-canvas-17, Guide 7 | answer controls that raise `enter` with no Check on Learn; audit `check-on-act`; validator `check-on-tutored` | - | BC / WS | yes |
| I-DEM-27 | Learn vs Practice: two behaviour sets; context set by player or spec, never inferred; seats never set practice on Learn | applet-canvas-17 | `context` field; practice behaviours (pulse at cue, 0.5 s, 11 s; corner cross; stagger; revealed on figure; Check allowed) | - | ST | yes |
| I-DEM-28 | A component never judges: it reports the act (`cc:act`), the page judges, then the component shows its own correct / wrong state and plays its interaction | applet-play-30, applet-canvas-03, applet-canvas-10 | act events with args; `interact()` returning a promise; `judge` | - | BC / DC | yes (by API shape) |
| I-DEM-29 | Judged surface keeps its tint; inset border + corner badge; never colour alone; wrong marks persist with earlier marks until solved or stage changes; mark motion held to speech end / next step / applet end, never a length estimate | Guide 3.5, applet-play-24, applet-fit-05 | `judge` with `hold`; `--cc-hold` default; `returnHome` keeps mark; `unjudge` | wrong = one shake | BC / move | yes (hold choice partly) |
| I-DEM-30 | Help shows before it tells (count, line up, ask again with marks on); up to two text hints in reserved room; answer beside kept wrong attempt; no control flashes on failure | applet-play-24, applet-design-09 | feedback contract with reserved hint room; `countBadge`, `lineUp` | max 2 text hints | WS | partly |
| I-DEM-31 | Every change on a stage object is a named Canvas move, a component interaction or a kit move; channels limited; nothing scales except where size is the maths; nothing vanishes in a cut | applet-canvas-10, applet-canvas-16, applet-play-10, Guide 6.1 | move library in families (enter/leave, change place, writing/colour, attention/judgement, knowns); `data-cc-scale` set by interactions only | channels: translate, rotate, opacity, stroke draw, fill, colour role | LB / BC | yes |
| I-DEM-32 | All durations and easing are Canvas tokens carried by moves; a component has no pace of its own | applet-canvas-09, applet-canvas-16, Guide 6.1 | motion tokens | enter 340, morph 600, draw 900, beat 450 ms; one move easing | LB | yes |
| I-DEM-33 | Retired move names still run but are reported with their new name | applet-canvas-09, applet-canvas-10 | alias table + check output | 2.3 names retired | ST | yes |
| I-DEM-34 | A motion Canvas lacks is a kit move built once to the moves' rules, listed in `kits`, with a component ask | applet-canvas-10, applet-canvas-07 | kit-move contract (tokens, channels, no scale, reduced-motion end state, resolves on rest) + conformance test | - | OP | partly (a harness could test it) |
| I-DEM-35 | Copy then move the copy; the source stays (may mute); a copy travels as the surface it will be; landings never snap; plain moves stay plain; only what the idea moves, moves | applet-design-20, applet-canvas-16, Guide 6.2 | `copyMove`, `send`, `copyDown`, `newline`/`replace` with `from`; landing surface match | send anticipation about 1/3 token (copy), 1/6 (hop) | BC / WS | partly (shape of move yes; "from somewhere visible" needs a `from` link in spec) |
| I-DEM-36 | One arc in two kinds (plain, arrowhead), any bow, optional dash; head only after the trail; label after; never copy arc geometry | Guide 6.3, applet-canvas-09 | arc primitive + `draw` ordering | head solid 14 px ending at 0.86; dash 3 on 6 | BC | yes (by construction) |
| I-DEM-37 | Order of moves inside a step is explicit, written down and played exactly; one motion at a time; a move starts at the start of its line | applet-canvas-16, applet-play-10, applet-play-11 | step `ops` schema (ordered, promise-resolving); scripts schema | - | WS | partly (order by schema; voice sync is the shell's) |
| I-DEM-38 | No timer stands in for the voice; animation timers freeze on pause; holds wait on speech / step / end | applet-play-02, applet-play-24, applet-trope-08 | `judge` `hold` accepting host-driven promises (journey-kit `AppAPI.until`, `.later`) | - | ST (outside Canvas) | partly |
| I-DEM-39 | Reduced motion lands every move at its end state, plays every case to its end, never reveals a withheld answer | Guide 6.1, applet-canvas-10 | reduced-motion path in every move | - | LB | yes |
| I-DEM-40 | Lines of working and multi-step problems are the `working` component played by step ops; never hide a step (earlier shrink / mute, current full size, one line stays one line); no text over text mid-write | applet-canvas-02, applet-canvas-09, applet-design-22, applet-canvas-08 | `working` component; script schema; audit at `moment:'write'` (`overlap-mid-write`) | - | DC | partly |
| I-DEM-41 | Geometry holds still in every state: siblings one width (widest term), 2 px edge kept (dashed empty, clear filled); labels anchored to their digit / box every frame; counts above, hop arcs below; a travelling pill equals its target surface | applet-design-24, applet-design-16 | row/sibling sizing; anchored label part; pill = box surface | 2 px edge | BC / DC | yes (by construction) |
| I-DEM-42 | Plan the end state and centre it as one block from frame one; nothing re-centres between steps; re-centre when an optional part is left out; a label sits beside what it names (strip result label on the right) | applet-design-16, applet-design-19, Guide 2 | layout engine centring on end-state extent; audit `label-below-strip` | - | LB | partly |
| I-DEM-43 | Stay within the band's density ceilings; over a ceiling split the board, never shrink type | applet-design-02 | band ceilings as data (words, counting labels, options and controls, elements) | lists at most 5 rows; one callout per board | LB + ST | yes |
| I-DEM-44 | Type sizes from the ladder by job, read at rendered size; numbers may step down not below label; words never shrink; inline fraction keeps line size | applet-fit-04, Guide 2 | type roles; audit for SVG text shrink and `inline-fraction-small` | hero 48, figure 44, title 36, statement 30, body 24, label 16, micro 12; max 3 principal steps; weights 500/700/800; SVG text not more than 10% below written size | LB | yes |
| I-DEM-45 | Touch targets meet the band's minimum, measured on screen, never shrink; targets discrete, non-overlapping; response within about 100 ms | applet-fit-05, applet-play-08, Guide 2, Guide 4 | `hitTargets` per band; mount grows hit area as board scales; target kinds | 44 CSS px; 56 for Early / Middle; point 44, line band 44, zone at least 28, thing 40-120; 1-24 targets per board | LB | yes |
| I-DEM-46 | Contrast and legibility at arm's length in both themes; colour never the only carrier; nothing needs hover | applet-fit-05 | contrast-checked token pairs; glyph + colour on judgement | - | LB | partly (custom contrast stays reviewer's) |
| I-DEM-47 | Correct notation on the surface: no bare point, true times / minus, singular for 1, a fraction communicated as a fraction is stacked, never a slash | applet-design-23, applet-canvas-03 | fraction element; maths text formatter; validator `maths-text` | - | BC | yes |
| I-DEM-48 | Voice is the question: the board never prints the question, an instruction sentence or a reply; only results, goal as result, and an instruction phrase on the label line; L02 statement band = nudge only; reply shown as mark on object | applet-play-20, applet-fit-01, applet-design-18 | voice-led layouts with label line; audit `printed-problem`; `statement` op | phrase is a verb + object, 6 words or fewer | LB / WS | partly (length and slot yes; meaning no) |
| I-DEM-49 | Ask only on a settled board, one question at a time; empty boxes appear with their terms | applet-play-28 | step model with "settle" boundaries; validator `ask-settled` | - | WS | yes |
| I-DEM-50 | A count to read off is made unit by unit (`countBadge`) from one tap, then named; a count made by acting may be a live readout | applet-play-23 | `countBadge`; live readout; check `count-move` | - | BC (move) | partly |
| I-DEM-51 | Focus in place: the part stays in its whole, the rest recedes (`rest`); no tray, side panel or drawn ghost unless it is the maths | applet-play-22, applet-play-13 | `rest` / `unrest`; focus frame | - | BC (move) | partly |
| I-DEM-52 | Tap hint points until first tap, visits each option in turn, never rests on one except in a reveal; never with the tutor's pointer; tutor pointer shown on demos | applet-play-25, applet-play-13, voice-applet-05 | `tapHint` (group sweep, `reveal` flag); tutor finger | - | BC (move) | yes (by construction) |
| I-DEM-53 | Sounds from the library by name for each moment; right = rising pair, wrong never falls; host mute honoured; silence where nobody watches; own sounds synthesised at the peak token | applet-play-16, applet-canvas-16, Guide 6.4 | `sfx.play`, named sound library, mute flag, `--cc-sfx-peak` | - | LB | partly |
| I-DEM-54 | `audit()` clean on every board, at both frames, both themes, as it opens, every rested step, final board and mid-write; findings name frame, theme, step; packaging refuses on failure or when audit could not run; a pending list stays the reviewer's | applet-canvas-08, applet-fit-03 | `audit()` + runner contract; pending list (content, ledger, label collisions, custom contrast, reachable states) | 2 frames x 2 themes x every step | ST | yes |
| I-DEM-55 | The applet's own code carries no colour, font, size, raw duration / easing, line-length estimate, own state / keyframes, improvised position, own scale, unknown layout id, retired move, copied script op or sample art | applet-canvas-09 | a code check (today journey-kit's) + an "allow with reason" escape; pattern warnings | - | ST | yes (best: unwriteable by construction) |
| I-DEM-56 | A missing component is a kit built once on Canvas tokens, coordinates and state set, in shared code, named with nearest type / variant / interaction and what they lack, shared as a packet; an existing ask is cited by `ask:*` id | applet-canvas-07, applet-canvas-12 | kit contract; `ask:*` ids; nearest-match lookup | - | OP + ST | partly |
| I-DEM-57 | Art comes from reused applets; art keeps its colours but never signals; a material is chapter art or plain; sample art never ships | applet-art-01, applet-art-03, applet-visual-02, applet-canvas-09 | material slot (`{image, kind}`); signal roles reserved for tokens | - | OP | partly |
| I-DEM-58 | Name a part in a step by name and place or by a data field, read from Canvas's parts list, never from the drawing | BG Naming a part | `data-cc-part` + `data-i`; parts list per model; validator `part`, `where-index` | - | DC | yes |
| I-DEM-59 | Wire answer controls by their documented params (numpad, fraction pad, video fill); step waits with `expect` of an answer type | BG Wiring an answer control, applet-play-27 | numpad (`digits`, `decimal`, `answer`, `padOpen`, `written`, `fill`), fraction pad (`top`, `bottom`, `mixed`); answer types; validator `answer-part` | - | BC | yes |
| I-DEM-60 | Study each component's look and motion from its playable card, and each widget board beside your own at the same frame and moment | BG Seeing a component, Seeing a widget board, Phase prototype 6, applet-canvas-13 | addressable cards per type / variant / interaction / move / script / sound, both themes; reference boards in frame-only view | 988 frame | ST (docs) | partly (a pixel or structural diff could replace the eyeball pair) |
| I-DEM-61 | Record the Canvas version a phase builds on; build at that ref; move everything once before conformance; newer design rules bind only on rebuild | applet-phase-16, applet-phase-17 | `SINCE` date; commit-addressable build; change log with dates | - | ST | yes |
| I-DEM-62 | Tropes share Canvas values where they share one; trope build refuses drift | applet-trope-10 | stable token names tropes can read | - | LB | yes |
| I-DEM-63 | The applet is transparent; the platform supplies the field | applet-visual-01 | no page / board background in tokens | body bg fully transparent | LB | yes |
| I-DEM-64 | Frames before playable: each applet step's rested board rendered as a still | applet-phase-15 | deterministic rested-state render per step (thumb) | - | ST | yes |
| I-DEM-65 | A model works the maths: never shows a value where it cannot be, a part reading as another fraction, a whole ready-made; visual and symbol agree every frame | applet-design-17, applet-play-15 | domain components that compute from values; limits | - | DC | partly |
| I-DEM-66 | Only a human ruling for all applets may restyle a component, pinned as an override sheet and sent upstream | applet-canvas-05, human-record-17 | override channel; check `cc-override` | - | ST | partly |
| I-DEM-67 | Use Canvas's surfaces: plain tint boxes, working surface, grouping surface one step deeper, text pill (read), tap pill (act), fact card (teal, dotted), digit highlight, muted / excluded look, neutral operators | Guide 3.3, applet-canvas-12 | these as basic components | - | BC | yes |
| I-DEM-68 | Strings externalised; layout holds under longest locale | applet-fit-06 | text that fits by layout, not by estimate | - | LB | partly |

Totals: 68 demands. Enforce yes: 43. partly: 25. no: 0 (pure-judgement demands such as claim wording, intent choice and distractor quality live inside "partly" rows).

## 3. Rules that restate Canvas internals

Would disappear or shrink to one line if Canvas made the wrong thing unbuildable:

| Rule | What it restates | If Canvas enforced |
|---|---|---|
| applet-canvas-04, -09 | ban on raw values, durations, keyframes, own state, positions, scale, retired names | gone if seats only write specs (no style or motion surface) |
| applet-canvas-05 | states are the component's own, list of states | gone: no state API outside `setState` |
| applet-canvas-06 | themes by token | gone |
| applet-canvas-10 | full move family list, channels, scale rule, retired names | shrinks to "motion is a move" |
| applet-canvas-16 | voice-clock, step order, no scale, copy surface, silence when unseen | shrinks to sequencing intent |
| applet-canvas-17 | Learn vs Practice behaviour list | gone: context switch in the player |
| applet-canvas-11 | one scale settings list | shrinks if specs declare comparison groups |
| applet-design-16, -19, -22, -24 | centring, sibling widths, anchored labels, shrink-not-hide | gone into layout + row components |
| applet-design-23 | notation | gone into text formatter + validator |
| applet-design-26, -27 | button and option looks and states | shrink to content rules (purpose, distractors, rotation) |
| applet-visual-04, -05 | colour meanings, gold rules | shrink to "pick the intent" |
| applet-fit-02, -03, -04, -05 | coordinate space, frames, safe area, type ladder, hit targets | gone into mount + layouts + audit |
| applet-play-12 | affordance is shape | gone |
| applet-play-23, -25, -29 | countBadge, tapHint sweep, option row | gone into moves / widget |
| applet-play-27 | in-place pad mechanics | shrinks to "answer fills the place that asked" |
| applet-play-30 | component reports, page judges | gone by API shape |
| applet-trope-10 | trope reads tokens | gone if token names are stable |
| Guide sections 2-6 | sizes, colours, surfaces, motion tokens, arc geometry | collapse into Canvas's own spec; guide keeps sections 1, 7, 8, 9 |
| BG Reference "Wiring an answer control", "Naming a part" | component params and part addressing | gone into component cards |

About 30 rules restate Canvas values or behaviour; the APPLET-DESIGN-GUIDE repeats most of them a second time.

## 4. Where the seat process touches Canvas

| Stage / step | Reads | Writes | Checks | What a from-scratch Canvas should offer |
|---|---|---|---|---|
| 4 Phase study, step 1-2 | plan.json groups, needs.json (whole), vocabulary (large, on demand), components.json, limits.json, routes.json, concerns via index.json, SINCE, interaction page cards, Board-Player reference boards, good-boards page, APPLET-DESIGN-GUIDE 1-9 | `study.md` with pinned version | none | one entry call: need in, ranked board skeleton + only the cards and limits it uses out; one small "seat brief" doc instead of 6+ files; version pin returned with every answer |
| 4 Phase study, step 3 listing | router output, component specs, kits list, sound library | listing: layout id, need, widget / object, per-step ops in order, element type / variant / interaction / states, kits + asks, sounds, scale settings | none mechanical | the listing's "what" column generated from the board spec (layout, components, states, sounds), so the seat writes only claim, roles, moment, lines, wrong-answer table |
| 4 Phase prototype, step 1 frames | layouts, components | rested board per step | none | deterministic still per step from the spec |
| 4 Phase prototype, step 2 build | example minis, widget board specs, `toBoard` | board specs, steps, ops, act handlers | none yet | build from spec only; no style or motion surface for the seat |
| 4 Phase prototype, step 3 checks | - | allow-lines with reasons | canvas check (journey-kit), `audit()` 2x2xsteps, Board-Player Check (validator), Guide section 10 walk | one command: validate spec + render-audit + code check, one report with fixes; Guide 10 items turned into checks wherever measurable |
| 4 Phase prototype, step 6 beside its widget | reference board at 988 | screenshot pairs + difference lines in study.md | eyeball | automatic structural diff of spec vs widget reference (slots, components, states) |
| 4 Phase prototype, step 8 / MCPise step 2 | - | zip | full audit, reduced motion on/off, sound off, packaging refusal | same single runner; reduced-motion and mute variants built in |
| 4 Applet by applet | as above per applet | as above | as above | same |
| 4 Phase MCPise, step 1 | judge `hold`, move timing | tutor layer only | none new | moves accept a host-driven hold promise; no timing knobs for seats |
| 4 Phase MCPise review | audit result, canvas check report, component table, beside-widget pairs | - | reviewer walks ~20 Canvas rules | reviewer reads one machine report; leaves only judgement rules |
| 4 Phase MCPise, step 7 | - | kit packet post | - | kit contract test before posting |
| 4 Conformance | layout and component use across applets | - | same element = same type / variant / interaction; same board kind = same widget / layout; colour by intent | a journey-wide spec index that lists every element's type / variant / layout / widget so cross-applet sameness is a query |
| 5 Ship, step 3 | - | packages | `audit()` at both frames (packaging refuses) | same runner, idempotent, fast |
| 5 If play finds a change | - | rebuilt applet | canvas check, `audit()` again | same |
| Any (phase-16 / -17) | SINCE, change log | pinned ref | - | semver plus dated changelog keyed to rule ids it affects |

## 5. Contradictions, stale references, duplication

| # | Kind | Where | Note |
|---|---|---|---|
| 1 | contradiction | Guide 6.4 "library only" vs applet-play-16, applet-canvas-12 | rules allow own synthesised sound when nothing comes near; guide says library only |
| 2 | contradiction | applet-design-26 lists "submit, check" as button acts vs applet-play-03, Guide 7, applet-canvas-17 | no Check / Submit after an act on Learn boards |
| 3 | tension | applet-design-16 "moves off centre to make room, and returns" vs applet-design-19 / Guide 1.3 "nothing glides afterwards to make room or re-centre"; taxonomy also has `move:recentre` | which wins needs one ruling |
| 4 | tension | applet-play-24 "up to two text hints" on the board vs applet-play-20 "board never prints a reply" | hint vs reply boundary undefined |
| 5 | contradiction | Guide 4 target kinds: zone "at least 28 units" vs Guide 2 / applet-fit-05 targets at least 44 (56 Early / Middle) | units vs CSS px also mixed |
| 6 | mismatch | applet-canvas-05 state list (idle, hover, focus, ...) vs taxonomy `state:*` (default, attention, complete, emphasis, excluded, muted, ...) | "idle" vs "default"; hover / focus not state ids; `emphasis` unmentioned in law |
| 7 | approximation drift | applet-design-02 "about 55%" vs Guide 2 "at least 55%" | min or target? |
| 8 | stale | BG Reaching things: design-system pages "chapters 01-12" vs law citing ch13 Interaction and ch14 Targets | chapter count out of date |
| 9 | stale risk | applet-canvas-09 / -10 talk of "2.3 names" and "2.4 move"; taxonomy is Canvas 2.5.0 | version numbers in law age |
| 10 | pin mismatch | applet-phase-16 pins a Canvas commit, but Board-Player, interaction page and good-boards are served "as on main" | beside-widget compares against main, not the pin |
| 11 | ownership gap | applet-design-27 "the board player dims the others" | a mini built on journey-kit's shell: is the board player or the shell doing it? |
| 12 | enforcement split | applet-canvas-09 pattern checks warn and do not refuse vs REVIEW-PHASE-MCPISE "each one is a finding" | the law enforces by reviewer what the tool lets through |
| 13 | vocabulary gap | applet-canvas-03 "every part has one id" vs validator / audit / check codes (`claim-missing`, `gold-one`, `ask-settled`, `option-lettered`, ...) having no vocabulary ids (taxonomy `check:` holds only audit, canvas-check, reviewer) | findings cannot be cited by id |
| 14 | duplication | Guide sections 2-6 vs Canvas chapters 03-07, 13, 14 vs rules applet-visual-04/-05, applet-fit-04/-05, applet-canvas-16 | three homes for one value, against `all-core-04` one home per value; Guide itself says "Canvas wins" |
| 15 | duplication | BG Phase study step 2 and listing step 3 restate applet-canvas-02/-03/-07/-11/-12/-14/-15 nearly in full; REVIEW-PHASE-MCPISE restates them again | same intent in 3 docs |
| 16 | split authority | code check lives in journey-kit (`canvas_check.py`), audit in Canvas, validator in Canvas board.js, runner in mcp-review-edit | four tools for one question "is this board lawful" |
| 17 | stale risk | Guide appendix cites kit notes not on the relay (KIT-STRUCTURE.md, REVIEW-POINTERS.md, CANVAS-AUDIT.md) | provenance unreachable for a seat |
| 18 | layouts | law names S01-S03 as voice-led; taxonomy also has S04, S05 | unclear whether S04 / S05 are voice-led stage layouts |
| 19 | wording | applet-canvas-13 "Content Canvas names its layers" lists 8 levels; BG Reaching things describes "levels drawn as a stack"; taxonomy `level:*` has 8 (token .. widget) but law text lists "compositions (a board) and sequences" plus widget as separate | level count and naming should be one list |

## 6. Open questions for the human

1. Should the rebuild let seats write any style or motion code at all? If not, about 30 rules and the journey-kit code check fall away, but kit moves and art need a sealed open slot.
2. Which wins on re-centring: design-16 (off centre then return) or design-19 (never re-centre after)? Keep `move:recentre`?
3. Own synthesised sounds: allowed (rules) or library only (Guide)?
4. Should validator / audit finding codes become vocabulary ids (`check:gold-one` etc.) so findings are citable like rules?
5. Should Board-Player and reference boards be served at the seat's pinned Canvas version, not main?
6. Is "Beside its widget" to stay a human-eye screenshot pair, or become an automatic spec diff against the widget's reference board?
7. Should the Guide's sections 2-6 move into Canvas (one home) and the relay keep only the judgement parts (claim, intent, mistakes table)?
8. Zone hit target 28 vs minimum 44 / 56: which holds for learner targets?
9. Should the listing's component columns be generated from the board spec rather than written by hand?
10. Should the code check (today journey-kit) become part of Canvas tooling, so one runner answers "is this board lawful"?
11. Are S04 / S05 voice-led stage layouts for tutored applets?
12. Hint text on tutored boards: allowed (play-24) or not (play-20)?

## 7. Size note

- Read: APPLET-DESIGN-GUIDE 28.9 KB (whole); RULES-AND-GUIDELINES applet + voice-applet parts, word list, stage bindings about 101 KB; BUILD-GUIDE Stage 4, Stage 5 and Reaching things about 69 KB; REVIEW-PHASE-MCPISE 22 KB, REVIEW-CONFORMANCE 5.6 KB, other reviews grepped; CHARTER 3.6 KB; taxonomy grepped only. Total about 230 KB.
- Applet rules counted: 125 (applet-* 117 plus voice-applet-* 8). Mention Canvas (Canvas name, tokens, `.cc-`, widgets, audit, validator, Board-Player): 57 (two voice-applet hits are the word "canvas" in passing, so about 55 real). Name "Content Canvas" explicitly: 36.
- Stage binding: stage 4 binds the whole `applet` part; stage 5 re-binds applet-canvas-08 and applet-fit-03.

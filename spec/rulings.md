# Orchestrator rulings (binding for builders)

These rulings settle questions the reference files left open. They are dated 17 Dec 2026.

## Visual

| # | Ruling |
|---|---|
| V1 | **The supporting-referent role is orange,** as `role:support`, which replaces `role:attention`. Gold is only the "look now" signal (attention overlay, highlight), one per step. The claim card rests in the support role (orange) with its "?" badge. |
| V2 | **Base hues are 8:** violet, blue, orange, teal, pink, grape, gold and azure. Cocoa and apple live in `packs/materials/hues.json`. |
| V3 | **These keep the status quo's look:** superscripts at 0.7 and the cue weight at 600. *(Cue weight replaced by T2.)* |
| V4 | **The light attention ring gets a deeper gold stop,** so it meets 3:1 against white. |
| V5 | **The footer cue uses the cue size**, so it fits the footer box. |
| V6 | **Frames:** 988 x 555, 776 x 437, and the phone check frame 667 x 375. |
| V7 | **Options:** "box" is the default look; "raised" is a surface setting. |
| V8 | **Muted sequence-box text is raised to the 4.5:1 floor** (D17). |
| V9 | **Labels never fall past the board foot.** This fixes the status quo's cube-to-hexagon labels. |

| V10 | **Which graphics count for the 3:1 floor** (`check:contrast-graphic`). It applies to graphics that carry meaning: state edges, verdict badges, the ring, figure parts a learner must tell apart (shaded vs unshaded, a point, an axis, a piece edge), and control faces that are the only sign something can be pressed. Rest tints and neutral group borders are grouping cues; the WCAG non-text exemption covers them, so they are not measured. |
| V11 | **Option box:** use the component reference's geometry (radius 10, type 18/600; *type replaced by T2: 24/800*). The visual reference's 16 and 16/800 are the raised look. |
| V12 | **Fractions in options and labels are drawn as stacked maths text,** not "1/3", whenever the maths-text component is available. |

## Type (21 Dec 2026, the human; Content Canvas 2.5.0 section 04, journey_studio_mcpiser#905; contract in `spec/typography.md`)

| # | Ruling |
|---|---|
| T1 | **The font ships with the system.** Roboto variable, Latin subset (37.5 KB, weights 100 to 900, SIL OFL 1.1) lives in `base/fonts/`; the runtime loads it from there, a bundle inlines it, and nothing comes from a font CDN. The board waits for it before measuring text. The bundle counts it apart from the 256 KB code budget, under its own 64 KB. |
| T2 | **One ladder, the Canvas 2.5 type section.** Main roles title 36/800, statement 30/600, body 24/500, action 24/800 (an answer option or button label at body size); secondary hero 48/800, figure 44/800, numeral 24/800, label 16/700, micro 12/700. Weights 500, 600, 700, 800 only. Size and weight go together: under 1.5 times apart the bigger is heavier by 200, or 100 with a colour step; at one size 300 apart. Statement takes ink (the colour step over body). An answer set nearer its question's size than 1.5 times takes 600 words and 700 numerals and keeps its box (option `near`). Early band sentences are 36/1.2/500. Replaces V3's cue weight (cue is now body) and V11's 18/600 option type (options are 24/800); heading is title and caption is label, kept as aliases. |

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
| M7 | **Interaction hints are a design-system category** (the human, 18 Dec 2026; `base/hints.json`, from the interaction-hints sample of 15 acts). The hint plays the whole act as a ghost: a grey hand (white fill, one grey outline) comes in, presses with a grey ripple, and travels the real path while a ghost-grey copy of the component's own shape ends on the result. The system owns the hand, the ripple, the ghost look, the timeline (one loop 4.4 s: in 900, press 240, move 1750, hold 800, fade 600) and the rules; the component owns only its ghost, through `hint(args, g)`. It plays once and rests on its end frame until the first touch; reduced motion shows that end frame. It replaces the white tap hand (3 presses) and the first-cue scrim; `hint-loop` is 4400 (was 1600). On a choice the ghost demos on an option the author names, never the answer. |

## Layout (2026-12-18, the human's review of chapter 03; contract in `spec/layout.md`)

| # | Ruling |
|---|---|
| L1 | **A board is frame + zones + flow,** not one of 12 slot maps. Frames `stack` and `beside`; zones header, visualisation, footer; flows `one`, `across`, `down`. The 12 old layouts survive only as presets and aliases. |
| L2 | **Header and footer exist only when something fits their definition.** No empty zone, no reserved space; the visualisation takes the room. |
| L3 | **The footer context holds supporting items** (the human, overriding the chapter's "never the question"): a cue, a question, choices for interaction, entry, recall cards, dialogues, Check. It still never echoes Max's line. |
| L4 | **Movement is free across zones.** Any element may move from any zone to any other as the teaching needs (`relayout`); the board glides, nothing is cut. |
| L5 | **Recentre comes back** (replaces D7's "no authored recentre"): when what is in view changes the zones, the board glides into its new boxes before the step's acts, never after. |
| L6 | **One text home per job.** Layouts lose their own title, label, sub, nudge, callout and stem slots; context goes to the header, support to the footer, explanation to `eK`. |
| L7 | **Boxes are solved, not stored.** A pure solver lays zones and items out as flex rows and columns with one block gap (20); DOM slots sit at the solved boxes so moves can glide. This meets chapter 03 Structure in effect. |
| L8 | **Board kind sets fill:** content at least 55% (one explanatory visual), intro and section at most 60%, divider at most 40%, feedback at most 50%. |
| L9 | **Reading load by band** follows chapter 03's table (words, elements, visible steps, 30-word passage cap) and supersedes `check:density`'s old ceilings. |
| L10 | **Fit never shrinks type.** Order: compact padding, scroll list, then `check:fit` errors "cut repetition or split the board". |

## Basic component looks and states (18 Dec 2026, the human)

Everything else keeps its current look. Only the tap pill, chips and the secondary button change.

| # | Ruling |
|---|---|
| P1 | **The tap pill is a light-tint button** (revised the same day: the text pill stays as it was, a flat tint). A tap pill and every chip (the arrange items) have a light tint face (`optionSelectedFace`), a 2-unit border and a 5-unit bottom edge in `fill2` (the button depth), its own chip radius, and a label in the `text` stop. This diverges from chapter 06, whose tap pill rests white with a `line2` border. The toggle keeps the old tap-pill paint under its own look, `control.switch`. |
| P2 | **Secondary button is the white tappable:** a `surface` face, a 2-unit border and a 5-unit edge in `neutralEdge`, and a label in the `text` stop. Hover is `tint1`. Primary is unchanged. |
| S1 | **States follow chapter 06 "States by element".** Every component part is one of the 12 elements (group, surface, card, figure, tap pill, option, field, pad, button, slider, counter, machine), plus text from the 06 States table. `base/states.json` `elements` lists each element's functional and learning states, its conditions, where it is judged (on itself or in the outcome slot), and how 06 draws each state. Every basic variant names its element in its card, and a domain component is a figure. `check:state-element` fails if a variant takes a state its element does not list, unless that state is recorded under `divergences` with a reason. The 15 recorded divergences are kept as they are for now. The biggest one: 06 judges the button, slider, counter and toggle in an outcome slot, while ccr badges them. |
| S2 | **Follow chapter 06 for judging and showing** (the human, 18 Dec 2026). (1) A control whose element is judged in a slot (button, slider, counter, and the toggle as a slider) never takes correct, wrong or selected: its verdict is a mark in the **outcome slot**, one tight gap beside the control and centred on the judged part, drawn in the overlay (`parts.outcome`). Practice shows only the cross there (D5). (2) **Muted and revealed follow 06**: option, tap pill, chips, pad and blank take neither muted nor revealed (an option out of play is disabled). On show-it, `revealed` paints only an option, or a figure on a practice board. A field, pad, counter or slider gets the answer **written** in place, with no mark, and a stale cross in its slot is cleared. A figure on a Learn board is framed as the answer (Frame `answer`, quiet: no solved sound). A tap pill or chip takes the gold **highlight**. A part that now shows the right answer, written in or moved home, drops its wrong mark. `setState` and `validate` no longer let a variant that lists correct also take revealed or complete. |
| M1 | **Motion is part of the design: a step never jumps** (the human, 18 Dec 2026: "We need animations, interactions, moves that were there"). Three layers. (1) The 22 shared moves. (2) A component's **own moves**: listed on its card (`moves`, with args, and on each variant that has them), drawn in its `draw.js`, built from `packs/motion/kit.js`. An own move sets the step's end values (`ctx.set`: the rest state, the same with reduced motion) and animates the way there. Every timing, easing and distance is a motion token. Copies used for motion are inert and gone at rest. (3) Steps name the move; authors never write timings. The status quo's 203 scripted acts are the checklist (`spec/acts-inventory.json`, kept in `spec/acts-ported.json`): each is ported, done by a shared move, or dropped with a reason. `check/filmstrip.mjs` records every step's frames and fails a step that changes the board while nothing animates (`check:motion-snap`). Pilot: cube-to-hexagon (figure.corner moves light, sum, travel, peel, close). |

| C1 | **A chapter-pack preset is the only copy of its board** (the human, 18 Dec 2026). `packs/chapters/<code>/presets/*.json` hold the lesson boards. `tools/specs.mjs` lists them as their widget's reference boards (`widgetBoards`) and, by their `key`, as bench rebuilds (`benchSpecs`, `specPath`). The tests, the dev server's board list and `bench/tools/compare.mjs` read them through it. `widgets/<id>/boards/` keeps only boards that belong to no chapter, and `bench/rebuild/` only targets that are no preset. The test `one-copy` fails when a widget board or bench rebuild repeats a preset's key. |

## Learning design (22 Dec 2026, the human; Content Canvas 2.5.0 chapters 3, 5, 6, 7; `base/design.json`)

| # | Ruling |
|---|---|
| L11 | **A printed question is a phrase or a question expression** (narrows L3). The footer or a stem may show a short question phrase ("Which row has the most?") or a question expression ("40 - 15 = ?"). It is never a full sentence that repeats Max's line; Max speaks the question. *(Done: `check:printed-question`, 22 Dec 2026.)* |
| S3 | **Attention may sit on the asked component at the ask** (chapter 06 and 12 "Check": attention on the answer surface). In its own learner step the ring may go on the component being asked or on the whole choice group, and is released at the verdict. Never on a single answer option, never on a judged part. *(Done: `check:gold-one` allows the whole asked component; the runtime already releases at the verdict.)* |
| S4 | **Wrong marks clear when the question is solved** (chapter 06 `judge()`: wrong marks accumulate until solved). When the right answer lands, the question's other wrong marks clear; a correct mark stays until the stage changes. Amends M2's "kept until solved" to say what happens at solved. *(Done: the runtime clears them; ui-test checks it.)* |
| V13 | **Context stays neutral ink** (chapter 05 "Resolve meaning in this order"). Unbound context is never painted a hue; `infoHues.context` no longer turns context components teal, so teal stays free for the fact flash and learning groups. *(Done: `infoHues.context` removed.)* |
| G1 | **One hue per learning group, kept in a ledger per phase** (chapter 05 "One hue per learning group, across the journey"). Until the relay's journey hue ledger is wired in, a phase keeps `ledger.json` beside its specs: each group's hue, what it means, and the board it first appears on. *(Done: `check:ledger` reads the phase ledger.json beside the specs (`ccr check` finds it; the MCP `check` takes `ledger`); components name their group with `group`.)* |
| D1 | **Design guidance is data** (`base/design.json`, `base/rules.json`). The reasons behind layout, element, state and colour choices live in base data, so the guide, the MCP server and the checks read one source. Each record cites its Content Canvas chapter and section. |

## Rules brought in from the relay (26 Dec 2026, the human)

| # | Ruling |
|---|---|
| N1 | **25 relay rules the system lacked are now design guidance** (`base/design.json`: stages teach, words and tutor, and two in states; each names its relay rule as its source). Colour rules were left out: ccr's own stand. Where the two systems disagree, the ccr ruling stands. *(28 Dec 2026, the human: `applet-design-11` asked for at least two representations; it now follows chapter 08, one model per module, a second only to contrast or show equivalence.)* |
| N2 | **Spoken lines are written as they are heard.** `check:spoken-words` warns on notation in a line, reply, hint or right line. |
| N3 | **Hyphens only in learner copy.** `check:hyphens-only` warns on a long dash. |
| N4 | **Ask on a settled board.** `check:ask-settled` warns when a choice, tap, pick or count is followed straight away by another ask. |
| N5 | **The tutor stage is a plan, not a feature.** Its 13 rules are marked pending until the runtime does them (the reply to each wrong answer is done, ruling N6). An applet never claims them. Idle prompts still belong to the host (M4). |
| N6 | **A question carries all its words** (28 Dec 2026, authority given by the human). `ladder.replies` holds a reply per wrong answer; `wait` holds the reminders and the take-over line. M4 stands: the host keeps the time and calls `remind()` and `takeOver()`; the bundled page is that host when nothing else is (`?wait=host` turns its clock off). What a reply or reminder points with leaves when the question is solved. Five learning rules join N1 (`applet-design-12`, `-17`, `-22`, `applet-play-25`, `shape-arc-01`). |
| N7 | **Authors read `start` once, then `open`.** The guide and the opened entries are generated from the data the checks read; a test holds the guide under 26 KB and makes every design decision a board can obey answer to a line of it. `design`, `rules`, `schema` and `route` stay for the why and for tools. A phrase that names only a topic never chooses a model: `route` offers instead. |
| N8 | **The darkest text and the gold are the platform's** (28 Dec 2026, the human). Text ink is the Byjus.AI beta title colour, #2D1985 (dark #F3F0FF); the highlight is its amber, #FFE6AB with ink #7A4700 (dark #4D3A19 with #FFD98A). The light attention ring is that amber deepened to #B87A0E, since #FFC94D is 1.5:1 on white; the dark ring is #FFC94D. Supersedes V4's ring colours. The full palette is kept in `base/tokens.json` `platform`; no other role changed. |

## Chapter kits (22 Dec 2026, the human)

| # | Ruling |
|---|---|
| K1 | **A chapter kit is a folder of widgets a person names** (supersedes D9's "chapter pack on the open slot"). `kits/<CHAPTER>/` holds `kit.json` and one folder per kit widget: `widget.json` (tier `kit`, id `<CHAPTER>/<name>`, `version`, status `lab` or `core`, holes, fixed steps), its own picture when it draws one (`card.json` + `draw.js`, type `<CHAPTER>/<name>`, `kit` set, `serves` empty), and `presets/*.json`, the finished instances with the book's numbers and lines. Format and rules: `kits/README.md`; `ccr kits --check` and the `kits` test group hold them. |
| K2 | **Kits are found as well as named (rewritten 23 Dec 2026, the human: agents should find relevant kits, not only use named ones).** Naming one still wins: `"widget": "kit:CBG06P1C01/virahanka-spiral"` is the choice, no routing. Each kit widget carries `serves` (maths-model, visual-model, idea) like a component, kept in `kits/serves.json` (the generators copy it; `kits --check` holds them the same). `route` puts kit widgets on the candidate list: a need with `chapter` gets that chapter's own serving kit first (`rule:kit-chapter-first`); otherwise serving kits from any chapter come back in `kits` after the component choice, each with `from chapter X`, and one is the choice only when no component serves (`rule:kit-other-chapter`). Both rebuilt and classic kits (K7) may cross chapters; a classic kit's reason says so (old look and about 2 MB more applet, or a teacher page not yet bundled offline), and rebuilt kits come before classic ones. `find { q }` searches a kit's purpose, holes and tags, so an agent finds a kit by idea without the chapter code. A kit's own picture (`card.json`) still serves nothing: it is reached through its kit widget. |
| K3 | **The registry is made, not written.** `kits/registry.json` (per chapter, per widget: id, one line, status, version, holes, presets, own picture) is generated by `node bin/ccr.mjs kits`; the test fails when it is stale. |
| K4 | **A shipped applet never changes.** It bakes everything it uses and records `{ ccr, kits: { id: version } }` in `<meta name="ccr-build">`. A kit widget changed after a ship raises its `version`. |
| K5 | **One bar for kit code.** A kit's `draw.js` passes the same checks as core: tokens only, states from the matrix, fit, reduced motion. Kit code is written by Canvas maintainers; seats fill holes and pick presets. |
| K6 | **Promotion by reuse.** When a second chapter needs a kit's picture or sequence, it moves to `components/` or `widgets/` and keeps the kit id as an alias. A kit name is unique across chapters. |
| K7 | **Old kits come in as they are (23 Dec 2026, the human: "restructure it just enough that it works with current ccr").** The Content Canvas 2.5.0 chapter kits are not rebuilt. The old runtime and stylesheet are copied unchanged into `vendor/content-canvas/` (`node tools/classic-vendor.mjs`), and the `classic` component (`components/classic`, a bridge: tier domain, `serves` empty, never routed) draws an old component in a ccr slot and plays its old interactions (move `play { name, with, before }`; a learner act passes through as `tap`). `node tools/classic-kits.mjs` writes one kit widget per old piece, with a preset per old interaction from the old demo's own sample. The old look and motion stay the old ones, so K5's one bar does not hold for them; an applet that uses one bakes the old runtime too (about 1.9 MB). A piece rebuilt in ccr later replaces its classic kit widget (and raises its version). The posted content-kit kits (CBG07P1C03, CBG07P2C04; from 30 Dec 2026 also CBG07P1C01, not checked as posted) come in the same way one level up: their teacher pages and every file they load are copied unchanged into `vendor/content-kit/` (`node tools/classic-pages-vendor.mjs`), `classic`'s `page` variant shows a page's board in a frame (light, as the pages were made) and its move `next` presses the page's own Next; `node tools/classic-pages.mjs` writes one kit widget per page, its preset the page's own steps and lines. A page kit plays in the dev server and the guide; it does not yet bundle offline. |

## Freedom and the look of the whole (29 Dec 2026, the human: "let the agents work around its limits", "Do not hard limit what an agent can change", "Refine checker to catch visual problems")

| # | Ruling |
|---|---|
| F1 | **Slots are a start, not a cage** (narrows L2, L5, L8). Any component takes `at: [x, y, w, h]` in place of a slot, and `scale` (a number or `"fit"`), `text` (its words only), `turn` and `layer`; a `relayout` act changes them between steps. Frame splits and shares take numbers. |
| F2 | **A tested size is not a maximum** (narrows I-LIM). A count or length past its card's maximum draws and warns (`check:past-tested`), up to three times the maximum; beyond that it is an error. A capacity rule marked `"soft": true` has the same ceiling: its own limits times three (`PAST` in `runtime/validate.js`), in the spec and in every `set` act. A limit is an error at once where the card says `"hard": true` (the drawing ignores it, breaks or drops items) and on a chapter kit's own pictures. |
| F3 | **A judgement can be released, a protection cannot.** `allow: [{ check, on, why }]` releases a finding and `check` lists it with its reason. `runtime/allow.js` names what is fixed and what each protects: the board running, the learner being judged, seeing, reading and pressing, the visual language. |
| F4 | **What the library lacks, compose draws** (supersedes the signed review for raw layers). Compose has arrows, ellipses, any path, line breaks, all text roles and free sizes, nested repeats and a measured box. Raw SVG draws without a sign-off and always warns; its safety cleaning is unchanged. A widget instance takes `change`. |
| F5 | **The checker judges the whole picture** (`check/visual.mjs`): model-small, empty, text-small, focus-quiet, hierarchy, text-overlap. Each names the thing, the measure and the change. Thresholds were set on 155 boards; all may be released (F3). |

# Acceptance - every rule kept, as a check

Each rule has a citable id (`check:<id>`), a statement, where it runs (`static` = `runtime/validate.js`, no drawing; `render` = `check/render.mjs`, drawn) and its source intent (study row ids in `study/`). Error shape: `{check, path, message, fix}`.

Severity: **error** blocks; **warn** is reported but does not block.

## A. Spec and ids (static)

| Id | Rule | Sev | Source |
|---|---|---|---|
| check:spec-shape | A board spec has `ccr`, `key`, `band`, `components` and `steps` (`kind`, `frame`, `flow` and their settings optional); unknown fields fail | error | I-SYS, I-CHK |
| check:id-defined | Every type, variant, preset, slot, move, verb, state, sound, preset and widget named is defined | error | I-RTE, I-DEM |
| check:slot-exists | Every component names a slot of its frame and flow (`header`, `footer`, `vK`/`eK`/`cK` for the flow's items, `relation` across two); one component per `vK`/`eK`/`cK`/`relation`; text acts name `header`, `footer` or `eK` | error | I-LAY |
| check:off-board | A placed box (`at`) lies on the 924 x 520 board | warn | F1 |
| check:two-places | A component has a `slot` or an `at`; with both, `at` wins | warn | F1 |
| check:allow | An `allow` entry names a check that may be released, and why; an entry nothing needs is stale | error / warn | F3 |
| check:zone-role | The header holds context (text, maths-text, callout, media, pill, surface, table, list); a domain model there is `anchor: true`. A reading order to start from, so it advises | warn | I-LAY (L2, L5), F1 |
| check:one-visual | A `content` board has an explanatory visual (a `vK` or a placed component that is not words only); other kinds may be words only | warn | I-LAY (L8), F1 |
| check:zone-share | Static estimate (warn) and drawn (error): the header at most 104 units (the anchor column excepted); on a content board the visualisation keeps at least 55% of the usable height | warn / error | I-LAY (L3) |
| check:fit | The zones fit the board without shrinking type: a static estimate past half a unit, or a drawn overflow, errors with "cut repetition or split the board" | error | I-LAY (L10) |
| check:footer-echo | The footer cue never repeats Max's line word for word | error | I-LAY |
| check:printed-question | A printed question is a short phrase (8 words at most) or a question expression, never Max's line (ruling L11) | warn | I-LAY |
| check:spoken-words | A spoken line (line, reply, hints, right line) is written as it is heard: no signs, slashes, ratios or decimals in figures (ruling N2) | warn | relay voice-speak-01, 03 |
| check:hyphens-only | No em or en dash in the claim, printed text or spoken lines (ruling N3) | warn | relay all-copy-01 |
| check:ask-settled | A choice, tap, pick or count is followed by its answer on the board (right.do) or an app step before the next ask (ruling N4) | warn | relay applet-play-28 |
| check:dead-affordance | A basic component drawn to be pressed (with verbs, and in a pressable look) is asked for by a learner step | warn | I-INT |
| check:holds | A group or card that holds components names ones on this board, each held once, one level deep | error | L-GRP |
| check:hue-budget | At most four hues on a board; two told apart come from different families and sit 25 degrees apart or more | warn | I-FND |
| check:ledger | With the phase ledger.json: each learning group has one hue (not gold), no two groups share one, and a component naming a group takes its hue | error | I-FND (G1) |
| check:param-bounds | Every value is of its param's type, at or above its minimum, and at or under its maximum when the card marks that maximum `"hard": true` (the drawing breaks or drops items past it) | error | I-LIM, F2 |
| check:past-tested | A count, length or list past the size its card was tested at (up to 3 times) is drawn, with a warning to look at the picture; also a capacity rule marked `"soft": true`, up to 3 times its limits (past that `check:rule`, an error) | warn | F2 |
| check:rule | Every cross rule of the component holds (e.g. numerator against denominator x wholes) | error | I-LIM |
| check:part-exists | A step names only parts its variant draws; `index` is in range; `where` matches at least one part | error | I-SEQ, I-CMP |
| check:state-not-allowed | A state is set only where the variant lists it | error | I-FND (D4) |
| check:verb-not-accepted | A learner step's verb is one the variant accepts | error | I-INT |
| check:expect-present | A learner step has `expect` with `verb`, `on` and `answer` | error | I-SEQ |
| check:reply-points | A reply, hint or waiting reminder only points (text, state, highlight, point, ring); it never changes the maths or gives a verdict | error | I-SEQ, M2 |
| check:ladder-ends | A learner step can always end: reply, up to two hints, then show (derivable or given) | error | I-SEQ, D6 |
| check:judged-once | One entry is judged once; re-entering a judged answer is not a second try (runtime + render) | error | I-INT |
| check:claim | A board with a moment or roles carries one claim, one sentence | error | I-DEM (applet-design-19) |
| check:focus-one | One component is the focus | error | I-LAY |
| check:moment-acts | `introduce` and `model` boards ask nothing of the learner; `try` and `check` have a learner step | error | I-RTE |
| check:gold-one | At most one attention (gold) thing per step, never on a judged part | error | I-FND (D3) |
| check:hue-reserved | Gold is the look-now signal, never the hue of a thing or a part | error | I-FND (D3) |
| check:notation | Maths text uses U+2212 minus, U+00D7 times, no bare leading point, no letter x for times, no `*` | error | I-FND, I-DEM |
| check:answer-shape | A learner step's `expect.answer` has the shape its verb is judged on (`base/verbs.json`, the table the runtime judge reads) and can be reached (index in range, value on the line, the component takes the verb) | error | I-INT, seat trial T3 |
| check:answer-hidden | The picture never shows the answer it asks for at the moment it asks: no text states it, and no act before the ask lands a move on it or marks its part | error | I-SYS |
| check:move-args | A component's own move takes only the args its card lists (`card.moves`), typed, in bounds and reachable (a hop lands on a tick of its line; by goes a whole number of times); a base move's form is one of its forms | error | I-MOV |
| check:one-scale | Components compared (same `compare` group) share one unit size | error | I-LAY |
| check:alias | An old id (a preset's, card's or variant's `aliases`) is read as its new id; an old `"layout"` board loads through `runtime/resolve.js` as frame/flow/slots and the warn shows the new form | warn | I-TAX |
| check:reading-load | By band (`base/bands.json`): re-read words, elements and visible steps under the ceilings; one passage read once, under 30 words (none on early); table rows max 5. Replaces check:density | warn | I-LAY (L9) |
| check:css-tokens-only | Component CSS uses only `var(--ccr-*)` and `var(--h-*)` values | error | I-FND |
| check:compose-shape | A compose shape is one of rect, circle, ellipse, polygon, path (any SVG path), line, arrow, arc, text, point, group, repeat (row, grid, ring; a repeat may hold a repeat) with its geometry as numbers; hue, look, weight, tone and pattern go by name, never a raw colour; text is a ladder role or 12 to 160 units | error | SPEC D1, F4 |
| check:compose-parts | Compose part names are declared once in `parts` ({ name, kind }: figure, line, label or mark), every shape's part is declared, every declared part is drawn; a step's part and index are counted from the drawn copies | error | SPEC D1, I-SEQ |
| check:compose-box | A compose shape lies inside the model box when the author gave one; with no box the picture is measured | warn | SPEC D1, I-LAY, F4 |
| check:compose-count | A compose model draws at most 1500 shapes once every repeat is expanded; past 240 it warns | error / warn | SPEC D1, I-LAY (L9), F4 |
| check:compose-text | Words in a composed picture sit at a size a learner reads easily | warn | F4 |
| check:compose-pace | A timeline of more beats than one step can carry is split | warn | F4 |
| check:compose-motion | A compose timeline (at most 6, each 1 to 16 beats) moves, turns, scales, fades or rehues a declared part (index in range) to an absolute pose at a token pace (quick, steady, slow), never past the box, never gold; `play` names one of the model's timelines | error | SPEC D1, I-MOV |
| check:compose-raw | A raw layer (the gated escape hatch) holds SVG shapes only: no script, handler, foreign content, outside link or url(); its CSS has no import, font, outside url or fixed position, and is scoped to the layer | error | SPEC D1, I-SYS |
| check:compose-review | A raw layer is drawn, and always asks for a look at the pictures in both themes, since the drawn checks cannot vouch for its colours or motion. A sign-off (`review: { by, on }`) is recorded, not required | warn | SPEC D1, I-CHK, F4 |
| check:route-deterministic | The router gives one top answer, the same twice and in any key order | error | I-RTE |

## B. Drawn (render, at 988 x 555 and 776 x 437, light and dark, at rest after every step)

| Id | Rule | Sev | Source |
|---|---|---|---|
| check:text-floor | Painted text is at least the micro size (12 board units) | error | I-SYS |
| check:hit-reachable | The right answer to every tap, pick or choose step is given by a real pointer click on its target (where something else is drawn over it, if anywhere), and it reaches the runtime as that answer: nothing drawn on top swallows the tap | error | I-FND |
| check:hit-target | Every learner target's hit area is at least the band's hit size in screen px (56 Early and Middle, 44 Upper and Senior), both dimensions | error | I-FND, D12 |
| check:contrast-text | Text contrast at least 4.5:1 against what it is painted on | error | I-FND |
| check:contrast-graphic | Meaningful graphic edges and fills at least 3:1 against their neighbour | error | I-FND |
| check:inside-slot | Every component's drawing stays inside its slot box | error | I-LAY |
| check:no-overlap | Teaching objects and labels do not overlap one another | error | I-LAY |
| check:text-overlap | No two words are drawn over each other, and number labels on one line do not run together | error | F5 |
| check:text-fit | Painted text ink sits within 2 px of its box at every frame | error | I-SYS |
| check:focus-largest | The focus has the largest drawn area among teaching objects | warn | I-LAY |
| check:focus-fills | The focus model (a drawn model, not text or controls) fills its slot: at least 60% of the slot's width or of its height | warn | I-LAY |
| check:context-quiet | Context pieces carry no attention or emphasis | error | I-LAY |
| check:verdict-colour | Green and red appear only on judged things | error | I-FND |
| check:reduced-motion | With reduced motion every step lands on the same end state | error | I-MOV |
| check:fill | The rows the teaching content covers (drawn boxes merged, actions excluded) over the usable height, at the board's fullest step: content at least 55%; intro and section at most 60%, divider 40%, feedback 50% | error | I-LAY (L8) |
| check:model-small | A model takes the room it has: a warning when it could be drawn 1.35 times bigger, an error at 1.8; a size the author chose only warns | error / warn | F5 |
| check:empty | At its fullest, a content board draws on at least 26% of its room (error under 16%) | error / warn | F5 |
| check:text-small | The biggest words of the focus model are at least 18.5 units while the board has room to spare | warn | F5 |
| check:focus-quiet | Working or an expression that is the focus is bigger than body text | warn | F5 |
| check:hierarchy | Among three or more things, one is clearly biggest (1.25 times the next); things compared, and the items of a row, count as one | warn | F5 |
| check:compose-apart | A composed part the learner acts on holds 3:1 against what it is drawn on (fill or edge), and copies of one part that share a fill keep an edge of 3:1 on it | error | SPEC D1, I-FND (V10) |
| check:font-local | The board's text is the system's own Roboto (base/fonts), loaded in weights 500, 600, 700 and 800; no font comes from the network | error | T1 |
| check:type-weight | Every text on the board is weight 500, 600, 700 or 800 | error | T2 |
| check:type-role | Words sit at a ladder role's size and weight (title 36/800, statement 30/600, body 24/500, action 24/800, hero 48/800, label 16/700; early body 36/500; a near answer set 24/600); a number may shrink to fit its cell, never below 12 | error | T2 |
| check:type-sizes | At most three principal sizes on one board; hero never with title, hero never with figure | error | T2 |
| check:maths-only | Figure and micro sizes carry maths only, never words; a composed model's numeral and figure text too (static) | error | T2 |
| check:render | `check --render` ran the drawn checks (Playwright found); a render that cannot run is an error, never a pass | error | I-CHK |

## C. Library (test)

| Id | Rule | Sev |
|---|---|---|
| check:type-rank | Every pair of prose roles on the ladder reads as two levels: under 1.5 times apart the bigger is heavier by 200 (or 100 with a colour step); at one size 300 apart; no bare font-weight in code; no font from a CDN | error |
| check:card-shape | A card has type, tier, status, purpose, notFor, params, variants (purpose, params, parts, verbs, states), and is under 5 KB | error |
| check:examples-draw | Every card example validates and draws with zero render errors | error |
| check:domain-fits | Every domain card draws any in-bounds values inside its slot (`check/fit-test.mjs`: stack/one with header, e1 and footer; stack/one; across v1; beside v1; 988 and phone) | error |
| check:widget-holes | Every widget reference board's holes expand to a spec that passes A and B | error |
| check:alias-unique | No alias names two things | error |

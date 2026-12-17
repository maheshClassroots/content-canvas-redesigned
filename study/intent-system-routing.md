# Intent study - system, routing, limits, checks, distribution

Slice: README, guidance 01/09/10/11, manifest, index/needs/plan (shape only), routes.json, limits.json, board.schema.json, runtime headers (router, board, predicates), tools/ and the CI gate, vocabulary.json, changes.json. Status quo: Content Canvas 2.5.0 @ c16b8849.

## 1. Summary

- The status quo has the right core loop: a need goes in, one deterministic choice or a named refusal comes out, a board spec is validated with fixable errors, and a fit pass is measured at render time.
- Around that loop it grew a heavy discovery stack (manifest, generated index, plan, needs, vocabulary, five HTML pages, select.py) and a 19-step CI gate, most of it "regenerate and diff" for generated files.
- Routing is 45 serves, 37 rules, 1 refuse, 15 layout rules, 3 fills, 2 answers, and a contract map; most decisions are real teaching rules worth keeping as tests.
- Limits are 202 rules (123 cross, 45 capacity, 19 meaning, 11 range, 4 compose); nearly all are per-component param bounds that belong on the component's own menu, not in a separate file.
- Distribution vendors a 1.5 MB runtime, 263 KB of CSS and the catalogue into every applet; a versioned, hosted, content-addressed package would remove that.

## 2. Intent table

Tier key: SYS = system tooling; BASE = locked base; DOM = domain components; WID = widgets and sequences; OPEN = open slot; CONS = consumer (Books, journey-kit, relay).

| id | intent | stated requirement | tier | taxonomy ids | source | verdict |
|---|---|---|---|---|---|---|
| I-SYS-01 | Every thing in play has one stable id so seats, tools and consumers name it the same way. | id form `prefix:name`, lower case with `-` and `.`; layouts and css keep case | SYS | `kind:*`, all prefixes | vocabulary.json `idForm` | keep - the cheapest shared language; migration is a mapping |
| I-SYS-02 | Any other name a thing goes by resolves to its one id; names two things share are never used bare. | aliases resolve; ambiguous list carries why | SYS | `kind:*` | vocabulary.json `how`, `ambiguous` | keep, smaller - aliases only where an outside name exists (MO-xx, AT-xx) |
| I-SYS-03 | A thing is placed in one level of a bottom-up hierarchy so a seat knows what it is built from. | 8 levels: token, primitive, move, component, interaction, composition, sequence, widget | SYS | `level:*`, `kindOf` | README The levels | merge - collapse to the charter's 5 tiers |
| I-SYS-04 | An id used anywhere must be defined somewhere. | fail on undefined id across source, reference and given paths | SYS | `kind:*` | check-vocabulary | make it a check - keep, cheap and essential |
| I-SYS-05 | Canvas stays independent of any one consumer; a consumer's names appear only as annotation. | Canvas terms never use or are realised by a consumer reference; only `verb` and `stage` may name one | SYS | `consumer`, `verb:*`, `stage:*` | README common language; check-vocabulary | keep as a boundary rule; move consumer terms to the consumer |
| I-SYS-06 | One version number pins everything, and a seat can tell what changed since it last read. | every stamp held to VERSION; SINCE is one date; each change has an ISO time and the ids it touched | SYS | `since` | build-index, changes.json | keep version; simplify change log to semver + changelog by id |
| I-SYS-07 | A host can set pacing, reduced motion and allowed sounds without touching tokens. | pacing scales moves, timers and sound delays; reducedMotion true/false/null (follow device); unknown sound name throws | BASE | `api:host`, `api:mount` | README Host settings | keep - small, clear host contract |
| I-SYS-08 | The host owns the theme; the applet never guesses inside an iframe. | host passes resolved light or dark before first display and on change; iframe color-scheme matches; no new postMessage protocol | BASE | `api:set` (setTheme) | 01-adopt Theme integration | keep - make it a check |
| I-SYS-09 | A host page's own chrome can use the tokens without taking Canvas's face and box model. | a tokens-only scope sets every token and nothing else; theme scope adds face, ink, border-box; both share one rule set | BASE | `css:*` | 01-adopt Tokens on a host page | keep |
| I-SYS-10 | Adoption is fail-closed: unknown fields and values are errors, undecided items are pending, never green. | unknown field, invalid enum, failed rule, density breach = fail; pending until evidenced | SYS | `check:*` | 01-adopt, 09-verify | keep - core of every schema |
| I-SYS-11 | A redesign of an existing applet preserves maths, state transitions, accessibility and host protocol, and records exceptions. | migration record required; second normalisation pass yields zero diffs; no nearest-colour migration | CONS | - | 01-adopt Redesign | move to consumer - a migration playbook, not the design system |
| I-SYS-12 | Historical sources are provenance only; no superseded value stays live. | none measurable | SYS | - | 10-decisions | merge - one line in a decisions log |
| I-SYS-13 | Maintainers merge their own changes on green; a merge publishes. | branch only; all checks green; deploy checks the served build equals the minted build | SYS | - | README Changing | keep the green-then-publish rule; ownership is the human's call |
| I-RTE-01 | A need is described in ids (idea, model, gives, asks, numbers, grade/band, form, who acts) so a model can write it from a question. | need fields are vocabulary terms; unknown value refused | SYS | `need:*`, `gives:*`, `asks:*`, `form:*`, `by:*` | routes.json description; router header | keep - the need is the seat's only input |
| I-RTE-02 | Same need, same answer: routing is pure and has one top answer. | no clock, randomness or I/O; same answer twice and in any key order; top two never tie | SYS | `route:*` | router header; check-routes | keep - make it a check |
| I-RTE-03 | A refusal names the rule and says what to change or which component to ask for. | refusal carries rule, reason, fix or `ask:*` | SYS | `ask:*`, `route:refuse-*` | router header | keep |
| I-RTE-04 | Grade maps to band; band sets reading ceilings and hit targets. | grades 1-2 early, 3-5 middle, 6-8 upper, 9-10 senior | BASE | `band:*` | routes.json bands | keep |
| I-RTE-05 | Serves say which component serves which maths model or idea, and how the need's numbers become its values. | a candidate none of whose values come from the need is struck (`route:numbers-bind`) | DOM | `route:numbers-bind`, `maths-model:*`, `idea:*` | routes.json serves (45) | keep, but move onto each component's card |
| I-RTE-06 | Who acts picks the interaction: the learner and the app may play different interactions for one ask. | per ask, a learner and an app interaction; only interactions the variant has | DOM | `route:interaction-on-variant`, `route:learner-needs-an-interaction`, `interaction:*` | routes.json serves, rules | keep - on the card |
| I-RTE-07 | Model choice follows teaching rules: bar is the default fraction model. | prefer bar for part-whole and length | DOM | `route:bar-is-the-default-fraction` | routes.json rules | keep - key decision |
| I-RTE-08 | A circle only for denominators that are judgeable by eye. | circle denominators 2,3,4,5,6,8,10,12 | DOM | `route:circle-friendly-parts`, `route:circle-for-a-round-whole` | routes.json rules | keep |
| I-RTE-09 | Below grade 5 a fraction is part of a whole before a point on a line; one quantity is one model. | avoid two models for one quantity below G5 | DOM | `route:one-model-not-two-for-one-quantity` | routes.json rules | keep |
| I-RTE-10 | Compare or name-the-same goes on one chart of equal wholes; a story goes on a tape first; products are arrays; big numbers go on a line. | prefer rules with scores | DOM | `route:strip-stack-to-compare`, `route:tape-for-a-story`, `route:array-for-products`, `route:number-line-for-big-numbers` | routes.json rules | keep - each a fixture |
| I-RTE-11 | Specimen vs method: two-digit sums are the specimen; longer ones are worked in columns with a reference script. | arithmetic specimen is 2 digits; column needs a script | DOM | `route:arithmetic-is-two-digits`, `route:columns-past-two-digits`, `route:column-needs-a-script` | routes.json rules | keep |
| I-RTE-12 | Out-of-coverage needs are refused with the component ask, never forced onto a poor fit. | 1 refuse rule (shape given only as a picture) | SYS | `route:refuse-shape-cuts`, `ask:books-outline` | routes.json refuse | keep the mechanism |
| I-RTE-13 | Layout follows the answer shape and the information roles: one model, two models, choose among pictures, answer on model, answer beside, working, slides. | 15 layout rules; first match wins | WID | `route:layout-*`, `layout:*` | routes.json layouts | keep, shrink - most collapse into widget choice |
| I-RTE-14 | A learning intent is split into pieces by role (context, explanation, instruction) and a moment (introduce, model, try, check). | item with no role refused; moment must be one of four; `by` contradicting moment refused | WID | `info:*`, `moment:*`, `need:items`, `need:moment` | README Routing; router header | keep - strong, small vocabulary |
| I-RTE-15 | Pieces no model carries are filled with a named text component, or written as plain text. | 3 fills: claim card, fact, key idea | WID | `route:fill-*` | routes.json fills | merge into widget holes |
| I-RTE-16 | A non-model answer is keyed on a pad beside or in the model, and the model never shows the answer. | fraction answer on fraction pad; whole number on number pad; model readout hidden | WID | `route:answer-fraction-pad`, `route:answer-number-pad`, `answer:*` | routes.json answers | keep - acceptance rule "picture never gives the answer" |
| I-RTE-17 | A named widget or visual model routes straight to its reference board; any fitting object can fill the model slot. | refused only when the slot limit breaks | WID | `widget:*`, `visual-model:*`, `need:widget`, `need:object`, `slot:model`, `route:widget-open` | needs.json; router header | keep - this is the short path most seats should take |
| I-RTE-18 | Every contract rule about models and diagrams is carried by a route, a limit or the drawing itself. | check fails a contract row with no carrier (10 models, 10 diagrams) | SYS | `route:*`, `limit:*` | routes.json contract | make it a check - but derive from tests, not a map |
| I-RTE-19 | The router turns a choice into a board skeleton a model fills with lines. | skeleton validates | WID | `api:*` toBoard | router header | keep |
| I-RTE-20 | Settled teaching patterns are tested whole: intent in plain words, need, and the exact board it must make. | board must match and validate | SYS | `route:*` | README; reference/routes/intents | keep - best regression asset |
| I-LIM-01 | Every value a component takes has bounds, and both ends and one past are tested. | 11 range rules (e.g. circle 2-24 parts, bar 1-24) | DOM | `limit:*`, `param:*` | limits.json | keep - put on the param menu itself |
| I-LIM-02 | Rules across a component's own values hold (e.g. subtraction a >= b). | 123 cross rules as predicates | DOM | `limit:*` | limits.json | keep the rules; drop the separate file |
| I-LIM-03 | Capacity: a component holds only what stays readable. | 45 capacity rules (e.g. target layer 1-24; tape comparison 2-6 bars) | DOM | `limit:*` | limits.json | keep |
| I-LIM-04 | What a value means is stated where no refusal can carry it. | 19 meaning rules | DOM | `limit:*` | limits.json | merge into card prose |
| I-LIM-05 | Components compared on one board share a scale. | 4 compose rules (e.g. compared tapes share unit size) | WID | `limit:*` | limits.json | keep - board-level check |
| I-LIM-06 | Text is never below the micro size after scaling into its slot. | min text 12 board units (`css:micro`) | BASE | `css:micro` | limits.json fit | keep - essential |
| I-LIM-07 | Learner targets are big enough for the band. | 56 early and middle, 44 upper and senior, both dimensions | BASE | `band:*` | limits.json fit | keep - essential |
| I-LIM-08 | A board has one coordinate space; components scale into slot boxes. | board 924 x 519.75 units; default component space 440 x 280 | BASE | `layout:*`, `slot:*` | limits.json fit, slotHeights | keep |
| I-LIM-09 | Slot heights and slot words per layout are fixed, not chosen per board. | 23 slot heights, per-layout overrides, 41 slot words | WID | `slot:*` | limits.json | keep as layout data |
| I-LIM-10 | A real quantity is never refused for its size inside its declared range, and pieces at one scale draw in proportion. | at limits and on real questions the figure stays on board, labels apart | DOM | `limit:*` | tools/limits.mjs | make it a check (render) |
| I-LIM-11 | The rule text and the runtime refusal agree; no refusal exists without a stated rule. | check fails disagreement, uncited constraint sentence, stale refusal | SYS | `limit:*` | check-limits | keep - simpler if rule and refusal are one declaration |
| I-LIM-12 | Header and footer text are short. | 12 words at most | WID | - | board.schema header/footer | keep |
| I-CHK-01 | A board spec is checked before render, with errors a model can act on. | each error has path, code, message, fix | SYS | `board-spec:*` | board.schema; board.js header | keep - essential |
| I-CHK-02 | A board spec says: version, key, band, layout, components in slots with values; optionally moment, form, claim, referents, header/footer, text, steps. | 5 required fields; no extra properties | WID | `board-spec:*`, `form:*`, `moment:*` | board.schema | keep, smaller |
| I-CHK-03 | A step names only parts its component draws. | unknown part refused | DOM | `part:*` | README; parts.json | keep |
| I-CHK-04 | A learner step always ends: wrong once gets a reply, wrong twice gets a demonstration. | rung 1 afterWrong; rung 2 demonstrate | WID | `after-wrong:*` | README Components | keep - essential teaching rule |
| I-CHK-05 | One claim, one focus, one thing called to the eye a step; context stays quiet; focus is largest. | `claim-missing`, `focus-one`, `attention-one`, `context-quiet`, `focus-size` | WID | `info:*` | README Routing | keep - essential |
| I-CHK-06 | The moment decides who acts. | introduce and model ask nothing; try and check have a learner step | WID | `moment:*` | README | keep |
| I-CHK-07 | Gold is rare and never on a judged thing. | `gold-default`, `gold-one`, `gold-judged` | BASE | - | README | keep |
| I-CHK-08 | Written maths is real notation. | minus is U+2212; no `*` or letter x for times; no bare point | BASE | - | README; check-minus | keep - one text check, not a separate tool |
| I-CHK-09 | Measured fit at render: text size, hit target, inside slot, painted ink within its box at each player frame. | frames 988 x 555 and 776 x 437 and 1280 x 800 page; within 2 px | SYS | - | board.js; frames.mjs; boards.mjs | keep - one render check |
| I-CHK-10 | Contrast is measured on the actual background in both themes. | text 4.5:1; meaningful graphics 3:1; decorative gridlines exempt | BASE | - | 09-verify; check-contrast | keep - essential |
| I-CHK-11 | Test matrix covers themes, widths, states, edge values, input modes, reduced motion. | light and dark at 924 and 585 wide; top, middle, bottom; reduced motion on and off | SYS | - | 09-verify | keep, trimmed to what a check can run |
| I-CHK-12 | Mechanical pass is not conformance; skipped is never green. | two results: mechanical pass/fail and acceptance record | SYS | `check:audit`, `check:reviewer` | 09-verify | keep - honest status |
| I-CHK-13 | Seat-built pitfalls are caught mechanically on tutored boards. | option-lettered, check-on-act, printed-problem, unknown-not-shown, strike-on-claim, overlap-mid-write and others | WID | `check:canvas-check` | 09-verify | keep - each a named rule |
| I-CHK-14 | Each typed entry is judged once. | repeat Enter on a judged value is not a second try | BASE | - | judged-once.mjs | keep - behaviour test |
| I-CHK-15 | Every promised learner gesture really changes the board, and every sound named is played. | gesture raises act and changes board; unlisted sound fails | DOM | `interaction:*`, `sound:*` | gestures.mjs, sounds.mjs | keep as browser tests; not hand-run |
| I-CHK-16 | Practice context values never leak into Learn boards. | a non-practice board matches no practice rule | CONS | `context:practice` | check-context | move to consumer - a Books theme layer |
| I-CHK-17 | The catalogue agrees with itself. | no duplicate name, one answer per need, every move/op exists, every state in contract, every colour has a dark value, every interaction has a sample | SYS | - | check-catalogue | keep - most become schema or type errors |
| I-CHK-18 | Absorbed chapter kits record where they sit in the curriculum. | origin has chapterCode, curriculum, grade, thread, strand | CONS | `kit:*` | check-kits | move to consumer - provenance, not design |
| I-CHK-19 | Generated files never drift from source. | `--check` exit 1 when stale, for 9 generators | SYS | - | CI gate | overkill - fix by not committing generated files |
| I-DST-01 | A seat loads only what its concern needs, not the whole system. | 16 concerns, each with readFiles and resourceFiles and byte counts | SYS | - | manifest; index | keep the goal; replace concerns with per-component cards |
| I-DST-02 | Resources are pinned by version and hash. | sizes and sha256 of every file; content-addressed names equal version queries | SYS | - | build-index; 01-adopt | keep - basis of hosted distribution |
| I-DST-03 | Framework-neutral runtime with HTML and React adapters over the same DOM contract. | React owns state; mount in an effect with cleanup; one binding route, never both | BASE | `api:mount` | 01-adopt | keep |
| I-DST-04 | An offline single-file starter exists for a working applet. | font, CSS and runtime embedded | SYS | - | 01-adopt; board-applet.mjs | keep as an output, not the default |
| I-DST-05 | Human reference pages are generated, not model input. | pages never loaded into authoring context | SYS | - | README; build-reference | keep one page; drop four |
| I-DST-06 | The served build is the one minted. | deploy compares served with minted | SYS | - | README; workflow header | keep |
| I-DST-07 | Externally maintained applets are overridden only through a pinned hook, never a silent fork. | - | CONS | - | 09-verify Ownership | move to consumer |

Count: 13 SYS, 20 RTE, 12 LIM, 19 CHK, 7 DST = 71 intents.

## 3. Routing and discovery: minimum viable mechanism

| Piece | Answers | Status quo | Minimum |
|---|---|---|---|
| Pointer (one short list) | "What can I ask for?" | needs.json (14 KB, generated) + plan.json (327 KB) + index (20 KB) | One list under 10 KB: widgets, components by tier, each id + one line + card link. Authored, or generated from cards only. |
| Card (per component or widget) | "What is it for, not for, what does it take, what does it refuse, what can the learner and app do?" | spread across plan, component-specs, limits, routes serves, parts, vocabulary | One file per component: purpose, notFor, param menu with bounds and defaults, cross rules, parts, interactions by player, serves (models, ideas, number binding), examples. Everything about one thing in one place. |
| Route | "Given my need, which one, on which layout?" | router + 100 KB routes.json + predicate language | A pure function over the need reading the cards' serves plus a short global rule list (default models, grade gates, layout by answer shape). Refusal with fix or ask. |
| Schema | "What must my board spec say?" | board.schema.json + validator with path/code/message/fix | Keep, smaller: version, band, layout or widget, slots filled, claim, moment, steps. Errors stay fix-carrying. |
| Check | "Did I do it right?" | validate (no DOM) + render fit + audit + many hand-run tools | Two calls: `validate(spec)` (static) and `check(board)` (render: fit, contrast, notation, verdict rules). Same rule ids in both. |

Most seats should take the widget path: name a widget and an object, fill holes, validate, check. Free routing from a raw need is the second path.

## 4. Limits and checks

Essential acceptance rules (18):
1. Text at least micro size (12 board units) after scaling.
2. Learner targets at band size (56 early/middle, 44 upper/senior), both dimensions.
3. Text contrast 4.5:1, meaningful graphics 3:1, both themes, on the actual background.
4. Every component inside its slot; no overlap among teaching objects and labels.
5. Painted text within 2 px of its box at every player frame size.
6. Param values inside declared bounds; refusal names the rule; values at the bounds still draw.
7. Cross-value and capacity rules per component.
8. Compared components share one scale.
9. Spec errors carry path, code, message, fix; unknown fields fail.
10. A step names only parts its component draws.
11. One claim, one focus, one attention a step; context quiet; focus largest.
12. Moment decides who acts.
13. A learner step always ends (reply, then demonstration).
14. The picture never shows the answer it asks for; unknown is shown with ? or empty room.
15. Each entry judged once; wrong marks persist until solved.
16. Real notation (U+2212 minus, proper times, no bare point).
17. Gold rare and never on a judged thing.
18. Routing is deterministic with no tied top answer; ids used are ids defined.

Ceremony: generated-file drift checks (9 of 19 CI steps), the contract-to-carrier map, check-kits, check-context (consumer concern), the meaning-rule category as data, `cites` back to constraint sentences, per-change ISO timestamps with id lists, the levels' `kindOf` chains, mechanical vs acceptance as two documents rather than one report with pending items.

## 5. Overkill

- Generated artifacts committed and diffed. Nine generators with `--check` exist only because outputs are committed (index, plan, needs, vocabulary, components, three HTML pages, specs). Build them at release; commit sources only. Drops about half the CI gate.
- Five discovery layers for one question. Manifest, index, plan (327 KB), needs, vocabulary (2 MB generated) plus select.py and README all answer "what is there and where". One pointer plus cards does it.
- Five human HTML pages (about 12 MB) each inlining the runtime. One generated catalogue page is enough.
- Limits held apart from components and cross-cited to constraint sentences, with a check that the two agree. Declare each limit once on the param it bounds; the refusal is generated from it.
- A general predicate language (about 40 ops incl. `wholes`, `evenly`, `gcd`) shared by limits, validator and router. Most rules are bounds or simple comparisons; plain code with named rule ids is easier for agents to read.
- 45 serves plus 37 scored rules with numeric weights. Scores invite ties and tuning; most are "default X for model Y" or "X only when Z", expressible as ordered defaults and gates.
- Router special paths for visual models, widgets and objects layered on the free router. Make widgets the primary path.
- Hand-run browser tools (gestures, sounds, frames, boards, parts, judged-once, closeness, limits) not in CI. Either run them in CI headless or they rot; fold into one render check.
- Change log of 153 entries all in December, mostly new variants (199 variant ids touched), interactions, moves, params, parts: churn is driven by absorbing chapter kits into Canvas. Consumer-specific pieces should live with the kit.
- Consumer vocabulary (Books) built into Canvas's vocabulary with a fence check to keep it out of Canvas terms. Keep it in the consumer.

## 6. What a from-scratch design should do differently

- Card per component as the single authored home: purpose, menu, bounds, rules, parts, interactions, serves, examples. Everything else is generated at release, never committed.
- Tiers enforce the menu: locked base and basic components expose no free values; domain components take only menu values; widgets expose holes; the open slot is checked by the same render check.
- Widget-first routing; free routing is a fallback with a short ordered rule list and refusals.
- One check entry point with stable rule ids, used by seats, CI and consumers; mechanical result plus listed pending human items in one report.
- Distribution: publish versioned, content-addressed runtime and CSS to one host the player already trusts; applets reference by version and hash. Ship the catalogue as a fetched resource or tree-shake to the components a board uses. No copying into each applet. Offline single-file build stays an optional export.
- Keep consumers out: Books practice context, chapter-kit provenance and migration playbooks live with their owners.
- Budget numbers for a seat: pointer under 10 KB, one card under 5 KB, schema under 5 KB.

## 7. Open questions for the human

1. Is the widget path the default for seats, with free routing only on refusal?
2. Should routing rules carry numeric scores at all, or ordered defaults and gates only?
3. Who hosts the versioned runtime and CSS so applets can reference instead of vendor (relay, CDN, player origin)? Does the AI tutor iframe allow a cross-origin script?
4. Which hand-run browser checks must become CI (fit at frames, gestures, judged-once)? Is a headless browser in CI acceptable?
5. Do Books practice-context values belong in this system at all, or as a consumer theme layer?
6. Is the circle denominator list (2,3,4,5,6,8,10,12) and bar-as-default still the law to carry over?
7. Is the 924 and 585 width test matrix still current given player frames 988 and 776?

## 8. Size note

Status quo in this slice: routes.json 100 KB, limits.json 287 KB, board.schema 23 KB, vocabulary.json 116 KB (authored) and 2 MB (generated), plan 327 KB, components catalogue 780 KB, runtime 1.5 MB, CSS 263 KB, tools 1.3 MB, whole folder 21 MB; concern read bundles up to 310 KB of context. Target: pointer under 10 KB, cards under 5 KB each, schema under 5 KB, routing rules under 10 KB, runtime referenced not copied.

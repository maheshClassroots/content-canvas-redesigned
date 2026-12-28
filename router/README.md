# router - need in, one choice out

`route(need, lib)` is pure and deterministic (no clock, randomness or I/O; key order never matters). `rules.json` holds ordered refusals, gates, defaults and layouts. There are no numeric scores (D2).

**Need fields:** `widget object model visual idea asks form whole given numbers grade band moment key text`. Any other field is refused with `ask:need`; the refusal carries `means`, one line per field.

**Free text (`need.text`).** A sentence about the need fills only the fields the need leaves out, from `rules.json` `text` (deterministic: rules in file order, the first phrase found wins per field; phrases match whole words, case and hyphens ignored). `facets` give model, visual (a component id such as `fraction.grid`), idea or whole, and are read only when no `widget`, `model`, `visual` or `idea` is given; `asks` gives the learner verb ("one group" is `pick`, then shade, place, count, fill, pick), and with a learner word (learner, student, child, pupil) the moment `try`; numbers are read in the order written (`a/b`; `0.45` as `45/100`; whole numbers and their words up to twenty; the grade number left out); `grade n` gives grade. The answer carries `fromText: { read, rules }` and the text rules lead `why`.

## Order

1. **Refuse rules** (first match): e.g. a shape given only as a picture.
2. **Widget first.** `need.widget` (+ `need.object`, `"fraction.bar"` or `{ type, variant, values }`): the object must be in the widget's component hole `fits`, and its values (from `object.values` and `need.numbers`) must pass bounds and cross rules. Returns the choice, a holes skeleton (required holes, the model hole filled), `fill` (holes left to write) and `optional`. A misfit is refused with the `fits` list.
3. **Candidates** are `(type, variant)` pairs whose card or variant `serves` match **every** facet given (`model` -> `maths-model`, `visual` -> `visual-model` or the id itself, `idea`).
4. **Gates** strike candidates: circle only for 2, 3, 4, 5, 6, 8, 10, 12 parts; number-line not for a fraction below grade 5; a card's `bands` list; numbers-bind (a candidate taking none of the need's numbers is struck; one under the gate's `writes`, such as `working.lines`, holds its numbers inside written lines, so it stays when the need names it, and route always leaves its lines empty and lists them in `fill`); values-valid (bounds and cross rules).
5. **Defaults** order the rest: the first default rule (in file order) whose `when` holds and whose `prefer` matches wins; ties fall to card order (folder name order), then variant order.
5b. **Reads:** when `numbers` is a list (`["3/4"]`, `[12, 3]`), `rules.json` `reads` turn it into a candidate's values (first read on the candidate whose `when` holds): a fraction a/b goes on a line from 0 in b parts (`number-line.parts`), or is a of b parts (`fraction`); two whole numbers, the first larger, are the first dealt into the second (`counting.groups`); one whole number is that many things. A candidate that takes nothing from the numbers is struck (numbers-bind), so 3/4 never lands on an integer line and 12 into 3 never on counters.
6. **Layout:** `try` or `check` -> `ask`, else `stage` (or the first layout with a `model` slot if those are missing).

The answer: `{ choice: { type, variant, values, layout, slot }, why: [rule ids], skeleton: <board spec>, fill: [paths to write], others, struck }` or `{ refused: { reason, ask, rule?, fits?, struck? } }`.

**The offer.** `route.js` itself still refuses when nothing fits. The tool a seat calls (`mcp/tools.mjs`, CLI and MCP) turns three of those refusals into `{ offer: { reason, ask, nearest, how, compose? } }`: no component serves the need, every candidate was struck, or a text names no model. `nearest` (`mcp/shortlist.mjs`) holds up to four variants, each with the `need` that chooses it; each is put through route and the gates first, so an offer is never refused in turn and never breaks a rule. It is an offer, not a choice. A variant struck only for its numbers is offered too, with a note to write its values; when a text rule knows the idea as a phrase (`keep change flip`), the variant it names leads. With nothing near, and for an unknown field, a refuse rule or a widget misfit, the refusal stands.

## Answers route proposes

- The learner step's answer is checked with `checkAnswer` (the table `check:answer-shape` reads) before it is proposed: candidates are a fraction placed (`{ value: "a/b" }`), a shade count (`numerator`), a sequence's next term (`terms[shown]`) and every reach test of the form `ans.k == expr` evaluated on the values (count on counting is every thing: 15 into 5 is `{ count: 15 }`; pick on a group is `{ count: perGroup }`). If none passes, the answer is `{ <key>: null }` and `fill` lists it. The `answer` line adds the reach sentences, so the seat reads what each key means.
- A read value may be `$terms` (the whole numbers, plus the next one when the step between them is the same) or `$next` (1 when it was added): `rule:read-terms` turns 3, 7, 11, 15 into a strip with 19 in one blank.

## Decisions (where the architecture was silent)

- Expressions see the need's fields, every key of `need.numbers`, `band` (from `grade` if not given: 1-2 early, 3-5 middle, 6-8 upper, 9-10 senior) and `largest` (the biggest number given).
- A rule's `when` with missing names does not apply. A gate's `test` with missing names does not strike: too little is known.
- Thresholds stated fresh here: big numbers go on a line when `largest > 20`; columns past two digits when `largest >= 100` for addition or subtraction.
- Values bound from the need follow the variant's param order, so output never depends on key order.
- The board skeleton has empty `claim` and `line`s; `fill` lists them. Until filled, `check` reports only `check:claim`, `check:expect-present` and `check:ladder-ends`.
- **A learner step when no widget fits:** when `asks` is a verb of the chosen variant (or the moment is `try` or `check`), the skeleton has a header caption (a stage board does not draw the claim), a learner step `{ expect: { verb, on: { id, part }, answer }, ladder: { reply, hints: [""], show: "auto" }, right: { line } }` and the answer's exact shape in `answer` (from `base/verbs.json`). The answer is filled from the need where it can be (a fraction placed: `{ value: "3/4" }`; a dealt group: `{ count: perGroup }`), else `{ <key>: null }`. Values the verb needs are set (`tap: "place"`, `pickable: true`), from the verb's reach tests with no answer in them.
- Numbers may be an object (`{ denominator: 4 }`, bound by param name) or a list (read by `reads`); a list also names `fractions`, `wholes`, `num`, `den`, `first`, `second` and `largest` for the rules.

## Words for a new component

`router/rules.json` `text.facets` holds the everyday words that name each drawing ("pie chart", "half past", "# rows of #"; `#` is a number). When you add a component, add one entry there and a sentence or two in `check/topics.json`; the router tests hold the whole list. Put a specific phrase before a general one: the first match wins. A word that only names a topic goes in `generic` too, so `route` offers instead of choosing.

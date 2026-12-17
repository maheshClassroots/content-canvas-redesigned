# router - need in, one choice out

`route(need, lib)` is pure and deterministic (no clock, randomness or I/O; key order never matters). `rules.json` holds ordered refusals, gates, defaults and layouts. There are no numeric scores (D2).

**Need fields:** `widget object model visual idea asks form whole given numbers grade band moment key`. Any other field is refused with `ask:need`.

## Order

1. **Refuse rules** (first match): e.g. a shape given only as a picture.
2. **Widget first.** `need.widget` (+ `need.object`, `"fraction.bar"` or `{ type, variant, values }`): the object must be in the widget's component hole `fits`, and its values (from `object.values` and `need.numbers`) must pass bounds and cross rules. Returns the choice, a holes skeleton (required holes, the model hole filled), `fill` (holes left to write) and `optional`. A misfit is refused with the `fits` list.
3. **Candidates** are `(type, variant)` pairs whose card or variant `serves` match **every** facet given (`model` -> `maths-model`, `visual` -> `visual-model` or the id itself, `idea`).
4. **Gates** strike candidates: circle only for 2, 3, 4, 5, 6, 8, 10, 12 parts; number-line not for a fraction below grade 5; a card's `bands` list; numbers-bind (a candidate taking none of the need's numbers is struck); values-valid (bounds and cross rules).
5. **Defaults** order the rest: the first default rule (in file order) whose `when` holds and whose `prefer` matches wins; ties fall to card order (folder name order), then variant order.
6. **Layout:** `try` or `check` -> `ask`, else `stage` (or the first layout with a `model` slot if those are missing).

The answer: `{ choice: { type, variant, values, layout, slot }, why: [rule ids], skeleton: <board spec>, fill: [paths to write], others, struck }` or `{ refused: { reason, ask, rule?, fits?, struck? } }`.

## Decisions (where the architecture was silent)

- Expressions see the need's fields, every key of `need.numbers`, `band` (from `grade` if not given: 1-2 early, 3-5 middle, 6-8 upper, 9-10 senior) and `largest` (the biggest number given).
- A rule's `when` with missing names does not apply. A gate's `test` with missing names does not strike: too little is known.
- Thresholds stated fresh here: big numbers go on a line when `largest > 20`; columns past two digits when `largest >= 100` for addition or subtraction.
- Values bound from the need follow the variant's param order, so output never depends on key order.
- The board skeleton has empty `claim` and `line`s and `answer: null`; `fill` lists them. Until filled, `check` reports only `check:claim`, `check:expect-present` and `check:ladder-ends`.

# Seat trial - Content Canvas redesigned (ccr)

On 2026-12-17 a fresh seat built four boards using only `bin/ccr.mjs` (pointer, find, route, schema, check, expand, bundle) and `mcp/server.mjs` (tools/list, resources/read canvas://card/<type>, prompts/get build-board). The seat did not open any source, spec or study docs. Every final spec checks with 0 errors and is bundled. Each one was rendered with `check/render.mjs`, and the 988-light PNGs were judged.

| Task | Route | bytesRead (returned) | check iterations | render errors | bundle bytes | teaches the need? |
|---|---|---|---|---|---|---|
| T1 strip 2/5, pick from 3 | widget question-and-answer + fraction.bar | 37.5 KB (89.1 KB) | 3 | 0 | 257,137 | yes |
| T2 place 3/4 on 0-1 line | raw board, number-line.parts, verb place | 10.3 KB (12.9 KB) | 2 | 0 | 156,838 | yes, after adding a header and right-step hops |
| T3 12 in 3 groups, tap one third | raw board, counting.groups, verb pick | 13.1 KB (32.3 KB) | 6 | 1 (phone inside-slot) | 145,461 | yes on 988; it overflows on phone |
| T4 judge 2/3 > 3/5, chart shows why | widget claim-and-judge + fraction-chart.rows | 9.1 KB (9.8 KB) | 2 | 0 | 155,225 | yes, but part of the "why" comes before the judging |

Orientation (pointer plus usage) cost another 8.5 KB, so the total was 78 KB read and 153 KB returned. Per-command details are in `log.json`. The final specs are in `T1.json` to `T4.json`, and the bundles are in `out/`.

## What was easy
- When a widget fits, the route skeleton plus its `holes` block (about 2 KB) is enough to fill a board. T1 and T4 needed no other reading apart from one card.
- Cards from `canvas://card/<type>` (3.4 to 6.7 KB) are the most useful reads. Params with "means", parts, verbs and examples answer almost everything about a model.
- The refusals help. `object: fraction` came back with the exact fits list. A bogus part came back with "Use one of: thing, group, remainder, count."
- For widgets, `check` echoes the expanded board, so the seat sees ids such as `model` and `answers` that it can target later. That makes `expand` redundant.

## What a seat would hallucinate (and check lets through)
1. **`expect.answer` shapes.** In `schema board`, `answer` is `{}`, and no card lists the answer shape for its verbs. In T3, `{index:[0,1,2]}`, `{any:true}` and `{index:1}` all passed check. In the render, each of them judged the right tap as wrong. Only `{count:4}` worked, and the seat found it by guessing and rendering. This is the biggest hole: a seat would ship a board that marks the correct answer wrong.
2. **The learner step on raw boards.** When no widget fits (place a point, pick a group), route returns only a `look` step. The seat has to invent the `expect` / `ladder` / `right` structure, and copied it from T1's echoed board.
3. **Move args.** For `deal`, `enter` on a row, and `set` with hops, the seat guessed the args. They worked, but nothing documents them.
4. **Working lines that give the answer away.** In T1, the working line "2 of 5 equal parts = ?" passed every check and handed the learner the answer. Nothing warns about it.

## Tool answers that were too big or unclear
- `schema question-and-answer` is **53.7 KB** because it inlines every fitting model schema. The route `holes` block (2 KB) already covers it.
- `schema fraction` is **15.8 KB**, because the shared params are repeated for each of the 5 variants. `schema fraction.bar` is 3.6 KB.
- `schema board` is 16.3 KB, and it still leaves `answer` untyped.
- The `bundle` stdout is about 3 KB of per-module byte tables. A seat needs only `ok`, `out` and `total`.
- `route` has no free-text field, and its need fields (`asks`, `form`, `whole`, `given`, `moment`) are listed without meanings or allowed values.
- `route` ignored `numbers`. It picked `number-line.point` (an integer line) for 3/4, and `counting.counters` instead of `groups` for "12 into 3".
- `find {q}` matches only single tokens: "number line" and "place a point on a number line" both return 0 results.
- Error paths for widgets point at the expanded board (`$.components[1].values.items`), not at the hole the seat wrote (`$.holes.working`), and the fix "Shorten it." does not name the field.
- The phone `inside-slot` error appears only in render (static check passes). Its fix, "Fewer items, or a layout with a bigger slot", is impossible here, because the need fixes 3 groups of 4 and stage is the only layout.
- `claim-and-judge` requires at least 1 `evidence` step, even for a need that says to judge first and then show why. `later` cannot stand alone.
- On stage boards the `claim` is not drawn. Without a `header`, the T2 learner never sees which number to place.
- In the renderer, the "N-ask" shots show the already-solved state. After a right answer, the wrong mark from an earlier stray tap stays visible (T3).

## Concrete fixes (ranked)
1. **Type `expect.answer` per verb and part, and have check validate it.** List it in each card next to `verbs`, for example `pick on group: {count} | {index}` and `place: {value}`. Check should refuse unknown answer keys, and ideally run the right path statically. This alone would have saved 4 of T3's 6 iterations and prevented a shipped board that marks the right answer wrong.
2. **When no widget fits, route should return a learner step skeleton** (`expect` with the verb's answer shape, `ladder.reply`, `right.line`), chosen from `asks`. Route should also use `numbers` to pick the variant (fractions lead to `parts` or `wide`, and "N into G" leads to `groups`).
3. **Shrink the reads.** `schema <widget>` should return the holes and reference models by URI (about 3 KB, not 54 KB). `schema <type>` should list the shared params once. `bundle` stdout should default to `{ok, out, total}`. Widget errors should map back to the `$.holes.*` path and name the field and limit ("working[0] is 26 chars, at most 24").

Lesser fixes:
- `find q` should match multi-word text, with hyphen and space treated the same.
- Allow `evidence: []` when `later` is given.
- Add a check warning when a `working` line contains the numbers of the answer.
- Make `inside-slot` part of static check for the phone frame.

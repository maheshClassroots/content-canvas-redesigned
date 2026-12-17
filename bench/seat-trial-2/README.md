# Seat trial 2 - Content Canvas redesigned (ccr), after the tooling fixes

On 2026-12-17 a fresh seat built four new boards (not the trial-1 needs) using only `bin/ccr.mjs` (pointer, find, route, schema, check, expand, bundle) and `mcp/server.mjs` (tools/list, resources/list, prompts/list, resources/read `canvas://card/<type>`, through the one-call client `work/mcp.mjs`). The seat did not open any source, spec or study doc. Every final spec passes check and is bundled into `out/`. Each one was rendered with `check/render.mjs`, and the last-step 988-light PNG was judged (copies are in `out/U*-988-light-last.png`). Per-command bytes and results are in `log.json`. The raw outputs are in `work/<task>-<step>.out`, and the renders are in `work/render-U*`.

| Task | Route | bytesRead (returned) | check iterations | render errors | bundle bytes | teaches the need? |
|---|---|---|---|---|---|---|
| U1 G5 0.45 on a hundred grid, key 45/100 | widget question-and-answer + fraction.grid, pad entry | 10.3 KB (13.4 KB) | 2 | 0 | 185,678 | yes. The grid is small (about 96 px) |
| U2 G6 5/8 - 2/8 on eighths, hops, options | widget question-and-answer + number-line.wide, acts set the hops | 14.6 KB (37.0 KB) | 6 (+2 render rounds) | 0 | 204,274 | yes, after 2 look rounds. Both earlier versions rendered with 0 errors and were misleading |
| U3 G4 15 into 5 groups, count one group | raw route refused by check, then widget question-and-answer + counting.groups | 9.7 KB (27.0 KB) | 4 | 7 (inside-slot, every frame) | 203,901 | **no**. The 5th group is cut off the board |
| U4 G7 3, 7, 11, 15, fill the next | widget sequence-strip, which cannot ask, so it was expanded to a raw board with moment try | 9.4 KB (23.5 KB) | 4 | 0 | 167,018 | yes |

Orientation was pointer, usage and the MCP lists: 13.8 KB read (20.7 KB returned).

## Trial 2 against trial 1

| | trial 1 (T1-T4) | trial 2 (U1-U4) |
|---|---|---|
| bytes read, all tasks + orientation | 76.6 KB | 57.8 KB |
| bytes returned | 149.0 KB | 121.5 KB |
| bytes read per task (avg, without orientation) | 17.1 KB (36.6, 10.0, 12.8, 8.9) | 11.0 KB (10.3, 14.6, 9.7, 9.4) |
| check iterations | 13 (3, 2, 6, 2) | 16 (2, 6, 4, 4) |
| render errors in final specs | 1 (T3 phone inside-slot) | 7 (U3 inside-slot, every frame) |
| boards that teach the need at 988 | 4 of 4 (T3 overflowed on phone) | 3 of 4 (U3 overflows at 988 too) |
| error fixes judged exact | 2 of 4 | 5 of 7 |
| bundle bytes (avg) | 174.5 KB | 185.8 KB |

The needs are different, so this is a direction, not a controlled A/B. The widest single read in trial 1 (`schema question-and-answer`, 52.4 KB) was not needed this time. Route plus `schema type.variant` or a card was always enough.

## Which fixes worked
- **Widget errors map to the hole and say what to write.** `$.holes.label is not on the menu of fraction.grid` lists the menu. `holes.working[0]: "..." is 27 characters, at most 24`. The notation error writes back the exact string with U+2212. Trial 1's `$.components[1]... Shorten it.` is gone.
- **Raw route returns a learner step skeleton with the answer shape and binds the numbers.** For 15 into 5 it gave `groups 5, perGroup 3` and an `expect` with `answer` and a sentence describing the shape.
- **`check:answer-shape` exists.** It refused a wrong `count` answer statically, where trial 1 needed renders.
- **Multi-word `find`** works ("equal groups" returns counting).

## Defects found (ranked by harm)
1. **counting.groups does not fit its slot** (U3): 5 groups of 3 draw 1150 to 1530 units wide in a 760 slot. The 5th group is off the board at 988, 776 and phone. `inside-slot` is still render-only.
2. **`check --render` is a silent no-op** and returns `ok: true`: `render: { skipped: "check/render.mjs exports no render()" }`. A seat that trusts it ships U3.
3. **A guessed `hop` move passes everything and draws a wrong picture** (U2 round 1). `{ move: "hop", args: { from: "5/8", to: "3/8" } }` drew one hop labelled -1/4 and parked the point on the answer before the ask. Move args are still undocumented in cards.
4. **Route and check disagree** (U3): route proposed `answer: { count: 3 }`, and check refuses it (count means every thing, 15). The fix example is a generic `{count: 7}`. No verb lets the learner count one group.
5. **The sequence-strip `asks` hole can never pass** (U4). The widget expands to `moment: model`, check says "set moment to try", and a widget instance refuses `moment`.
6. **No check sees text colliding inside a model** (U2 round 2: the point label and two hop labels drew over each other). A model drawn small (U1 grid about 96 px, U2 parts line about 240 px) did not trip `check:focus-fills`.
7. **The notation check skips `worked`**: a hyphen-minus in `holes.worked[1]` passes.
8. **Some fixes are still open:**
   - Route has no free-text need field and gives no meanings for its fields.
   - The widget route does not bind numbers.
   - `bundle` stdout is still the 3.3 KB byte table.
   - Cards still do not list answer shapes or move args.
   - Hole limits ("at least 2" for working) show only after the previous error is fixed.

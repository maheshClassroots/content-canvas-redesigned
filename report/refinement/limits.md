# Limits found in Content Canvas redesigned, and what changed

29 December 2026. Each limit was judged by one question: does it protect something real, or does it only restrict?

## Opened up

| Limit before | Now | Why |
|---|---|---|
| A component could sit only in a named slot, one per slot | `at: [x, y, w, h]` puts it anywhere on the board, and overlaps are possible with `layer` | Storyboards have arrangements that no slot set covers |
| The system chose every size, and models stayed at their natural size | `scale: "fit"` or a number; `text` enlarges only the words; `turn` rotates | This caused the small models and small labels |
| Things kept their place through a board | A `relayout` step moves, resizes or turns them | Screens change shape as an idea grows |
| Frame and flow shares came from a short list | Any share between 0.2 and 0.8 (frame) or 0.85 (flow) | A preference, not a protection |
| Going past a count or length limit was an error | It draws with a warning up to 3 times the tested size, and is an error beyond that. This covers 111 of the 277 single-value limits and 21 capacity rules (such as "at most 24 parts on a line") | Most pictures a little past the limit drew well |
| A header could not hold a model; a board had to have a picture in a slot | Warnings | Layout preferences |
| A widget could be changed only through its holes | `change` edits, adds or removes anything inside it | Agents got stuck when a widget was nearly right |
| Composed pictures had a short list of shapes, three text sizes, one-line text, a fixed box and 240 shapes | Arrows, ellipses, any path, all text roles or a free size, line breaks, nested repeats, a measured box, 1500 shapes | This is the way to make what the library lacks |
| Hand-drawn SVG was refused until a person signed a review | It draws, with a warning to look at it in both themes. Unsafe content is still removed | The sign-off stopped agents working |
| Any failed layout or density check blocked the board | `allow: [{ check, on, why }]` releases it, and the check lists it with the reason | A deliberate choice should be possible and visible |

## The 3-times ceiling

There are two kinds of limit, and both now work the same way:

- **One value** (such as a longest word or a highest number): a warning up to 3 times the limit, then an error.
- **A capacity rule**, which combines values (such as parts on a line = length x parts per unit): the same.

The ceiling also covers values changed by a step partway through a board.

This was corrected on 29 December after a review by another session. At first the capacity rules had no ceiling, so a mistyped number could ask for 100,000 marks on a number line and hold the board for about 6 seconds. Checking every model at the most it now accepts, the slowest draws in under 0.3 seconds on this computer. The same check found a chapter kit picture (a snowflake that grows 4 times per step) that never finished past its limit, so chapter kit pictures keep their limits as written.

## Kept, and what each protects

| Kept | Protects |
|---|---|
| 166 of the 277 count and length limits | Past these the drawing ignores the value, breaks, or could not be tested |
| Every limit on a chapter kit's own pictures | They were never tried past their limits, and one never finishes drawing |
| Four rules on pairs, chart rows, chart columns and ladder rungs | Past these the picture silently drops items |
| Minimum text size, contrast, tap size, reduced motion | Learners who could not see, read or press it |
| An answer must be possible and must be judged once | The learner's work |
| Gold only for "look here", green and red only for judged answers, named colours, the font | The visual language |
| Scripts, outside links and handlers removed from hand-drawn SVG | Safety |
| One model per module | Your earlier decision. Nothing here needed it changed |

## New visual checks

| Check | Reports | Level |
|---|---|---|
| `model-small` | A model that could be 1.35 times bigger or more | Warning; error from 1.8 |
| `empty` | Less than 26% of the board is drawn on; names the blank areas | Warning; error under 16% |
| `text-small` | The main model's biggest words are under 18.5 units while there is room | Warning |
| `focus-quiet` | Working that is the main thing, at body text size | Warning |
| `hierarchy` | Three or more things, and none clearly biggest | Warning |
| `text-overlap` | Words drawn over each other, or numbers that run together | Error |

Every one can be released with `allow`.

# States by element

Source: Content Canvas 2.5.0 chapter 06 "States", section "States by element", read live on 18 Dec 2026. Rulings P1, P2 and S1 are in `spec/rulings.md`.

## The rule

A component never paints itself. It marks each part with a **kind** and a **look**, and the runtime paints the part's state from `base/states.json` `matrix`.

What a part may be set to is decided by its **element**:

- The element is one of chapter 06's 12 elements, plus `text`.
- Every basic component variant names its element in its card (`element`). `elementByLook` covers a variant that draws several elements, such as `surface.block`, which can be a group or a card.
- A domain component is a stage object, so its element is `figure`.

| Element | Functional | Learning | Judged | ccr |
|---|---|---|---|---|
| group | default, muted | attention | never | surface.block (group look) |
| surface | default, emphasis, disabled, muted | attention, complete, correct, wrong | on itself | surface.block, pill.text, callout.fact, callout.pointer, focus-frame |
| card | default, emphasis, selected, disabled, muted | attention, complete, correct, wrong | on itself | surface.block (card look), card-turn, callout.claim |
| figure | default, selected, muted, emphasis, disabled | attention, complete, correct, wrong, revealed (a target on a practice board) | on itself | every domain model, media, target |
| tap-pill | default, emphasis, selected, disabled | attention, complete, correct, wrong | on itself | pill.tap, arrange chips |
| option | default, selected, disabled | attention, complete, correct, wrong, revealed | on itself | option.set |
| field | default, disabled, emphasis | attention, correct, wrong | on itself | blank.slot |
| pad | default, disabled, emphasis | attention, correct, wrong | the answer box | pad.keys |
| button | default, emphasis, muted, disabled | attention, complete | outcome slot | button.action |
| slider | default, emphasis, muted, disabled | attention | outcome slot | slider.track, toggle.switch |
| counter | default, emphasis, muted, disabled | attention | outcome slot | counter.step |
| machine | default, disabled | attention, correct, wrong | outcome slot | none yet (a gap) |
| text | default, emphasis, muted | complete | never | text, list, table, maths-text |

**Conditions, not states:** hover, pressed, dragged, dropped, typing, filled, written, at a limit, and the machine's waiting, ready, running and result. Highlight is a hue (gold), not a state.

**Paint:** how chapter 06 draws each state is recorded per element under `elements.<id>.draw`. The ccr looks that paint it are listed under `elements.<id>.looks`.

The library page section "States by element" draws every element in every state with the real paint, in both themes.

## Judging and show-it (ruling S2)

- **Outcome slot:** button, slider, counter and toggle are judged in a mark beside the control, never on it. A practice board shows only the cross.
- **Show-it by element:**
  - option: `revealed`
  - figure: `revealed` on a practice board; framed as the answer (Frame `answer`, quiet) on a Learn board
  - field, pad, counter, slider: the answer is written in place, with no mark, and a stale cross in the slot is cleared
  - tap pill and chips: gold highlight
- **A part that now shows the right answer drops its wrong mark.** The wrong tries that stay wrong keep theirs until the question is solved.

## Divergences (kept as they are)

`base/states.json` `divergences.list` records the places where a ccr variant takes a state its element does not list. Each comes with a reason. Only the text family is left: text, list, table and maths-text take selected and disabled, which chapter 06 text does not.

`check:state-element` (in `node bin/ccr.mjs test`) fails on any new divergence, and also on a recorded one that is no longer true.

# Chapter kit structure (settled 2026-12-10)

How a chapter kit is put in front of teachers, worked out over the G07P1C03 and G07P2C04 reviews (rounds of 2026-12-09
and 2026-12-10) and applied to G06C01 as the first kit built to it from the start. Copy law: hyphens only, in anything
learner-facing or relay-bound.

Every name in a kit's code, tags and Use this output is Content Canvas's (its `vocabulary/vocabulary.json` and
`glossary.json`), so a kit component is described the same way as any Canvas component. The teacher-facing panel keeps
plain teacher words; the table in section 0 joins the two.

## 0. Words

| On the panel (teacher words) | In code, tags and Use this (Canvas) | Canvas id |
|---|---|---|
| the component (a kit piece) | `component`: a type with its values; a kit's own type is `<kit>-<name>` (for example `g06c01-sequence-strip`) | level:component, kind:kit |
| What it teaches | `ideas`, `cfg.idea`; each idea carries its Canvas idea id where Canvas has one, else null | kind:idea, idea:* |
| Numbers | `params` (the values the teacher sets), `values` (what the component gets) | kind:param |
| Or pick an example | `presets` (the kit's own) | |
| On the board | `parts`: the larger drawn parts that can be hidden | kind:part, board:hidden-parts |
| the board and its steps | `steps`, each with its `line` (what the tutor says) | level:sequence, board:step, board:line |
| Stage setup | the moment `setup`: the board set out at rest before step 1 | level:composition |
| How much to show: the moments | `moments` (no Canvas term: a named run of steps in a teacher's words); `cfg.atOnce[moment]` when unticked | |
| lands at once | played on the reduced-motion path, inside the next step | |
| Who does it: I show / Learners answer | `cfg.by`: `app` / `learner`; in Use this `by:app` / `by:learner` | kind:player, by:app, by:learner |
| Which parts learners do | `byLearner`; each asked step is a `learnerStep` | board:step (by:learner) |
| a question | a learner step: `line`, `answer`, `options`, `reply` | board:expect, after-wrong:reply |
| a typed number / a choice | `answer:number` typed on the board / `answer:choose` from options | answer:number, answer:choose, target:option |
| the box on the board | the **answer zone** (`.tp-zone`), the input `.tp-number`, option buttons `.tp-option` | target:zone |
| gold ring, red, green | `data-state`: `attention`, `wrong`, `correct`, `default` | state:* |
| the shake on a wrong answer | `wiggle` | css:wiggle |

## 1. What a chapter kit is

- A chapter kit is the chapter's reusable teaching components (Canvas kind:kit). Each component is one custom Canvas
  type from the kit's code (`lib/<kit>/`, where the code calls it a piece), shown on its own **teacher page**
  (`<chapter>/<component>/`).
- The chapter page (`<chapter>/index.html`) lists the components on the left and shows one at a time.
- The kit's components are never edited to suit a page. The page works only from the outside: the component's values
  (params), its steps (the kit's stages), and what it draws. Anything a page cannot do from outside is recorded as a
  component ask (section 7) and held until the kit's owner applies it.

## 2. The teacher page

Left: the chapter's components. Middle: the board, the line under it, and the step bar. Right: one panel headed
**Component configuration**, always in this order:

| Group | Holds | Rules |
|---|---|---|
| **What it teaches** | the ideas, as cards (title + one line) | Ideas are what the teacher means to teach, not the component's mode names. One idea: shown, not a choice. Picking an idea loads its first example. |
| **Numbers** | the values the teacher types or picks, then **Or pick an example** | Examples are the chapter's own (the kit's presets), labelled in teacher words, with the journey (ST1J1 ...) under them. A value the component cannot take shows its reason under the fields; the board stays empty. |
| **On the board** | only the larger parts of the picture that can be left out for a different idea (the sharing picture, the hidden point, the plain list first) | No look, theme, hue or design switches. When a component has nothing to leave out: "Nothing to leave out for this one." |
| **How much to show** | the method's **moments** as checkboxes, **Stage setup** first | Ticked = a step. Unticked = lands at once, inside the next step (or on the board before step 1). Stage setup unticked: the board opens already set up. Under it: "These numbers: n steps". No purpose presets, no From/To, no Motion or pace. |
| **Who does it** | **I show** or **Learners answer**; with Learners answer, **Which parts learners do** as checkboxes | Learner steps are asked only at moments shown as steps. No "Class says it aloud". |
| **Use this** | a plain sentence and the board spec as JSON | In Canvas's words: `kit`, `component` {type, values}, `idea` {id, label, canvas}, `parts`, `steps`, `moments` {steps, atOnce}, `by`, and with Learners answer `learnerSteps` [{key, label, answer: answer:number or answer:choose}]. |

Under the board: **When to use it**, **Watch for**, **Goes well with**.

## 3. Moments

- A moment is a part of the method a teacher would name ("Each step on its arc", "The new part comes in gold"). Each of
  the component's steps belongs to one moment, matched on the step's id and line. Only the moments these numbers have are
  listed, in the method's order.
- **Stage setup** (`setup`) is always the first moment: whatever sets the board out before the teaching (the problem
  written, the list of numbers, picture 1 and its number). When no step of the component is a setup, the page adds one
  (`setup-in`): the set-up board
  fades up (650 ms, ease-out, 10 px rise; at once with reduced motion).
- A moment that lands at once still happens: the picture stays whole, it just does not take a step.

## 4. Learners answer

- Before the move that would show an answer, the board stops and asks (a learner step, by:learner).
- **A number** (answer:number) is typed into an input on the board, in the **answer zone** where the board will write it,
  inside Content Canvas's attention ring (`data-state="attention"`: gold ring, two pulses, still with reduced motion). The
  size of the type follows the zone.
- **A choice** (answer:choose: left or right, the same or not, which row) is a row of option buttons (target:option) under
  the board; the part of the board it is about is ringed.
- **Wrong**: the box or button turns red (state:wrong) and wiggles once (css:wiggle); the reply shows under the board
  (after-wrong:reply); the learner tries again. **Right**: green (state:correct), a short pause, then the board plays the
  move.
- **Show me how** plays the whole thing; **Try again** starts over.
- The answer zone is found by playing the component once, unseen and at once, and noting where each answer is drawn (a
  number written new at that step, then a number with something new in it). When no zone is found the box sits under
  the board.
- A component's own learner turns (its number pad, its pickers, its ask) are switched off; the page asks instead, so
  every component asks the same way.

## 5. Motion

- Motion is the steps. There is no Moving / Still switch and no pace: the component's own timing (Canvas tokens) is used.
- A step plays its moves at the component's speed; **Play to the end** plays every step with a short gap.
- **Back** and the moments that land at once replay at once (the page answers the component's reduced-motion question and
  finishes any running animation); nothing is skipped.
- The board's own rules hold: one motion at a time; gold only for the one new thing; Canvas tokens and states only.

## 6. How a page is built

- One runtime for every kit: `lib/teacher-page/teacher.js`, `teacher.css`, `motion.js` (the pause-aware timer and the
  reduced-motion answer the kit components already ask for). One spec per page, `<component>/teacher.js`, calling
  `TeacherPage.run(spec)`: `id`, `kit`, `type`, `ideas`, `params`, `presets`, `parts`, `values`, `create`, `moments`,
  `line`, `intro`, `learnerSteps`, `byLearner`, `plain`. The spec format and the word list are at the top of the runtime.
- G06C01 and G07P2C04 run on it. G07P1C03 keeps its own player (`G07P1C03/shared/`) because its pages drive their boards
  step by step (the column kit's pad, the place-value drag), with the same words: `ideas`, steps with `line`, `setup`,
  `cfg.by`, `byLearner`, `learnerSteps`, `answer` / `reply`, the answer zone and `.tp-option`.
- Content Canvas: each kit pins the version it was built and reviewed on (`content-canvas/archive/`).

## 7. What waits on a component

A teacher-side wish that needs the kit's component to change is written down, never patched from the page: an optional part with
no prop to switch it off, a missing stage, a move that shows an answer before it is asked. These are held in the kit's
REVIEW-POINTERS (or the chapter's notes) until the user says "apply".

## 8. Checking a page

For every idea and every example: I show plays every step to the end with no console error; Learners answer asks every
learner step, judges a wrong answer, and the box lands in its answer zone (or the fallback is noted). Tests run in a background tab
with animations finished by the test, and the pane's own tabs are left alone.

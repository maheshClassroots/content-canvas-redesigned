# Content Canvas redesigned: rules and guide

How to turn a storyboard into a maths applet, and the rules every board follows. Read sections 1 and 2 first, then use sections 3 to 9 while you build and section 10 before you hand over.

**Colour is not covered here.** The existing colour rules stand unchanged: `node bin/ccr.mjs design colour`.

## 1. How to read a rule

Each rule has a number to cite and says how it is held.

| Held by | Means |
|---|---|
| Built in | The system does it. You cannot write it wrong. |
| `check:<id>` | The checker tests for it. Some checks catch only part of a rule, or only warn, so still read the rule. |
| You | No check covers it. Decide it while writing, then look at the drawn board. |
| Not built yet | The rule stands, but the runtime cannot do it today. Section 8 says what to do meanwhile. |

**New** marks what came from the current Content Canvas and relay: 25 rules, one of them split into 3.5 and 3.6. Section 11 lists where each came from.

## 2. From storyboard to applet

### Step 1. Write a brief for each board

Do this before any JSON. If a line is hard to fill, fix the storyboard first.

| Decide | Question to answer |
|---|---|
| Claim | What one thing does this board teach, in one sentence? |
| Moment | Is it `introduce`, `model`, `try` or `check`? |
| Model and numbers | Which picture shows the idea, and can it show these numbers? |
| Focus | Which one component carries the claim? |
| Max says | What is the exact spoken line at each step? |
| Board prints | What must the learner see while Max speaks? |
| Learner does | What is the one act at each question, and on what? |
| Wrong answers | What mistake does each wrong answer show, and what helps? |
| Leaves on screen | What does the finished board look like? |

### Step 2. Build

| Do | Command | Done when |
|---|---|---|
| Read the guide, once | `node bin/ccr.mjs start` | You know the steps, the rules, the shape of a board and the menu |
| Choose the parts | From the menu in `start`. Not sure: `node bin/ccr.mjs route need.json` | You can name the widget or parts |
| Get their exact fields | `node bin/ccr.mjs open <id> <id> ...`, all in one call | Every value is one the part accepts |
| Fill in the board | Write words, values and steps only | No colour, size or timing is written |
| Check | `node bin/ccr.mjs check board.json --render` | 0 errors |
| Look | Open every picture, light and dark, then `node bin/ccr.mjs rules --by-eye` | Every rule marked "You" is answered |
| Package | `node bin/ccr.mjs bundle board.json --out applet.html` | It plays from start to end |

For the reason behind a rule, open its stage: `node bin/ccr.mjs design teach`.

Take the first of these that fits: a widget or chapter kit, then components, then `compose`. If `route` offers the nearest components, take one only if it can carry the claim. If it refuses, read its reason and change the need. Never force a poor fit.

## 3. Teaching

| No. | Rule | Held by |
|---|---|---|
| 3.1 | One claim per board, in one sentence. Two claims need two boards, or two states of one board. | `check:claim` |
| 3.2 | One component is the focus, and it carries the claim. | `check:focus-one` |
| 3.3 | `introduce` and `model` boards ask the learner nothing. `try` and `check` boards ask something. | `check:moment-acts` |
| 3.4 | **New.** Teach the idea before the procedure. If the board corrects a misconception, bring the idea in after the reveal. | You |
| 3.5 | **New.** Change one thing at a time and keep the rest the same. | You |
| 3.6 | **New.** Use one model per module. Bring in a second only to contrast with it or to show that both mean the same, never for variety. Keep the first beside it on that board, with matching labels. | You |
| 3.7 | **New.** Never use a technical term before the learner has experienced what it names. Name it afterwards, in its own step. | You |
| 3.8 | **New.** Never give a rule or shortcut without why it works and when it applies. Show the reason on the model first. | You |
| 3.9 | **New.** If a model could teach something wrong beyond the cases shown, say once where it stops, in the learner's words. | You |
| 3.10 | Use a model when the maths changes, is named by part, or is judged. Use a picture only to set the scene. | You |
| 3.11 | Use one model for one quantity across the whole phase. | You |

*Example for 3.7:* the learner finds that one half and two quarters cover the same length. Only then does Max say "equivalent fractions".

## 4. Words: what Max says and what the board prints

| No. | Rule | Held by |
|---|---|---|
| 4.1 | Max speaks the question or explanation. The board prints what the learner needs to see while he speaks: labels, statements, working. | You |
| 4.2 | The board never repeats Max's sentence. | `check:footer-echo`, `check:printed-question` |
| 4.3 | A printed question is a phrase of 8 words at most, or an expression such as 40 - 15 = ?. | `check:printed-question` |
| 4.4 | Nothing before a question gives its answer away: no line, label, move or mark. | `check:answer-hidden` (partly) |
| 4.5 | **New.** Write every spoken line exactly as it should be heard, then read it aloud. No slash, colon, equals sign or superscript in a spoken line. | `check:spoken-words` (warns, signs only) |
| 4.6 | **New.** Say symbols as words. A fraction used as a quantity is "one half"; = is "is" or "equals"; units are spelled out. Whole numbers can stay as digits. | `check:spoken-words` (warns) |
| 4.7 | **New.** Keep praise to a word or two, and never name the learning before the learner has shown it. | You |
| 4.8 | **New.** Use hyphens only, never long dashes. | `check:hyphens-only` (warns) |
| 4.9 | **New.** Leave no single word alone on the last line, and no stray line on its own. | You |
| 4.10 | Print correct notation: a true minus and times sign, and stacked fractions, never a slash. | `check:notation` (signs), You (fractions in titles) |
| 4.11 | Keep to the reading limits below. | `check:reading-load` (warns) |

| Band | Grades | Words | Elements | Visible steps | Longest passage |
|---|---|---|---|---|---|
| `early` | K-2 | 8 | 5 | 1 | None |
| `middle` | 3-5 | 20 | 8 | 3 | 30 words |
| `upper` | 6-8 | 28 | 12 | 5 | 30 words |
| `senior` | 9-10 | 38 | 16 | 7 | 30 words |

*Examples for 4.6:*

| Do not write | Write |
|---|---|
| 5 ÷ 1/2 | 5 divided by one half |
| 3:1 | 3 to 1 |
| 0.5 | zero point five |
| 2.5 cm | two point five centimetres |

## 5. Layout

| No. | Rule | Held by |
|---|---|---|
| 5.1 | Header: context that rarely changes, at most a fifth of the height. Visual: the model and the words that explain it. Footer: what is happening now, in one or two lines. | `check:zone-role`, `check:zone-share` |
| 5.2 | Use a header or footer only when something belongs in it. | You |
| 5.3 | On a content board, teaching content fills at least 55% of the height. Make the main thing clearly biggest (`"scale": "fit"`) and its labels easy to read (`"text": 1.5`), never padding. | `check:fill`, `check:model-small`, `check:empty`, `check:text-small`, `check:focus-quiet`, `check:hierarchy` |
| 5.4 | Use `stack` by default. Use `beside` when a picture must stay in view while its explanation is read. | You |
| 5.5 | Things being compared sit side by side at the same scale. | `check:one-scale` |
| 5.6 | Everything fits without shrinking type. Shorten labels first, then repeat less, then split the board. | `check:fit` |
| 5.7 | Teaching objects and labels do not overlap. Where the maths needs it (a lid on a box), release it with `allow` and a reason. | `check:no-overlap`, `check:text-overlap` |
| 5.8 | Things arrive in the order Max mentions them. The board makes room before a step arrives, never after. | Built in (making room), You (order) |
| 5.9 | Keep what must stay in view, such as the original expression, as an anchor in the header. | `check:zone-role` |
| 5.10 | Continue one idea on one board. Add later states by moves, not by cutting to a new board. | You |
| 5.11 | **New.** Slots are the starting point. When the storyboard needs another arrangement, place a component with `at`, `scale`, `text`, `turn` and `layer`, and change them between steps with `relayout`. | You, `check:off-board` |
| 5.12 | **New.** Limits are defaults. A judgement can be released with `allow` and a reason; what keeps the board running, readable, tappable and in its colours cannot. | `check:allow` |

## 6. Questions and answers

| No. | Rule | Held by |
|---|---|---|
| 6.1 | One act per question: tap, choose, type, drag or slide. Decide it before choosing components. | `check:expect-present`, `check:verb-not-accepted` |
| 6.2 | **New.** Ask only when the board is settled, and ask one question at a time. Each answer becomes its value on the board before the next question opens. | `check:ask-settled` (warns, choices in a row) |
| 6.3 | Everything that looks pressable is asked for, and everything asked for looks pressable. | `check:dead-affordance`, `check:hit-reachable` |
| 6.4 | Offer 2 to 4 options in the same style, at similar length. Each wrong option is a real misconception. No letters, no duplicates, no "none of the above". | You |
| 6.5 | Vary the position of the right answer across a phase. | You |
| 6.6 | Numbers are typed on a pad into a blank. Only the blank to fill now is active. | You |
| 6.7 | The answer lands in the place that asked for it. | Built in (question widget), You (other boards) |
| 6.8 | Learn boards judge the act as it happens. Practice boards use a Check button. | Built in |
| 6.9 | Tap targets are at least 56 px for `early` and `middle`, 44 px for `upper` and `senior`. | `check:hit-target` |

*For 6.2:* put an app step between two learner steps, so the first answer is written in before the next question.

## 7. Wrong answers and help

| No. | Rule | Held by |
|---|---|---|
| 7.1 | Every question ends. The learner gets a reply, up to two hints, then the answer shown by the 4th wrong try. | `check:ladder-ends` |
| 7.2 | **New.** A wrong answer gets a reply about that answer, never one fixed line that names a different mistake. Write it in `ladder.replies`. | `check:answer-shape`; the words: You |
| 7.3 | Each hint gives new help and never tells the answer. | You |
| 7.4 | Wrong marks stay until the question is solved. | Built in |
| 7.5 | The shown answer appears in place, beside the learner's attempt. | Built in |
| 7.6 | An interaction hint shows how to act, never what to answer. | You |
| 7.7 | **New.** Write what is said while nobody answers in the step's `wait`: up to three reminders, then a take-over line said as the answer is shown. A reminder costs no try and points at no single option. | `check:reply-points`; the words: You |

| Wrong try | What the learner gets |
|---|---|
| Any, before the 4th | That answer's own reply, if `ladder.replies` has one. Otherwise: |
| 1st | The reply |
| 2nd | Hint 1, or the answer if there are no hints |
| 3rd | Hint 2, or the answer if there is one hint |
| 4th | The answer |

## 8. Working with the tutor

These 13 rules describe what an applet needs when it runs beside Max. **The runtime does not support them yet.** Do not claim them for an applet until they are built. The tools serve them with `node bin/ccr.mjs design tutor`.

| No. | Rule |
|---|---|
| 8.1 | **New.** The board follows Max's voice. A spoken step starts when its line is heard and releases when it stops. Never time anything by word count or reading speed. |
| 8.2 | **New.** Every line can reach the learner on entry. A learner who arrives late still hears the opening line. |
| 8.3 | **New.** Spoken lines travel on the tutor contract's own spoken events. |
| 8.4 | **New.** Idle nudges stay silent while Max speaks, name only what is on screen, and have one speaker per step. |
| 8.5 | **New.** Every applet uses the same idle policy, taken from the latest tutor contract. Never tune it for one applet. |
| 8.6 | **New.** Write every idle setting the contract says the host does not fill in, and document which ones the applet reads. |
| 8.7 | **New.** Move on at once after a tap, and 1 second after any other step, unless the journey says otherwise. |
| 8.8 | **New.** The learner's act and the tutor's act use the same handler, and each is recorded truthfully as learner or tutor. |
| 8.9 | **New.** While a step is on hold, no act is expected, the controls are disabled, and tutor acts are refused. |
| 8.10 | **New.** The applet tells the tutor what is on screen, in the form the contract defines. |
| 8.11 | **New.** When the tutor shows an act the learner will copy, a pointer shows it and the rest of the board recedes. The pointer leaves once the tutor has acted. |
| 8.12 | **New.** Completion is sent exactly once, with a score taken from what the learner really did. A tutor's act never raises the score. |
| 8.13 | **New.** Settings the host sends while the applet runs are applied, and the board refreshes. |

**What to do until these are built**

| Gap | Do this now |
|---|---|
| No link to the voice (8.1 to 8.3) | Keep one idea per line and one change per step, so the steps can follow the voice later. |
| Idle help: the words are built, the silence is not (8.4 to 8.7) | Write the words in `wait` (7.7). The bundled page plays them on its own clock; it cannot hear Max, so in a journey the host must keep the time. |
| No tutor connection (8.8 to 8.13) | Treat the bundled page as a preview, not a tutor-ready applet. |

## 9. Type, motion and sound

The system holds most of this for you.

| No. | Rule | Held by |
|---|---|---|
| 9.1 | Every piece of text has a role. The role sets its size and weight. | `check:type-role` |
| 9.2 | At most three main text sizes on a board. | `check:type-sizes` |
| 9.3 | Use only the named moves, and move only what the maths moves. A step never jumps. | Built in (moves), You (what moves) |
| 9.4 | One "look here" signal at a time, never on a single answer option. | `check:gold-one` |
| 9.5 | A state never changes an object's size or place. | You |
| 9.6 | With reduced motion, every step ends on the same picture. | `check:reduced-motion` |
| 9.7 | Use only the named sounds. A wrong answer never sounds like a punishment. | Built in |

## 10. Before you hand over

- [ ] `check --render` gives 0 errors, and every warning is explained.
- [ ] You opened every picture, in light and dark.
- [ ] You played every question right, and wrong until the answer was shown.
- [ ] You read every spoken line aloud, and it sounded as you meant.
- [ ] Nothing printed repeats Max or gives an answer away.
- [ ] Every wrong option is a mistake a learner would really make.
- [ ] The idea comes before the rule, and terms come after the experience.
- [ ] Every fraction on the board is stacked.
- [ ] Your notes list the tutor features this applet still needs (section 8).

### A complete example

A `try` board for grades 6-8. It follows the rules above and passes the drawn check.

```json
{
  "ccr": 1,
  "key": "guide-divide-by-half",
  "band": "upper",
  "frame": "stack",
  "flow": "one",
  "moment": "try",
  "claim": "Dividing by a fraction gives the same result as multiplying by the flipped fraction.",
  "header": { "title": "Same value, now multiplying" },
  "components": [
    {
      "id": "work", "slot": "v1", "type": "maths-text", "variant": "expression",
      "values": { "items": ["5", "÷", "1/2", "=", "?"], "context": true },
      "role": "explanation", "focus": true
    },
    {
      "id": "answers", "slot": "footer", "type": "option", "variant": "set",
      "values": { "options": ["5 × 1/2", "5 × 2/1", "1/5 × 2/1"] },
      "role": "instruction"
    }
  ],
  "steps": [
    {
      "id": "show", "by": "app",
      "line": "Here is 5 divided by one half.",
      "do": [{ "move": "enter", "target": { "id": "work" } }]
    },
    {
      "id": "ask", "by": "learner",
      "line": "Which multiplication has the same value?",
      "do": [{ "move": "enter", "target": { "id": "answers" } }],
      "expect": { "verb": "choose", "on": { "id": "answers", "part": "choice" }, "answer": { "index": 1 } },
      "ladder": {
        "reply": "Not yet. Think about how many halves fit in one whole.",
        "hints": ["Two halves fit in each whole, and there are 5 wholes."],
        "show": "auto"
      },
      "right": {
        "line": "Yes. Each whole holds two halves, so we multiply 5 by 2.",
        "do": [
          {
            "move": "carry",
            "target": { "id": "answers", "part": "label", "index": 1 },
            "args": { "to": { "id": "work", "part": "blank" }, "value": "5 × 2/1", "form": "fill" }
          },
          { "set": { "id": "work", "values": { "items": ["5", "÷", "1/2", "=", "5", "×", "2/1"] } } },
          { "move": "exit", "target": { "id": "answers" } }
        ]
      }
    }
  ]
}
```

## 11. Where the new rules came from

| Rule here | Current rule | Rule here | Current rule |
|---|---|---|---|
| 3.4 | applet-design-05 | 8.1 | applet-play-02 |
| 3.5, 3.6 | applet-design-11 | 8.2 | voice-host-03 |
| 3.7 | voice-cpa-01 | 8.3 | voice-host-05 |
| 3.8 | voice-cpa-11 | 8.4 | applet-play-04 |
| 3.9 | applet-design-25 | 8.5 | applet-pace-01 |
| 4.5 | voice-speak-01 | 8.6 | applet-pace-02 |
| 4.6 | voice-speak-03 | 8.7 | applet-pace-03 |
| 4.7 | voice-applet-03 | 8.8 | applet-play-05 |
| 4.8 | all-copy-01 | 8.9 | applet-play-06 |
| 4.9 | all-copy-02 | 8.10 | applet-play-07 |
| 6.2 | applet-play-28 | 8.11 | applet-play-13 |
| 7.2 | applet-play-09 | 8.12 | applet-play-18 |
| | | 8.13 | applet-play-19 |

The other rules are the redesigned canvas's own, from `base/design.json`, `base/bands.json`, `spec/rulings.md` and `spec/acceptance.md`. If this guide and those files ever disagree, those files win.

# Typography (binding: rulings T1, T2)

Source: Content Canvas 2.5.0, section 04 Typography, as merged on 21 Dec 2026 (journey_studio_mcpiser#905, shipped as roboto-min 0.2.0). The values are the same as Canvas; the names follow ccr. The data is `base/type.json`; this page is its contract. Seats never set type: they pick a component, and the component's text takes its role.

## 1. The font

- **Roboto variable**, Latin subset, one file: `base/fonts/roboto-latin-variable.woff2` (37.5 KB, weight axis 100 to 900, SIL OFL 1.1).
- **Loaded from the system's own file, never a CDN.**
  - The runtime builds the `@font-face` from `type.json` `font` (`runtime/style.js` `fontFace`).
  - A bundle inlines the file once, as `style[data-ccr-font]`, and counts it apart from the code budget (under 64 KB).
  - The board waits for the four weights before it measures text, for at most 1.5 s.
- **Weights in use:** 500, 600, 700 and 800 only. Never 400 or 900.
- **Fallback:** `Roboto, 'Helvetica Neue', Arial, sans-serif`, with `font-synthesis: none` so a browser never makes a false bold.
- **Maths unknowns only** (a letter such as *x*): `'Times New Roman', Tinos, 'Liberation Serif', Georgia, serif`, italic 700.
- **Not in the subset:** ≤, ≥, ≠, √ and π fall back to the system font. Of these, ccr draws only ≤ and ≥.

## 2. The ladder

Sizes are board units on the 924 x 519.75 board, which scales as one. Never scale a size by hand.

| Role | Size | Weight | Line | Track | Ink | For |
|---|---|---|---|---|---|---|
| **title** | 36 | 800 | 1.2 | -0.015em | ink | the board's question |
| **statement** | 30 | 600 | 1.3 | -0.01em | ink | Max's narrated line on the board |
| **body** | 24 | 500 | 1.5 | 0 | body | sentences and list content |
| **action** | 24 | 800 | 1.3 | 0 | body | an answer option or a button label |
| hero | 48 | 800 | 1.05 | -0.025em | ink | an opening or closing idea |
| figure | 44 | 800 | 1.1 | 0 | ink, tabular | a result or a live value (maths only) |
| numeral | 24 | 800 | 1.25 | 0 | ink, tabular | a number naming a model's stage or whole (maths only) |
| label | 16 | 700 | 1.3 | 0 | muted | a control label, legend or caption |
| micro | 12 | 700 | 1.3 | 0 | muted | dense maths ticks only |

**Main** roles are title, statement, body and action. **Secondary** roles are hero, figure, numeral, label and micro; use them only when the board needs them.

**Where each component's text lands:**

| Component | Role |
|---|---|
| option, button, raised option | action |
| pad key | action, tabular |
| entry box | figure |
| chip | label |
| eyebrow | label, tracked 0.08em |

Marks are glyphs inside a drawn shape, sized to it: an option letter is 12/700 and a badge is 15/800.

**Older names stay as aliases:** heading is title, cue is body, caption is label.

**Early band** (the youngest learners): body sentences are 36 px, line 1.2, weight 500.

## 3. Weights

| Token | Value | Used by |
|---|---|---|
| `--ccr-w-content` | 500 | body sentences, operators and units in working |
| `--ccr-w-option` | 600 | statement; the words of an answer set near its question's size |
| `--ccr-w-control` | 700 | label, micro, numerals in a 600 answer set, model ticks |
| `--ccr-w-destination` | 800 | title, hero, figure, numeral, answer options and button labels, the one highlighted span |

Code never writes a bare weight; it uses these tokens or a role's `--ccr-weight-<role>`.

## 4. The rules

### 4.1 On a board

1. At most **three principal sizes**: the reading levels title, statement, body and hero. Action shares body's size; figure, numeral, label and micro are support sizes and do not count.
2. **Hero never with title, and hero never with figure.**
3. **Figure and micro are for maths only**, never words.
4. **A sentence is body size or larger.**
5. **One focal span may be 800** at its own size (the highlight run). No other prose is bold.
6. **Reference text takes a smaller role** than the problem and the working.

### 4.2 Size and weight go together

What the eye reads as bold is the stroke's real thickness, which grows with size **and** weight. This is the measured stem of *l* in px (`type.json` `rank.stem`):

| Size | 500 | 600 | 700 | 800 |
|---|---|---|---|---|
| 24 | 3.04 | 3.33 | 3.64 | 3.90 |
| 30 | 3.85 | 4.21 | 4.53 | 4.87 |
| 36 | 4.66 | 5.05 | 5.48 | 5.89 |
| 44 | 5.64 | 6.15 | 6.66 | 7.18 |

1. **Near sizes** (under 1.5 times apart): the bigger text is also heavier, by 200, or by 100 with a colour step. Title 36/800 over statement 30/600 is 200 heavier. Statement 30/600 in ink over body 24/500 in body grey is 100 heavier plus a colour step.
2. **Never the other way round** at near sizes. 32/600 beside 28/800 draws the same stroke and reads as one level.
3. **Far sizes** (1.5 times or more apart) may go either way, because size alone ranks them. For example, a 16/700 label over 24/500 body text.
4. **At one size, weights must be 300 apart.** Action 24/800 beside body 24/500 qualifies. Two weights 200 apart need a box or a colour step as well. A 100 step alone never counts.

### 4.3 Answer options

- Under a title (24 under 36, which is 1.5 times apart), options are action: **24/800**.
- Under a statement (24 under 30, which is nearer than 1.5 times), set the option's `near` param. Its words take 600 and its numerals 700, and it always keeps its box, because only the box tells it from a 500 sentence.

### 4.4 Numbers and words

- **Words never shrink.** If a word does not fit, change the layout or the word (L10, `check:fit`).
- **Numbers fit their cell.** A number in a part or a cell may shrink to fit, never below 12, and it keeps its weight.
- **Maths stays maths.** Only a lowercase letter for an unknown is serif italic 700. Numerals, operators, units and point labels stay upright Roboto.
- **Superscripts and subscripts** are 0.7 of the parent size, never below 12. A formula stays on one line.

### 4.5 Composed models (the open slot)

A composed model's text names its role, never a size: `label` for words, `numeral` for a number that names a stage or whole, `figure` for a result (`base/type.json` components `composeLabel`, `composeNumeral`, `composeFigure`). The model draws it at the role's size over its scale, so on the board it sits on the ladder. Numeral and figure carry maths only (`check:maths-only`, static and drawn); `check:type-role` measures composed text like any other.

## 5. How it is checked

| Check | When | What it refuses |
|---|---|---|
| `check:type-rank` | `ccr test` (type group) | a ladder pair that reads as one level; a bare `font-weight` in components or runtime; a font CDN anywhere |
| `check:font-local` | `check --render` | Roboto not loaded in all four weights; any request to a font CDN |
| `check:type-weight` | `check --render` | any text outside 500 to 800 |
| `check:type-role` | `check --render` | words at a size and weight that is no role (numbers may shrink, never below 12) |
| `check:type-sizes` | `check --render` | more than three principal sizes; hero with title or figure |
| `check:maths-only` | `check --render` | words at figure or micro size |
| `check:text-floor`, `check:text-fit`, `check:contrast-text` | `check --render` | text under 12; text past its box; text contrast under 4.5:1 (3:1 for large text) |

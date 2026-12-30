# Layout - frame, zones, flow (replaces the 12 layouts)

Source: Content Canvas chapter 03 (Layout & fit): Three zones, Two skeletons, Layout variations 1-9,
Zones over the narration, Persistent anchors, Structure, Fit without shrinking the rules, Fill and reading load.
Rulings L1-L10 in `spec/rulings.md` record where this departs from or sharpens the chapter.

A board is three choices: a **frame** (skeleton), the **zones** that are present, and the **flow** of the
visualisation. Positions are never stored; the runtime computes every box from these choices.

## 1. Zones

| Zone | Exists when | Holds | Size |
|---|---|---|---|
| `header` - header context | something fits its definition | the overarching context: a title, a statement, the step, or an anchor (an expression, a formula, the original model the visual works on) | content height, at most a fifth of the board (104 units) |
| `vis` - visualisation / explanation | always (required) | the main learning visual and its explanation, working as one: models, images, tables, typography, labels, tap pills, interactive models | the rest; at least 55% of the usable height on a content board |
| `footer` - footer context | something fits its definition | what supports the explanation in this moment: a cue or instruction in sync with Max, an in-between calculation, a stressed pointer, **a question, choices for interaction (options, entry, pad, tray), recall cards, dialogues, Check** | content height |

- A zone **exists only when it holds something in view.** No empty panels, no reserved space: an absent or empty zone
  gives its room to the visualisation.
- Zones are roles, not boxes: drawn only by position and spacing, never by panels.
- The footer cue never repeats Max's line word for word (`check:footer-echo`).
- Header content is context, not the explanation: a domain model in the header must be an `anchor`.

## 2. Frame (skeleton)

| Frame | Shape | Settings |
|---|---|---|
| `stack` (default) | header on top, visualisation the wide middle band, footer at the foot; all on the board's centre line | `header: "top"` (default) or `"column"` - the anchor column (variation 8): the header holds a narrow full-height column, the visualisation and footer work beside it. `mirror` puts the column on the right. |
| `beside` | the imagery holds one full-height column; header, explanation and footer stack in the other, on one edge | `mirror` (imagery on the right, variation 9); `header: "top"` - the header spans the board, imagery under it on one side, explanation and footer on the other (variation 7); `split`: `"half"` (default) or `"major"` (imagery 60%) |

## 3. Flow (inside the visualisation)

An **item** is a visual `vK`, with an optional explanation `eK` and an optional control `cK`. K is 1-4.

| Flow | Items | Explanation (`explain`) | Covers |
|---|---|---|---|
| `one` (default) | 1 | `"under"` (default, variation 1) or `"beside"` (variation 2) | one model, a model and its readout, lines of working, a words-only structural board |
| `across` | 2-4 in a row, same unit size | `"under"` each item, or `"beside"`: one shared explanation `e1` at the row end (variation 3) | two models compared (with `relation` between them when there are 2), a row of pictures each its own choice (`cK` under each) |
| `down` | 2-4 cases, one start line | each case's `eK` beside its `vK` (variation 6) | cases or steps read down, a fraction re-cut three times |

In the `beside` frame the imagery column holds the visuals (`one` or `down`); the explanations go to the text column.

## 4. Slots

A component names one slot: `header`, `footer`, `v1`-`v4`, `e1`-`e4`, `c1`-`c4`, `relation`.
`header` and `footer` hold several components, stacked down in spec order; each `vK`/`eK`/`cK` holds one.
Text shorthands stay: `"header": { "title": "...", "statement": "...", "eyebrow": "..." }`,
`"footer": { "cue": "..." }`; they render with the text component before any component in that zone.

```json
{ "ccr": 1, "kind": "content", "frame": "stack", "flow": "one",
  "frameSettings": { "mirror": false, "header": "top" }, "flowSettings": { "explain": "under" },
  "header": { "title": "Three quarters of a roti" },
  "footer": { "cue": "Tap the parts to shade." },
  "components": [
    { "id": "roti", "slot": "v1", "type": "fraction", "values": { "denominator": 4 } },
    { "id": "pick", "slot": "footer", "type": "option", "values": { "options": ["1/4", "3/4"] } }
  ] }
```

## 5. Board kind and fill

`kind`: `content` (default) | `intro` (titles, objectives, closing) | `section` | `divider` | `feedback`.

| Kind | Fill of the usable height | Visual |
|---|---|---|
| content | at least 55% | exactly one explanatory visual or formula in `vis` (`check:one-visual`) |
| intro, section | at most 60% | words only allowed |
| divider | at most 40% | words only allowed |
| feedback | at most 50% | words only allowed |

Fill is the height the authored teaching content covers (the rows of its drawn boxes, merged), excluding actions,
padding and empty wrapper space, over the usable height (board minus padding). Never inflate type or add empty
panels to pass.

## 6. Reading load (by band)

| Band | Grades | Sentence step | Re-read words | Elements | Visible steps |
|---|---|---|---|---|---|
| early | K-2 | title | 8 | 5 | 1 |
| middle | 3-5 | body | 20 | 8 | 3 |
| upper | 6-8 | body | 28 | 12 | 5 |
| senior | 9-10 | body | 38 | 16 | 7 |

Count re-read labels, options, legends and controls against the word ceiling. One continuous passage read once counts
as one element, with its own 30-word cap; early has no passage. Grids and ticks are not teaching elements.

## 7. Geometry (computed, never stored)

- Board 924 x 519.75. Padding: 24 top and bottom; sides 82 for `stack`, 34 for `beside` and the anchor column.
- **One block gap** (20) between sibling blocks: zones, items, a visual and its explanation. Inner groups use their
  smaller component gap.
- Zones and items lay out as rows and columns exactly as flexbox would (centre line kept, centred text blocks,
  no margins). The runtime computes the boxes with a pure solver so moves can glide between states; DOM slots are
  placed at the solved boxes.
- Header and footer take their content height (text measured; a component reports its natural height, default 84
  for a control row). The visualisation takes the rest. Fixed rows (controls, text) keep their height; visuals share.
- **Your own places (F1).** A component with `at` leaves the flow: it takes that box, header and footer keep their edges, and
  the rest is laid out as if it were absent. `scale: "fit"` draws it as big as its place allows (at most 2.5 times); a number is
  that many times; `text` sizes its words alone; `turn` turns it about the middle of its place; `layer` puts it in front.
- **Fit without shrinking:** the runtime never steps type down by itself. When content will not fit: compact row padding, then a scroll
  list for a repeating list (title and actions reserved outside it), then `check:fit` errors with the fix "cut
  repetition or split the board".
- Each control keeps its hit size (`--ccr-hit`) and never grows into a neighbour.

## 8. Over time: the zones follow the narration

- Zones arrive in reading order as Max speaks: header, then the visualisation built step by step, then the footer
  on its cue. Zone presence is per step (what is in view).
- When what is in view changes the zones, the board **glides into the new boxes before the step's acts play**
  (the recentre), never after. At step 1 a header alone sits centred; it rises as the visualisation appends.
- **Movement is free across zones.** Any element can move from any zone to any other, as the teaching needs:
  `{ "relayout": { "id": "x", "to": "footer" } }` moves one component; `{ "relayout": { "frame": "beside",
  "flow": "one", ... } }` changes the frame or flow. The objects on screen travel to their new boxes (one board,
  no cuts); a new component enters at the same unit size.
- **Anchors:** a header component with `"anchor": true` keeps its place, size and colour across steps until a
  `relayout` releases or moves it; in the anchor column it takes its most compact form.

## 9. Presets and old ids

`base/layout.json` keeps named presets so routing by intent stays one word. A preset is a frame + flow + settings +
kind, and maps each old slot name to a new one.

| Preset (old layout) | Frame / flow | Old slot -> new |
|---|---|---|
| stage | stack / one | model->v1, label->e1 |
| pair | stack / across (2) | model-1->v1, same->relation, model-2->v2, label->footer |
| row | stack / across (2-4) | model-K->vK, control-K->cK, list->footer, label->footer |
| cases | stack / down | title->header, case-K->vK |
| beside | beside / one | diagram,chart,media->v1, list,body->e1, title->header |
| readout | stack / one | title->header, diagram->v1, control->c1, body->e1 |
| ask | stack / one | model,diagram->v1, stem,claim->footer, list,control,check->footer, label->e1 |
| working | stack / one; multiStep: beside / one | model->v1, nudge->footer, givens->header, knowns->e1 |
| scene | beside / one | model->v1, callout->e1, body->e1 |
| page | stack / one, kind intro | title->header, body,list->v1, body-1->v1, body-2->v2 (flow down), mascot->v1, sub->footer |
| recap | stack / one, kind intro | title->header, list->v1, badge->footer, action->footer |
| feedback | stack / one, kind feedback | label-1->header, label-2,body->v1, action->footer |

Old `"layout": "<preset or alias>"` boards still load: `runtime/resolve.js` rewrites them to frame/flow/slots and
`check:alias` warns. The repo's own boards and widgets are migrated to the new form.

## 10. Implementation calls (where the contract left room)

Recorded by the rebuild (runtime/layout.js, runtime/board.js, check/measure.js); each is the smallest call that kept
the contract workable.

- **Fill** counts the rows the drawn content covers (its boxes merged top to bottom), not one bounding box: the empty
  band between a header and a small model is "empty wrapper space" and does not count. Measured at the board's
  fullest step (check/render.mjs); content under 55% and words boards over their cap are errors.
- **Visuals hug.** A visual is drawn once at its least box (every zone present) so type never steps down; it then
  takes only the height it draws, and the block centres in the visualisation. A `set` that changes what a visual
  draws re-measures it and the board glides at the next relayout.
- **Words boards** (`intro`, `section`, `divider`, `feedback`) keep header, visualisation and footer together as one
  centred block; a `content` board's visualisation takes all the rest.
- **Items are reserved.** A `vK`/`eK`/`cK` keeps its place in the flow while out of view, so an entering item never
  pushes its neighbours; per-step presence decides only whether the zones exist.
- **Exits** close their zone at rest (the step's acts finish first, then the board glides).
- **Text acts** hide the new text, glide the board, then enter the text (the glide still comes before the act).
- **`down` rows** take the height of the taller of the visual (with its control) and its explanation.
- **`relation`** takes its own measured height, centred on the row.
- **Presets.** `scene`'s callout maps to `c1` (under the object) rather than `e1`, so a scene keeps its working in
  `e1`; the first free slot wins when an old slot maps to a taken one (v, then e, then footer). Alias `layout:C01` stays
  on one preset only.
- **one-visual** is read as: a `content` board has a `vK` that is not words-only (`text`, `list`).
- **Static estimates** (`validate.js`): `zone-share` and `reading-load` are warns (estimated heights); `fit` is an error
  past half a unit. The drawn `zone-share` (check/measure.js) is an error.
- **Schema budget.** The MCP board schema grew with frame/flow/kind and the relayout act; its budget moved from 5 KB to 6 KB.
- **Drawn zone-share** errors at the 988 frame and warns at 776 and phone: there controls grow to the screen hit size
  (L10), so a footer of keys can push the visualisation a unit or two under 55% at phone.
- **`set` draws its new values in view** (as before the rebuild): parts a `set` brings are not held back for an enter.

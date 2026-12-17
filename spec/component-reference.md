# Component reference - looks and behaviours as design data

17 Dec 2026. Tier 1 (basic, locked) and the tier 2 (domain, tuned) components the first bench targets need. Written fresh from the status quo's stated intent and measured values (Content Canvas 2.5.0 at c16b8849: guidance 06, 07, 08, 13; plan.json; content-canvas.components.json; limits.json; token values and measured geometry). No code, rule text or data shapes are carried over: every value below is a design fact to rebuild against, not an implementation.

Decisions D1-D22 (SPEC.md section 9) are applied. Where the status quo look and a decision differ, the entry says so and marks it **[D-n]**.

How to read an entry: purpose, notFor, anatomy (part names a step may address), geometry, look per state, menu (the settings a seat may give, with type, bounds and default), cross rules (`rule:` ids for the acceptance list), learner verbs it accepts, accessibility.

---

## 0. Shared base every component draws from

### 0.1 Units and frames

| Thing | Value |
|---|---|
| Board | 924 x 519.75 board units (16:9), scaled whole. Board padding: top 24, sides 34, bottom 20. Gap between siblings 20 (block gap); between regions 40 |
| Check frames **[D16]** | 988 x 555 and 776 x 437 screen px, plus a phone check. All sizes below are board units unless marked "screen px" |
| Model space | A domain model draws in its own space (440 x 280 unless it says otherwise) and is scaled into its slot. Stroke, text and hit sizes are judged after that scale (screen units), never in model units |
| Common slot sizes | Wide model band 760 x 232 (question widgets); stem row 120 high; option row 84 high; story model slot 408 x 420; title row 44; caption 32; action row 56; control 72; callout 36; label 36; hint 48 |
| Minimum text | 12 board units (micro) after scaling, every text a component draws |
| Hit target **[D12]** | 56 in Early (K-2) and Middle (3-5) bands, 44 in Upper (6-8) and Senior (9-10), both dimensions, after scaling. Zone targets obey the same floor. Practice profile hand and tap size 47.6 **[D5]** |

### 0.2 Type ladder (Roboto; default weight 500; synthesis off)

| Step | Size | Weight | Line height | Tracking | Ink |
|---|---|---|---|---|---|
| hero | 48 | 800 | 1.05 | -0.025em | ink |
| title | 36 | 800 | 1.2 (heading title 1.15) | -0.015em | ink |
| statement | 30 | 500 | 1.3 | -0.01em | body |
| body | 24 | 500 | 1.5 | 0 | body |
| figure (numbers, working) | 44 | 800 | 1.1 | 0, tabular figures | ink |
| label | 16 | 700 | 1.3 | 0 | muted |
| micro | 12 | 700 | 1.3 | 0 | muted |

Weights by job: content 500, control 700, destination (a value, a key, a title) 800. Early band: body steps up to title size (36, line 1.2). Uppercase label tracking 0.09em. Exponent at 0.7 of its base.

### 0.3 Neutral colours

| Token | Light | Dark |
|---|---|---|
| room (board background) | #f8f5fe (top #eee9fd, bottom #fdfaf0) | #1a1526 (bottom #1d1730) |
| surface | #ffffff | #262038 |
| surface 2 | #f1f3f5 | #2e2745 |
| line | #e9ecef | #3d3459 |
| line 2 | #ced4da | #4d4666 |
| ink | #212529 | #cdc7de |
| body | #495057 | #b8b1ca |
| muted | #626975 | #aaa2bd |
| faint | #adb5bd | #6b6485 |
| on-base (text on a solid hue face) | #ffffff | #1a1526 |
| neutral face (pad keys, svg buttons) | oklch(96% .022 295) | oklch(36% .085 295) |
| neutral edge | oklch(78% .05 295) | oklch(22% .055 295) |
| thumb / thumb edge | #ffffff / oklch(78% .05 295) | #e6e2f2 / oklch(24% .05 295) |
| muted edge | line 2 darkened by 0.14 L | same rule |

### 0.4 The hue ladder (five steps a component may use)

Every hued element reads from five steps of its hue: **tint** (fill), **border step** (fill 2), **base**, **edge**, **text**. Violet is the default hue; no hue is set unless a referent anchors one.

| Step | Violet light | Violet dark (all hues, generic) | Used for |
|---|---|---|---|
| tint | oklch(88.9% .07 307.6) | oklch(33% .10 h) | surfaces, pills, cards, shaded-part rest, track of a counter value |
| border step | oklch(78% .141 307.6) | oklch(43% .12 h) | tappable borders and edges, shaded model parts, selected button border |
| base | oklch(45.1% .188 292.7) | oklch(74% .15 h) | primary button face, model strokes, marks, emphasis border |
| edge | oklch(37.3% .147 293.3) | oklch(62% .13 h) | primary button bottom edge, card under-edge source |
| text | = edge (37.3% .147) | oklch(96.6% .017 h) | ink on a tint |
| card step | oklch(93.4% .021) | oklch(30% .045) | lighter friend or example card |

Hue angles: violet 295, blue 250 (result role), azure 220, teal 190 (fact), orange 55, gold 95, pink 350, grape 320, green (correct) 145, red (wrong) 25; cocoa and apple are food tones. Each named hue has its own L and C per step (base tier data); the angles above are fixed.

Fixed role colours (never re-hued):

| Role | Light | Dark |
|---|---|---|
| gold highlight (one thing now) | oklch(95.5% .075 95), ink oklch(32% .07 90) | oklch(30% .07 95), ink oklch(93% .07 95) |
| gold attention ring / focus ring | oklch(84% .155 95) | oklch(80% .15 95) |
| selection blue | oklch(55% .148 250) | oklch(70% .13 250) |
| correct mark / tint / ink | oklch(48% .19 145) / oklch(94% .06 145) / oklch(36% .11 145) | oklch(62% .15 145) / oklch(32% .07 145) / oklch(92% .06 145) |
| wrong mark / tint / ink | oklch(48% .19 25) / oklch(94% .045 25) / oklch(40% .14 25) | oklch(62% .15 25) / oklch(32% .08 25) / oklch(92% .05 25) |
| fact tint / strong / line / edge / ink | oklch(95% .035 190) / 88% .07 / 62% .09 / 52% .09 / 37% .07 | 30% .05 / 38% .08 / 66% .09 / 74% .09 / 92% .05 (all at 190) |
| judged pill steps (pills, cells; light) | tint 92% .12, border 84% .155, base 48% .19, edge 36% .165, text 40% .155, at 145 or 25 | the dark ladder at 145 or 25 |

Information roles: explanation violet; context teal fact; instruction = the gold ring; result blue; judgement green and red only; history grey (muted). Completion is never green. **[D3]** gold is only the "look now" signal (one per step); the supporting-referent role takes a non-gold hue.

### 0.5 Radii, gaps, strokes, edges

| Family | Value |
|---|---|
| radius chip (pills, fact, pop-up) | 8 |
| radius row (pad keys, number box, sequence box, list rows) | 12 |
| radius media, table, card faces | 16 |
| radius control (buttons, counter) | 16 |
| radius shape (surfaces, inputs, pad panel, counter value) | 20 |
| radius pill (tracks) | 999; circles 50% |
| gaps | tight 8, inner 14, block 20, surface 26, region 40 |
| strokes | hairline 1; selected 2; emphasis or judged 3; geometry 2.5; cut and cell lines 1.5 |
| bottom edges (the "press me" depth) | block button 5; small control 4; card 4; disabled 3; pad key 3; answer option 1; tap pill 1 |
| line styles | solid shape edge 2.5 base; ink edge 2 body; hidden 1.5 faint dashed 6 4; construction 1.5 faint dashed 2 6; ghost 1.5 line 2 dashed 4 4 |
| arrowheads | length 3 x stroke, half-width 2 x stroke |

### 0.6 The state language **[D4]**

Six states + two overlays + two flags. One look per element kind; nothing sets its own colour.

| State | Meaning | Block (pill, card, button, blank, box) | Model part (SVG face, cell, mark) |
|---|---|---|---|
| default | in play, untouched | its rest look (below per component) | face tint, stroke base 2.5 |
| selected | picked, not judged; tap again lets go | selection border, edge spent (flattens; does not move) | face tint, stroke 2 (practice: border-step fill, solid 2.5) |
| correct | judged right | own tint kept or judged tint; 3 border in correct mark; a 26 disc badge with tick at top right (offset -12, -12); edge kept on buttons, spent on pills | stroke base at 3 in the correct ladder; a tick beside the part (stage mark) |
| wrong | judged not yet | as correct in red with a cross; kept until the question is solved; never colour alone | as correct in red with a cross; wiggles (Learn) or shakes once (Practice) |
| muted | stepped back, still readable, still presses | grey: text muted; surfaces surface 2 | no fill, stroke faint 1.5 |
| disabled | out of play, no tap | surface 2 face, faint label, edge line 2 at 3; inert | no fill, stroke line 2 |
| emphasis (overlay) | the one to use now | tint steps up to border step; 3 inset border in base; text weight 800 | face border step, stroke 3 |
| attention (overlay) | act here now | gold ring 3 wide, a uniform gap out from the face and its edge (3 at rest, swelling to 6), pulsing twice over 1.4 s each, then holding; reduced motion holds it still | stroke swells 2.5 -> 5 -> 2.5 twice, gold |
| revealed (flag) | shown as the answer after tries | the correct look with a **dashed** border; fades in over 600 ms | correct hue, dashed edge |
| complete (flag) | checked, done, inert | border in the element's own base + a tick in its own colour (not green); surfaces go surface 2 with body ink | edge in body ink |

Excluded merges into muted **[D4]**. Hover (mouse only): one step darker (L -0.06) on the face, no press tint. Keyboard focus: a gold ring (attention colour) at the block's own ring width: tap pill 2, answer option 3, base 3, button 6, card 8; no animation **[D4 #890 held still]**.

### 0.7 Verdict marks

| Mark | Look |
|---|---|
| badge on a bounded thing (surface, card, option, claim) | disc 26 across at the top right corner, centre offset 12 out on both axes; white glyph (on-base) 15/800 or a tick or cross path at 70% of the disc; disc in correct or wrong mark |
| beside an open thing (stage object, model part) | a bare tick or cross in the mark hue, 26 across (radius 13), stroke 3.2, round caps and joins; or on a disc (radius 13) with a white glyph at stroke 3 |
| outcome slot beside a control | 28 wide column; the mark as a 26 disc |
| practice wrong mark on a target | a cross on a red disc of radius 10 with a 1.6 surface-coloured ring, cross stroke 2.2 round ends, drawn above every overlay at the target's top right |

### 0.8 Learner verbs (the menu components draw from)

`tap` (a point, line, zone, thing), `choose` (one option), `pick` (several, toggling), `shade` (a part on and off), `cut` (slice a whole), `place` (drag and drop onto a slot or a part), `key` (enter a number on the pad or keyboard), `slide`, `step` (plus and minus), `toggle`, `flip`, `commit` (reveal after committing), `order`, `sort`, `match`, `hop` (jump on a line), `grow` (add an L, a row, a cube), `draw-line` (join two dots), `count` (tap along). A component lists the verbs it accepts; anything else is a kit move in the open slot **[D1, D9]**.

### 0.9 Motion values a component needs at rest and in its own states

press 70 ms; fast 150 ms; restate 180 ms; enter 340 ms; morph 600 ms; draw 900 ms; beat 450 ms (quick 120); pulse 1.4 s (scale 1.18); wiggle 320 ms; shake 3 (one sideways shake: -1, +1, -0.66, +0.33 times 3, over 600 ms); stagger 70 ms (Practice: a run of items starting within 600 ms); recede opacity 0.2; rest opacity 0.4. Moves themselves live in the motion spec.

---

## 1. Basic components (tier 1, locked)

### 1.1 surface

**Purpose.** A read-only tint behind elements for structure, grouping or a moment's highlight; becomes tappable, a card or a judged surface by setting.
**notFor.** A control that answers (option, button); a fact aside (callout fact).

**Anatomy.** `face` (the tint), `border` (tappable only), `edge` (bottom depth, tappable and card), `badge` (judged), `content`.

**Geometry.** Radius 20; padding 18 top and bottom, 26 sides; text colour = hue text step.

**Kinds (menu `kind`).**

| kind | Look |
|---|---|
| plain (default) | tint face, no border, no edge |
| group | opaque, lighter than tint: light = tint with L +0.045 and chroma x 0.55; dark = tint with L -0.07 and chroma x 0.6; reads as a grouping, not an object; holds content or a set of controls |
| card | tint face, 2 inset border in border step, 4 under-edge in border step darkened by 0.08 L; pressed travels down 4 and spends the edge |
| tappable | tint face, 2 inset border in border step, 1 edge in border step; pressed travels 1 |
| light | card step tint (93.4% .021), no edge (friend or example card) |
| none | surface white, ink text |

**Look per state.**

| State | Look |
|---|---|
| default | as kind |
| selected (card) | border = selection blue, edge flattened |
| emphasis | border-step face, 3 inset base border |
| attention | gold ring around face and edge (card ring gap per 0.6) |
| correct, wrong | keeps its own tint; 3 border in mark hue; 26 badge top right with tick or cross |
| muted | text muted, face surface 2 |
| disabled (card) | surface 2 face, 2 inset line border, 4 edge in line 2; contents faint, pictures greyed |
| complete | surface 2 face, body ink, tick |
| highlight (a moment) | the face turns gold highlight |

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | plain, group, card, tappable, light, none | plain |
| hue | enum | none, violet, blue, orange, teal, pink, grape, gold, azure, cocoa, apple | none (violet) |
| label | text | up to 160 characters | - |
| negative | boolean | - | false (draws the wrong tone with a cross badge, for a stated "not this") |

**Cross rules.** `rule:hue-anchored` (a non-violet hue only where a referent anchors it); `rule:gold-one` (gold only as the one highlight now) **[D3]**; `rule:one-callout`.
**Verbs.** tappable and card: `tap`, `choose`. Plain and group: none.
**Accessibility.** A tappable surface is a button with a name; a group is a labelled region if it holds controls; disabled content keeps readable values where they still inform.

### 1.2 focus-frame

**Purpose.** Marks what is being worked on and travels with it.
**notFor.** Grouping (surface group); an answer verdict.

**Anatomy.** `frame` (a surface behind the work, or an SVG rectangle round a model part).

**Looks (menu `look`).**

| look | Draw |
|---|---|
| tint (default) | violet tint, no border, behind the work, radius as the framed thing (20 on blocks) |
| gold | gold highlight tint, used automatically where surfaces already group the board |
| ring | no tint; gold ring 3 wide out from the frame, pulsing out to 6 at 55% strength twice over 1.4 s, then held; in SVG the stroke goes 3 -> 6 -> 3 |

Canvas picks tint or gold from the board; `ring` is asked for. Sits behind what it frames; glides with it.
**Menu.** `look` enum tint, ring (gold is automatic); `target` part reference.
**Cross rules.** `rule:one-focus` (one focus per step); `rule:one-attention`.
**Verbs.** none. **Accessibility.** Decorative; the framed thing keeps its own name.

### 1.3 button

**Purpose.** Learning actions only: submit, check, draw, fold, flip, jump, reveal, replay, retry, a maths operation (+, -).
**notFor.** Answer options (option); navigation (host chrome, not on a board).

**Anatomy.** `face`, `label`, `edge`, `outcome` (where its tick or cross stands).

**Geometry.** Min 64 x 64 (and never under the band hit target); padding 20 top and bottom, 34 sides; radius 16; label 16/800, line 1.3; gap 8 to an icon; bottom edge 5. Square (one symbol): 64 x 64, padding 0, same radius. Primary = solid base face, on-base label, edge step under. Secondary = tint face, text-colour label, border step under (dark: tint L -0.1).

**Look per state.**

| State | Primary | Secondary |
|---|---|---|
| default | base face, 5 edge in edge step | tint face, 5 edge in border step |
| hover (mouse) | face L +0.06 | face L +0.03 |
| pressed | face L +0.12, moves down 5, edge spent | moves down 5, edge spent |
| emphasis | base face, on-base label (the action now) | becomes the primary look |
| selected | tint face, 3 inset border-step border (dark: base), edge transparent | same |
| attention | gold ring, a gap all round face and edge | same |
| correct, wrong | own face; 3 inset border in mark hue; edge kept | same |
| muted | grey face (same grey in every hue), still presses; hover brighter grey | same |
| disabled | surface 2 face, faint label, 5 edge in line 2; does not respond | same |

Functional states never carry learning meaning.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| label | text | up to 160 | - |
| primary | boolean | - | true |
| shape | enum | rect, square | rect |
| hue | enum | violet or an anchored hue | violet |

**Cross rules.** `rule:hue-anchored`; `rule:no-host-chrome`.
**Verbs.** `tap`. **Accessibility.** Native button; name = label or the symbol's word ("add", "take away"); disabled exempt from the text contrast floor, muted is not.

### 1.4 pill

**Purpose.** Name a word, term or value on the board (text pill, read-only) or make it tappable (tap pill) for choosing, dragging, expanding.
**notFor.** A lettered or card answer option (option); a whole subject card (surface card).

**Anatomy.** `face`, `label`, `border` and `edge` (tap pill only).

**Geometry.** Inline; padding 6 top and bottom, 12 sides; radius 8; label 16/700 line 1.3; gap 8. Inside an expression the label is body 24. As a standalone tap pill: min height 56 (and never under band hit), padding 8 by 18, centred. Eyebrow pill: 13 uppercase-tracked 0.08em, padding 4 by 10.

**Look per state.**

| State | Text pill | Tap pill |
|---|---|---|
| default | tint face, text step | tint face, 2 inset border-step border, 1 border-step edge; pressed moves 1, edge spent |
| selected | - | selection blue border, edge spent |
| emphasis | brighter (border-step face) | brighter |
| highlight | gold highlight face, gold ink, while the tutor points at it | same |
| correct | - | judged light green tint, green border, tick; no edge |
| wrong | - | judged light red tint, red border, cross; no edge; kept until solved |
| disabled | - | neutral grey |
| attention | ring around any state | ring around any state |

A tap pill holding a stacked fraction rests white with a 2 line 2 border and 1 line 2 edge, body ink; selected = tint lifted L +0.06 chroma x 0.45, 3 base border.
**Menu.** `label` text (up to 160); `tappable` boolean false; `hue` enum (anchored only); `eyebrow` boolean false.
**Cross rules.** `rule:hue-anchored`; `rule:gold-one`.
**Verbs.** tap pill: `tap`, `choose`, `place` (as a dragged option). **Accessibility.** Text pill is plain text; tap pill a button whose name is its label.

### 1.5 option

**Purpose.** An answer the learner chooses; a target of kind option. Two drawn looks, one judging.
**notFor.** A tap on a picture (target); a value on a scale (slider).

**Anatomy.** `choice` (the face), `label`, `letter` (optional), `mark` (corner badge), `outcome`.

**Looks (menu `surface`).**

| surface | Geometry and rest look |
|---|---|
| raised (default) | white face, body ink, body 24 label, 2 inset line 2 outline, 1 line 2 bottom edge, padding 14 by 26, full column width; options in a 2-column grid with a 14 gap; a 28 outcome column beside each |
| box (the option card, used by widgets) | 358 wide (never past its column), min height 48, padding 14, radius 10, 2 line 2 border, white face, ink; label 18/600 line 1.25 centred and wrapping; letter badge (optional) 22 circle (or square radius 6), 12/700, surface 2 face, muted ink; corner mark 26 disc at -12, -12 |

In the widgets' option row (84 high) options are unlettered cards with no panel behind them; a letter appears only where the learner names it in speech.

**Look per state.**

| State | raised | box |
|---|---|---|
| default | as above; hover tint face | hover face L -0.06 |
| selected | tint lifted (L +0.06, chroma x 0.45), 3 inset base (bright violet) border, edge spent (dark: tint face) | border violet base, face violet tint; letter base disc, on-base letter |
| correct | judged green tint, 3 green border, corner tick badge; edge spent | green base border, green tint face, letter green, mark green tick |
| wrong | as correct in red with a cross; stays until the question is solved | as correct in red with a cross |
| revealed | - | green border **dashed**, green tint, mark tick, fades in 600 ms |
| muted | label muted | box keeps its ink; label muted |
| disabled | 2 inset line border, line 2 edge, faint label | after a right answer the board dims the others to disabled |
| attention | ring at width 3 on the group, never on one option | same |

Practice profile **[D5]**: right and revealed options carry no tick; a wrong option shakes once sideways.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| label | text (may hold a stacked fraction or a picture) | up to 160 | - |
| surface | enum | raised, box | raised |
| badge | enum | none, letter, square | none |
| letter | text | 1 character | A |
| right | boolean (author data, never drawn) | - | false |
| picture | media ref | (picture option) | none |

**Cross rules.** `rule:options-fair` (identical rest style and width, parallel form, none singled out, no "all/none of the above"); `rule:option-row-height` (84 slot); `rule:hit-band`; `rule:attention-on-group`.
**Verbs.** `choose`. **Accessibility.** Radio-group semantics; each option named by its label (a picture option by its one-sentence description); verdict announced, never colour alone; letters spoken only where shown.

### 1.6 text

**Purpose.** Every kind of words on the board, one step of the ladder per role, taking the states as one element.
**notFor.** Working that changes line by line (working); a stacked number expression (maths-text); a list or a table.

**Anatomy.** `text`, `term` (heading's eyebrow, definition's term), `highlight` (a run in gold).

**Roles (menu `role`).**

| role | Geometry and look |
|---|---|
| heading | header context: title 36/800, line 1.15, tracking -0.01em, ink, centred; optional eyebrow pill above, 10 gap; with an eyebrow the board's top padding grows to 44; header at most 1/5 of board height |
| statement | 30/500, line 1.3, body ink |
| body | 24/500, line 1.5, body ink; prose left-aligned past two lines, centred column at most 560 wide |
| cue | footer context: 24/600, line 1.35, body ink, centred, **one line** (two at most), in time with narration; stressed words take the gold highlight |
| caption | label 16, weight 600, muted, under its figure |
| aside | key idea: border-step face + 2 inset base border; note: plain surface; definition: term as a pill on a read-only card (tint and border, no edge) |
| numeral | figure 44/800 tabular (a large number 1 to 99) |

Highlighted run: gold highlight face behind the words, gold ink, one or two runs at a time. Text forms (a principle): plain -> anchored (heavier, in the hue) -> highlighted (gold) -> text pill -> tap pill -> definition card; the words never change.

**Look per state.**

| State | Look |
|---|---|
| default | as role |
| emphasis | text-step colour, 800; or gold highlight on the whole |
| selected | 2 base outline offset 8, radius 20 |
| complete | a tick before it, body ink |
| muted | muted ink |
| disabled | faint ink; pills and badges inside go surface 2 |

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| role | enum | heading, statement, body, cue, caption, aside, numeral | body |
| text | text with `[[ ]]` highlight runs | up to 160 | - |
| term | text | up to 160 (eyebrow, definition term) | - |
| aside | enum | key-idea, note, definition | key-idea (role aside) |
| number | integer | 1 to 99 (numeral) | 1 |
| hue | enum | anchored only | none |

**Cross rules.** `rule:cue-one-line`; `rule:footer-not-question` (the cue never repeats or asks the spoken question); `rule:no-stem-voice-led`; `rule:band-words` (Early 8, Middle 20, Upper 28, Senior 38 words; passage 30, none in Early); `rule:min-text`; `rule:contrast-text` 4.5:1.
**Verbs.** none. **Accessibility.** Heading is the board's heading; a highlight is not announced as a separate word; contrast 4.5:1 in both themes.

### 1.7 list

**Purpose.** Short rows: bullets, numbered points, a checklist, steps in order.
**notFor.** Pairs to compare (table); a paragraph (text).

**Anatomy.** `row[i]`, `marker[i]`, `text[i]`.

**Geometry.** Left-aligned always. Row gap 12; marker to text 14; body 24 text. Bulleted: a violet dot. Numbered and stepped: the number on a tinted disc (tint face, text-step numeral). Checklist: a done row has a 28 base disc with a white tick (glyph at 70%); a row left has an open ring.

**Look per state.** As text (1.6); a done checklist row is its own `complete` flag.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | bulleted, numbered, checklist, stepped | bulleted |
| items | text list | 1 to 5 rows, each short | - |
| done | integer list | indexes of done rows (checklist) | none |

**Cross rules.** `rule:list-rows` (1 to 5; objectives 3 or 4); `rule:left-aligned`.
**Verbs.** none. **Accessibility.** A real list; checklist rows announce done or left.

### 1.8 table

**Purpose.** A small grid of values; can fill, sort or find a missing value. Key-value pairs are a two-column table.
**notFor.** A data chart (chart); working.

**Anatomy.** `head[k]`, `cell[i]` (row, column), `total`.

**Geometry.** Radius 16; white face; 2 line 2 outline ring; cells padding 10 by 16; a 1 line rule on top of every body row (horizontal rules only, no zebra, no vertical grid); head 16/800 on surface 2; body 24/500 centred; compared numbers right-aligned and tabular.

**Look per state.** As text; a filled missing value reads in the result hue (blue text) at 700; a sorted column header takes emphasis.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | grid, key-value | grid |
| columns | text list | 1 to 5 | - |
| rows | cell rows | up to 5 body rows **[D15]**, cells match columns | - |
| sortedBy | integer | -1 to 4 | -1 |
| order | enum | descending, ascending | descending |
| rule | list | the missing cells | none |

**Cross rules.** `rule:table-size` (5 x 5) **[D15]**.
**Verbs.** none (sorting and filling are app acts). **Accessibility.** Real table headers; a missing value announced as "blank".

### 1.9 maths-text

**Purpose.** Notation in text: an expression, a stacked fraction, a number with one digit highlighted.
**notFor.** Line-by-line working (working); a fraction model (fraction).

**Anatomy.** `term[i]` (pill), `op[i]`, `num`, `digit[i]`, `dp` (decimal point), `top`, `bottom`, `bar`, `blank[i]`.

**Kinds.**

| kind | Look |
|---|---|
| expression | words as pills (body 24), operators as ink 24/800, gap 10, centred, wrapping; an item "?" becomes a blank, the first in emphasis, the rest muted; any pill can become a tap pill |
| expression as context | written large: figure 44/800, line 1.2, gap 0.45em, ink, operators 0.15em margin; numbers as digit runs (gap 0.08em); each decimal point a dot 0.2em across in the hue's base so place value reads; its blank 1.5em by 1.4em, radius 0.24em |
| fraction | stacked: top over bottom, a 1.5 bar in current colour, 2 padding sides, 4 under the top and over the bottom, line 1.05; a percent writes flat. In a control label it takes the label's size and weight, padding 2 and 3 |
| digits | a number as digit spans; the highlighted digit's neighbours give way 0.14em each side, the digit gets 0.12em padding, radius 0.16em, gold highlight face, gold ink; the gap opens and closes over 340 ms; the digit keeps its size |

**Look per state.** As text; emphasis turns a term or digit gold; muted greys.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | expression, fraction, digits | expression |
| items | list of terms and operators ("?" = blank) | up to about 8 items | - |
| context | boolean | - | false (large figure size) |
| numerator, denominator | integer | 0 to 99, 1 to 99 | 3, 4 |
| number | text of digits | up to 7 digits | - |
| highlight | integer | the digit index | none |

**Cross rules.** `rule:real-notation` (true fraction bar, minus sign, times sign); `rule:one-blank-emphasis`.
**Verbs.** none (a blank inside takes `key` or `place`). **Accessibility.** Read once as one number or one expression; a highlighted digit named ("the hundreds digit, 4"); a fraction read as "3 over 4" or "three quarters" per lesson.

### 1.10 blank

**Purpose.** An empty slot in a line or expression, shown by a "?", filled by typing, the pad, or a dropped pill; judged on its own.
**notFor.** A whole typed answer box with its pad (pad); a story label's unknown (the "?" unknown, section 3.2).

**Anatomy.** `blank`, `value`.

**Geometry.** Min 2.1em wide by 1.55em tall at the line's size, padding 0 by 0.35em, radius 0.32em, 2 border, 800 weight, centred; inside a fraction 3 margin above and below.

**Look per state.**

| State | Look |
|---|---|
| muted (waiting its turn; the rest state) | white face, 2 **dashed** line 2 border, faint "?" |
| emphasis (fill this one now) | white face, 2 solid base border, base "?" |
| attention | the emphasis look + gold ring 3 at offset 4, pulsing twice |
| filled | tint face, no visible border, text-step value |
| correct | 2 correct-mark border, correct tint, correct ink |
| wrong | 2 wrong-mark border, wrong tint, wrong ink |

Only one blank in emphasis at a time.
**Menu.** `answer` text (up to 160; empty = "?"); `value` text (filled at rest when given).
**Cross rules.** `rule:one-blank-emphasis`; `rule:judged-once`.
**Verbs.** `key`, `place`. **Accessibility.** Announced "blank" or "blank, filled 24"; judged state announced.

### 1.11 pad

**Purpose.** A child without a keyboard enters a number in the line: whole, decimal, fraction or mixed. One entry, one verdict.
**notFor.** Free text (an input); a choice (option); a value on a scale (slider).

**Anatomy.** `answer` (the field), `box` (whole: one; fraction: `top`, `bottom`, `bar`; mixed adds `whole`), `callout` (the pad panel), `pointer`, `digit[k]` keys, `decimal` key, `delete` (remove), `put` (put in), `written` (settled answer).

**Geometry, the answer box.**
- Stands in the line at figure size (44/800), tabular, centred.
- Box: min width = larger of 1.35em (59.4 at 44) and the hit size; height same; padding 0 by 0.22em; radius 12; white face; 1 border-step border; no shadow; grows with its digits up to `digits`.
- The field (not the box) carries the gold ring and the verdict, the ring following the box's 12 corners.
- Fraction: boxes one step smaller (0.8 x figure = 35.2); top over bottom, stack gap 6; bar between them 3 tall, radius 2, ink, at least (hit + 12) wide; mixed: whole box beside the stack, centred on the bar, 0.28em gap.

**Geometry, the pad (callout).**
- A white surface panel (dark: the surface), radius 20, padding 8 (bottom 8 + 3 for key edges), a soft lift shadow (violet-tinted: 0 14 30 -12 at 34%, 0 3 8 -3 at 16%; dark black at 60% and 40%).
- Pointer: a square 16.1 (inner gap x 1.15) turned 45 degrees, in the panel colour, its centre on the panel's side, pointing at the box. The panel stands 16.1 from the box.
- Keys: a 6-column grid, gap 8; every key = the hit size (44 minimum, 56 in Early and Middle **[D12]**), radius 12.
  - Whole: row 1 = 1 2 3 4 5 6; row 2 = 7 8 9 0, remove, put in.
  - Decimal: row 1 = 1 to 6; row 2 = 7 8 9 0, decimal, remove; row 3 = put in, one key the full width.
  - Panel width at 44 keys: 6 x 44 + 5 x 8 + 16 = 320; at 56: 392.
- Digit key: neutral face oklch(96% .022 295), ink digit 26/800 tabular, 1 inner ring oklch(88% .035 295) (dark 46% .08 295), 3 bottom edge in neutral edge. Decimal key's dot at 34.
- Remove: wrong tint face, wrong ink, edge oklch(80% .1 25), ring oklch(86% .07 25) (dark: edge 22% .06 25, ring 42% .09 25). A cross icon.
- Put in: correct tint face, correct ink, edge oklch(78% .12 145), ring oklch(85% .09 145) (dark: 22% .05 145, 42% .09 145). A tick icon. These say what the key does, not a judgement.
- Pressed key: moves down 3, edge spent; no hover look.
- Placement: right of the box; else left; slid up or down to stay inside the board with its pointer still on the box; else above; else below.

**Behaviour.**
- Tapping the box opens the pad; tapping it again closes it; a tap anywhere else closes it unchanged. The box takes no emphasis while typing; remove and put in coming alive say it is live.
- A digit past `digits` is refused: the blocked sound, the box shakes (3, once). One decimal point per box; a decimal typed first reads "0.".
- Remove and put in are disabled while the box is empty.
- Put in writes the box, closes the pad (fraction: moves to the next empty box and opens there, top then bottom, no tap between; put in on an untouched box moves on and judges nothing).
- Reopening a filled box: it opens holding its number; the first digit typed replaces it; remove edits.
- Keyboard: a digit on the box opens and keys; Backspace removes; Enter puts in; Escape closes.
- **Judging (Learn) [D5]:** there is no Check. What the pad puts in is the answer, judged as it lands: whole when put in (or as soon as it holds as many digits as the answer, when the answer is given); fraction when its last empty box is put in (its boxes full). Right: the right sound, the pad closes, the box settles (inert). Wrong: the wrong sound, the box shakes, the pad stays open, the next digit replaces the number. Once judged, put in is disabled until a digit is typed, so one number is never judged twice.
- Practice profile: a Check button beside the box; Check judges; with a fraction box still empty, Check moves focus there; a tapped red box turns white again.
- Not enabled: the box reads as a surface; an open pad drawn while not enabled (the tutor speaking) goes grey: panel line colour, keys surface 2 with faint labels and line edges, pointer line colour.
- Written: the settled answer as plain digits (or a plain stacked fraction, bar 3) in correct ink, no box.
- The app may open the pad as the asking line starts, so it is open while the tutor speaks, and may key an answer in (each box takes emphasis, digits written one tick at a time).

**Look per state (box and field).**

| State | Look |
|---|---|
| default | white box, 1 border-step border |
| attention | gold ring on the field, following the box corners; the box's own shadow off |
| emphasis (fraction box being keyed) | 3 base border |
| correct | correct tint, correct-mark border, correct ink; inert |
| wrong | wrong tint, wrong-mark border, wrong ink, shake; still tappable |
| disabled | surface 2, faint |

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| mode | enum | whole, decimal, fraction, mixed | whole |
| digits | integer | 1 to 6 (per box; digits only) | 4 |
| answer | text | a number (decimal allowed), or "n/d", or "w n/d" | none (judging stays with the board) |
| equivalent | boolean | fraction: any equal fraction counts | false |
| padOpen | boolean | drawn open (a still, a tutor demo) | false |
| written | boolean | - | false |
| enabled | boolean | - | true |

**Cross rules.** `rule:hit-band` (keys); `rule:pad-inside-board`; `rule:judged-once`; `rule:no-check-learn` **[D5]**; `rule:step-always-ends`.
**Verbs.** `key`. **Accessibility.** The box is a text field with an accessible name from the asking line; keys are buttons named "1" ... "remove", "put in", "decimal point"; refusal announced; verdict announced.

### 1.12 callout

**Purpose.** One short aside beside what it serves: a fact, a pointer label on a part, or a claim someone in the story makes.
**notFor.** The working itself; the question; a definition (text aside).

**Kinds.**

| kind | Anatomy | Geometry and look |
|---|---|---|
| fact | `fact` | inline, padding 3 by 10, radius 8, fact tint face, fact ink, 2 **dotted** fact-line border, label 16/700 line 1.35, one line, gap 6; stands beside the line it serves; enters with a Flash; stays only while needed |
| pointer (pop-up) | `label`, `tail` | solid base face, on-base text 16/800 line 1.2, padding 6 by 12, radius 8, one line; a tail: a 7 triangle under the label, 16 in from its left, pointing at the part it marks |
| claim | `claim`, `who`, `badge` | white surface, 2 border in the claim role's base, column with 4 gap, the speaker line at 0.8em muted; a "?" badge: 26 disc at -12, -12, base face, on-base "?" 15/800. Never written into the working, never struck through |

**Look per state.**

| State | fact | pointer | claim |
|---|---|---|---|
| default | as above | as above | "?" badge |
| emphasis | fact strong tint, fact-edge dots, 800 | - | gold ring around |
| muted | surface 2, muted-edge dots, muted ink | greys | greys |
| tappable | dots + a solid 2 fact-edge bottom edge; pressed moves 2 | - | - |
| correct, wrong | - | - | border in mark hue, badge becomes tick or cross; stays marked while later evidence builds |

Claim role colour: the status quo draws the claim in the Attention role (gold border and badge). **[D3]** gold is "look now" only, so the claim's rest border needs a non-gold hue (proposal: the speaker's referent hue, else violet); it takes the gold ring only on the step it is looked at. Flag for the human.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | fact, pointer, claim | fact |
| text | text | fact and claim: one short line (up to 160, one line); pointer: up to 24 | - |
| who | text | claim speaker | - |
| target | part reference | pointer: the part it marks | - |
| tappable | boolean | fact only | false |

**Cross rules.** `rule:one-callout` (one per board); `rule:fact-tint-fixed` (teal whatever the board's hues); `rule:claim-never-struck`.
**Verbs.** fact tappable: `tap`. Claim: judged through an option choice, not tapped. **Accessibility.** Fact read as "fact: ..."; pointer label tied to its part; claim read with its speaker and verdict.

### 1.13 media

**Purpose.** A picture or video in a fixed box, keeping the information.
**notFor.** A drawn model (use the model); decoration that competes with the maths.

**Anatomy.** `frame`, `image`, `caption`.

**Geometry.** Ratios 16:9 (default), 4:3, 1:1, 3:4, circle (1:1 for a face or object). Height caps: one 200; two or three 150; four or more 120. Radius 16; no border, no shadow. Crop to fill only when nothing needed is lost; otherwise fit whole. Caption below (text caption). An overlaid caption sits on an opaque local surface. A comparison uses equal ratio and height.

**Look per state.** muted: rest opacity; disabled: faded to grey; selected: 2 base outline.
**Menu.** `src` asset ref; `ratio` enum 16:9, 4:3, 1:1, 3:4, circle (16:9); `fit` enum cover, contain (contain); `caption` text; `alt` text (required, one sentence).
**Cross rules.** `rule:media-height`; `rule:media-equal-compare`; `rule:approved-assets` (people from approved assets; natural skin never recoloured); `rule:illustration-flat` (two tones per form, at most four board hues, no texture or gradient).
**Verbs.** none (a picture option is an option). **Accessibility.** One-sentence description naming the answer-bearing content; decorative art hidden.

### 1.14 target

**Purpose.** A layer of things to tap over a drawing, each with a kind and a state as data, so one painter and one judge serve all.
**notFor.** A lettered answer (option); a region of the board not on a drawing; a model's own shade or cut gestures.

**Anatomy.** `target[i]` with `kind`, `place`, `state`; a `disc` (thing), `ring` and `dot` (point), `band`, `line`, `run` (line), `face` (zone).

**Geometry (model units, the drawing's own; frame usually 440 x 280).**

| kind | Minimum and look at rest |
|---|---|
| point | a dot 7 across in a ring 14 across; tap disc 44 across (never under the band hit size after scale) |
| line | at least 60 long; tap band 44 across (22 each side); a visible band 14 wide |
| zone | rect, circle, ellipse, polygon or path; at least 28 each way **and** the band hit size after scale **[D12]**; opens from base, top, start, end or its centre |
| thing | a disc 40 to 120 across over the thing; see-through over a model's own art |

A layer holds 1 to 24 targets; at most 12 points or 12 zones.

**Look per state (Practice profile drawings; Learn uses the drawing's own parts and marks).**

| State | zone | thing disc | point | line |
|---|---|---|---|---|
| default | tint at 60%, base 1.6 dashed 4 3 | tint at 60%, base 1.5 dashed 4 3 (over art: tint at 22%) | ring base 1.3, dot in edge step | band tint 14 wide at 60%; line base 3 dashed 6 5 |
| hover / pressed | full tint / border step at 60% on tint; face scales to 0.92 while held | same | ring fills tint | band border step, full |
| selected | border-step face, base 2.5 solid | border-step face, base 2.5 solid | ring and dot grow 1.55 x with a pop; ring border step, 1.5 | a 7 run in base sweeps along the line over 450 ms |
| correct | border-step face in green, base 2.5; no tick on a zone | tint + base 2.5 in green | grown, ring border step, dot base, green | line 7 solid green; band gone |
| wrong | as correct in red; cross on a red disc at top right; shakes once | same | same | same |
| revealed | green tint, base 3 dashed 7 5, fades in 600 ms | green, 2.5 dashed 5 4 | green, ring 1.5 dashed 2.4 1.6 | green 7 dashed 8 6 |
| muted | no fill | - | - | band gone |
| disabled | no fill, line 2 at 1.6 solid | no fill, line 2 at 1.5 solid | ring line 2, dot muted | line 2 solid |

Practice: all targets are violet, whatever the drawing's hue; right and wrong keep the board's ladder at 145 and 25. A model part armed as a target keeps the model's own outline at rest, right, wrong and locked; only its fill changes.

**Learn (base) behaviour.** The first cue: a scrim with a hole on the target(s), once; the 56 hand (section 3.5) taps the first target. A judged part gets the tick or cross beside it (stage mark), wiggling until the hold ends. Items in a run step at the stagger (70 ms).
**Practice profile [D5].** No scrim; every target pulses (opacity 1 -> 0.35 -> 1 over 900 ms, twice); the 47.6 hand on screen 3.8 s, at 0.5 s and again at 11 s, silent, stopping at the first touch; wrong = corner cross disc, one shake; picked = selected, let go = default; revealed allowed on a figure target (Learn refuses it).
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | point, line, zone, thing | zone |
| targets | list of geometry | 1 to 24; points or zones at most 12 | - |
| from | enum (zone) | base, top, start, end, centre | base |
| labels | text list | one per target (screen reader) | required |
| states | state list | by place | all default |
| box | [x, y, w, h] | the drawing's frame | 0 0 440 280 |

**Cross rules.** `rule:target-count`; `rule:target-size` (all four kinds); `rule:hit-band`; `rule:revealed-practice-only`; `rule:wrong-not-colour-alone`; `rule:one-pick-kind` (a model takes one kind of tap).
**Verbs.** `tap`, `pick`. **Accessibility.** Each target a button named by its label; keyboard order = reading order; focus ring on the point's own ring, not a box round the tap disc.

### 1.15 slider

**Purpose.** A value chosen on a scale by dragging; one readout setting covers the five old variants.
**notFor.** A value stepped by plus and minus (counter); a number on a number line (number-line).

**Anatomy.** `rail`, `fill`, `thumb`, `notch[k]`, `stop-label[k]`, `readout` (bubble or counter).

**Geometry.** Max width 480; padding 42 top (20 with object readout), 20 sides, 32 bottom. Rail 16 tall, pill, track tint (93% .06 of the hue; dark 30% .05). Fill: base. Thumb 40 circle, thumb face with a 4 thumb-edge under it, sitting centred (raised 2); pressed: sinks 2, edge 2. Hit band: full width plus 20 each side, 44 tall (band hit size). Notches 2 wide x 16 tall, notch colour 72% .10 (passed 80% .12). Stop labels 16/700 body, 28 under the rail, centred on their stops. Readout bubble over the thumb: 16/800 on base, on-base text, radius 12, padding 6 by 12, a 6 tail, bottom 38 above the rail.

**Look per state.**

| State | Look |
|---|---|
| default | as above |
| emphasis | thumb ring in base |
| attention | gold ring on the thumb |
| muted | greys, still drags |
| disabled | rail surface 2, fill line 2, thumb surface 2 with a 3 line 2 edge, bubble surface 2 ink |

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| min, max | number | -100 to 100, min below max | 0, 6 |
| step | number | 0.01 to 100 | 1 |
| value | number | in range and on a step | 3 |
| readout | enum | object, bubble, labels, counter | bubble |
| notches | boolean | 1 to 12 equal intervals | false |
| label | text | up to 160 | "Value" |

**Cross rules.** `rule:slider-range`; `rule:slider-marks` (more than 12 intervals: no notches, use a counter readout); `rule:one-readout` (labels and counter never together; no counter when the object shows the value); labelled stops equally spaced.
**Verbs.** `slide`. **Accessibility.** A range input with name, value text and unit; arrow keys step.

### 1.16 counter

**Purpose.** A value stepped up and down by plus and minus.
**notFor.** A value dragged on a scale (slider).

**Anatomy.** `minus`, `value`, `plus`, `group` (held only).

**Geometry.** Row with 14 gaps. Value box: min 96 wide x 72 tall, padding 0 by 12, radius 20, value tint face (88% .155 of the hue; dark 34% .10), text step, figure 44/800 tabular. Step buttons: at least 56 x 56 (band hit), padding 0, 5 bottom edge, tint face with a border-step edge (a secondary button); glyphs: bars 22 x 4 (minus) and plus a 4 x 22 bar, radius 2. Held: the whole on a group surface (lighter tint), step buttons with white faces.

**Look per state.** As buttons for the steps; a step at its bound is disabled; attention rings the group.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| min, max | integer | -999 to 999, min below max | 0, 20 |
| value | integer | in range | 4 |
| held | boolean | - | false |

**Cross rules.** `rule:counter-range`; `rule:hit-band`.
**Verbs.** `step`. **Accessibility.** Spin-button semantics; the value announced on change.

### 1.17 toggle

**Purpose.** A switch on or off.
**notFor.** A choice among answers (option).

**Anatomy.** `switch`, `track`, `knob`, `label`.

**Geometry.** Hit at least the band size; track 44 x 24, pill, border-step face (on: base); knob 20 circle, thumb face with a 4 thumb-edge, 2 from the left (on: 22); pressed: knob sinks 4, edge spent; label ink, 14 gap.

**Look per state.** As button states; disabled surface 2 track, faint label.
**Menu.** `label` text; `checked` boolean false.
**Cross rules.** `rule:hit-band`. **Verbs.** `toggle`. **Accessibility.** Switch role, checked state announced.

### 1.18 arrange

**Purpose.** Things the learner moves: placed onto slots or a model part, sorted into bins, put in order, or matched across two columns.
**notFor.** One choice (option); a tap on a picture (target).

**Anatomy.** `option[i]` (a tap pill, the thing moved), `target[k]` (slot, bin or right-hand item), `tray`, `link[k]` (match), `card[i]` (order), `check` (practice).

**Kinds.**

| kind | Look |
|---|---|
| place | tap pills in a tray; slots are blanks (muted dashed until their turn); a drop onto a model names the part kind (cell by default) |
| sort | tap pills into labelled bins (group surfaces), sub-labels optional |
| order | cards (surface card look) in a column; dragged card lifts (shadow 0 10 22 at 22% ink; dark black at 50%) |
| match | two columns of 1 to 4 items each, links drawn base 2.5 between them; the right column may show as text or as a bar |

**Behaviour.** A refused drop shakes, pauses and goes home; its wrong mark stays until the question is solved. A placed item snaps (48 snap distance).
**Look per state.** Items take the tap-pill states; slots take the blank states.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | place, sort, order, match | place |
| options | text list | 1 to 4 per column (match); short | - |
| targets | text list | 1 to 4 | - |
| assignment | pairs | names existing options and targets | none |
| onto | part reference | place on a model: the part kind | cell |

**Cross rules.** `rule:arrange-assign` (assignments name real items); `rule:hit-band`; `rule:judged-once`.
**Verbs.** `place`, `sort`, `order`, `match` (each with a keyboard path: pick then place). **Accessibility.** Every drag has a tap-to-pick, tap-to-place path; moves announced.

### 1.19 card-turn

**Purpose.** A card the learner turns: two faces of one idea (flip), or an answer hidden until they commit (reveal).
**notFor.** A choice among options (option).

**Anatomy.** `card`, `face[front]`, `face[back]`, `cover`, `half[k]` (doors), `content`.

**Geometry.** Flip: 220 x 260, radius 16, perspective 900; face tint with a 2 border-step inset and a 4 card edge; front at figure 44/800; back at label 16/700, centred column with 12 gap and an optional model 170 wide; padding 12; turns on the y axis (or x). Reveal: 230 x 220, tint, 2 border-step inset, 4 card edge; answer at title 36/800, detail 16/700 muted, gap 6; cover the same size as the card in base with on-base title text; cover slides, or opens as two doors with a 1 edge-colour seam.

**Look per state.**

| State | Look on the face |
|---|---|
| emphasis | border-step face, 2 base inset, 4 edge-step edge |
| selected | 3 selection-blue inset, 1 selection edge |
| muted | line 2 face, ink text, 4 muted edge |
| disabled | surface 2 face, faint text, 2 line inset, 4 line 2 edge |
| complete | 3 base inset + 26 tick badge in base |
| correct, wrong | 3 inset in mark hue + 26 badge (tick or cross) |

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| kind | enum | flip, reveal | flip |
| front, back | text | 24 characters each | "3/4", "3 of 4 equal parts" |
| side | enum | front, back | front |
| axis | enum | y, x | y |
| answer, detail | text | 24 characters | - |
| cover | enum | slide, doors | slide |

**Cross rules.** `rule:card-face-short` (24 characters); `rule:reveal-after-commit`.
**Verbs.** `flip`, `commit`. **Accessibility.** A button "turn the card"; the hidden face is not read until shown.

---

## 2. Domain components (tier 2, tuned)

Shared drawing rules for every model:
- Geometry is derived from values; state never changes geometry or values.
- Strokes default to the hue's base (2 wide on frames, 2.5 geometry, 1.5 cells); quiet states (muted, disabled) draw strokes muted and faces surface 2.
- Helper lines body 2. Text in a model: 16/700 ink unless stated; never under 12 after scale.
- Shaded part = border-step face of the hue; unshaded part = surface (white).
- A model never paints its own states: it addresses parts and the base paints them **[D1]**.
- Equal partitions are truly equal; "Not to scale" only on schematic geometry, never data.
- Static vertices have no dot unless named or counted.
- Each informative model has a one-sentence description naming what bears the answer.

### 2.1 fraction

**Purpose.** Fractions as equal parts of a whole: cut, shaded, assembled, compared; the hundred grid for per cents and decimals.
**notFor.** A bar model of unknown quantities (tape); folding paper (sheet); a fraction as a point on a line (number-line).

**Anatomy.** `whole[q]`, `cell[i]` (a part, numbered whole by whole from the left), `piece[i]` (loose), `score` (cut lines), `label[i]`, `count`, `slot`, `ghost`, `laid`; grid adds `rule`, `share[k]`, `readout`, `chip`.

**Variants and geometry (440 x 280 space).**

| variant | Geometry |
|---|---|
| bar | one whole = 400 x 80 at (20, 95); a part = 400 / (denominator x wholes) wide; cell edges 1.5, whole outline 3; parted pieces stand apart by min(12, 40 / (n - 1)). Past one whole: stacked wholes, each 400 wide, heights 80 (2 wholes), 58 (3), 41 (4), 8 apart, centred vertically; or in a row (lay row): up to 6 wholes side by side, 12 apart (0 when joined), each (400 - 12(W - 1)) / W wide and 80 tall. Square: one whole as a 216 x 216 square at (112, 22), parts as strips |
| circle | one whole radius 82 centred (220, 126); radius 112 at (170, 128) when shadeable; past one whole, circles side by side, 12 apart, radius up to 92, centre y 108; sectors run clockwise from the top |
| set | 1 to 12 objects in a set, shaded by the count |
| grid | up to 30 cells; hundred: 10 x 10, cell pitch 24 (240 square) at (16, 20); several wholes under one another side by side with a 14 gap, pitch shrinking to fit 420; counted by column (default) or row; ruled to hundredths, tenths (ten runs) or uncut until ruled; shares (up to 4 runs of cells in their own hues) with a legend |
| shape | one whole from given paths: outline, up to 48 pieces, cut lines level by level (0 = printed groove); a piece lifted out and put back; decor; slots beside it that gather the parts taken |

Materials: a food or paper picture as the face of every part (plain, paper, card, chocolate, pizza, cake, chapati, roti, chikki, dhokla, barfi), full strength where shaded, receding where not (`unshaded`: faded, empty, hidden). Hidden: a whole stands as its dashed outline, filled piece by piece.

**Look per state.** Whole and parts as model parts (0.6); selected = light tint and bright outline; emphasis = stronger stroke; correct, wrong = whole outline at 3 in the mark ladder + mark beside; complete = outline body ink.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| variant | enum | bar, circle, set, grid, shape | bar |
| numerator | integer | 0 to 96 (bar, circle), 0 to 48 (set), 0 to 400 (grid, shape) | 3 |
| denominator | integer | bar 1 to 24 (fine strip to 100), circle 2 to 24 (teaching: 2, 3, 4, 5, 6, 8, 10, 12), set 1 to 12, grid up to 30 or 100 (hundred), shape = pieces | 4 |
| wholes | integer | 1 to 6 (4 when stacked) | 1 |
| lay | enum (bar) | stack, row | stack |
| shaded | list | parts by place, or {row, from, n} | first numerator parts |
| shadeable | boolean | - | false |
| pickParts | boolean | not with shadeable | false |
| parted, whole, cuts, scored | boolean, list | only one whole cut | false |
| unshaded | enum | faded, empty, hidden | faded |
| loose | boolean | needs shaded parts | false |
| material | enum or picture | see above | plain |
| hue | enum | none, teal, pink, orange, grape, azure, gold, cocoa, apple | none |
| hues | list | by part, at most three tints | none |
| names | text list | by part, up to 14 letters, must fit its part | none |
| count | boolean | - | true |
| hundred, ruled, legend, shares, readouts, fill | grid only | ruled: hundredths, tenths, none; shares up to 4; fill column, row | false, hundredths, true |
| heads, ends, spans, fits | bar marks | 1 head per whole and 2 ends, each 24 letters; up to 6 spans; up to 3 fits | none |

**Cross rules.** `rule:fraction-wholes`; `rule:fraction-parts`; `rule:cut-one-whole`; `rule:part-pick-alone`; `rule:part-size-hit` (a tapped part, 400 / (d x wholes) wide, reaches the band hit size after scale); `rule:name-fits` (words never shrink; numbers never under 12); `rule:tint-law` (at most three part tints + the whole's hue); `rule:grid-30`; `rule:hundred-ruled`; `rule:one-scale` (compared wholes the same size).
**Verbs.** `shade`, `cut`, `pick`, `tap` (as zones), `count`. **Accessibility.** "A bar in 4 equal parts, 3 shaded"; each part a zone named by place and fraction.

### 2.2 number-line

**Purpose.** Numbers placed on a line: a point and its hops, an interval, ticks as wholes, decimals, fractions, mixed numbers or per cents.
**notFor.** A fraction model's own line inside a fraction (use this one); a coordinate plane (graph).

**Anatomy.** `axis`, `whole[w]` (`whole-tick`, `number`), `split[i]` (part ticks), `tick-label[i]`, `mark[i]`, `token` (the point), `token-label`, `trail[k]` (a hop arc), `trail-label[k]`, `placed`, `piece`, `reading`.

**Geometry.**
- Parts line, figure frame 440 x 300: axis from x 30 to 410 at y 150, body 2. Wide frame (**the wide frame**) 760 x 180 (the line alone, drawn 1:1 in the question model slot): axis x 30 to 730 at y 150.
- Whole ticks: 28 tall (14 each side), muted 1.5; the 0 tick heavier, body 2.5. With divisions below: ticks hang 20 below the line.
- Whole numbers: 18 px, ink, weight 700 (0 at 800), centred 40 under the line (or 24 over it with wholes above).
- Part ticks once split: 16 tall (8 each side), hue base 2, round caps; fraction labels under the line, stacked.
- Point (token) and marks: a plain dot radius 10, the hue's base, no rim; the point's label 26 above. A pin is the alternative marker.
- Hop arcs (trails): base 2.5, round caps, rising to a lift of half the span clamped 28 to 60 (a leap of more than one part: 0.35 x span clamped 48 to 60); label 15 px at the apex or where it lands; solid or dashed; arc or arrow head.
- Other lines (whole numbers, decimal): plotted 50 to 750 across their frame.
- Marks carry hue; ticks and numbers stay neutral. A highlight stretch is the gold highlight; a selected segment tint with a 2 selection-blue edge.

**Look per state.** muted: ticks line 2, numbers muted, point faint; excluded point: white face with a 2.5 base ring; attention: gold ring 3 swelling to 5, twice.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| set | enum | integers, whole, decimal | integers |
| min, max | integer | any, min below max; a parts line at most 100 wholes | -3, 6 |
| parts | integer | 0 to 12 (0 = a plain line) | 0 |
| split | boolean | - | false |
| ticks | enum | decimal, fraction, percent, mixed | decimal |
| step | number | a decimal line: a whole number of steps, at most 10 | 0 (auto 1, 2, 5, 10) |
| value | number | inside the range | 2 |
| point, valueLabel | boolean | - | true, true |
| marker | enum | dot, pin | dot |
| marks, hues, markLabels | lists | one hue and one label per mark at most | none |
| trails | list of {from, to, label} | on the line | none |
| hop | enum | arc, arrow | arc |
| hopLine | enum | solid, dashed | solid |
| frame | enum | figure, wide | figure |
| divisions | enum | across, below | across |
| wholes | enum | above, below | above |
| place, placed | boolean, integer | a placed point is one of the marks | false, -1 |
| levels, zoomed | integer, boolean | 1 to 3 zoom levels (decimal) | 1 |

**Cross rules.** `rule:nl-marks-in-range`; `rule:nl-fraction-marks` (at most 12 marks on the figure frame, 24 wide); `rule:nl-wide-frame` (line alone: no piece, no readings); `rule:nl-parts-only`; `rule:nl-one-hue-label`; `rule:marks-hue-ticks-neutral`.
**Verbs.** `hop`, `tap` (place a point), `pick` (a segment). **Accessibility.** "Number line from 0 to 2, each whole in 4 equal parts"; the point announced by value.

### 2.3 counting

**Purpose.** Counting and equal groups: counters (loose or stacked, paired), and a collection of things drawn as themselves, dealt into equal groups with what is left over, or ringed in place.
**notFor.** Fractions of a whole (fraction); square and triangular numbers as dots (dot-field).

**Anatomy.** `thing[i]`, `group[k]`, `holder[k]` (`holder-body`, `holder-count`, `holder-label`), `pile`, `remainder` ("n left over"), `way-ring`, `dot[i]`, `join[k]`, `container`, `parting`, `count`, `label`, `share-name[k]`.

**Variants.**

| variant | Geometry and look |
|---|---|
| counters | 0 to 20 counters (or cubes, cards), arranged or scattered; ten stack into a ten; paired two by two, an odd one ringed as left over |
| groups | a collection of up to 24 things in its own drawing; width 160 to 430 (default 430); thing pitch 66 by default, 24 at least (it comes down to fit a given height; nothing else shrinks); things stand in a pile, scattered, in their own rows (1 to 6 rows of 1 to 10) or in printed holders; dealt into up to 6 columns (equal groups), with the leftovers kept ringed in the pile and labelled "n left over"; ringed in place (rows, columns, blocks or named groups); holders checked; dots joined into lines that part the collection; a share name (1/G as a stacked fraction) 18 under each ring, a 44 band added for it |

Container (rows only): a box, tray, card, crate (stroke 2.5; crate 4) or dashed ring (muted 1, dashed 4 5, radius 16; boxes radius 8), filled surface 2 (card: surface); parting lines muted 2.
**Look per state.** A lit group takes emphasis (border-step faces); a shaded thing takes the hue's border step; checked holder takes complete; judged as a set (exactly one dealt group shaded), marks beside the group.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| variant | enum | counters, groups | groups |
| count | integer (counters) | 0 to 20 | 7 |
| stacked, paired | boolean | paired only unstacked | false |
| groups | integer | rings: 1 to 4; columns: 1 to 6 | 2 |
| perGroup | integer | rings: 1 to 5; columns: 1 to 8 | 3 |
| left | integer | 0 to 5; total with leftovers at most 24 (rings 20) | 0 |
| arrange | enum | ring, columns | ring |
| start | enum | pile, scatter, rows, holders | pile |
| dealt | boolean | - | true |
| thing | enum | counter, dot, laddoo, rasgulla, ball, marble, bead, bangle, button, cookie, roti, face, diya, candle, kite, balloon, flower, star, pot, egg, mango, guava, lemon, banana, shell, toffee, pencil, eraser, samosa, katli, barfi, idli, bottle, sheet, soldier, chair, chocolate, hat, marigold | counter |
| holder | enum | packet, basket, plate, box, tray, pair, ring, none | box |
| container | enum | none, box, tray, card, crate, ring (rows only) | none |
| ringed | enum | none, rows, cols, blocks, groups | none |
| shaded, shadeable | list, boolean | - | none, false |
| lit | integer | -1 or a group | -1 |
| pitch, width, fitHeight | integer | 24 to 66; 160 to 430; 0 to 2000 | 66, 430, 0 |
| shareNames, counts, sentence | boolean | - | false, false, true |

**Cross rules.** `rule:groups-ring-size`; `rule:collection-size` (24); `rule:collection-start` (rows, container, label, rings need start rows); `rule:holders-on-rows`; `rule:join-two-dots`; `rule:one-pick-kind`.
**Verbs.** `shade`, `pick` (a holder or thing), `tap` (things as targets), `draw-line` (join dots), `count`. **Accessibility.** "12 cookies dealt into 3 groups of 4"; each thing named by group and place.

### 2.4 tape (part-whole)

**Purpose.** A whole split into parts, one of them unknown; two tapes compared; a double scale (amount above, per cent below).
**notFor.** Equal parts of one whole shaded (fraction bar).

**Anatomy.** `bar[i]` (each part; `unknown` on the asked part), `value[i]`, `brace`, `total` (`difference` on a comparison).

**Geometry (440 x 280).**
- Part-whole: one tape from x 60, total length 320 (or parts x unitSize), 56 tall at y 90; each part a tint face with a 1.5 base edge; value 24 px centred in its part at y 125 ("?" on the unknown); a square bracket under the whole at y 180 with 8 end ticks up, body 2; "n in total" label 16/700 at y 218.
- Comparison: two tapes 56 tall at y 65 and 135, one scale; a bracket under the difference at y 222, label "n difference" at y 255.
- Bar models (several bars): 1 bar on part-whole, 2 to 6 on comparison, each 1 to 12 equal parts, name before, note after (24 letters), up to 3 braces under runs of parts.

**Look per state.** Parts as model parts; the unknown part may take emphasis; the found value fills its "?" in the result hue.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| variant | enum | part-whole, comparison, double-scale | part-whole |
| parts | number list | 1 to 6 positive parts | 3, 3, 3, 3 |
| unknownIndex | integer | -1 or a part index | 3 |
| a, b | number (comparison) | positive | - |
| unitSize | number | 0 to 1000 (0 = fit 320) | 0 |
| bars | list | as above | none |
| hue | enum | anchored | none |

**Cross rules.** `rule:tape-compare-unit` (compared tapes share unitSize); `rule:tape-parts`; `rule:tape-bars`.
**Verbs.** `tap` (a part), `pick`. **Accessibility.** "A whole of 12 in 4 parts; one part unknown".

### 2.5 sequence strip

**Purpose.** A number sequence and how it goes on: terms in boxes, blanks for the next ones, the step on an arc between terms, a growing step, a term from the two before, a rule tried on the terms or the steps.
**notFor.** A hop on a number line; one sum written once (working); dots built and counted (dot-field).

**Anatomy.** `sequence`, `term[i]` (box), `blank[i]`, `arc[i]` (jump i from box i - 1 to box i), `trail`, `trail-label`, `list` (the plain comma list before spreading), `rule`, `rule-slot[k]`, `rule-number[i]`, `sum`, `sum-line[k]`.

**Geometry (the board, 924 x 519.75).**
- Box: height = title x 1.2 + 2 x 8 + 2 x 2 = 63.2; width = the larger of the hit size and (widest term's digits in ch + 2 x 14 + 2 x 2), plus 1; **every box in a row one width**; radius 12; text title 36, weight 800 (resting terms 500 per the kit look), tabular.
- Row centre line: y 190 (a step), 235 (a growing step), 170 (two before), 150 (a rule), 60 (sums). Boxes spread across the board less 34 each side, at most 1.5 touch targets apart. Up to 8 boxes.
- Blank box: 2 dashed line 2 border, white face, faint "?". A box is drawn only when its number comes.
- Resting hued box: the hue's lightest tint (94% .035) with text at 42% .15, no edge. Gold (the one thing now): gold highlight face (95.5% .075 95), gold ink (32% .07 90). The pair pulled out for a sum: one stop deeper (88% .07). Muted box: quiet violet (96% .008 295), faint text, no edge **[D17: raise text to the 4.5:1 floor]**. A written box with no hue: white, 2 line 2 border, ink.
- Arcs: violet, Canvas's one arc at 1.5 x weight, over the boxes; step label ("+ 2", "x 2") at the apex; the gold passes along one lit box at a time.
- Rule line: body 24, centre at y 225, slots as blanks, the first in gold for the learner; the rule's numbers as chips (min hit wide, radius 12, 2 base border, tint face, body 24); a verdict on a rule number = the chip in the mark hue's ladder. A docked pad (59 wide column) at the right with room kept.
- Sums: lines at the terms' size, operators muted, addends in violet ink at 800 (42% .15), the sum in a box-sized surface; the new term gold on a pill with an 8 halo; sums drop box by box into a new blue row.

**Look per state.** Boxes take blank and surface states; settle returns boxes to violet.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| terms | integer list | 1 to 8 terms, each 0 to 9999999 | 1, 3, 5, 7, 9, 11 |
| shown | integer | 0 to 8 | 4 |
| op | enum | +, x | + |
| rise | integer | 0 to 9 (how much the step grows) | 0 |
| two | boolean | a term made from the two before | false |
| list | boolean | terms first as a plain list, then spread | false |
| rule | [start, add] | two whole numbers | none |
| ruleOn | enum | terms, steps | terms |
| hue | enum | violet, blue, orange, teal, pink, grape, gold, azure | violet |
| written | boolean | - | true |

**Cross rules.** `rule:seq-terms` (1 to 8, 7 digits); `rule:seq-one-width`; `rule:seq-multiply`; `rule:seq-made-sum`; `rule:seq-rule-tested-once`; `rule:gold-one` (reviewed exceptions: a step's arc and its box may be gold together) **[D3]**.
**Verbs.** `key` (a typed term in its own blank, via pad), `choose` (the rule holds or not). **Accessibility.** "Sequence: 1, 3, 5, 7, blank"; each arc read as "plus 2".

### 2.6 dot-field

**Purpose.** Square and triangular numbers as countable dots; a growing picture (each picture the last plus a new part).
**notFor.** Area tiles (area-array); a plain count of objects (counting).

**Anatomy.** `field`, `dot[c, r]`, `stage`, `labels`, `number`, `count`, `sum`, `outline`, `cuts`, `stair`, `triangle[k]`; growing adds `shell`, `face`, `growing`, `blank`.

**Variants.**

| variant | Geometry and look |
|---|---|
| square | n x n round dots on a square pitch, 0 to 12 a side, counted from the bottom-left dot; the pitch planned for the side it will reach (`plan`), so nothing shrinks; kept at its middle, gliding once before each step; grown by Ls (the newest L in the action role), split, cut on a staircase into two triangles (two hues: lower-left first), turned on its corner |
| triangle | 1 to 6 triangles, each 1 to 8 rows, left-aligned, bottoms on one line; built a row at a time; two fitted into a square |
| growing | on the whole board (924 x 520): 2 to 8 pictures over a strip of boxes (sequence strip look), or an L-cut square 2 to 7 a side; shapes two-rows, triangle, dot-square, tile-square, hexagon, stacked-triangles, dot-pyramid, cube, l-cut; old part grey, new part gold with its count on the strip's arc; the picture settles in the hue of its numbers (squares violet, odd azure, ...) |

Colour grammar: resting dots violet, the one new part gold, old parts grey; at most one gold thing per frame (reviewed exception: the new part, its count and its arc together).
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| variant | enum | square, triangle, growing | square |
| n | integer | 0 to 12 | 4 |
| plan | integer | the side or rows it will reach (12 / 8) | 0 (= n) |
| rows | integer list | triangle: 1 to 6 items of 1 to 8 | 1 to 6 |
| paint | enum | plain, hued, outlined | plain |
| hues | two hues | lower-left, upper-right triangles | teal, orange |
| shape, terms, size | growing | see above; terms 2 to 8; size 2 to 7 | two-rows, 4, 5 |
| gesture | enum | none, grow, shrink, count, line, highlight, add-row, turn | none |
| boxes, counts, sum, squared, numbered | boolean | - | false |

**Cross rules.** `rule:dot-square-size`; `rule:dot-triangle-size`; `rule:gesture-never-judges` (a gesture raises an act; the app judges); `rule:growing-stages-in-order`.
**Verbs.** `grow`, `tap`, `count`, `draw-line`, `turn`. **Accessibility.** "Dot square, 4 by 4, 16 dots"; the new part named.

### 2.7 figure: cubes and the cube-to-hexagon view

**Purpose.** Unit cubes stacked by layers; and a cube seen from its corner whose shell (corner + 3 edges + 3 faces) maps to a hexagonal number of dots.
**notFor.** Area (area-array); a plain polygon (shape).

**Anatomy.** `cube`, `cube-left` (the smaller cube left after peeling), `layer[k]`, `layer-label`, `face`, `edge`, `block-face`, `block-edge`, `dot[i]` (hexagon dots), `dots`, `count`, `sum`, `caption`, `term`, `blank`, `target` (ghost), `offer`.

**Geometry.**
- Oblique view (440 x 280): depth factor 0.45; cubes drawn to a base line at y 196 (top limit 10), room 380 wide, 48 between cubes compared side by side (up to 3 beside the main one), unit size fitted; count at y 250, layer label at y 270; grid lines 1 (unit under 20) or 1.5; a ghost target as a faint 2 outline dashed 6 5; hidden edges dashed.
- Corner view (the whole board, 924 x 519.75): the cube centred at x 240, the hexagon at x 684, both on mid line y 146, radius 132 (unit = 132 / n), the same pitch side by side; caption at y 284, sum line at y 322, a strip of cubes with its hexagonal steps at y 410 (from x 162, 600 wide). Hexagon dots radius 0.28 x unit, slots muted until lit. Hues: the cube grape, corner azure, edges apple, hexagon apple; faces in three stops of one hue (lit top, darker sides). Numbers in the sum line are hued chips; dots travel to their places on one curve, staggered. The last strip box stays blank until the close.

**Look per state.** Faces as model parts; muted or disabled draws ink muted.
**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| view | enum | oblique, corner | oblique |
| side | integer | 1 to 10 (corner view used at 3 to 5) | 3 |
| layers | integer | 0 to side | 3 |
| cubes | integer | 0 to 99 (in the next layer) | 0 |
| shell | integer | 0 to 8 (corner view: moves played) | 0 |
| beside | integer list | up to 3 cubes of side 1 to 10 | none |
| target, marks, count, hues, layerLabel | boolean | - | false, false, true, false, true |
| offer | enum | none, cube, layer | none |
| cut, block | integer | 0 to 10; 1 to 9 (block smaller than cut) | 0, 2 |

**Cross rules.** `rule:cubes-size`; `rule:same-pitch-side-by-side`; `rule:labels-inside-board` (the status quo lets step labels fall past the board foot: fix in the rebuild).
**Verbs.** `grow` (add a cube or a layer), `key` (counts, via pad). **Accessibility.** "A 4 by 4 by 4 cube seen from its corner, and a hexagon of 37 dots in the same colours".

### 2.8 story objects (skins)

**Purpose.** A word problem's own object drawn so it carries the maths. Road is a skin on a partitioned line; tank is a container fill. Both draw 1:1 in the story model slot.
**notFor.** An abstract parts line (number-line); a bar of parts shaded (fraction bar).

**road.** Anatomy: `road`, `centre-line`, `part[i]`, `mark[i]` (split mark), `start`, `end`, `place` (from or to), `travelled` and its `dash`, `part-label[i]`, `total-span`, `total`, `vehicle`.
Geometry (frame 420 x 240): road from x 40 to 380 (340 long), its band from y 118 to 142; dashes for the part travelled at y 156; part labels at y 180; the total's span at y 202 and the total label at y 226; place names at y 56. Parts 1 to 12, cut on the road itself once split; the part travelled dashed in the road's hue; a bus or car at a place 0 to parts.
**tank.** Anatomy: `tank`, `outline`, `part[i]`, `mark[i]`, `surface`, `water`, `water-brace`, `water-label`, `part-label[i]`, `total-span`, `total`, `name`.
Geometry (frame 420 x 320): body from y 40 to 250 (210 high); tank x 150 to 270 (120 wide), jar x 170 to 250 with a rim and rounded bottom; parts stacked from the bottom on surface 2; water to a whole number of parts in its hue (azure unless given); a part label on each part's right; under 28 high a part (more than 7 parts), only every second or third label shows, the bottom one kept; the water's label left of the tank with a brace over the filled parts; total span at y 268, total at y 294; name over it at y 22.

**Menu.**

| Param | Type | Bounds | Default |
|---|---|---|---|
| object | enum | road, tank | road |
| parts | integer | 1 to 12 | 3 (road), 4 (tank) |
| split | boolean | - | false |
| travelled (road), filled (tank) | integer | 0 to parts | 0 |
| labels | text list | one per part; road: at most 340 / parts / 9 characters (12 at 3 parts, 9 at 4, 6 at 6); tank: 12 | none |
| total | text | one line, up to 36; a "?" is the unknown | "" |
| from, to | text (road) | up to 14 | "" |
| vehicle | enum (road) | bus, car, none | bus |
| at | number (road) | 0 to parts | 0 |
| water | text (tank) | up to 13 a line, two lines | "" |
| name | text (tank) | up to 24 | "" |
| shape | enum (tank) | tank, jar | tank |
| hue | enum | orange, teal, pink, grape, azure, gold | orange (road), azure (tank) |

**Cross rules.** `rule:road-parts`; `rule:road-labels-fit`; `rule:tank-parts`; `rule:tank-labels-thin`.
**Verbs.** none by default (the found value travels into the total's "?" and is judged there; **[D11]** learner typing decided later). **Accessibility.** "A road from A to B in 3 equal parts, 1 part travelled; total = unknown".

---

## 3. Marks used on widgets

### 3.1 Curly brace and referent labels

- A brace over, under, beside or before a span of parts; curly (default) or square; **always carries its label** (an empty label is refused).
- Geometry: 6 out from the parts; ends inset 2 from the span's ends; the shoulder at 7 out, the tip at 14 out (curly corners radius = the smaller of 7 and a quarter of the span); the label beyond the tip, with 34 kept for it; a side that would run off the figure flips to the opposite side.
- Stroke: 2.5, round caps and joins, the role's base (concept violet by default; a referent hue when anchored). Never a fill.
- Label (a note): role label (muted, 500), name (700), fraction (base hue, 700; 800 on Practice), verdict (base hue, 800); a hued note writes in its hue's text step.
- Related marks: outline of a span base 3 round joins (reference outline muted 2 dashed 6 5); a guide line base 2; an end line (dotted) where parts end; a tinted label (a model's number taken into a referent) turns its text to the hue's text step at 800 and its tick to the hue's base.
- Referent hues: one hue per referent across text, brace and model; colour never the only cue.

### 3.2 The "?" unknown

- The place that asks for a value shows a "?" in its own text (a story label "Total = ?", a working's "= ?", a tape part). The "?" is always shown until filled.
- Filling replaces exactly that "?": the value travels in (a copy flies, then lands) and reads in the result colour (blue text step) at 700. Then it may be judged in place (a verdict mark beside, or the label's correct look).
- Distinct from a blank (1.10): the unknown is a character in a label, not a boxed slot.

### 3.3 Claim card

As callout kind `claim` (1.12): white surface, 2 border in the claim role, speaker line muted at 0.8em, "?" badge 26 at the top right until judged, then a tick or cross badge and border in the mark hue, kept while later evidence builds; never struck through, never written into the working. **[D3]** open: rest border hue (status quo gold).

### 3.4 Count badge

- Each unit is boxed and numbered in turn, one beat (450 ms; quick 120 ms when it confirms a number) apart, a tick sound each; then the numerals give way to the named total.
- Box round the unit counted now: a rectangle 3 outside its bounds, radius 6, no fill, base 3; a shaped unit (a slice, a piece) is outlined along its own shape instead.
- Numerals: base hue, 24/800; below the unit (30 under), right of it (22 right), or inside it (sized 12 to 24 to the unit, haloed with a 4 surface stroke, ink); numbers standing outside stay as grey 24/700 when a count inside replaces them.
- Practice profile: a corner tag (an accent disc ringed in the surface, its numeral on-base 800) and a long count compressed to about 2.5 s.

### 3.5 Tap hint (the hand)

- A white hand silhouette with one ink outline (2.2, round joins), a fingertip ring (radius 7 in a 48 box, base 1.6) that pulses outward; the finger presses on a 1.6 s loop.
- Size 56 on Learn (47.6 on Practice **[D5]**); placed so the fingertip sits on the target (the hand box offset 37.5% left and 6.25% up from the point).
- Never rests on an answer option: on a choice it points at the group and visits each option.
- Learn: with the scrim (board dimmed at 42% deep violet, a hole round the target, radius 16), once. Practice: no scrim, timings in 1.14.

### 3.6 Stage verdict mark

A judged model part or object: the bare tick or cross (26 across, stroke 3.2, mark hue) beside it, wiggling (320 ms per wiggle) until the feedback line ends; wrong stays until the question is solved; a right answer clears it.

---

## 4. Cross rules in one list (for acceptance ids)

| id | Rule |
|---|---|
| rule:min-text | every drawn text at least 12 after scaling |
| rule:hit-band | every learner-played part at least the band hit size both ways after scaling |
| rule:contrast-text / -graphic | 4.5:1 text, 3:1 meaningful graphics, both themes |
| rule:hue-anchored | a non-violet hue only where a referent anchors it |
| rule:gold-one | at most one gold thing per frame (named exceptions only) |
| rule:one-focus, rule:one-attention | one focus frame, one attention ring per step |
| rule:attention-on-group | the ring sits on the choice group, never one option |
| rule:one-callout | one callout per board |
| rule:one-blank-emphasis | one blank in emphasis at a time |
| rule:judged-once | each entry judged once |
| rule:wrong-not-colour-alone | wrong carries a cross |
| rule:no-check-learn | Learn pads have no Check |
| rule:revealed-practice-only | revealed on a figure target only in Practice |
| rule:options-fair | equal rest style and width, parallel form |
| rule:list-rows, rule:table-size | lists 1 to 5 rows; tables 5 x 5 |
| rule:media-height | 200 / 150 / 120 |
| rule:target-count, rule:target-size | 1 to 24, 12 points or zones; sizes per kind |
| rule:slider-marks, rule:one-readout | 1 to 12 intervals; one readout |
| rule:one-pick-kind | a model takes one kind of tap |
| rule:part-size-hit | a tapped part reaches the hit size |
| rule:one-scale | compared models share one unit |
| rule:labels-inside-board | no label past the board edge |
| rule:real-notation | true fraction bars, minus and times signs |
| rule:picture-never-answers | the model never shows the answer it asks for |

---

## 5. Not measured here (read from reference boards at build)

- Dot-field dot radius and planned pitch per `plan`; counting thing art sizes per thing; the plain (non-parts) number line's vertical layout; the hundred grid's legend and readout positions; option row spacing inside the 84 slot.
- Per-hue L and C for each named hue's five steps (base tier data, not components).
- The kit's own travel curve and bounce (cube-to-hexagon, growing picture): the motion spec decides one.

## 6. Three visual details the rebuild must not miss

1. **The edge is the affordance.** Tappable things have a bottom edge in a deeper step (5 on buttons, 4 on cards, 3 on pad keys, 1 on pills and options); pressing moves the face down by exactly the edge and spends it; selected and judged pills lose it. Read-only things have none.
2. **Judgement sits on the corner or beside, never instead of the thing.** A 26 disc badge at -12, -12 on bounded things; a bare 26 tick or cross beside open things; the element keeps its own tint; wrong is never colour alone and stays until solved; revealed is the correct look with a dashed edge.
3. **Gold is rare and means "now".** The gold highlight (95.5% .075 95) and the 3 gold ring (pulsing out to 6 twice over 1.4 s, then held) mark one thing per step; resting models are violet, old parts grey, the fact aside a fixed teal with a dotted border.

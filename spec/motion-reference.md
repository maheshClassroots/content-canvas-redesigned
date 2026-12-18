# Motion reference - moves, verbs, feedback ladder, pacing, sounds, ops

17 Dec 2026. Draft v0. Design data, not code: what moves, on which channels, for how long, and why. The machine copy is `motion-reference.json` beside this file; the two hold the same facts.

Drawn from the intent of the status quo (Content Canvas 2.5.0 at c16b8849): `12-interaction`, the attention parts of `05-states`, the feedback contract in `06-components`, `behaviour-tokens.json`, the motion values in `canvas.css`, `board.schema.json` (steps, expect, afterRight, afterWrong, by, line) and how `reference/boards` write steps. Decisions applied: D5, D6 (#890), D7, D13, D14 (see `SPEC.md` §9).

## 0. Counts

| Thing | Count | Status quo |
|---|---|---|
| Moves | 22 (14 primitives + 8 system moves) | 68 moves + 66 behaviour tokens + 26 recipes |
| Learner verbs | 30 | 217 interaction ids |
| Sounds | 20 | 52 |
| Working ops | 19 + `together` | 53 |
| Feedback | one ladder, 3 rungs, 7 recipes | about 10 fields |
| Strengths | 2 (standard, stressed) | 3 |
| Look-here signals | 3 (Highlight, Ring, Flash) + the learner's Point | 5 |
| Component acts | a component's own moves, built from the 22 with `packs/motion/kit.js` (ruling M1); `spec/acts-inventory.json` tracks each old act | 203 scripted acts in `canvas.js` |

**Why 22 is 14 + 8.** The study proposed 16 primitives + 6 system moves. D13 folds Sheen into Ring and Pulse into Flash, leaving 14 primitives. The two freed places go to two system moves the study had no home for: point (the learner's tap hint and first cue) and carry (a value travelling from its source to where it is used or asked). Total stays 22. See unresolved U1.

## 1. Values

Every timing, easing and distance a move uses is one of these. A seat never writes one: it names a move and a form.

**Durations**

| Name | Value | Use |
|---|---|---|
| press | 70ms | a control's press travel |
| restate | 180ms | an option's border and fill changing state |
| stagger | 70ms | gap between siblings arriving (learn) |
| type-gap | 110ms | gap between symbols written one by one |
| beat-quick | 120ms | gap between counted units when a count confirms a number |
| fast | 150ms | a seat, a lift, a badge or a flash coming in, a glyph swap |
| anticipate-time | 160ms | the back-step before a sent object travels |
| trail | 160ms | a cut's trail fading (pack: tool cut) |
| wiggle | 320ms | one shake cycle |
| enter | 340ms | fades, a rise into place, a leave, a restore, notes and marks, a shade |
| beat | 450ms | one counted unit; the gap between script steps; one flash hold |
| knife | 520ms | a knife cut (pack: tool cut) |
| morph | 600ms | travel, parts, line-ups, teeters, coming to full strength, the board's glide |
| wheel | 750ms | a pizza-wheel cut (pack: tool cut) |
| draw | 900ms | a stroke drawing; long travel (over 300 board px) |
| swell | 900ms | a bounce |
| pulse | 1.4s | one attention ring pulse; one listen or loading loop |
| hint-loop | 1.6s | one press of the tap hint |
| hold | 1800ms | a judgement's motion when no hold is given |
| cue | 3.8s | the first cue's hand on screen |

**Easings**

| Name | Value | Use |
|---|---|---|
| ease-move | cubic-bezier(.65,0,.35,1) | anything that travels, a glide, a draw |
| ease-in | cubic-bezier(.32,0,.67,0) | leaving, clearing |
| ease-out | cubic-bezier(.33,1,.68,1) | arriving, writing, marks |
| ease | CSS ease | colour and opacity role changes (rest, tint, mute, shade) |
| ease-in-out | CSS ease-in-out | a teeter, a judgement wiggle, a hint press, the practice cue pulse |
| linear | linear | a glyph swap cross-fade |
| spring | one overshoot of overshoot x distance, then rest | a landing settle |

**Distances**

| Name | Value | Use |
|---|---|---|
| rise | 10px | how far a written thing rises into place |
| rise-off | 24px | how far a suggestion slides in |
| lift | 8px | a bounce's lift; a picked-up object's rise |
| hop-lift | 8px | apex of one hop |
| arc-lift | 50px | apex of an arc above the higher end |
| anticipate | 14px | a sent object's back-step |
| bow | .28 | a sent object's arc bow, as a fraction of the distance |
| overshoot | .07 | a landing's overshoot factor (arc-lift x .07 = 3.5px for a bounce) |
| shake | 3px | the largest sideways travel that is not travel |
| tilt | 2.5deg | a picked-up object's tilt |
| teeter | 6deg | a relation glyph's teeter (pack: compare) |
| part-gap | 12 board units | the gap parts open along a cut |
| hint-press | 4px | the tap hint's finger travel on each press |

**Levels and scales**

| Name | Value | Use |
|---|---|---|
| rest | .4 | opacity of the rest of a whole while a part is studied |
| recede | .2 | opacity when the rest recedes further |
| fade-at | .6 | point in a merge's travel at which the parts fade |
| merge-at | .55 | recorded token, use not found in status quo styles (U9) |
| pop-scale | 1.08 | Flash's pop; a chip arriving |
| pulse-scale | 1.18 | old Pulse and glyph-arrive scale; retired by D13 (U3) |
| cue-dim | .35 | practice cue target opacity at the low of each pulse |
| sfx-peak | .35 | peak gain of any synthesised sound |

**Rings, shadows, hint**

| Name | Value | Use |
|---|---|---|
| outline | 3px gold (attn) | the attention ring on a stage object or text |
| offset | 3px rest, 6px at the top of each pulse | ring gap on a stage object |
| control-gap | 4px uniform, growing by 4px at the top of each pulse | ring gap round a control, its bottom edge included |
| stroke-swell | 2.5px to 5px and back | an SVG stage part's ring: its stroke swells instead of an outline |
| flash-spread | 0 to 12px, fading out | a control's right flash ring in the correct hue |
| sheen | white at .55 alpha (light room), .18 (dark room), a band at 30-70% of the width | Ring's stressed light pass |
| held-shadow | 0 10px 22px at .22 | a dragged object's shadow |
| hint-size | 56px learn, 47.6px practice | the tap hint's hand |

## 2. The 22 moves

Rules for every move:

- A stage object moves, fades, enters, leaves, takes a judgement or changes place only through a move, a verb on its component, or a checked kit move in a pack. App code writes no keyframes, opacity, filters or positions.
- A move changes only these channels: translate, rotate, opacity, stroke draw, fill (and its clip), colour role (state, hue, role; never a literal colour). Scale only in Flash's pop (it settles back) and where size is the maths (dilation; the carry digit settling full size). One whole keeps its size.
- Two strengths (D14). Standard is the default. Stressed is for the one moment the board is for (the key inference, the final result): at most one per board. Strength changes amplitude, repeats and hold, never speed, so motion keeps time with the voice.
- One look-here signal at a time: Highlight, Ring, Flash, Point, or a feedback recipe.
- Every move resolves when it rests, so moves chain with no guessed delay.
- Reduced motion tells the same story without movement: every move lands on its end state at once, its end sound plays once, marks keep hue and glyph, the hint stands still, a loop shows its still form.
- Moves compose by running together: a replacement is Exit + Enter in one slot; giving way is Exit + Displace.

### 2.1 Summary

| # | id | Name | Kind | Says | Channels | Duration | Easing |
|---|---|---|---|---|---|---|---|
| 1 | `move:appear` | Enter | primitive | here: something new is here | opacity, translateY | enter 340ms (offer form: morph 600ms to full) | ease-out |
| 2 | `move:leave` | Exit | primitive | gone: this has done its job | opacity | enter 340ms | ease-in |
| 3 | `move:rest` | Recede | primitive | look at this one; the rest waits | opacity, colour role (state muted) | enter 340ms | ease |
| 4 | `move:glide` | Move | primitive | there: this goes there | translate, rotate (turn form only) | morph 600ms; a sent object over 300 board px: draw 900ms; a hop: enter x 1.3 = 442ms per step; a turn: morph x 2 = 1200ms | ease-move |
| 5 | `move:make-room` | Displace | primitive | make room; close up | translate | morph 600ms | ease-move |
| 6 | `move:replace` | Replace | primitive | changed: this becomes that, in its place | opacity, translateY, rotate (turn form only) | enter 340ms; swap form fast 150ms; turn form morph 600ms | ease-out (swap: linear; turn: ease-move) |
| 7 | `move:transform` | Transform | primitive | changed: one thing opens into its parts, or parts become one | opacity, translate | morph 600ms (notation form: enter 340ms out, then morph 600ms) | ease-move (notation: ease-in leaving, ease-move gliding, ease-out arriving) |
| 8 | `move:flash` | Flash | primitive | look: this just changed | colour role (gold tint), scale (pop to 1.08 and back) | in fast 150ms, out enter 340ms | ease-out in, ease out |
| 9 | `move:highlight` | Highlight | primitive | look: this is the idea, while the tutor says it | colour role (gold tint behind) | enter 340ms in and out | ease |
| 10 | `move:ring` | Ring | primitive | look here, act here next | outline (gold), SVG stage part: stroke width | pulse 1.4s per pulse, 2 pulses (2.8s), then held | ease-out |
| 11 | `move:shake` | Shake | primitive | not this; not yet | translateX, rotate | wiggle 320ms per cycle | ease-in-out |
| 12 | `move:bounce` | Bounce | primitive | yes; this landed | translateY | swell 900ms | ease-out (landing as spring) |
| 13 | `move:draw` | Draw | primitive | connect, underline, construct, cancel, show reach | stroke draw, opacity (strike leave, reach arcs) | draw 900ms; a rule mark or tick: enter 340ms; strike: enter 340ms; reach: morph 600ms | ease-move (strike and reach: ease-out) |
| 14 | `move:countBadge` | Count | primitive | one, two, three | opacity, translate | each badge in over fast 150ms, beat 450ms apart (quick pace: beat-quick 120ms apart) | ease-out |
| 15 | `move:judge` | Judge | system | yes / not yet, on the thing the learner acted on | colour role (state correct or wrong), glyph, translate (Bounce or Shake), stroke width | the hold: until speech end, the next step or the end (given by the author), else hold 1800ms; never estimated from a line's length | ease-in-out |
| 16 | `move:focusFrame` | Frame | system | this is what is being worked on | opacity, translate, frame size | in fast 150ms; travels between targets over enter 340ms; answer form: enter 340ms | ease-move (answer: ease-out) |
| 17 | `move:shadePart` | Shade | system | this part is the one in use | fill, clip | enter 340ms | ease-out (fill colour: ease) |
| 18 | `move:annotate` | Annotate | system | this is called, grouped or measured so | opacity, stroke draw (solid guide, underline), colour role (hue, role) | enter 340ms | ease-out (solid guide: ease-move; hue and role: ease; clear: ease-in) |
| 19 | `move:drag` | Drag | system | you are holding this; it landed; it cannot go there | translate, rotate, shadow | lift fast 150ms; seat fast 150ms; land enter 340ms; home: shake, then travel morph 600ms (+ morph 600ms total for shake and travel) | lift and seat: ease-out; land: spring; home: ease-move |
| 20 | `move:recentre` | Layout | system | nothing (it keeps the board readable) | translate (the whole board group), opacity (lines leaving the top on scroll) | morph 600ms | ease-move, straight |
| 21 | `move:tapHint` | Point | system | act here (the learner's own finger) | translate (the finger press 4px), opacity (the press ring; the cue scrim) | hint-loop 1.6s per press, 3 presses (4.8s), then rests; first cue: scrim in over enter 340ms, hand on screen cue 3.8s, scrim out over enter 340ms | ease-in-out (press ring: ease-out; scrim in ease-out, out ease-in) |
| 22 | `move:carry` | Carry | system | this value comes from there and goes here | translate, opacity | morph 600ms | ease-move |

### 2.2 Each move

#### 1. Enter - `move:appear` (primitive)

A new thing arrives where it will stay. Writing rises into place as it fades in; a model may arrive faint as an offer and come to full later.

| Field | Value |
|---|---|
| Says | here: something new is here |
| Channels | opacity, translateY |
| Duration | enter 340ms (offer form: morph 600ms to full) |
| Easing | ease-out |
| Form: write | rises rise 10px into place while opacity goes 0 to 1 over enter 340ms |
| Form: type | symbol by symbol, type-gap 110ms apart, each symbol fading in over enter 340ms; a string written into one text does not rise |
| Form: fade | opacity only, where it already stands (a result, a frame, a part already placed) |
| Form: offer | arrives faint and waits (offered); later comes to full over morph 600ms ease-out; an offer with keyboard focus stays faint and shows the ring at full strength |
| Standard | write form: rise 10px + fade in over enter 340ms |
| Stressed | rise + offered faint first, then to full (morph 600ms) |
| Sound | tick (once for a write, once per symbol for type); fade and offer are silent |
| End state | opacity 1 at its slot |
| Reduced motion | at its slot at opacity 1 at once; tick once |
| Look-here signal | no |
| Rules | the only way in: nothing appears in a cut; a symbol is written from the model, never before it |
| Folds (old ids) | move:appear, move:typeIn, move:fadeIn, move:bringIn, move:glyphArrive (its entry), move:controlMotion (reveal, slideIn, pop) |

#### 2. Exit - `move:leave` (primitive)

An object fades out from where it rests and is hidden (not on the board, not counted for layout). Leaving is reversible: Enter brings it back. Its text goes with it.

| Field | Value |
|---|---|
| Says | gone: this has done its job |
| Channels | opacity |
| Duration | enter 340ms |
| Easing | ease-in |
| Form: fade | fades from the opacity it shows now to 0, then hidden |
| Form: away | travels on up by arc-lift 50px as it fades (a copy that has done its job), then removed; whoosh |
| Standard | fade |
| Stressed | fade after a strike (Draw strike form first) |
| Sound | none (away form: whoosh) |
| End state | hidden, out of the layout |
| Reduced motion | hidden at once |
| Look-here signal | no |
| Rules | the only way out: nothing vanishes in a cut; leaving is not resting |
| Folds (old ids) | move:leave, move:moveAway, behaviour:clear-working, move:controlMotion (card-down leave) |

#### 3. Recede - `move:rest` (primitive)

The part under study stays as it is; the rest of its whole recedes in place. A line of working becomes history: still readable, in the muted ink.

| Field | Value |
|---|---|
| Says | look at this one; the rest waits |
| Channels | opacity, colour role (state muted) |
| Duration | enter 340ms |
| Easing | ease |
| Form: rest | the others go to opacity .4; readable text takes the muted ink instead (or fades with its part) |
| Form: history | a line or token takes the muted state: readable, muted ink, no opacity change |
| Form: release | back to full over enter 340ms |
| Standard | others to rest .4, text muted |
| Stressed | others to recede .2 |
| Sound | none |
| End state | the others at .4 (or .2), or muted, until released |
| Reduced motion | levels at once |
| Look-here signal | no |
| Rules | fade once: nothing inside a resting group fades again; readable text out of focus stays readable (muted), or fades with its part; a share out of focus: its focus pieces rest, its faded pieces recede |
| Folds (old ids) | move:rest, move:unrest, move:mute, move:unmute |

#### 4. Move - `move:glide` (primitive)

A thing changes place and stays the same thing (same size). Straight to make room or slide along; an arc over others to travel to where it is used; small hops to count places; a copy can travel while the part stays; a whole figure can turn in place.

| Field | Value |
|---|---|
| Says | there: this goes there |
| Channels | translate, rotate (turn form only) |
| Duration | morph 600ms; a sent object over 300 board px: draw 900ms; a hop: enter x 1.3 = 442ms per step; a turn: morph x 2 = 1200ms |
| Easing | ease-move |
| Form: straight | straight line to the target |
| Form: arc | quadratic arc, apex arc-lift 50px above the higher end (lift can multiply it); lands with drop |
| Form: hop | 1 to 12 small arcs, apex hop-lift 8px, one per place, a tick each |
| Form: copy | a copy lifts off and travels while the part stays (the copy becomes a part named copy) |
| Form: turn | the whole figure turns in place about its centre or a given point, committed at rest; nothing inside moves, nothing scales; ratchet tick each 15 degrees |
| Form: line-up | pieces travel to sit edge to edge from one start line, each keeping its size |
| Standard | straight (or arc when crossing others) |
| Stressed | send: back-step anticipate 14px over 160ms, arc bowing .28 of the distance, overshoot .07 then settle |
| Sound | whoosh (band-pass noise over the travel); arc and copy: drop on landing; hop: tick per step; turn: whoosh at start + tick each 15 degrees |
| End state | at the target, same size |
| Reduced motion | at the target at once; end sound once (turn: one tick) |
| Look-here signal | no |
| Rules | a move keeps size: a change of amount is new values, not a move; stagger 70ms between parts when several travel |
| Folds (old ids) | move:glide, move:arc, move:send, move:hop, move:copyMove, move:turn, move:lineUp |

#### 5. Displace - `move:make-room` (primitive)

Neighbours slide apart or close up so nothing overlaps when a token splits, merges, arrives or leaves. Moves the neighbours, never the thing itself.

| Field | Value |
|---|---|
| Says | make room; close up |
| Channels | translate |
| Duration | morph 600ms |
| Easing | ease-move |
| Form: give-way | neighbours before the slot move back, those after move on, by the arriving thing's width (or a given room) |
| Form: close-up | neighbours close the gap a leaving thing left |
| Standard | give way (or close up) |
| Stressed | give way + settle (overshoot .07) |
| Sound | none |
| End state | no overlaps |
| Reduced motion | at once |
| Look-here signal | no |
| Rules | runs with the Enter, Exit or Transform it serves, never alone as a statement |
| Folds (old ids) | behaviour:make-room (old travel), move:glyphArrive (its aside) |

#### 6. Replace - `move:replace` (primitive)

One thing is rewritten in one slot: the old leaves and the new arrives in the same place. A sign can turn half a turn into its opposite.

| Field | Value |
|---|---|
| Says | changed: this becomes that, in its place |
| Channels | opacity, translateY, rotate (turn form only) |
| Duration | enter 340ms; swap form fast 150ms; turn form morph 600ms |
| Easing | ease-out (swap: linear; turn: ease-move) |
| Form: rise | old rises out, new rises in (rise 10px) in one slot |
| Form: swap | cross-fade in place over fast 150ms, linear (of becoming x, + becoming - while crossing) |
| Form: turn | a sign turns half a turn into its opposite (> to <) and ends upright |
| Standard | rise |
| Stressed | rise + Flash on the new |
| Sound | tick (turn form: flip, now whoosh family; swap: none) |
| End state | the new in the slot |
| Reduced motion | the new at once; end sound once |
| Look-here signal | no |
| Rules | a replacement is Exit of the old with Enter of the new, in one slot |
| Folds (old ids) | move:swapGlyph, move:turnGlyph, proposed replace (status quo new) |

#### 7. Transform - `move:transform` (primitive)

From where it stood, one thing opens into its parts, or parts travel together and become one result. A cut whole can open a gap between its parts. A notation can change (over 100 to per cent) with nothing scaling.

| Field | Value |
|---|---|
| Says | changed: one thing opens into its parts, or parts become one |
| Channels | opacity, translate |
| Duration | morph 600ms (notation form: enter 340ms out, then morph 600ms) |
| Easing | ease-move (notation: ease-in leaving, ease-move gliding, ease-out arriving) |
| Form: split | opens from its own centre (18 to 6 x 3); parts take their places, the original leaves |
| Form: merge | parts travel to one point, fade at .6 of the travel, the result fades in there |
| Form: part | a gap of 12 board units opens between the parts along an axis, each keeping its place in the whole; bump: opens, holds fast 150ms, closes |
| Form: notation | 37/100 to 37%: the bar and the 100 fade out in place, the n glides to the middle line as % comes in |
| Standard | split or merge |
| Stressed | split + Flash on the parts |
| Sound | split: pop (old pop-drop); merge: pop then drop; part: none; notation: pop |
| End state | the parts in the line, or the result in place |
| Reduced motion | at once; end sound once |
| Look-here signal | no |
| Rules | one whole keeps its size; every reversal (unpart, unpercent) is the same form played back |
| Folds (old ids) | move:splitOpen, move:converge, move:part, move:unpart, move:percent, move:unpercent |

#### 8. Flash - `move:flash` (primitive)

One gold pop on a stage object that just changed or is being stressed: it takes the gold tint, grows a little and settles back, then the gold goes. Emphasis on demand. Never a verdict, never on buttons, chips or controls.

| Field | Value |
|---|---|
| Says | look: this just changed |
| Channels | colour role (gold tint), scale (pop to 1.08 and back) |
| Duration | in fast 150ms, out enter 340ms |
| Easing | ease-out in, ease out |
| Form: pop | gold tint + one pop to 1.08 and back |
| Form: times | a whole number of pops (old Pulse), never a loop |
| Standard | gold tint, pop, held one beat (450ms), gold released |
| Stressed | gold tint, pop + Ring, held two beats (900ms) |
| Sound | none |
| End state | its own size, where it stood, no gold |
| Reduced motion | no pop; resolves at once (U4: whether the gold shows still for the hold) |
| Look-here signal | yes: counts as the one attention target |
| Rules | counts as the board's one look-here signal while it plays; at most one per moment; scale only while it plays; nothing keeps a new size |
| Folds (old ids) | proposed flash (status quo new), move:pulse, move:glyphArrive (its pulse) |

#### 9. Highlight - `move:highlight` (primitive)

Gold tint behind a term while the tutor names it, in every place it appears at once (sentence, symbol, model), released before the next term.

| Field | Value |
|---|---|
| Says | look: this is the idea, while the tutor says it |
| Channels | colour role (gold tint behind) |
| Duration | enter 340ms in and out |
| Easing | ease |
| Form: text | a text highlight behind the words |
| Form: element | a gold tint behind the element |
| Standard | tint behind the element (text: text highlight) |
| Stressed | tint + Ring once |
| Sound | none |
| End state | released (no gold) when the tutor moves on; held form stays until released |
| Reduced motion | tint on and off at once |
| Look-here signal | yes: counts as the one attention target |
| Rules | gold is only for the highlight of one thing now; never a group hue, never on a judged thing; one term at a time; release before the next |
| Folds (old ids) | move:tint (gold only) |

#### 10. Ring - `move:ring` (primitive)

The one next thing to act on takes a gold ring a uniform gap out from the whole element; it pulses twice and holds still. Keyboard focus shows the same ring, held still.

| Field | Value |
|---|---|
| Says | look here, act here next |
| Channels | outline (gold), SVG stage part: stroke width |
| Duration | pulse 1.4s per pulse, 2 pulses (2.8s), then held |
| Easing | ease-out |
| Form: object | 3px gold outline, offset 3px growing to 6px at each pulse's top |
| Form: control | ring 4px out from the whole control, its bottom edge included, growing by 4px at each pulse's top; hides while pressed |
| Form: svg-part | the part's stroke swells 2.5px to 5px and back, twice |
| Standard | two pulses, then held still |
| Stressed | two pulses + one sheen pass (morph 600ms, ease-move; white band .55 alpha light room, .18 dark), held at the end |
| Sound | nudge (sine 698 Hz twice, quiet) |
| End state | the ring held still until the act or the step ends |
| Reduced motion | the ring held still at once; nudge once |
| Look-here signal | yes: counts as the one attention target |
| Rules | one attention target per board; on the next control, the whole choice group or the stage object, never on one answer option; no looping pulse, no glow |
| Folds (old ids) | behaviour:attention (setState attention), move:sheen |

#### 11. Shake - `move:shake` (primitive)

A small sideways shake with a small rotation carrying the intent, never reaching a neighbour. Negative feedback shakes; it never scales.

| Field | Value |
|---|---|
| Says | not this; not yet |
| Channels | translateX, rotate |
| Duration | wiggle 320ms per cycle |
| Easing | ease-in-out |
| Form: cycles | the standard and stressed counts below |
| Form: until-hold | a judged wrong mark on a stage object wiggles for the judgement's hold (learn profile) |
| Form: once | practice target shake: -1, +1, -.66, +.33 x shake (3px) over morph 600ms, ease-in-out, once |
| Standard | 3 cycles, 3px, 4deg |
| Stressed | 4 cycles, 4px, 6deg; a beat (450ms), then 1 more cycle |
| Sound | wrong (two level triangle notes at 349 Hz, quiet) |
| End state | at rest in its place; any mark stays |
| Reduced motion | no motion; mark at once; wrong once |
| Look-here signal | no |
| Rules | sideways motion that is not travel stays within 3px (stressed 4px, U5); never a fall in pitch, never a penalty |
| Folds (old ids) | proposed shake (status quo new; from returnHome and judge), op:shake |

#### 12. Bounce - `move:bounce` (primitive)

The object lifts and lands where it stands, past its place by a small settle and back. Translate only, never a scale. Positive feedback lifts.

| Field | Value |
|---|---|
| Says | yes; this landed |
| Channels | translateY |
| Duration | swell 900ms |
| Easing | ease-out (landing as spring) |
| Standard | lift 8px, one overshoot of arc-lift x overshoot (3.5px) and back |
| Stressed | lift 12px (1.5 x 8px), two overshoots |
| Sound | none of its own (the recipe brings right or solved) |
| End state | where it stood |
| Reduced motion | no motion; resolves at once |
| Look-here signal | no |
| Rules | never a scale; stagger 70ms when several bounce |
| Folds (old ids) | move:bounce, move:settle (as the landing feel) |

#### 13. Draw - `move:draw` (primitive)

A line, arc, rule or construction draws from its start. A stroke goes through partners that cancel, then they leave. Dotted arcs show what a multiplier will touch.

| Field | Value |
|---|---|
| Says | connect, underline, construct, cancel, show reach |
| Channels | stroke draw, opacity (strike leave, reach arcs) |
| Duration | draw 900ms; a rule mark or tick: enter 340ms; strike: enter 340ms; reach: morph 600ms |
| Easing | ease-move (strike and reach: ease-out) |
| Form: line | draws from its start |
| Form: strike | a diagonal stroke through each cancelling partner, then they leave (Exit) |
| Form: reach | dotted arcs from a multiplier to each term it will touch; they stay until distributed |
| Form: dotted | a dotted guide (bring-down, reach before distributing) |
| Standard | solid line |
| Stressed | solid, emphasis stroke 3px |
| Sound | scratch (band-pass noise 2.8 kHz) |
| End state | drawn (strike: struck tokens gone, or a 1 left) |
| Reduced motion | drawn at once; scratch once |
| Look-here signal | no |
| Rules | a cut is drawn along the figure's own line |
| Folds (old ids) | move:draw, move:strike, move:reach, move:toolCut (its line; the tool goes to a pack) |

#### 14. Count - `move:countBadge` (primitive)

Each unit is numbered in turn, one beat apart; the numerals then give way to a label naming the result in words.

| Field | Value |
|---|---|
| Says | one, two, three |
| Channels | opacity, translate |
| Duration | each badge in over fast 150ms, beat 450ms apart (quick pace: beat-quick 120ms apart) |
| Easing | ease-out |
| Form: pace-quick | a count that confirms a number, not one the learner counts along with |
| Form: side | below (default), right, inside (each numeral in its unit, sized to it, haloed), auto (inside for shapes or close-packed units, else below) |
| Form: shaped-unit | a slice or cut piece is numbered at its own centre and marked by its own outline, not a box |
| Form: running | a running total, each number replacing the one before |
| Standard | badges + a tick each |
| Stressed | badges + a hop (hop-lift 8px) on each unit |
| Sound | tick per badge |
| End state | badges leave; the label naming the result stays |
| Reduced motion | the label at once; tick once |
| Look-here signal | no |
| Rules | units belong to one figure; one figure per count |
| Folds (old ids) | move:countBadge |

#### 15. Judge - `move:judge` (system)

Shows the application's verdict on the object: the state hue plus a glyph (tick or cross) plus one motion. Correct: Bounce, siblings recede. Wrong: Shake, the cross kept until the question is solved. On a picture zone the system draws the marks. A model with no right or wrong state gets a tick or cross beside its drawing.

| Field | Value |
|---|---|
| Says | yes / not yet, on the thing the learner acted on |
| Channels | colour role (state correct or wrong), glyph, translate (Bounce or Shake), stroke width |
| Duration | the hold: until speech end, the next step or the end (given by the author), else hold 1800ms; never estimated from a line's length |
| Easing | ease-in-out |
| Form: object | hue + tick or cross beside (default) or inside |
| Form: zone | pick shades from an edge or the centre; correct puts the zone in the correct hue, no tick (the spoken verdict says it); wrong puts a cross on a surface disc at its centre; target lays a disc at least the hit target across behind a small or thin zone; point drops a dot with a ring that swells once (point in fast 150ms, ring over enter 340ms) |
| Form: control | verdict in the control's outcome slot; right: a ring in the correct hue spreading 0 to 12px and fading over enter 340ms, ease-out, beside the tick; wrong: no flash (U6) |
| Form: clear | wrong marks fade over enter 340ms, ease-in, and the state returns to default for the next try |
| Standard | correct: mark + Bounce standard + right; wrong: mark + Shake for the hold + wrong |
| Stressed | correct as final result: mark + Bounce stressed + solved (see ladder recipes) |
| Sound | right (correct), wrong (not yet) |
| End state | hue and glyph stay; a wrong mark stays until solved; a correct mark stays until the stage changes |
| Reduced motion | hue and glyph at once; sound once |
| Look-here signal | no |
| Rules | called only after the application judged; never colour alone: hue + glyph; wrong never penalises; it means not yet; gold never on a judged thing; each entry judged once |
| Folds (old ids) | move:judge, move:unjudge, move:markZone, move:unmarkZone, move:controlMotion (right, wrong), move:targetState (correct, wrong, revealed as verdicts) |

#### 16. Frame - `move:focusFrame` (system)

A surface behind the part a step works on, travelling with it (violet tint by default; gold among grouping surfaces; the gold ring when the focus asks for an act now). On a figure it is drawn in the figure, behind the parts, one frame per run of adjacent parts. The answer form frames the result in the Action role and stays.

| Field | Value |
|---|---|
| Says | this is what is being worked on |
| Channels | opacity, translate, frame size |
| Duration | in fast 150ms; travels between targets over enter 340ms; answer form: enter 340ms |
| Easing | ease-move (answer: ease-out) |
| Form: focus | travels to the next part; one focus frame at a time |
| Form: answer | the result framed in the Action role; stays |
| Standard | focus |
| Stressed | answer (final result) |
| Sound | focus: tick (old click); answer: solved |
| End state | focus: a surface behind the focus until released; answer: the frame stays |
| Reduced motion | at its place at once; sound once |
| Look-here signal | no |
| Rules | one focus frame at a time (its runs move together); on a tutored widget the found value fills the place that asked instead of an answer frame |
| Folds (old ids) | move:focusFrame, move:answerFrame, op:unfocusFrame |

#### 17. Shade - `move:shadePart` (system)

The part being used takes the concept fill until released, opening from its natural edge or growing from its centre; mirrored in right-to-left text. Released, it sinks back the same way.

| Field | Value |
|---|---|
| Says | this part is the one in use |
| Channels | fill, clip |
| Duration | enter 340ms |
| Easing | ease-out (fill colour: ease) |
| Form: from | base, top, start, end (start and end follow text direction) or centre |
| Form: auto | centre for a circle, a sector or a thing; base for a bar or a rectangle |
| Standard | fill opens from the part's own edge |
| Stressed | same fill + Flash on the part |
| Sound | tick |
| End state | shaded until released |
| Reduced motion | shaded at once; tick once |
| Look-here signal | no |
| Rules | not the learner's answer of how much is taken: that is the model's own values |
| Folds (old ids) | move:shadePart, move:markZone (pick) |

#### 18. Annotate - `move:annotate` (system)

Ink the system places on parts: text at a worked-out place, braces, outlines, guide lines, end lines, underlines, and the shared hue that says two things are the same thing. Ink, never a fill and never colour alone. Kept through a redraw.

| Field | Value |
|---|---|
| Says | this is called, grouped or measured so |
| Channels | opacity, stroke draw (solid guide, underline), colour role (hue, role) |
| Duration | enter 340ms |
| Easing | ease-out (solid guide: ease-move; hue and role: ease; clear: ease-in) |
| Form: note | text beside, before, over, under, inside, end or out; role label, name, fraction (stacked) or verdict; at most 24 characters; takes the other side if it would run off |
| Form: brace | curly or square, over, under, beside or before a span of parts, its label written through note |
| Form: outline | ring (each run of adjacent parts, Action by default), trace (each part's own shape) or reference (dashed, muted ink: where a piece would match) |
| Form: guide | a line between places on parts, dashed (default) or solid (draws from its start) |
| Form: end-line | dotted line at the far edge of the parts (x, y or radial) |
| Form: underline | a pair or triplet of tokens underlined in its own hue; keeps the hue in history |
| Form: hue | the same thing takes one categorical hue (teal, pink, orange, grape, azure), at most 4 per board (place-value anchored boards excepted); gold is never a group hue |
| Form: role | a value takes its role everywhere: given = Attention role, found value = Action role, history = muted |
| Form: clear | the marks fade over enter 340ms, ease-in |
| Standard | the form named |
| Stressed | the form + Flash on its label |
| Sound | note (verdict role), brace, outline, end-line: tick; guide (solid), underline: scratch; hue, role, clear: none |
| End state | the mark stands until cleared; a redraw draws it again |
| Reduced motion | at once; sound once |
| Look-here signal | no |
| Rules | ink, never fill; never colour alone (a brace carries its label, a ring its shape); one categorical hue per same-thing; no side labels on working: the motion carries the meaning |
| Folds (old ids) | move:note, move:endLine, move:braceParts, move:outlineParts, move:guideLine, move:unmark, move:tint (categorical hues), move:role, op:underline |

#### 19. Drag - `move:drag` (system)

The learner picks a thing up (it rises, tilts, its shadow deepens), it seats on its target, it comes to rest with one small overshoot. A refused drop shakes, pauses and goes home with its wrong mark kept; a drop on nothing goes home unmarked. Every drag has a keyboard path.

| Field | Value |
|---|---|
| Says | you are holding this; it landed; it cannot go there |
| Channels | translate, rotate, shadow |
| Duration | lift fast 150ms; seat fast 150ms; land enter 340ms; home: shake, then travel morph 600ms (+ morph 600ms total for shake and travel) |
| Easing | lift and seat: ease-out; land: spring; home: ease-move |
| Form: lift | rises lift 8px, tilts 2.5deg from the grab point, shadow 0 10px 22px at .22 |
| Form: seat | seats on its target |
| Form: land | comes to rest level with one overshoot of .07 |
| Form: home | refused: Shake within 3px, a pause, travels back; the application's wrong mark stays |
| Form: keyboard | Enter or Space lifts, arrows move gap to gap, Enter or Space drops; one token at a time |
| Standard | lift, seat, land |
| Stressed | lift, seat, land + Bounce standard (a right drop given weight) |
| Sound | lift: lift (sine 420 to 540 Hz, 50ms); seat: tick (old click); land: drop; home: wrong then whoosh (old fall) |
| End state | seated and level, or at home |
| Reduced motion | at the end place at once; end sound once |
| Look-here signal | no |
| Rules | a dragged token moves only by these phases; a drop is handed to the application unjudged; the board shows its verdict after |
| Folds (old ids) | move:lift, move:snap, move:settle, move:returnHome, op:grab, op:ungrab |

#### 20. Layout - `move:recentre` (system)

The board is never authored to move. D7: for each step the layout is packed for that step's rest state; what rests on the board glides once, as one group, straight to where the board will sit centred with the step in, and then the step's own moves play. Nothing glides after a step rests. The first frame opens centred with no motion. A full working scrolls up a line by itself. A widget's columns repack one region gap (40px) apart as controls come and go.

| Field | Value |
|---|---|
| Says | nothing (it keeps the board readable) |
| Channels | translate (the whole board group), opacity (lines leaving the top on scroll) |
| Duration | morph 600ms |
| Easing | ease-move, straight |
| Form: repack | one glide of the whole content to the step's centred rest layout, before the step's entries |
| Form: scroll | the working is full: everything glides up one line pitch; what passes the top leaves |
| Form: balance | a widget column packed one region gap (40px) apart and centred; glides when a control comes in or leaves |
| Form: anchored | a shape the learner resizes by its corner: placed once for the largest planned shape, never repacks; tiles that stay never move |
| Form: stagger | siblings arriving start 70ms apart (learn); practice profile staggers by count |
| Standard | repack |
| Stressed | none (layout never carries emphasis) |
| Sound | whoosh when the board glides; none when nothing moves |
| End state | the step's content centred at rest |
| Reduced motion | every placement at once |
| Look-here signal | no |
| Rules | never authored; a group laid out once as a whole: one glide straight to where the whole group will sit, none while its parts come in; resting parts never move among themselves; when nothing needs to move nothing moves, and no sound; hidden, waiting and leaving pieces are not counted |
| Folds (old ids) | move:recentre, move:scroll, move:staggerByCount, stage() |

#### 21. Point - `move:tapHint` (system)

A simple hand (white with one outline) pressing on what to act on. Not a text or spoken hint and never the tutor's pointer. On a choice group it visits each option once, one press each, and never rests on one. The first-cue form dims the board round where to start the first time a learner meets an act.

| Field | Value |
|---|---|
| Says | act here (the learner's own finger) |
| Channels | translate (the finger press 4px), opacity (the press ring; the cue scrim) |
| Duration | hint-loop 1.6s per press, 3 presses (4.8s), then rests; first cue: scrim in over enter 340ms, hand on screen cue 3.8s, scrim out over enter 340ms |
| Easing | ease-in-out (press ring: ease-out; scrim in ease-out, out ease-in) |
| Form: press | 3 presses then rests, or stops at the first tap there |
| Form: sweep | on a choice group: one press on each option in turn, leaves after the last or at the first tap |
| Form: reveal | rests on the answer on purpose: only in the show-it rung (guided handling and the tutor's move) |
| Form: first-cue | learn: scrim with a clear hole round the start, hand presses there for 3.8s, scrim lifts; a tap there ends it sooner |
| Standard | press (or sweep on a group) |
| Stressed | first-cue |
| Sound | hint (sine 1047 Hz with a faint 1568 Hz above); practice cue is silent |
| End state | removed on the tap, after the last option, or when the cue ends |
| Reduced motion | the hand stands still on the target; the cue's scrim and hand stand still for 3.8s |
| Look-here signal | yes: counts as the one attention target |
| Rules | one per board; while it shows it is the board's one attention target; never points at the answer except in the show-it rung; never while the tutor's pointer shows; shown again only as the idle ladder's first, silent rung or in show-it |
| Folds (old ids) | move:tapHint, move:firstCue |

#### 22. Carry - `move:carry` (system)

A value travels on an arc from its source to where it is used or where it was asked, keeping its role; the source stays marked, so every number's origin is seen. A given leaves the statement or a figure label; a found value goes into its slot and later comes back; a picked or found value fills the ? that asked.

| Field | Value |
|---|---|
| Says | this value comes from there and goes here |
| Channels | translate, opacity |
| Duration | morph 600ms |
| Easing | ease-move |
| Form: extract | a given from the statement or a figure label into the working, arc apex .6 x arc-lift (30px); Attention role; the source stays marked |
| Form: deposit | a found value from the working into its slot in the knowns rail or a table cell; the slot comes to strength in the Action role |
| Form: recall | a known from the rail into a later line; Action role kept |
| Form: fill | a copy of the value travels into the ? that asked (the working's blank, a label on the model); the ? reads the value in the Action role; the copy goes; options leave after |
| Standard | the form named |
| Stressed | fill of the final answer + Flash on the filled ? |
| Sound | whoosh; deposit lands with pop (old soft-hit); fill lands with pop |
| End state | the value in its target in its role; the source still marked |
| Reduced motion | at the target at once; end sound once |
| Look-here signal | no |
| Rules | givens are extracted and knowns recalled, never retyped; a value found by working travels back to where it was asked |
| Folds (old ids) | move:extract, move:deposit, move:recall, move:fillUnknown, move:fillLabel |

### 2.3 Old moves to new (all 68)

| Old move | New |
|---|---|
| `move:answerFrame` | move:focusFrame (answer form) |
| `move:appear` | move:appear |
| `move:arc` | move:glide (arc form) |
| `move:bounce` | move:bounce |
| `move:braceParts` | move:annotate (brace) |
| `move:bringIn` | move:appear (offer form; stressed) |
| `move:controlMotion` | split: reveal, slideIn, pop -> move:appear; right, wrong -> move:judge (control); listen, loading -> the basic component's own loop (not a move) |
| `move:converge` | move:transform (merge) |
| `move:copyDown` | op copy-down (move:glide + move:rest) |
| `move:copyMove` | move:glide (copy form) |
| `move:countBadge` | move:countBadge |
| `move:deposit` | move:carry (deposit) |
| `move:draw` | move:draw |
| `move:endLine` | move:annotate (end-line) |
| `move:extract` | move:carry (extract) |
| `move:fadeIn` | move:appear (fade form) |
| `move:fillLabel` | move:carry (fill) |
| `move:fillUnknown` | move:carry (fill) |
| `move:firstCue` | move:tapHint (first-cue) |
| `move:focusFrame` | move:focusFrame |
| `move:glide` | move:glide |
| `move:glyphArrive` | composition: move:make-room + move:appear + move:flash |
| `move:guideLine` | move:annotate (guide) |
| `move:hop` | move:glide (hop form) |
| `move:judge` | move:judge |
| `move:leave` | move:leave |
| `move:lift` | move:drag (lift) |
| `move:lineUp` | move:glide (line-up form); the compare sequence |
| `move:markZone` | move:judge (zone); pick -> move:shadePart |
| `move:moveAway` | move:leave (away form) |
| `move:mute` | move:rest (history) |
| `move:note` | move:annotate (note) |
| `move:outlineParts` | move:annotate (outline) |
| `move:part` | move:transform (part) |
| `move:percent` | move:transform (notation) |
| `move:physics` | pack (domain move: weight); not base |
| `move:pulse` | move:flash (times form) |
| `move:reach` | move:draw (reach) |
| `move:recall` | move:carry (recall) |
| `move:recentre` | move:recentre (automatic only) |
| `move:rest` | move:rest |
| `move:returnHome` | move:drag (home) |
| `move:role` | move:annotate (role) |
| `move:scroll` | move:recentre (scroll) |
| `move:send` | move:glide (stressed) |
| `move:settle` | move:drag (land); also the feel of move:bounce |
| `move:shadePart` | move:shadePart |
| `move:sheen` | move:ring (stressed) |
| `move:snap` | move:drag (seat) |
| `move:splitOpen` | move:transform (split) |
| `move:staggerByCount` | move:recentre (stagger); the count formula moves to the practice profile |
| `move:strike` | move:draw (strike) |
| `move:swapGlyph` | move:replace (swap) |
| `move:tapHint` | move:tapHint |
| `move:targetState` | the state matrix (no motion); verdict states via move:judge |
| `move:teeter` | pack (compare widget's relation move); not base |
| `move:tint` | gold -> move:highlight; categorical hues -> move:annotate (hue) |
| `move:toolCut` | pack (tool cut); its line is move:draw |
| `move:turn` | move:glide (turn form) |
| `move:turnGlyph` | move:replace (turn) |
| `move:typeIn` | move:appear (type form) |
| `move:unjudge` | move:judge (clear) |
| `move:unmark` | move:annotate (clear) |
| `move:unmarkZone` | move:judge (clear) |
| `move:unmute` | move:rest (release) |
| `move:unpart` | move:transform (part, played back) |
| `move:unpercent` | move:transform (notation, played back) |
| `move:unrest` | move:rest (release) |

Behaviour tokens: each of the 66 behaviour tokens merges into the record its move maps to above; these three name a move under another name (make-room plays the retired travel, attention plays setState, clear-working plays leave).

## 3. The 30 learner verbs

A verb is a learner act on a named part of a model or control. The learner's gesture emits one `act` event, unjudged; the application judges with the step's `right` predicate (and `until` when several right acts are needed); the board then plays the ladder (section 4). A model declares which verbs it accepts.

- **event**: every learner gesture emits one act event to the application, unjudged; the application judges and the board then plays the ladder. A step arms only its targets; other parts do nothing.
- **response**: every act gets a visible response within about 100ms: a control's press travel (press 70ms) or the part's own first response (Shade, lift)
- **hit**: targets meet the band's hit size (56 Early and Middle, 44 Upper and Senior, D12; practice 47.6, D5); a small or thin target gets a hit-sized disc behind it
- **keyboard**: tap: Tab then Enter or Space; drag: Enter or Space lifts, arrows move gap to gap, Enter or Space drops
- **learnerMakesTheChange**: a verb whose result the learner makes starts from the state before it (result hidden); the board never shows the change already made
- **oneOffs**: lesson-specific acts (dot-field shells, sequence growing, figure spirals, koch and similar) are kit moves in chapter packs on the open slot, not base verbs (D9)

| # | id | The learner | Acts on | Event | Judged | Right | Not yet |
|---|---|---|---|---|---|---|---|
| 1 | `interaction:pick` | taps a part of the model to choose it (one, add each once, or toggle in and out) | an armed part of a model: piece, cell, row, dot, zone, thing | `act {verb: pick, component, part, index, picked, count}` | predicate over the part tapped, or the picked set and count; until holds for several right picks | the part stays shaded (Shade) + Judge correct | the part shakes and stays plain (Shake); toggle out plays the undo |
| 2 | `interaction:choose` | picks one option card (or every right one) | an option in a choice group (a control) | `act {verb: choose, component, option}` | the option equals the right one (choose-many: the set equals the right set) | option correct (hue + tick, settled) + Carry fill of its value into the ? that asked; the other options leave | option wrong (hue + cross, kept); no flash on a control |
| 3 | `interaction:enter` | types a number or a fraction into a blank or on the pad | a blank, an input, a fraction's top and bottom boxes | `act {verb: enter, component, value}` | the value equals the expected value (a fraction by its stated equivalence rule) | the entry takes the correct state; the written answer settles in place | the entry takes the wrong state, kept beside the next try |
| 4 | `interaction:shade` | taps or drags across parts to fill them | the parts of a fraction model, a grid, a sector | `act {verb: shade, component, values.shaded}` | the shaded count (and, if asked, which parts) against the expected | the shading stays + Judge correct (+ Count if the amount is named) | Judge wrong on the model; the shading stays as the learner left it |
| 5 | `interaction:cut` | cuts a whole into equal parts, or along an offered line | a whole (bar, circle, sheet, shape), or an offered faint line | `act {verb: cut, component, parts, line}` | the number of parts (and equality where asked) against the expected | the cut lines draw (Draw) + the parts open a gap (Transform part bump) + Judge correct | the cut is undone (Exit of the lines) and Judge wrong; or the model's wrong ending plays (reply kind moves) |
| 6 | `interaction:fold` | folds a flap or a sheet over a line (and unfolds it) | a sheet, a strip, a net, a figure's half | `act {verb: fold, component, line, direction}` | the fold line or count of folds against the expected | the fold lands (crease sound) and rests folded; Judge correct | the sheet unfolds back (Move back) + Judge wrong |
| 7 | `interaction:count` | taps each unit in turn to count it | units of one figure | `act {verb: count, component, index, count}` | until every unit is counted once; the total against the expected | a badge on each tapped unit (Count), then the label naming the total | a unit tapped twice shakes; the count does not advance |
| 8 | `interaction:group` | rings parts into equal groups | things in a collection, rows, columns, blocks | `act {verb: group, component, groups}` | the groups are equal and of the expected size or number | each group takes an outline ring (Annotate) and a shared hue; Judge correct | the unequal group shakes; its ring stays for the next try |
| 9 | `interaction:share` | deals things one at a time into groups | a pile and its holders | `act {verb: share, component, holder}` | until the pile is dealt; equal shares | each thing arcs (Move arc) into its holder with a drop; Judge correct at the end | a thing dealt to a full holder goes home (Drag home) |
| 10 | `interaction:bundle` | joins ten ones into a ten (or breaks a ten into ones) | base-ten ones and tens | `act {verb: bundle, component, direction}` | exactly ten joined, or a ten broken when asked | the ones merge into a ten (Transform merge) | fewer than ten: they shake and stay apart |
| 11 | `interaction:drop` | drags a piece, card or token onto a target slot | a slot, a part of a figure, a bin, a gap in a line | `act {verb: drop, component, piece, target}` | the target matches the piece's right place | Drag seat and land | Drag home with the wrong mark kept; a drop on nothing goes home unmarked |
| 12 | `interaction:order` | puts cards or pieces in order | a row of cards | `act {verb: order, component, order}` | the order list equals the expected, judged in place | cards settle in order (Displace close up) + Judge correct | the misplaced cards take the wrong mark in place; the order stays |
| 13 | `interaction:sort` | puts each item in its group | items and bins | `act {verb: sort, component, item, bin}` | the item's bin is its right group | Drag seat into the bin | Drag home, wrong mark kept |
| 14 | `interaction:match` | links an item with its partner | two sets of cards or representations | `act {verb: match, component, from, to}` | the pair is a right pair | a guide line joins them (Annotate guide) + shared hue | both shake out of step and tilt away (mismatch recipe) |
| 15 | `interaction:hop` | steps a marker along a line, one place or one jump at a time | a marker or token on a number line, a decimal point | `act {verb: hop, component, steps, to}` | the landing value (or steps taken) against the expected | Move hop with a tick per step; the trail is labelled at its apex | the marker hops back to its start (Move hop) + Judge wrong at the landing |
| 16 | `interaction:place` | puts a point or marker at a value on a line | a number line's track | `act {verb: place, component, value}` | the value at the snapped tick equals the expected | the marker lands (Drag land) + Judge correct | Judge wrong; the marker stays where placed for the next try |
| 17 | `interaction:plot` | taps a grid point to plot it | a graph's grid | `act {verb: plot, component, x, y}` | the point equals the expected coordinates | a dot drops with a ring that swells once (Judge point) | the dot takes the wrong mark; kept until solved |
| 18 | `interaction:draw` | draws a line or segment through points | points on a figure or graph | `act {verb: draw, component, from, to}` | the line passes through the expected points | the line draws (Draw) + Judge correct | the line leaves (Exit) + Judge wrong |
| 19 | `interaction:zoom` | opens an interval into smaller parts | an interval of a number line | `act {verb: zoom, component, interval}` | the interval opened is the one asked | the interval opens level by level (Transform split) to the next ticks | Judge wrong on the interval tapped |
| 20 | `interaction:build` | adds a unit: a tile, a cube, a row, a layer, a counter | an area model, cubes, a dot field, a stack | `act {verb: build, component, count}` | until the expected count or shape is reached | each unit arrives (Enter, drop) with a running count | a unit beyond the target shakes and leaves |
| 21 | `interaction:take` | takes parts or units away | parts of a model, a stack, a tape | `act {verb: take, component, count}` | the amount taken against the expected | the taken parts leave or lift out (Exit or Move) | the parts return (Move back) + Judge wrong |
| 22 | `interaction:reveal` | lifts a cover after committing an answer | a card's cover | `act {verb: reveal, component}` | not judged (a check of what was committed) | the cover lifts (Exit) and the answer fades in (Enter fade) | none |
| 23 | `interaction:flip` | turns a card to its other representation | a flip card | `act {verb: flip, component}` | not judged | the card turns (Replace turn, whoosh) | none |
| 24 | `interaction:transform` | translates, reflects, rotates or dilates a figure | a figure and its image | `act {verb: transform, component, kind, args}` | the image's position, turn or scale factor against the expected | the image arrives from the figure (Move; dilation: the only scale, where size is the maths) | the image returns to the figure + Judge wrong |
| 25 | `interaction:fit` | lays one figure or piece on another to compare | two figures or pieces | `act {verb: fit, component, piece, onto}` | whether they match (congruence, equal size) | the piece glides on and sits (Move straight), outline trace lit | the gap shows (Annotate reference outline) + Judge wrong |
| 26 | `interaction:measure` | reads a length or angle with a ruler or protractor | an instrument seated on a figure | `act {verb: measure, component, value}` | the reading equals the expected value with its unit | the reading is written beside (Annotate note) | Judge wrong on the reading |
| 27 | `interaction:construct` | plays one construction step: open the compass, swing an arc, draw an angle | an instrument and a figure | `act {verb: construct, component, step}` | the step's radius, angle or arc against the expected | the arc or line draws (Draw, scratch) | the step is undone (Exit) + Judge wrong |
| 28 | `interaction:set` | drags a handle or slider to an amount (a corner, a level, a radius) | a slider, a shape's corner, a beaker's level | `act {verb: set, component, value}` | the value against the expected | the shape rests at the amount; tiles that stay never move | Judge wrong; the handle stays where left |
| 29 | `interaction:operate` | does the same to both sides, or moves a term across | a balance, an equation | `act {verb: operate, component, op, value}` | the operation keeps the balance and is the expected step | both sides change together; a crossing term arcs over the = and turns into its inverse (op cross) | the balance tips and returns; Judge wrong |
| 30 | `interaction:open-level` | opens the next level of a tree of choices | a branch of a factor, probability or choice tree | `act {verb: open-level, component, level}` | the branch opened is the one asked (or not judged when exploring) | the level grows as one group (Enter, stagger 70ms) | Judge wrong on the branch |

**Old interactions folded into each verb** (examples, not exhaustive):

- `interaction:pick`: gesture tap, fraction.pickPiece, fraction.pickRow, fraction.pickDot, figure.pickPiece, figure.pickShape, figure.pickDot, counting.light, structure.light, control.pick
- `interaction:choose`: answer:choose, answer:choose-many
- `interaction:enter`: answer:number, answer:fraction, control.fill, content.fill, content.missing
- `interaction:shade`: fraction.shade, counting.shade, figure.shadePiece, dot-field.paint, dot-field.colour
- `interaction:cut`: fraction.slice, fraction.cut, figure.cutAt, figure.cutAlong, figure.cutThrough, dot-field.cut, tape.split, number-line.split, story.split
- `interaction:fold`: sheet.fold, sheet.unfold, figure.fold, figure.unfold, figure.foldOver, figure.unfoldOver, figure.foldKept, figure.unfoldKept
- `interaction:count`: counting.check, dot-field.count, figure.countLayers, counting.mark
- `interaction:group`: counting.ring, counting.pair, dot-field.equalRows, verb:group
- `interaction:share`: counting.share, counting.dealOne, counting.pickHolder, fraction.addShare
- `interaction:bundle`: counting.bundle, counting.unbundle
- `interaction:drop`: control.drop, number-line.drop, number-line.seat, place-value.drop, place-value.seat, working.place, op:grab
- `interaction:order`: answer:order, control.check (reorder), content.sort, chart.sort
- `interaction:sort`: answer:sort, control.drop (bins)
- `interaction:match`: answer:match, control.link, control.showLinks, tape.match
- `interaction:hop`: number-line.jump, number-line.hop, number-line.climb, counting.walk, verb:hop
- `interaction:place`: number-line.place, number-line.addMarker, number-line.lay, number-line.read
- `interaction:plot`: graph.plot, answer-type:board-plot
- `interaction:draw`: graph.drawLine, graph.draw, figure.draw, graph.slope
- `interaction:zoom`: number-line.zoom, number-line.zoomOut
- `interaction:build`: area-model.build, figure.addCube, figure.addLayer, figure.build, figure.fillLayer, dot-field.addRow, dot-field.build, counting.stack, fill-whole.add, chart.grow
- `interaction:take`: tape.take, fill-whole.take, counting.unstack, area-model.clear
- `interaction:reveal`: card.reveal, card.cover, control.reveal, figure.reveal
- `interaction:flip`: card.flip
- `interaction:transform`: transform.translate, transform.reflect, transform.rotate, transform.dilate
- `interaction:fit`: transform.fit, fraction.layOn, figure.layPiece, figure.layCopies, figure.laySquare, dot-field.fit
- `interaction:measure`: instrument.measure, construction-mark.measureOff
- `interaction:construct`: instrument.construct, instrument.arc, instrument.setRadius, instrument.drawAngle
- `interaction:set`: area-model.resize, area-model.reshape, instrument.pour, counting.setTo
- `interaction:operate`: instrument.operate, equation.moveTerm, equation.check
- `interaction:open-level`: structure.branch, structure.collapse, structure.openLevel, structure.growLevel

## 4. The feedback ladder

The application judges; the board only shows the verdict. Every rung is a mark (hue + glyph) plus one motion plus one sound, never colour alone. Positive lifts, negative shakes, neither scales. Wrong never penalises: it means not yet. A learner step always ends.

- **Required fields:** expect (what answer, and its right predicate); line (the step's one tutor line).
- **Derived:** afterRight line, not-yet reply kind, hint lines and the show-it source have derived defaults; a step that can be answered wrong with no show-it source (no demonstrate, no expected act, no right parts to tap) is refused by check.

| Rung | When | Line | What moves | Sound | What stays | Timing |
|---|---|---|---|---|---|---|
| right | the application judges the act right | afterRight line: praise naming what is right, then what follows | Judge correct on the thing acted on: hue + tick + Bounce standard (lift 8px over swell 900ms); siblings recede to rest .4; then afterRight's acts in order | right (right-small for a step inside a longer problem; solved for the final answer) | the correct mark stays until the stage changes; earlier wrong marks are cleared once solved | the line and the moves start together; the judgement holds until speech end, else hold 1800ms |
| not-yet | wrong tries 1 and 2 (per gate, counted again at each new sub-goal) | a reply about that answer (never one fixed line naming a different mistake) | Judge wrong: hue + cross + Shake (learn: wiggles for the hold; practice: once over 600ms); a refused drop: Drag home | wrong | the wrong mark and the wrong attempt stay visible while the learner tries again; a zone's cross clears for the next try; no control flashes on failure | the line and the moves start together; the hold is the author's (until speech end, next step or end), else hold 1800ms |
| show-it | after the not-yet rungs are spent: by default the third wrong try (two hints given); a gate with few choices may come sooner (a wrong try that leaves one option untried; or a limit of 2); on a tutored board the tutor sets the order | guided: the answer with its reason; demonstrate: Watch: ... | Point reveal on the answer, Recede the rest of the board (rest .4) during the tutor's move; the tutor's pointer, never the learner's tap hint | none of its own (the acts bring theirs) | the wrong attempt stays beside the shown answer | the line and its acts start together; the acts follow at rest |

**Not-yet reply kinds** (exactly three):

- `reply`: the line alone; nothing on the model moves (default when no acts are given)
- `moves`: the line, then the model's wrong ending (acts given; an empty list plays nothing) (default when acts are given)
- `stays`: the picture stays as it is and afterRight's moves play again, less any that tell the answer (marked tells, a Judge or zone verdict) and less any words written on the board

**Hints (D6, #890):** per D6: try 1 may add text hint 1, try 2 text hint 2; at most two, in sequence, secondary to the tutor's speech, each expanding in place (Enter over enter 340ms) into room reserved for it; help shows before it tells (count, line up, ask again with the marks still on).

**Show-it forms, in order:**

- `guided`: the answer shown beside the kept wrong attempt, with its reason in the line; the right option takes revealed (correct hue, dashed correct edge, fading in over enter 340ms), or Point reveal rests on the right part; the learner is asked to make the move
- `demonstrate`: the tutor's move, if the learner misses again or the idle ladder is spent: its line (Watch: ...), then its acts; source order: the step's demonstrate acts, else the expected act played, else a tap on every right part in turn
- After: no praise follows a demonstration: the learner did not do it; the act is recorded as demonstrated, not as the learner's evidence.

**The ladder by try** (one gate; the count starts again at each new sub-goal):

| Try | Rung | Board shows | Line |
|---|---|---|---|
| right at any try | right | correct mark + Bounce; siblings rest .4 | praise, then what follows |
| wrong 1 | not-yet | wrong mark + Shake (kept); text hint 1 expands in reserved room | reply about that answer |
| wrong 2 | not-yet | wrong mark + Shake (kept); text hint 2 expands in place | reply about that answer |
| wrong 3 | show-it (guided) | the answer revealed beside the kept wrong attempt; Point reveal on it | the answer and its reason; asks the learner to make the move |
| wrong 4, or idle ladder spent | show-it (demonstrate) | the tutor's move: rest of board at .4, tutor's pointer, the expected act played | Watch: ...; no praise after |

A gate with few choices may skip a not-yet rung (a wrong try that leaves one option untried goes to show-it at once; or a limit of 2). On a tutored board the tutor sets this order; the board supplies each rung on call.

**The seven feedback recipes** (fixed; never a primitive of their own):

| Recipe | For | Built from |
|---|---|---|
| correct | a judged answer is right | mark (correct hue, border, tick) + Bounce + right |
| wrong | a judged answer is not yet right | mark (wrong hue, border, cross) + Shake + wrong; kept until solved |
| final-result | the answer the steps were for | Highlight held + Ring + Recede the working + solved (stressed: the board's one stressed moment) |
| key-inference | the idea to keep | Recede the rest + Highlight held (stressed) + Ring stressed (its sheen pass) + a chime (U7: no chime in the palette; provisional right-small) |
| digit-highlight | this digit, inside the number | Displace the neighbours a small gap (U8: size not given) + Highlight behind the digit; release closes the gap |
| mismatch | these two do not match | both marked wrong + Shake each, out of step, then they tilt away from each other and back (U8: offset and angle not given) |
| refused | that cannot go there | Shake at the target + Drag home |

### 4.1 Learn and Practice (profiles)

Learn is the base (D5). Practice overrides only the keys below; the base never names a consumer.

| Key | Learn (base) | Practice |
|---|---|---|
| hit-size | band hit size (56 Early and Middle, 44 Upper and Senior) | 47.6px |
| hint-size | 56px | 47.6px (15% smaller) |
| first-cue | scrim with a hole, hand 3.8s, once, the first time (the host decides when); hint sound | no scrim; every target pulses opacity 1 to .35 to 1 over draw 900ms, ease-in-out, 2 times; the hand taps the first target for 3.8s; silent; on every load; stops at the first touch anywhere |
| cue-first | 0ms | 500ms |
| cue-again | never | 11s |
| cue-pulses | 0 | 2 |
| wrong-wiggle | a stage object's wrong mark wiggles until the hold ends | a wrong target shakes once (-1, +1, -.66, +.33 x 3px over morph 600ms, ease-in-out), then is still; its mark is a cross on a red disc at the part's top-right corner, radius 10 board units, edge 1.6 surface, cross stroke 2.2 round-ended, drawn above any overlay |
| stagger | 70ms whatever the count | the whole run starts within 600ms: up to 3 items 160ms apart; up to 10: 600ms / n, at least 55ms; up to 30: 600ms / n, at least 20ms, at most 160ms; past 30: a row at a time (items within 6 units of one height), rows staggered the same way |
| revealed-on-figures | refused (revealed only on options) | allowed |
| count-badge-small-things | numbered as any unit | a small thing apart is numbered by a corner tag: disc radius 10px, numeral 14px, fixed on screen; top-right, else the next free corner |
| commit | a tap or drop is judged as it lands | Check: the learner commits with a Check control before judging (U10: D5 names Check; exact scope not stated) |

## 5. Voice clock and step pacing

- **The voice is the clock.** A step's moves start as its line starts. The host reports only that speech has ended, never which word is spoken, so nothing is timed to a word or to a line's expected length.
- **One thing at a time.** one claim, one focal element, one look-here signal at a time (Ring, Flash, Highlight, Point, or a feedback recipe); what moves now matters now; what has been explained rests
- **The board grows, never cuts.** the first frame shows only what is there, centred; each given is built on screen; header context first, the single whole first
- **Within a step.** a step's acts play in order, each starting as the one before comes to rest (every move resolves at rest, so there is no guessed delay); acts wrapped together start at once; siblings stagger 70ms
- **When a step ends.** an app step ends when its line has ended and its moves rest; a learner step waits for the act and always ends (right, or show-it)
- **A run of steps.** played as a whole run (a video, a reference), steps sit one beat (450ms) apart; a step marked flow follows with no beat, for one continuous method
- **Silent beat.** the observe sequence's silent beat is 2 beats (900ms)
- **Judgement hold.** until speech end, the next step or the end, as the author says; else hold 1800ms; never estimated from a line's length
- **Pause.** pause freezes every wait; resume continues each with the time it had left
- **Idle prompts.** the idle ladder's first rung is the silent tap hint (Point: 3 presses of 1.6s); the tutor's spoken nudges follow (nudge sound). Idle timings are the host's, not Canvas's (U2). The only idle timer Canvas defines is practice's cue again at 11s.

| Gap | Value |
|---|---|
| siblings arriving | stagger 70ms |
| symbols written | type-gap 110ms |
| counted units | beat 450ms (quick 120ms) |
| script steps in a run | beat 450ms (flow: 0) |
| observe silent beat | 2 beats = 900ms |
| judgement hold, none given | 1800ms |
| flash hold | 1 beat 450ms (stressed 2 beats 900ms) |
| ring | 2 pulses x 1.4s = 2.8s, then held |
| tap hint | 3 presses x 1.6s = 4.8s, then rests |
| first cue | 3.8s (practice: from 500ms, again at 11s) |

**The five sequences** (chosen by what the learner should do in the moment; each a fixed spine a widget or template fills):

| Sequence | The learner | Spine | Ends on |
|---|---|---|---|
| observe | looks, then notices | Enter the model; silent beat (900ms); Ring on what to notice; the question arrives as the footer cue (Enter) | the learner looking at one element, with a question |
| build | follows a construction, or makes it | header context centred; the whole first (Enter offer); each change in order, one per line (Draw, Shade, Transform part); then its symbol (Enter type); then the cue | the model and its symbol side by side |
| explain | connects words to the model | the board already built; as each term is named, Highlight it in the sentence, the symbol and the model at once; Count or Draw reach if it counts or points; release before the next term | every term released; the sentence rests |
| compare | sees two things against one measure | Enter the second model beside the first at the same unit; Move line-up on one start line; the relation in its slot | both models and the relation |
| check | answers, then sees the result | Ring on the answer surface; the learner acts; the application judges; the ladder; a wrong mark stays until solved | the judged answer |

The status quo mockups place lines at about 0.3s, 1.6s, 3.4s, 5.2s (observe) and 0s, 1.6s, 3.6s, 5.4s, 6.6s, 8.2s (build); these follow speech, not rules.

## 6. The 20 sounds

- **synthesis**: every sound synthesised live (noise, a glide or a bell); no files
- **peak**: sfx-peak .35
- **repeat**: the same pitch on repeats
- **mute**: host mute honoured on every call
- **verdicts**: a rising pair is correct only; a wrong answer is two level notes, never a fall
- **reducedMotion**: the end sound plays once
- **open**: a seat's own synthesised sound only inside the open slot, checked (D8)

| # | id | Group | Plays when | Voice |
|---|---|---|---|---|
| 1 | `sound:right` | feedback | a judged answer is right | two bells, G5 then C6, a fourth up, short ring so it clears the voice |
| 2 | `sound:right-small` | feedback | a small step right inside a longer problem | sine 880 Hz, 140ms, quiet |
| 3 | `sound:solved` | feedback | the whole problem solved; the answer framed; an activity complete | four bells rising, C5, E5, G5, C6 |
| 4 | `sound:wrong` | feedback | not yet: look again | two level triangle notes at 349 Hz, quiet |
| 5 | `sound:hint` | prompt | the tap hint or the first cue appears; a notice | sine 1047 Hz with a faint 1568 Hz above |
| 6 | `sound:nudge` | prompt | your turn; the attention ring; an idle nudge; a step begins | sine 698 Hz twice, quiet |
| 7 | `sound:select` | interface | an option chosen (arg off: cleared, sine 520 Hz) | sine 740 Hz, 40ms |
| 8 | `sound:toggle` | interface | a switch on (sine 600 Hz) or off (sine 440 Hz), each with a click; a tab chosen | a click and a sine |
| 9 | `sound:open` | interface | a panel opening (arg close: 1700 to 700 Hz, 140ms) | band-pass noise 700 to 1700 Hz, 160ms |
| 10 | `sound:blocked` | interface | a control that cannot be used yet | triangle 150 to 125 Hz with low noise, quiet |
| 11 | `sound:tick` | motion | a tap; one unit counted; a symbol written; a part seating; a hop step; a turn every 15 degrees | high-pass noise 3.2 kHz, 12ms |
| 12 | `sound:pop` | motion | a point or mark appearing; a split; a merge; a value landing in its slot | sine 660 Hz, 30ms |
| 13 | `sound:whoosh` | motion | an object travelling; the board gliding; a card or sign turning; a return home | band-pass noise 500 to 1800 Hz over the travel |
| 14 | `sound:drop` | motion | a soft stop on arrival; a landing (gain by impact for heavy things) | sine 300 to 220 Hz, 70ms + low noise |
| 15 | `sound:lift` | motion | an object picked up | sine 420 to 540 Hz, 50ms |
| 16 | `sound:scratch` | motion | a line, guide, strike, reach or construction drawing | band-pass noise 2.8 kHz over the stroke |
| 17 | `sound:crease` | material | a paper fold landing | band-pass 3 to 4.2 kHz, 60ms |
| 18 | `sound:crunch` | material | food cut or broken (chocolate: a crack and a triangle 240 to 110 Hz) | low-pass noise 900 to 500 Hz, 120ms |
| 19 | `sound:blade` | material | a knife, scissors or wheel cutting | rising air with a blade hiss, then a short metallic ring |
| 20 | `sound:pour` | material | liquid rising or falling | band-pass 600 to 1400 Hz rising, or 1400 to 600 Hz falling, over the change |

**Old palette (52) to new:**

| New | Old names folded in |
|---|---|
| sound:tick | tick, click, ratchet, rattle, brush |
| sound:pop | pop, pop-drop, soft-hit, stagger |
| sound:drop | drop, thud, slap, tock |
| sound:whoosh | whoosh, whip, flip, fall, sweep, card-up, card-down, shimmer, rustle, zip |
| sound:lift | lift |
| sound:scratch | scratch, pen |
| sound:crease | crease |
| sound:crunch | crunch, snap |
| sound:blade | blade, snip, rumble |
| sound:pour | pour |
| sound:right | right |
| sound:right-small | right-small |
| sound:solved | solved, complete |
| sound:wrong | wrong |
| sound:hint | hint, notify |
| sound:nudge | nudge, start |
| sound:select | select, deselect |
| sound:toggle | toggle-on, toggle-off, tab |
| sound:open | open, close |
| sound:blocked | blocked |
| pack (physics: a beam or swing) | creak |
| pack (instruments: metal on contact, a compass starting) | ring |

## 7. The 19 working ops

- A worked solution is steps, one per learner act; each step changes the line once in a way the learner can follow.
- When two things must happen at once, wrap them in together.
- The line above is history: a new step starts with copy-down, the old line muted and readable.
- Every line is born from the line above and every number has a visible source (split, merge, insert, substitute, carry from a given or known, or the first line); no side labels.
- Ops start as the step's line starts.
- A full working scrolls up by itself (Layout scroll); no op names it.
- Setup (statement, figure, ledger, cells, slots, band, rule, line, note, tight, wait, clear) are widget slots, not ops.

| # | id | Name | Family | Intent | What it changes | Built from |
|---|---|---|---|---|---|---|
| 1 | `op:copyDown` | copy-down | carry the working | start the next step from the line as it stands | a live copy of the line one pitch below; the line above muted | move:glide, move:rest |
| 2 | `op:focusFrame` | focus | carry the working | show which part acts next | a frame round the part about to act, travelling to the next; the rest of the line still | move:focusFrame |
| 3 | `op:tint` | same-colour | carry the working | show that things are the same thing before they act (like terms, matching factors) | those tokens take one categorical hue | move:annotate |
| 4 | `op:countBadge` | count | carry the working | count what matters (decimal places, repeated factors) | numbered badges over the tokens one beat apart, then gone | move:countBadge |
| 5 | `op:splitOpen` | split | change a part in place | open a number into its factors or parts (18 to 6 x 3) | one token becomes several from where it stood; neighbours make room | move:transform, move:make-room |
| 6 | `op:merge` | merge | change a part in place | parts become one result (3 + 4 to 7) | tokens travel together and become one; the line closes the gap | move:transform, move:make-room |
| 7 | `op:turnGlyph` | flip | change a part in place | a sign becomes its opposite (> to <) | the sign token | move:replace |
| 8 | `op:replace` | substitute | change a part in place | a value from elsewhere takes a letter's place | the letter leaves; the value arcs in from its source | move:carry, move:leave |
| 9 | `op:move` | cross | move terms | a term moves over the = and becomes its inverse | the term's place and its sign (+ to -, x to /) | move:glide, move:replace, move:make-room |
| 10 | `op:insert` | insert | move terms | a new factor or operation joins the line from where it came from | one token added; the line opens to make room | move:carry, move:appear, move:make-room |
| 11 | `op:remove` | remove | move terms | brackets, points or dots that have done their job go | those tokens leave; the line closes up | move:leave, move:make-room |
| 12 | `op:cancel` | cancel | move terms | cancelling partners go (3 x 5 / 3 to 5) | a stroke through each pair; they leave (or a 1 is left) | move:draw, move:leave |
| 13 | `op:distribute` | distribute | brackets | a multiplier reaches every term in the bracket (3(a + b) to 3a + 3b) | dotted reach arcs, then copies of the multiplier before each term; the bracket leaves | move:draw, move:glide, move:leave |
| 14 | `op:collect` | collect | brackets | every pair of terms makes a product on the next line ((a + b)(c + d)) | copies of two terms travel down on an arc into what they make | move:draw, move:glide, move:transform |
| 15 | `op:joinFrac` | join-fractions | fractions | a product of fractions becomes one fraction | the x dissolves; tops onto one bar, bottoms under it, joined with x | move:glide, move:appear, move:leave |
| 16 | `op:addFrac` | add-fractions | fractions | fractions over one denominator become one bar | the tops line up with + over one denominator | move:glide, move:transform |
| 17 | `op:sum` | add-lines | column methods | stacked equations added column by column | copies drop under a rule and meet in their result per column | move:transform, move:appear |
| 18 | `op:carry` | carry | column methods | an overfull column passes its ten to the next column | the overfull sum sits small and unsteady; its ten arcs up to the next column; the ones digit settles full size (the one scale that is the maths) | move:glide, move:bounce |
| 19 | `op:bringDown` | bring-down | column methods | the next digit comes down into its own place-value column (long division) | one digit moved along a dotted guide into its column | move:glide, move:draw |

`op:together`: run two ops at once as one learner-visible change.

Dropped: learner-facing ops unused or merged: percent and unpercent (Transform notation, not an op), unreach, unfocusFrame, unfrac, wait, note, shake (Shake), underline (Annotate underline via same-colour), hop (Move hop), grab and ungrab (Drag, interaction drop), answerFrame (Frame answer), mute (Recede history), role (Annotate role), deposit (Carry deposit); setup ops become widget slots.

## 8. Unresolved

| id | Question |
|---|---|
| U1 | Move count: the brief says 16 primitives + 6 system moves; D13 removes Sheen and Pulse, so 14 primitives. The two places went to system moves point (tap hint) and carry (value travel). Confirm, or keep 20 and leave tap hint and carry as compositions. |
| U2 | Idle ladder timings (when the silent tap hint returns, when spoken nudges come) are the host's contract, not defined in Canvas. Only practice's cue again at 11s exists. |
| U3 | Pulse folds into Flash: old Pulse and glyph-arrive scaled to 1.18, Flash pops to 1.08. Keeping one scale (1.08) changes the feel of a glyph arriving. Keep 1.18 as Flash's times form, or accept 1.08. |
| U4 | Flash under reduced motion: status quo says the end state at once (no gold). Whether the gold tint should show still for its hold, so the notice is not lost, is not stated. |
| U5 | Shake stressed is 4px and 6deg, above the 3px rule for lateral motion. Keep as the stressed exception or cap at 3px. |
| U6 | A control's wrong flash: controlMotion wrong flashed a ring in the wrong hue, but the feedback contract (and #890) says a control never flashes on failure. This reference follows the contract: no wrong flash. |
| U7 | Key inference recipe names a chime that is not in the sound palette. Provisional: right-small. |
| U8 | Digit highlight gap and mismatch tilt offset and angle have no values in the status quo. |
| U9 | Tokens with no found use in status quo styles: merge-at .55, snap 48px, settle 1200ms, drop 16px. The offer form's faint opacity is not a stated token. Values for these must be measured on a rendered board before building. |
| U10 | Practice Check (D5): which steps commit with a Check control and how a Check step is judged is not specified beyond 'Check'. |
| U11 | Show-it count: the status quo board ran show-it (the tutor's move) after two wrong tries; the relay ladder (and #890 interpretation) puts the answer at the third wrong try after two hints, and the tutor's move after one more miss. This reference follows D6: show-it at the third wrong try. |
| U12 | Whether acts within one board step play in order (each at rest) or together is inferred from 'every call resolves at rest'; confirm on a rendered reference board. |

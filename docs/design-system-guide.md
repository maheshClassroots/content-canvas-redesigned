# ccr: how the design system works, a review, and a plan for teams

21 Dec 2026. A study of the whole repo at commit 8cfbaeb (40 commits, local only, no remote). It covers how the system works on its own, where its rules come from, what guides an author, what it checks, where creative decisions are made, a technical review, and a plan for teams. Hyphens only, per the charter.

---

## 1. What it is, in one paragraph

ccr (Content Canvas redesigned) is a design system for maths learning applets. An author, usually an AI agent called a **seat**, never writes HTML, CSS or animation code. The seat writes a **spec**: a small JSON board that names components, their values, the words, and the steps (what the app shows, what the learner does, and how a wrong answer is answered). The system then draws the board, judges the learner, plays the motion and sound, and checks the result against its rules. Because the seat can only write ids and bounded values, most visual and motion rules cannot be broken: the wrong thing cannot be written.

## 2. The tiers: what is locked and what is free

| Tier | What | Where | Count | An author can |
|---|---|---|---|---|
| 0 Base | tokens (colour, 8 hues, spacing, radii), type ladder, bands (hit size, reading load), state matrix, layout grammar, moves, sounds, verb answer shapes, interaction hints | `base/*.json` (9 files) | 22 moves, 20 sounds, 17 verbs | change nothing |
| 1 Basic components | surface, text, button, option, pill, blank, pad, slider, target, arrange, card-turn, ... | `components/<type>/` | 19 | set values within bounds |
| 2 Domain components | fraction, fraction-chart, number-line, counting, tape, sequence, dot-field, figure, story | `components/<type>/` | 9 | set values within bounds, a preset, a hue |
| 3 Widgets | question-and-answer, claim-and-judge, story-scene, sequence-strip, growing-picture (cube-to-hexagon is now a chapter kit widget) | `widgets/<id>/` | 5 | fill holes only; the steps are fixed |
| 4 Open slot | a seat's own drawing, sealed and checked | promised in SPEC D1 | **not built** (a label only) | - |
| Packs | materials (roti, chapati, paper; cocoa and apple hues), motion kit | `packs/` | | |
| Chapter kits | named widgets per chapter (CBG06P1C01: cube-to-hexagon, and its boards on sequence-strip and growing-picture); registry generated | `kits/` | | choose a preset |
| Profiles | Learn (base) and Practice (holds answers until Check) | `profiles/` | 2 | choose one |

## 3. How it works on its own

```
 need ──► route ──► schema ──► fill ──► check ──► check --render ──► bundle ──► host mounts it
 (ids or     (one choice,   (exact      (holes or   (static:      (drawn: 3 frames x     (one self-     (player passes
  free text)  why, skeleton  fields,     skeleton    {check, path, 2 themes, every step, contained      profile, theme,
              or a refusal)  enums,      paths)      message, fix}) the wrong-answer      page,          motion; listens
                             bounds)                  ▲            ladder, a PNG each)    about 200 KB)  to events)
                                                      └──── fix loop until ok ◄──────┘
```

1. **Discover.** `canvas://pointer` (8.7 KB) lists every widget and component in one line each, plus the layout grammar. `find` searches by facets (model, idea, info role, tier, band).
2. **Route.** `route` takes a need, as ids or free text, and returns one choice. The rules are ordered with no scores: refuse, then gates (for example, a circle only for 2, 3, 4, 5, 6, 8, 10 or 12 parts; no number line for fractions below grade 5), then defaults (a round whole becomes a circle; compare becomes a fraction chart), then reads (3/4 becomes numerator and denominator). It returns a widget with its holes, or a board skeleton with a learner step, or a refusal with the reason and what to ask.
3. **Schema.** `schema <id>` gives the exact JSON Schema, with enums, bounds and the component's own moves (`x-moves`).
4. **Fill.** The seat writes the claim, lines, answer, options and values.
5. **Check (static).** `check` validates with no browser. Every finding has one shape, `{check, severity, path, message, fix}`, and the seat loops until `ok` is true.
6. **Check (drawn).** `check --render` plays every step at 988, 776 and phone widths, in light and dark. It walks the wrong-answer ladder, measures fit, contrast, text and hit sizes, and writes a PNG per step.
7. **Bundle.** `bundle` writes one self-contained page with only the runtime and data the board uses.
8. **Play.** A host calls `mount(host, spec, { profile, theme, reducedMotion, pacing })`. The board emits `step`, `line`, `ask`, `act`, `judged`, `rung`, `shown`, `rest` and `end`, and the applet page forwards them to its parent with `postMessage`.

Inside the runtime: `index.mount` creates a `Board`. The Board injects one stylesheet built from the tokens and the state matrix, lays out frame, zones and flow, and loads each component's `card.json` and `draw.js`.
- **Components never paint their own states.** They mark parts with a kind, and the state matrix paints them.
- **Judging is table-driven.** `base/verbs.json` gives the answer shapes, and the validator and the judge read the same table. Then the ladder runs: reply, hint 1, hint 2, show it.
- **Motion is data.** 22 moves run on the Web Animations API, and 20 sounds are synthesised with WebAudio.

The same five tools are reachable three ways: the CLI (`bin/ccr.mjs`), an MCP server (`mcp/server.mjs`, no dependencies), and the browser runtime.

## 4. Where it reads rules and guidelines from

| Source | Holds | Who changes it | Enforced by |
|---|---|---|---|
| `base/tokens.json`, `type.json`, `bands.json` | colour, contrast floors (text 4.5, graphics 3), type ladder, hit size 56/56/44/44, reading-load ceilings | core maintainers, via a ruling | construction (seats have no style surface) + drawn checks |
| `base/states.json` | the state matrix (default, selected, correct, wrong, muted, disabled + emphasis, attention), with documented divergences | maintainers | `check:state-not-allowed`, the CSS token test |
| `base/layout.json` | frames, flows, slots, fill per board kind, presets | maintainers | `check:fit`, `inside-slot`, `zone-share`, `fill` |
| `base/moves.json`, `sounds.json`, `hints.json` | every move and sound as one record, timings, prose rules (one look-here signal at a time; one stressed moment per board) | maintainers | construction + the moves suite; some prose rules unchecked (§6) |
| `base/verbs.json` | each verb's answer shape and reach tests, and which verbs can leak the answer | maintainers | `check:answer-shape`, `answer-hidden` |
| `components/<type>/card.json` | purpose, notFor, params with bounds, variants (parts, verbs, states), cross rules as expressions with a message and a fix, presets, examples, own moves with typed args | component owners; under 5 KB | `check:param-bounds`, `check:rule`, `check:move-args` |
| `profiles/*.json` | ladder shape, commit mode (on act vs Check), first cue, Practice overrides | maintainers | runtime behaviour |
| `router/rules.json` | refusals, gates, defaults, reads, layout presets | maintainers | the router tests (deterministic, no ties) |
| `widgets/<id>/widget.json` | fixed step spine, holes with bounds, a `fixed` list of what the widget always does | maintainers | `check:hole`, `widget-holes` |
| `spec/acceptance.md` | the register of 48 check ids: rule, severity, source | maintainers | itself |
| `spec/rulings.md` | dated, binding decisions that override a reference (V visual, M motion, L layout, P/S states, C copy), each baked into base data that cites it | the human or the orchestrator | the data it changes |
| `spec/architecture.md`, `layout.md`, `states.md`, `visual-reference.md` | prose contracts and the 38 visual rules | maintainers | partly by checks; the rest by review |

**What overrides what.** A ruling beats a reference file, and the base data then carries the ruled value. One example is M7: the interaction hints' 4.4 s loop replaces the old 1.6 s press. The relay's own rules (RULES-AND-GUIDELINES) still govern teaching judgement: narrative, misconceptions, voice, and the journey hue ledger. MIGRATION-PLAN §1 lists which relay rules would retire, which would be rewritten to point at a check, and which stay.

## 5. The skill layer: what guides an author today

- **No Claude skill exists for ccr.** The workspace's `fraction-content-cards` skill is for a different, older kit: watch-and-learn content cards built with `make_var.py`, citing Content Canvas 2.3.0. It does not use ccr.
- **The guidance a seat gets is built into the tools:**
  - The MCP server's opening instruction: route first, fill holes, schema for exact fields, check until ok, never write style, start at the pointer.
  - Two MCP prompts:
    - `build-board`: route; on a refusal, ask and never force a poor fit; fill only holes; never state the answer before the learner gives it; check until ok; never write style or motion.
    - `build-phase`: the same, plus one board per idea, the same hue for a learning group on every board, and one model for one quantity across the phase.
  - The `means`, `notFor` and `fix` texts inside cards and check findings.
- **Gap:** the prompts never mention `check --render`, looking at the PNGs, `bundle`, choosing a moment, or the interaction hints. The seat trials show that a static `ok: true` is not "done". One board passed with 0 errors and still taught wrongly.

## 6. The checks

### Four layers

| Layer | Runs | Proves | Needs |
|---|---|---|---|
| Static (`runtime/validate.js`) | `ccr check`, the MCP `check`, `ccr test` | the spec's shape, ids, bounds, cross rules, answer shapes, teaching rules (claim, ladder, answer hidden, gold once, one focus) | Node only |
| Drawn (`check/render.mjs` + `measure.js`) | `check --render` | fit and overlap, text floor and fit, contrast in both themes, hit size, fill, verdict colours, reduced motion lands the same, no runtime errors | Playwright |
| Behaviour suites | run by hand: `moves-test`, `fit-test` (2,664 drawings), `relayout-test`, `ui-test`, `filmstrip` | motion timing and end states, every domain card fits at its bounds, layout glides, real pointer and keyboard | Playwright |
| Unit (`ccr test`, 515 tests) | `ccr test` | expressions, notation, the solver, validator fixtures (good and bad), the router, cards, CSS tokens only, MCP, bundle size | Node; render smoke only with Playwright |

### The 48 check ids, by theme

| Theme | Count | Examples |
|---|---|---|
| Spec and library integrity | 15 | spec-shape, id-defined, param-bounds, rule, part-exists, card-shape |
| Layout and fit | 12 | fit, inside-slot, no-overlap, zone-share, focus-one, one-scale, fill |
| Text and notation | 5 | notation, text-floor, text-fit, footer-echo, reading-load |
| Contrast and colour | 4 | contrast-text, contrast-graphic, verdict-colour, context-quiet |
| Interaction and answer | 5 | answer-shape, expect-present, hit-target, verb-not-accepted, judged-once |
| Motion and attention | 3 | gold-one, move-args, reduced-motion |
| Teaching rules | 4 | claim (one sentence), answer-hidden, ladder-ends, moment-acts |

Severity is `error`, which blocks, or `warn`, which is only reported. Warns: reading-load, static zone-share, focus-largest, focus-fills, alias.

### What is weak or missing

1. **Not checked at all:**
   - The hint rules: one target, never on the answer.
   - Hue families (never violet with grape).
   - One stressed moment per board.
   - Option fairness in prose ("parallel in form", no "none of the above").
2. **Heuristic only:**
   - `answer-hidden` reads text with a pattern, and only for the four verbs that can leak (choose, count, key, fill). A shade or place board, or a picture that already shows the answer, passes.
   - `verdict-colour` is a hue window.
   - `claim` splits sentences on punctuation.
3. **Registered but never raised:** `judged-once`. `examples-draw` and `widget-holes` are not drawn automatically.
4. **Missing from the register:** five ids are in use but not in `acceptance.md`: state-element, motion-snap, one-copy, hole, runtime.
5. **Drawn coverage is optional:** every drawn check needs Playwright, found through `NODE_PATH`, and nothing runs them automatically. `ccr test` passes without a browser.
6. **`ui-test` asserts nothing:** it logs events, and it writes screenshots to an absolute path outside the repo.
7. **Some hardening tests check source code with patterns,** so they prove the code exists, not that it behaves.
8. **`contrast-graphic` misses figure parts:** it samples controls and surfaces but not SVG figure parts, although ruling V10 counts them.

## 7. Compliance and creativity: how the final look and interactivity are decided

The design keeps **creativity in the teaching choices** and **compliance in the craft**. Seats cannot write anything the system cannot check.

| Decided by the author (bounded) | Locked by the system |
|---|---|
| Which model shows the idea (routed, with the author steering the need) | Colours, type, spacing, radii, strokes |
| Layout: frame (stack, beside), flow (one, across, down), settings (mirror, header place, split, explain under or beside); a relayout mid-board | How every state looks (the matrix) |
| Values from each component's menu: parts, wholes, materials (roti, paper), labels, ruled, parted | Motion timing and easing; the 22 moves |
| Hue per learning group, at most 4 per board, from different families, never gold | The 20 sounds |
| The words: claim, header, cue, each line, the ladder reply and up to 2 hints, the right line, options | The ladder's shape (reply, hint, hint, show) from the profile |
| The story of the board: steps, which moves play and on what, what is stressed (once) | Hit sizes, contrast floors, reading-load ceilings |
| The learner's act and answer; the interaction hint's gesture and what it demos on | The hint's hand, ripple, ghost look and timeline |
| Widget holes | Each widget's step spine and `fixed` list |

**How creativity stays bounded:**
- Every free choice is a menu: enums, min and max, presets, and holes with lengths.
- Every combination rule is an expression with a fix.
- Every check finding names the path and the fix.

**Where human judgement is still needed.** No check can say whether a picture teaches. These stay with people:
- the **look gate**: a human plays every board in both themes;
- the misconception an option targets;
- whether a hint gives the answer away in a picture;
- the hue ledger across a journey.

The bench verdict (MIGRATION-PLAN §0) is clear on this. Size, compute and discovery wins are real, but the look gate is **not passed yet**.

**The biggest limit on creativity today:** the open slot is not built. Anything outside the 28 components, 6 widgets and 22 moves, such as a koch curve or a one-off lesson animation, needs a developer to add a component, a move or a chapter pack. A seat cannot draw it.

## 8. Technical review

### Structure

```
base/        9 JSON files: the locked law
components/  28 folders: card.json (the single authored home) + draw.js (4,253 lines in all)
widgets/     6 folders: widget.json + reference boards
runtime/     17 modules, plain ES modules, no framework, no build step
router/      rules.json + route.js
mcp/         dependency-free MCP server over stdio + tools.mjs (shared with the CLI)
bundle/      one-file applet builder (virtual fetch, inlined JSON)
check/       validator fixtures, drawn checks, suites, examples, a harness
spec/        acceptance register, rulings, architecture and references
profiles/, packs/, taxonomy/ (the map from the old 54 id kinds), bench/, study/
```

### Strengths

- **Data-driven base.** One record per move, sound, state and verb, so there is nothing to keep in sync.
- **Components are folders.** Adding one means adding a folder; the catalogue, router, MCP server and bundler find it.
- **One error shape** everywhere.
- **No eval and no HTML from spec text.** The rule language is a hand-written parser, and text goes in through text nodes.
- **No npm dependencies** at run time.
- **Measured wins over Content Canvas 2.5:**

  | Measure | Improvement |
  |---|---|
  | Bytes per applet | about 15x fewer |
  | Script time | 22x less |
  | First draw | 2.9x faster |
  | Seat reading when no widget fits | about 125x less |

### Weaknesses and risks, ranked

1. **No CI, no remote, no pinned tooling.**
   - Playwright is borrowed through `NODE_PATH` from another tool's install.
   - Missing Playwright silently skips every drawn check.
   - There is no lockfile, no `engines` field and no lint.
2. **No contract versioning.**
   - Specs pin only `"ccr": 1`.
   - The version `0.1.0` is written in two places.
   - Bundles freeze a runtime snapshot, so a fix never reaches shipped applets.
3. **Global state.**
   - Moves, sounds and CSS are module singletons built from the first board on a page.
   - `destroy()` leaves listeners, animations and audio running.
   - Two boards on one page, or a player that reuses a page, can leak.
4. **Accessibility.**
   - Keyboard support exists only in arrange, slider and number-line. SVG tap verbs (fraction shade, counting pick, target) are pointer only.
   - Verdicts, hints and lines are not announced through `aria-live`.
5. **Hot spots:**
   - `validate()` is one function of about 650 lines.
   - `board.js` (812 lines) mixes DOM, layout, acts, steps and the component context.
   - `moves.js` and `moves-more.js` (834 lines) use one-letter names.
   - Small helpers (`bare`, the `expect.on` shape) are written 3 to 6 times.
6. **Bundle headroom:**
   - The 256 KB budget is tested on one spec only; story-scene is 246 KB.
   - Hint and moves-more ship even when unused, and the minifier renames nothing.
7. **Fonts:** Roboto is named but never shipped, so text measures differently by device.
8. **Security edges:**
   - `postMessage(..., '*')` sends to any origin.
   - The MCP `bundle` writes to any path it is given.
   - The dev server's path check admits sibling folders and serves `.git`; it is bound to localhost.
   - Answers ship in the client. That is fine for learning, but not for assessment.
9. **Repo hygiene:**
   - 320 committed PNGs and GIFs (28 MB).
   - `.git` is 33 MB of loose objects that have never been packed.
   - `check/out` holds 154 MB, ignored.

## 9. Plan: integrating it for teams

### Roles

| Role | Owns | Works through |
|---|---|---|
| **Core maintainers** (2) | base, runtime, checks, router, rulings, releases | PRs with a ruling for every base change |
| **Component and widget owners** | named components, widgets, chapter packs | a card-change review: bounds, examples, a hint, drawn checks green |
| **Applet authors (seats, human or AI)** | specs only | the ccr skill + MCP tools; never code |
| **Reviewers (pedagogy and look)** | the look gate, misconceptions, the hue ledger | the render PNGs and the player, both themes |
| **Host integrators** (practice player, journey-kit, relay) | mount, events, profiles, bundling | the host contract and versioned releases |

### Phases

Each phase is done locally first, then merged once you approve the local result. Nothing is pushed without your go.

| Phase | Work | Exit check |
|---|---|---|
| **0. Decide** | Hosting (D22): its own repo or a folder in journey_studio_mcpiser. Who the core maintainers are. Fonts: embed or rely on the host. | your decisions recorded in `spec/rulings.md` |
| **1. Make it a product** | Remote + CI. Pinned Playwright as a dev dependency, a lockfile, `engines`. CI runs `ccr test`, drawn checks on every example and widget board, moves, relayout and fit, and a bundle budget over all bench specs; missing Playwright fails CI. Semver releases, one version source, a CHANGELOG, specs declare `ccr: "1.x"`. Repo hygiene: git gc, binaries to LFS or artefact storage. | a green CI run from a fresh clone on another machine |
| **2. Close the check gaps** | Raise `judged-once`; draw `examples-draw` and `widget-holes`; real assertions in `ui-test` (and no absolute paths); add the 5 missing ids to the register; a check for the hint rules (one target, never on the answer before show-it); widen `answer-hidden` to shade, place and pictures; count figure parts in `contrast-graphic`; replace source-pattern tests with behaviour tests | every id in `acceptance.md` has a test that can fail |
| **3. Write the ccr skill** | A Claude skill (`ccr-applet`) that wraps the MCP prompts into a full playbook: route, fill, check, **render and look at the PNGs**, the hint step, the moment and profile choice, the phase hue ledger, the giveaway review, bundle, and the seat-run record for the bench. Update `build-board` and `build-phase` to match. | a fresh seat builds 4 of 4 bench needs with the skill alone, reading under 15 KB a task |
| **4. Host contract and hardening** | Per-board state (no globals), a full `destroy()`, a documented event and `postMessage` contract with a target origin, keyboard and `aria-live` for every learner verb, restricted bundle output paths, a tree-shaken bundle with headroom | the practice player mounts two boards on one page in both profiles with no leaks; keyboard-only play passes |
| **5. Pilot one chapter** | One team rebuilds one chapter's applets on ccr. Reviewers run the look gate in both themes; numbers are recorded in the seat-run format. | the reviewers say the boards teach as well or better; fix loops and reading recorded |
| **6. Wire into the pipeline** | journey-kit builds with `ccr bundle` behind a flag; the relay exposes the five tools and `canvas://` resources; the relay rules retire or point at checks as MIGRATION-PLAN §1 lists; BUILD-GUIDE Stage 4 becomes route, fill, check --render, bundle | a real journey builds both ways and plays in UAT preview (publishing stays irreversible, so a human plays first) |
| **7. Open slot and growth** | Build the sealed open slot (a seat's own drawing, still checked for frame, fit, contrast and states), so one-offs stop needing developers. Grow widgets from patterns teams repeat. | a seat draws a one-off and it passes the drawn checks |
| **8. Retire Content Canvas 2.5** | Freeze it read-only; old applets keep it; seat guidance stops reading it | no new build reads it |

### Day-to-day workflow once integrated

1. **An applet author** opens the ccr skill and states the need. They route, fill, check and render, look at every PNG in both themes, then bundle and record the run.
2. **A reviewer** plays the board in the player in both themes and both profiles, and signs the look gate.
3. **A change to a component** comes as a PR that touches only its folder: card bounds, examples, the drawn checks green, the hint.
4. **A change to the base** needs a ruling: dated, with the reason, and applied in the data that cites it.
5. **Every release** is versioned. Hosts pin a range, and bundles record the version they froze.

### Decisions needed from you

1. **Hosting** for teams: ccr's own repo, or a folder in journey_studio_mcpiser.
2. **Who owns core**, and who signs the look gate.
3. **Fonts:** embed Roboto in bundles (about 60 KB) or rely on the host page.
4. **Which chapter** to pilot.
5. **Whether shipped applets** should load a hosted, versioned runtime (this depends on whether the tutor iframe allows a script from another origin) or keep a frozen copy.

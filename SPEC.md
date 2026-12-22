# Content Canvas redesigned - spec v0 (draft for decisions)

17 Dec 2026. Drawn from the six intent studies in `study/`. They read about 1.2 MB of the status quo and the relay's law, and found 466 intent rows, about 380 distinct after merges.

Nothing is built yet. §9 lists the decisions needed before building starts.

---

## 1. What the studies found, in one table

| Area | Status quo | Distinct intent | Proposed |
|---|---|---|---|
| Foundations | 4 chapters + a 62 KB contract; about 1 rule per 13 sentences | about 60 rules, 35 measurable | one data file per foundation; prose generated |
| Components | 32 types, 182 variants, 336 part names | about 66 rules | 45 components (19 basic, 26 domain), 123 menu entries, about 30 shared part names |
| Layouts | 95 | about 12 by intent | 12 layouts + settings (skeleton, zones present, mirror) |
| Motion | 68 moves + 66 behaviour tokens + 26 recipes, describing the same motions four times | about 22 | 22 moves, one record each; demos generated |
| Interactions | 217 ids | about 30 general verbs + 60-80 lesson one-offs | 30 verbs on parts; one-offs go to chapter packs as checked kit moves |
| Working | 53 ops, 45 scripts | 19 ops, about 8 method families | 19 ops; scripts become test fixtures |
| Sounds | 52 | about 20 | about 20 |
| Feedback | spread over about 10 fields | one ladder: right / not yet / show it | one fixed ladder; two required fields (expect, line), the rest derived |
| Discovery | manifest, index, plan (327 KB), needs, vocabulary (2 MB), select.py, README | one question: "what is there" | one pointer list (under 10 KB) + one card per thing (under 5 KB) |
| Routing | 45 serves + 37 scored rules + special paths | defaults and gates | widget first; ordered defaults and gates; no scores |
| Limits | 202 in a separate file, cross-cited | mostly bounds on one param | bounds on the param; about 40 cross rules with ids |
| Checks | 4 tools (validator, audit, journey-kit code check, review runner); 9 of 19 CI steps only catch drift in committed generated files | 18 essential acceptance rules + the foundations' measurable ones | one runner, `validate` + `check`; every finding has a citable id |
| Taxonomy | 54 kinds, 3,125 terms | - | about 30 kinds kept + 14 new; about 1,100 terms (35%), of which a seat's pointer list is about 150 |
| Relay law | 57 of 125 applet rules restate or point at Canvas; the guide repeats §2-6 again | 68 demands; 43 enforceable by construction, 25 partly | Canvas enforces by construction; about 30 rules can shrink to one line |

**The single biggest lever:** seats write **specs only** (ids, values, holes, lines), never style or motion code. That makes about 30 relay rules and journey-kit's code check unnecessary, because the wrong thing can't be written (study `intent-relay-demand.md` §3).

---

## 2. The tiers

| Tier | Holds | Who may change it | Seat writes |
|---|---|---|---|
| **0 Base (locked)** | Board space and frames; bands (type step, density ceilings, hit size); type ladder; colour: neutral, 3 roles, categorical hues, the verdict pair; the state matrix; 22 moves; about 20 sounds; motion timing | Canvas maintainers only | nothing |
| **1 Basic components (locked)** | 19: surface, focus-frame, button, pill, option, text, list, table, maths-text, blank, pad, callout, media, target, slider, counter, toggle, arrange, card-turn | Canvas maintainers | ids and content values |
| **2 Domain components (tuned)** | 26 maths models (counting, number-line, place-value, fraction-whole, fraction-chart, tape, area-array, shape, solid, instrument, chart, venn, coordinate-plane, working, ...). They **compose basic parts and never paint their own states** | Canvas maintainers; Lab → Core by promotion | values from each component's menu, and a preset or a hue from the fixed menu |
| **3 Widgets and sequences (holes)** | question-and-answer, story-scene, claim-and-judge, + 2 from the studies (compare-two, growing-pattern); single-component sequence templates from kits | Canvas maintainers; kits propose | only the declared holes; steps are fixed |
| **4 Open (sealed, checked)** | `figure · custom`: a seat's or kit's own drawing in a model slot | the seat | the drawing; Canvas still applies frame, fit, contrast, notation and states to marked parts |

**Profiles** sit beside the tiers. `learn` is the base. `practice` overrides a small named set: tap-target size, cue timing, Check, revealed-on-figures. The base never mentions a consumer.

**Packs** live outside the base: materials (food, paper) and consumer overlays (Books). **Chapter kits** (`kits/<CHAPTER>/`, rulings K1-K6) hold a chapter's named widgets, their own pictures and presets.

---

## 3. The repo, from scratch

```
spec/           the law of the system: one short page per tier + acceptance.md (every check id, its rule, its test)
base/           tokens (hue ladder generated from a formula + contrast constraints), type, bands,
                state matrix (element kind x state), moves (one record each), sounds
components/<id>/  card.json (the single authored home: purpose, notFor, menu with bounds,
                  cross rules, parts, verbs, serves, presets, examples) + draw module + tests
widgets/<id>/   widget.json (slots, holes, fixed step spine, judged step, events, rules bound) + reference boards
profiles/       learn.json (base), practice.json
packs/          materials/, chapters/<code>/ (kit moves, presets, sequences, provenance)
router/         rules.json (ordered defaults and gates) + route module
check/          validate (no drawing) + check (drawn: fit, contrast, notation, verdict rules) - one runner, check ids
mcp/            the MCP server: tools, resources, prompts (stdio for local seats, HTTP for remote)
bundle/         builds the minimal runtime for a set of specs
taxonomy/       ids.json (the new list) + map.json (from the status quo's 54 kinds)
bench/          seat-run protocol, results format, comparison targets, results/
```

**Authored vs generated.** Authored: cards, widget files, base data, rules, profiles, packs. Generated at release and **never committed**: pointer list, catalogue page, schemas, docs tables, demos. So there are no drift checks.

**Stack.** Plain ES modules, SVG, no framework, and no build step except `bundle`. The only runtime dependency is the MCP SDK for the server.

---

## 4. The MCP contract

| Tool | In | Out | Budget |
|---|---|---|---|
| `find` | facets: maths model, idea, info role, moment, asks, band, slot box, tier | ranked cards (id, one line, tier, picture URI) | under 2 KB a result |
| `route` | a need (ids) | a widget + its holes schema, or a component skeleton, or a refusal with the reason and the ask | under 5 KB |
| `schema` | a component or widget id | a JSON schema with enums and bounds, ready for constrained output | under 5 KB |
| `check` | a spec, or widget holes | errors `{check id, path, message, fix}` + fit report + PNG at 988 and 776, both themes | - |
| `bundle` | the specs of an applet | the minimal runtime + data for just what they use | - |

- **Resources:** `canvas://pointer`, `canvas://card/<id>`, `canvas://widget/<id>`, `canvas://base/<part>`, `canvas://check/<id>`. Each is small and complete.
- **Prompts:** `build-board` and `build-phase`: the steps a seat follows, short.
- **Every answer carries the Canvas version** it came from, so a seat's pin is automatic.

---

## 5. Acceptance (the rules kept, as tests)

There are 18 essential rules from `intent-system-routing.md` §4, plus the measurable foundations rules (about 35) and the measurable component and layout rules (about 40), with duplicates merged. The exact list, each with an id and a test, is the first build task (`spec/acceptance.md`). Headline rules:
- text at least micro size after scaling;
- tap targets per band;
- contrast of 4.5:1 for text and 3:1 for meaningful graphics, in both themes;
- every component inside its slot, with no overlap;
- painted text within 2 px at every frame;
- params inside bounds;
- cross rules hold;
- one scale for things compared;
- a step names only real parts;
- one claim, one focus and one attention per step;
- the moment decides who acts;
- a learner step always ends;
- the picture never shows the answer it asks for;
- each entry is judged once;
- real notation;
- gold rare, and never on a judged thing;
- routing is deterministic and never tied;
- every id used is defined.

---

## 6. Taxonomy

`taxonomy/map.json` maps all 54 status-quo kinds:

| Action | Kinds |
|---|---|
| Keep | 29 |
| Merge into another kind | 10 |
| Move to a consumer (Books) | 6 |
| Move to packs | 1 |
| Replace | 2 (level → tier, api → tool) |
| Rename | 1 (context → profile) |
| Drop | 4 (field, kind, script, recipe) |
| To review | 1 (form) |

14 kinds are new: tier, status, hole, event, preset, sequence, ladder, facet, tool, resource, profile, pack, rule, consumer. Surviving things keep their old ids, so a status-quo board maps to the new one by table.

---

## 7. The comparison (bench)

**Targets** (from `intent-kits-and-boards.md` §5):

| Tier | Targets |
|---|---|
| Base | target-option-states, target-zone-states |
| Basic | three-quarters-keyed |
| Domain | roti-in-quarters, cookies-one-dealt-group, mo-12-hundred-grid |
| Widgets | question-and-answer-number-line, story-scene, claim-and-judge-fraction-chart |
| Kit sequences | sequence-strip (odd numbers, rule on the steps), growing-picture (squares as dots) |
| Open | cube-to-hexagon |
| Routing | intents I6 and I10 |

**Measured on both systems with one results format:**
- Canvas characters and tokens read;
- tool and read calls;
- fix loops;
- bytes shipped;
- render and route time;
- files touched to add one new variant;
- acceptance checks passed;
- screenshot differences, each named.

Seats on other machines use the same protocol.

---

## 8. Build order

| # | Step | Done when |
|---|---|---|
| 1 | `spec/acceptance.md` + the taxonomy id list | every kept rule has an id and a test description |
| 2 | Base: tokens, type, bands, state matrix, moves, sounds | base checks pass in both themes |
| 3 | The check runner (validate + check) | runs on an empty board and on hand-written bad specs |
| 4 | Basic components (19) | each card under 5 KB; states drawn from the matrix; checks pass |
| 5 | Domain components needed by the targets (about 8) | target boards draw |
| 6 | Widgets (3) + the ladder | widget targets play |
| 7 | Router + MCP server (find, route, schema, check, bundle) | a seat builds a target through MCP only |
| 8 | Open slot + chapter pack for the G06 kits | kit targets play |
| 9 | Bench runs, here and on other machines | results table filled for both systems |
| 10 | Decision report | real wins, or not, with numbers |

---

## 9. Decisions needed before building

Each decision has my recommended default; a one-word answer per line is enough. Sources are the study files' open questions, deduplicated.

### Your call

| # | Decision | Recommended |
|---|---|---|
| D1 | Seats write specs only: no style or motion code, with a sealed open slot for their own drawing | **Yes.** The biggest win; about 30 relay rules shrink |
| D2 | Routing: widget first, then ordered defaults and gates, **no numeric scores** | **Yes** |
| D3 | Gold: the Attention role is gold, yet gold "never names a role". Make gold the "look now" signal only (one per step), and give the supporting-referent role its own non-gold hue | **Yes** |
| D4 | States: default, selected, correct, wrong, muted, disabled + overlays emphasis and attention. Revealed = correct with a dashed edge; complete = a checked + inert flag; excluded merges into muted | **Yes** |
| D5 | Learn is the base; Practice is a profile (tap target 47.6, cue timings, Check, revealed on figures) | **Yes** |
| D6 | Hints on tutored boards: keep the #890 ruling (up to two text hints, then the answer beside the kept wrong attempt, the tutor setting the order) | **Keep #890** |
| D7 | Re-centring: layout packs automatically when each step comes to rest; nothing glides afterwards; no authored `recentre` | **Yes** |
| D8 | Sounds: a base library of about 20, locked; a seat's own synthesised sound only inside the open slot, checked | **Yes** |
| D9 | The G06C01 one-offs (koch, doubling, complete-graph, polygon-row, square-spiral, sequence sums and table) leave the core and become a chapter pack on the open slot and sequence templates. **Superseded 22 Dec 2026 by K1-K6 (spec/rulings.md): a chapter kit is a folder of named widgets under kits/** | **Yes** |
| D10 | The 11 G08 origins have no teacher spec: compare them per interaction only, without writing new specs | **Yes** |
| D11 | Story-scene: keep the reference behaviour (the app plays the found value) for the comparison; decide learner typing later | **Yes** |

### I'll take the default unless you object

| # | Decision | Default |
|---|---|---|
| D12 | Hit target per band: 56 Early and Middle, 44 Upper and Senior. A zone target obeys the same floor (not 28 units) | as stated |
| D13 | "Look here" signals: 5 → 3 (Highlight, Ring, Flash) | yes |
| D14 | Motion strength: standard + one stressed moment (2 levels), not 3 | yes |
| D15 | Table rows max 5 (the stricter of 5 and 6) | 5 |
| D16 | Frames: 988 x 555 and 776 x 437 (+ a phone check), replacing the contract's 924 and 585 matrix | yes |
| D17 | Raise the G06 muted-box text (1.84:1) to the text contrast floor | yes |
| D18 | Food and paper materials: a materials pack, not the base palette | yes |
| D19 | Finding codes become `check:` ids, citable like rules | yes |
| D20 | Headless browser in CI for the drawn checks | yes |
| D21 | Shipping: `bundle` builds into the applet zip for now. A hosted, versioned runtime waits until we know whether the tutor iframe allows a script from another origin (unknown; to find out) | yes |
| D22 | Hosting the repo for seats on other machines: decided later, before the bench; nothing is pushed until you say | later |

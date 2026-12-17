# Migration plan: retire Content Canvas 2.5, port ccr into the relay and practice systems

**Status: plan only.** Nothing here is done. Nothing in journey_studio_mcpiser, the relay or the practice repos has been changed. Nothing is pushed.

Every step below needs the human's go, and the order "local first, then merge" holds. A relay change also means running `npm run bundle-docs`, committing `docs.gen.mjs`, and confirming deploy-relay is green after merge.

## 0. Gate: are the wins real?

Measured on 15 bench targets, median of 3 runs. Sources: `bench/results/REPORT.md` and the two seat trials.

| Measure | Status quo / ccr |
|---|---|
| Bytes per applet page | about 15x smaller (2.5 MB vs about 170 KB) |
| JS | 13x |
| Script time | 22x |
| First draw | 2.9x faster |
| Rest | 2.3x faster |
| Heap | 2.6x |
| Library | 5.4x smaller (3.44 MB vs 643 KB) |
| Seat reading, no-widget path | about 125x less (1.72 MB vs 13.8 KB) |
| Seat reading, widget path | about 2x less (42 KB vs 21 KB) |
| Seat trials | 4 of 4, then 3 of 4, boards built from new needs with tools only; trial 2 read 11 KB per task |

**Caveats:**
- The status quo has no per-board applet, so its bytes are the whole page.
- ccr boards draw more DOM nodes (0.7x).
- Seat trial 2 found defects that the hardening pass addresses; see `bench/seat-trial-2/README.md`.

**Verdict:** the size, compute and discovery wins are genuine. The **look gate** is not passed yet. A human must play every bench target in both themes and say the picture teaches as well (`bench/results/sheet-*.png`).

## 1. Relay rules: what changes (surgical)

**Source:** `study/intent-relay-demand.md`. It finds 57 of 125 applet rules restate or point at Canvas.

**A. Rules that become unnecessary.** Seats can no longer break these, because they write specs only and the check refuses:

| Retire | Why |
|---|---|
| `applet-canvas-04` | tokens |
| `applet-canvas-05` | own states |
| `applet-canvas-06` | themes |
| `applet-canvas-09` | durations |
| `applet-canvas-16` | channels |
| `applet-design-24` | state looks |
| `applet-visual-05` | gold one, now `check:gold-one` |
| `applet-play-12` | affordance geometry |
| `applet-fit-02` and `applet-fit-03` | board scaling |

**B. Rules that keep their intent but point at one check.** Rewrite each as one line that names the `check:` id in `spec/acceptance.md`:

| Rewrite | Points at |
|---|---|
| `applet-canvas-02` | layout and claim (`check:claim`, `check:focus-one`) |
| `applet-canvas-11` | `check:one-scale` |
| `applet-canvas-13` | `check:param-bounds`, `check:rule` |
| `applet-play-03` and `applet-canvas-17` | the profile: no Check on Learn |
| `applet-play-24` | the ladder, M2 |
| `applet-play-27` | the blank and pad |

**C. Rules that stay as they are.** These are content and teaching judgement no check can decide: narrative, misconception choice, voice, options' diagnostic value, the journey hue ledger.

**D. BUILD-GUIDE Stage 4 is replaced by four steps:**
1. `route`;
2. fill holes, or a skeleton;
3. `check --render`;
4. `bundle`.

The needs, plan, components and limits reads go away. **APPLET-DESIGN-GUIDE** shrinks to the teaching guidance, and links `canvas://` resources for the rest.

**E. Relay MCP.** Expose ccr's five tools (`find`, `route`, `schema`, `check`, `bundle`) and its `canvas://` resources through the relay, or register ccr's own MCP server next to it. Hosting comes first (D22, below).

## 2. Practice and journey-kit

1. **journey-kit `mini/build.py`.** Replace the 2.8 MB Canvas bundling with a call to `ccr bundle` per applet; output stays one self-contained HTML. The applet code check becomes `ccr check --render`.
2. **The practice player.**
   - It passes `profile` (`learn` or `practice`), `frame`, `theme`, `reducedMotion` and `pacing` to `mount()`. It listens to `act`, `judged`, `rung` and `step` events.
   - Remove the player's own Canvas copy.
3. **Old applets keep the old Canvas** (frozen at 2.5.0). Nothing published is rebuilt in place, because publishing is irreversible in UAT.

## 3. Taxonomy migration

`taxonomy/map.json` maps all 54 old kinds; old ids live on as `aliases` in cards and layouts, and the validator warns with the new id (`check:alias`).

A one-off script converts old board specs (`reference/boards/**`) to ccr specs. Anything it cannot map is listed for a human, never guessed.

## 4. Order of work (each step local first, then a PR, human approved)

| # | Step | Repo | Exit check |
|---|---|---|---|
| 1 | Human look review of the 15 bench targets in both themes; fix what they flag | ccr | human yes |
| 2 | Decide hosting (D22): ccr's own GitHub repo vs a folder in journey_studio_mcpiser `sources/` | - | human choice |
| 3 | Seat trial 3 on another machine (charter: non-this-machine seats) with one results format | ccr | 4 of 4 teach; reading per task under 15 KB |
| 4 | Old-spec converter + converted reference boards | ccr | all converted specs pass `check --render` |
| 5 | journey-kit: `ccr bundle` path behind a flag | journey-kit | a real journey builds both ways; ccr applets play in UAT preview |
| 6 | Relay: rules A retired, B rewritten, BUILD-GUIDE Stage 4 replaced, ccr tools exposed | relay | bundle-docs, deploy-relay green |
| 7 | Practice player: mount ccr applets; old applets untouched | practice | both themes, both profiles, UAT play |
| 8 | Deprecate Canvas 2.5: frozen, read-only, removed from seat guidance | mcpiser | no new build reads it |

## 5. Known gaps before step 1

- **Font:** the status quo embeds Roboto. ccr names it first in its font stack but ships no font file, so a machine without Roboto falls back and text reads slightly smaller and lighter. Decide: embed the woff2 in bundles (about 60 KB) or rely on the host page.
- **Status-quo kits** that ccr has not rebuilt: G06C01's other two kits, and the G08 origins (D10: compared per interaction only).
- **ccr boards draw more DOM nodes** than the status quo: about 3x on roti and claim-and-judge.

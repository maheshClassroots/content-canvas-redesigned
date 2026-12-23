# Handoff: building components and chapter kits in ccr

For a fresh **design-system session** (on this machine or another) whose job is to grow ccr's
library: new components, new variants, new chapter kits. Not for a journey build seat: a build seat
only fills holes and follows [HANDOFF.md](../HANDOFF.md). Written 22 Dec 2026. Hyphens only.

Read first, in this order:
1. [docs/definitions.md](definitions.md): what primitives, components, widgets and kits are.
2. [CHARTER.md](../CHARTER.md): the clean-room rule (below).
3. [components/README.md](../components/README.md): how to write `card.json` and `draw.js`.
4. [kits/README.md](../kits/README.md) and rulings K1-K6 in [spec/rulings.md](../spec/rulings.md).
5. [spec/architecture.md](../spec/architecture.md): binding where it speaks.

## Ground rules

- **Clean room.** Never copy old Content Canvas code or CSS. Take the look from its *rendered*
  output (screenshots of every step, light and dark), then rebuild.
- **Local first.** Build and verify here; commit locally. Push or open a PR only when the human has
  looked at the comparison pages and said so.
- **Don't commit other sessions' files.** Several sessions work in this folder. `git add` only the
  paths you changed (never `git add -A`). Generated guide files (`guide/index.html`,
  `guide/kits.html`, `guide/img/`) are the guide session's unless your task is the guide.
- **Small and additive.** A change to `runtime/` or `base/` must be additive and tested; say it in
  the component's section of `components/README.md`.

## Setup

```
git clone https://github.com/maheshClassroots/content-canvas-redesigned.git   # or git pull
cd content-canvas-redesigned
node bin/ccr.mjs test                       # expect: passed, 0 failed
```

Drawn checks and the guide need Playwright through `NODE_PATH` (never installed in the repo). In
the build Journey workspace, from its root:

```
export NODE_PATH="$PWD/.journey-studio/tools/mcp-review-edit/node_modules" PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright"
```

Look around with `node bin/ccr.mjs serve` (port 8780): `/catalogue.html`, `/guide/`,
`/guide/kits.html`, `/player.html?spec=<path>&theme=dark`.

## Step 1: sort the piece

For each thing the chapter or journey needs, ask: **would another chapter use it?**

| Answer | It becomes | Where |
|---|---|---|
| Yes, a picture or control | a component, or a new variant of one | `components/<type>/` |
| Yes, a worked sequence of steps | a shared widget | `widgets/<id>/` |
| No, only this chapter | a kit widget (own picture only if no component can draw it) | `kits/<CHAPTER>/<name>/` |
| Only the chapter's numbers and words | a preset | `.../presets/*.json` |

Prefer, in order: a preset on what exists, a variant of an existing component, a kit widget built
from shared components, a kit widget with its own picture, a new shared component. When unsure,
start it in a kit; promote it when a second chapter needs it.

## Step 2: capture the reference

If there is an old version (Content Canvas 2.5.0, the old kits, in the workspace at
`design-system/content_canvas/reference/kits/<CHAPTER>`) or a book page: draw it at rest after **every** step, light and dark, and keep the
pictures under the workspace (`scratch/old-measure/`). Measure sizes, colours and timings from them.
This is what the comparison page will show next to the new one.

## Step 3a: a component (or variant)

`components/<type>/`:

- `card.json`, under 5 KB: `type`, `tier` (basic | domain | open), `status` (`lab` until reviewed),
  `purpose`, `notFor`, `params` (with bounds), `variants` (each: params, `parts`, `verbs`, `moves`,
  `states`), its own `moves`, `serves` (maths-model, visual-model, idea tags, so routing finds it),
  `presets`, `examples` (every variant at least once), `aliases` (old ids it replaces).
- `draw.js`: `export const css` (tokens only: `--ccr-*`, `--h-*`, `--p-*`) and
  `export function draw(ctx)`. The 8 rules in components/README.md: never paint a state or a ring,
  mark every part with `ctx.part(el, { name, kind, look })`, hues from `--h-*`, learner targets
  `hit: true` at least `--ccr-hit`, all words through `ctx.text()`, input through `ctx.act(verb, detail)`.
- Own moves: write end values into `ctx.values` and honour `ctx.reducedMotion`.
- Typed answers: give `api.candidates(verb, answer)` so the drawn checks can play it.

Done when: `node bin/ccr.mjs test` passes, `node check/fit-test.mjs` passes (domain models), its
examples draw in `/catalogue.html` in both themes, and `node check/render.mjs <a board using it>
--out check/out/<type>` gives 0 errors.

## Step 3b: a chapter kit

Full format: [kits/README.md](../kits/README.md). In short:

```
kits/<CHAPTER>/kit.json                     kit, title, curriculum, grade, thread, strand, about, widgets: [...]
kits/<CHAPTER>/<name>/widget.json           widget "<CHAPTER>/<name>", tier "kit", version 1, status "lab",
                                            purpose, holes, template, from (provenance)
kits/<CHAPTER>/<name>/card.json + draw.js   only if needed: type "<CHAPTER>/<name>", kit "<CHAPTER>",
                                            tier "domain", serves {} (the kit widget carries the serves)
kits/<CHAPTER>/<name>/presets/*.json        at least one; "widget": "kit:<CHAPTER>/<name>"
kits/<CHAPTER>/presets/*.json               the chapter's boards on shared widgets
```

- A kit name is unique across all chapters; `presets` is a reserved folder name.
- List the widget in `kit.json` `widgets`, then `node bin/ccr.mjs kits` (writes `kits/registry.json`)
  and `node bin/ccr.mjs kits --check`.
- Independent kit widgets of one chapter can be built in parallel (one folder each); one session then
  lists them in `kit.json`, writes the registry and commits.
- A kit's own `draw.js` follows every component rule above.

Done when: `node bin/ccr.mjs test` passes (the `kits` group checks the folder, every preset, tokens),
`node check/fit-test.mjs <CHAPTER>/<name>` passes for a kit's own picture (it caught
figure-row drawing more figures than it could), `node bin/ccr.mjs check <preset>` is ok and `node check/render.mjs <preset> --out check/out/<name>`
gives 0 errors on every preset, and `node bin/ccr.mjs bundle <preset> --out check/out/<name>.html`
records the kit in `<meta name="ccr-build">`.

## Step 4: compare and show

- Build a side-by-side page per piece: old reference left, new right, every step, both themes.
  Existing ones are in the workspace at `scratch/old-measure/sheets/` (served by the `parity` preview
  on port 8772, e.g. `/kits/virahanka-spiral.html`). Write down every difference you leave, and why.
- `node bin/ccr.mjs guide` draws the guide's pictures and rebuilds `/guide/` and `/guide/kits.html`
  (needs Playwright). Look at both pages in both themes.

## Step 5: ship and version

1. Commit locally, only your paths. Tell the human what changed, what was verified, and the open
   differences; point them at the comparison pages and `/guide/kits.html`.
2. On their OK: push (or open a PR).
3. Once an applet that uses a kit has shipped, **raise `version`** on any later change to that kit
   widget. Shipped applets keep what they baked in.
4. **Promote** a kit piece when a second chapter needs it: move it to `components/` or `widgets/`,
   keep the kit id as an alias, set `status: "core"`.

## Where things stand (22 Dec 2026)

- Library: 68 components (20 building blocks, 47 maths models, 1 compose), 154 variants, 8 shared
  widgets, 1 chapter kit: CBG06P1C01 (figure-row, picture-table, virahanka-spiral, cube-to-hexagon).
- Not brought in yet: the other old kit chapters CBG04P1C05, CBG08P1C01, CBG08P1C02, CBG08P2C01.
- Known gaps worth a component change:
  - the pad's pointer aims at the middle of a figure, not the open box it fills (`components/pad`);
  - a whole component cannot stay hidden until its step without keeping its space;
  - `check:focus-largest` warns on every picture-over-strip board;
  - the old gradient background is not carried over; picture-table has no learner asks.
- Two boards fail checks from before the kits work: `hint-slide-open` (inside-slot, no-overlap) and
  `sequence-strip-odd-numbers` (`check:fill`, 35% of 55%).

## First message for the fresh session

> Read `content-canvas-redesigned/docs/handoff-kits-and-components.md` and the files it lists. You
> are growing ccr's library, not building a journey. Task: <name the component, variant or chapter
> kit, and the reference to match>. Sort each piece first and tell me the plan before building. Keep
> to the clean room, commit locally only your own paths, and show me the comparison page before any push.

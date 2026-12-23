# Handoff: using ccr as an alternative design system next to the relay

For a fresh Claude Code session, on another machine, that already has a relay seat
(buildjourneyrelay). Written 22 Dec 2026; chapter kits added the same day. Hyphens only.

## What this is

ccr (Content Canvas redesigned) is a design system for maths learning applets. A seat never writes
HTML, CSS or motion. It writes a small JSON **spec** (components, values, words, steps), and ccr
draws it, judges the learner, plays the motion and checks it against its rules. Start with
[README.md](README.md), then [docs/design-system-guide.md](docs/design-system-guide.md).

It is an **experiment**, not part of the relay. Nothing here changes the relay, journey-kit or the
current Content Canvas.

## Who does what

| Job | Where |
|---|---|
| Chapter, KG, learning objectives, scope, spine, review, ship, governance | **relay** (its docs are the law: `get_doc` RELAY-SEAT-GUIDE.md, BUILD-GUIDE.md, RULES-AND-GUIDELINES.md) |
| Building each applet: choose, fill, check, draw, bundle | **ccr** (its MCP tools, below) |

Where the relay and ccr disagree on a rule about the journey or the process, the relay wins.
ccr decides only how an applet is built and drawn.

**Not possible yet:** publishing a ccr applet through the relay. The relay's packaging and audit
expect the current Content Canvas, and the host contract between the two is still open. ccr
applets are built, checked and played locally. `ccr bundle --audit` already exports an
`audit(board)` gate for a future host. Never post ccr output to the CMS or as a relay kit
unless the human asks for that exact step.

## Setup (once per machine)

Needs Node 20 or later (tested on 24). No npm install: ccr has no dependencies.

```
git clone https://github.com/maheshClassroots/content-canvas-redesigned.git
cd content-canvas-redesigned
node bin/ccr.mjs test            # expect: passed, 0 failed
```

Connect ccr's MCP server next to the relay in the project's `.mcp.json` (use the real path to
the clone, and to node if it is not on the app's PATH):

```json
{
  "mcpServers": {
    "buildjourney-relay": { "...": "unchanged" },
    "ccr": {
      "command": "/bin/sh",
      "args": ["-c", "PATH=\"/opt/homebrew/bin:/usr/local/bin:$PATH\"; exec node \"/ABSOLUTE/PATH/content-canvas-redesigned/bin/ccr.mjs\" mcp"]
    }
  }
}
```

Restart the session; tools named `mcp__ccr__*` appear.

**Drawn checks (optional but recommended):** they need Playwright, found through `NODE_PATH`
(never installed inside the repo):

```
mkdir -p ../ccr-deps && cd ../ccr-deps && npm init -y && npm i playwright && npx playwright install chromium
export NODE_PATH="$(pwd)/node_modules"
```

Set the same `NODE_PATH` in the `ccr` MCP entry's shell line so `check` with `render: true` works.

## The build loop (per applet)

| Step | MCP tool | CLI |
|---|---|---|
| 0. Read the short list | resource `canvas://pointer` | `node bin/ccr.mjs pointer` |
| 1. Need to choice | `route { need }` | `ccr route need.json` |
| 2. Exact fields | `schema { id }` | `ccr schema question-and-answer` |
| 3. Write the spec | - | a JSON file in your journey folder |
| 4. Static check | `check { spec }` | `ccr check spec.json` |
| 5. Drawn check | `check { spec, render: true }` | `ccr check spec.json --render` |
| 6. One applet page | `bundle { specs, out }` | `ccr bundle spec.json --out a.html` |

When the human names a chapter kit ("use CBG06P1C01 virahanka-spiral"), skip steps 1 and 2's
routing: the kit is the choice. Otherwise give `route` the need's `chapter` (CBG07P1C03): that chapter's
own kit that serves the need comes first; fitting kits from other chapters come back in `kits`. See
**Chapter kits** below.

Fix every error with the `fix` it gives. The prompts `build-board` and `build-phase` walk the same
steps. Play the page in both themes (`?theme=dark`) before calling it done.

To look around: `node tools/serve.mjs`, then `/catalogue.html`, `/library.html`, `/guide/` and
`/player.html?spec=...`.

## Chapter kits

A **chapter kit** is a set of ready-made boards for one chapter, kept in `kits/<CHAPTER>/`. Each kit
widget has an id like `kit:CBG06P1C01/virahanka-spiral`, a version, holes to fill, and presets (the
book's own numbers and lines). Kits are **named by a person, or found**: each kit widget carries `serves` (kept in `kits/serves.json`); `route` with the need's `chapter` puts that chapter's kit first, lists kits from other chapters after the components (a classic kit, ruling K7, says it has the old look and a larger applet), and `find { q }` searches kits by idea (ruling K2). The rules
are rulings K1-K6 in [spec/rulings.md](spec/rulings.md); the folder format is in
[kits/README.md](kits/README.md); see them all at `/guide/kits.html`.

Today: CBG06P1C01 (Grade 6, Patterns) with figure-row, picture-table, virahanka-spiral and
cube-to-hexagon, plus the chapter's boards on the shared sequence-strip and growing-picture.

### Using a kit in a journey (a build seat)

| Step | MCP tool | CLI |
|---|---|---|
| 1. What the chapter has | `find { chapter: "CBG06P1C01" }`, or read `kits/registry.json` | `ccr find '{"chapter":"CBG06P1C01"}'` |
| 2. Its holes | `schema { id: "kit:CBG06P1C01/virahanka-spiral" }` | `ccr schema kit:CBG06P1C01/virahanka-spiral` |
| 3. Write the spec | start from a preset in `kits/CBG06P1C01/<name>/presets/`, change the words and numbers | a JSON file in your journey folder |
| 4-6. Check, draw, bundle | as in the build loop | as in the build loop |

```json
{ "ccr": 1, "widget": "kit:CBG06P1C01/virahanka-spiral", "key": "my-board", "band": "middle", "holes": { "...": "from schema" } }
```

A build seat fills holes only. It never edits a kit folder: if a kit cannot do what the board
needs, write it in your journey's `friction` notes. The bundled applet records the ccr version and
each kit version it used (`<meta name="ccr-build">`); keep that page as shipped, since a shipped
applet never changes.

### Growing the library (a design-system session, not a build seat)

Kit code (`draw.js`) is written in a design-system session working in this repo, never by a build
seat. The work for each new chapter kit:

1. **Start from a real need.** A journey build shows what the chapter needs that the shared
   library cannot draw or sequence.
2. **Sort each piece.** Ask: would another chapter use this?
   - Yes, a picture: a new shared component or variant in `components/`.
   - Yes, a sequence: a shared widget in `widgets/`.
   - No: a kit widget in `kits/<CHAPTER>/<name>/`, with its own `card.json` + `draw.js` only when no
     shared component can draw it.
   - The chapter's numbers and lines: presets.
3. **Capture the reference first** when there is an old kit or a book page: every step at rest, light
   and dark. Build from the rendered look, never by copying old code (CHARTER.md).
4. **Build the folder** (kits/README.md): `widget.json` with `version: 1` and `status: "lab"`,
   presets, list it in `kit.json` `widgets`, then `node bin/ccr.mjs kits` to write the registry.
5. **Check it:** `node bin/ccr.mjs test` (the kit rules, every preset, style tokens),
   `node check/render.mjs <preset> --out check/out/<name>` on every preset (0 errors), and a
   side-by-side page against the reference that a human reviews.
6. **Guide:** `node bin/ccr.mjs guide` (needs Playwright) draws the kit's pictures and rebuilds
   `/guide/kits.html`.
7. **Ship:** commit locally; the human reviews the comparison pages and the kits page; then push or
   open a PR. Raise `version` on any change after an applet using it has shipped.
8. **Promote:** when a second chapter needs a kit's picture or sequence, move it to `components/`
   or `widgets/`, keep the kit id as an alias, and change `status` to `"core"`.

A kit name is unique across chapters. Independent kits of one chapter can be built in parallel,
each in its own folder; one session then lists them in `kit.json`, writes the registry and commits.

## Known gaps (from the 21 Dec trial against the relay)

- No widget takes a chart: chart boards are built by hand from components.
- No count in tens; no pictures for pictograms.
- Static and drawn checks can disagree; `check:answer-hidden` has a false positive.
- `ccr guide` rewrites `guide/index.html` in the repo: do not commit that from a build session.
- No host contract yet (autoplay, ready signal, packaging in the relay).
- Kits (22 Dec): the pad points at the middle of a figure, not the open box it fills; a whole
  component cannot stay hidden (without keeping its space) until its step; `check:focus-largest`
  warns on every board with a picture over a number strip.
- Only one chapter's kits so far (CBG06P1C01). The other old kit chapters (CBG04P1C05, CBG08P1C01,
  CBG08P1C02, CBG08P2C01) are not brought in.

Report anything else you hit in `friction` notes in your journey folder, so it can be fixed here.

## First message for the fresh session

> Read `content-canvas-redesigned/HANDOFF.md`. For this journey, use the relay for everything
> except building applets (relay docs are the law), and build every applet with the ccr MCP tools
> using the loop in the handoff. Keep ccr output local; do not publish or post it to the relay.
> Start by running `node bin/ccr.mjs test` and confirming both the relay and ccr tools are connected.

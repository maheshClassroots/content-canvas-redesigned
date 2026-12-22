# Handoff: using ccr as an alternative design system next to the relay

For a fresh Claude Code session, on another machine, that already has a relay seat
(buildjourneyrelay). Written 22 Dec 2026. Hyphens only.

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

Fix every error with the `fix` it gives. The prompts `build-board` and `build-phase` walk the same
steps. Play the page in both themes (`?theme=dark`) before calling it done.

To look around: `node tools/serve.mjs`, then `/catalogue.html`, `/library.html`, `/guide/` and
`/player.html?spec=...`.

## Known gaps (from the 21 Dec trial against the relay)

- No widget takes a chart: chart boards are built by hand from components.
- No count in tens; no pictures for pictograms.
- Static and drawn checks can disagree; `check:answer-hidden` has a false positive.
- `ccr guide` rewrites `guide/index.html` in the repo: do not commit that from a build session.
- No host contract yet (autoplay, ready signal, packaging in the relay).

Report anything else you hit in `friction` notes in your journey folder, so it can be fixed here.

## First message for the fresh session

> Read `content-canvas-redesigned/HANDOFF.md`. For this journey, use the relay for everything
> except building applets (relay docs are the law), and build every applet with the ccr MCP tools
> using the loop in the handoff. Keep ccr output local; do not publish or post it to the relay.
> Start by running `node bin/ccr.mjs test` and confirming both the relay and ccr tools are connected.

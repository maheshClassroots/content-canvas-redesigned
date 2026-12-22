# Content Canvas redesigned - charter

Experiment, started 17 Dec 2026. Private on GitHub since 22 Dec 2026 (maheshClassroots/content-canvas-redesigned), so seats on other machines can use it. Nothing here changes the relay, journey-kit, Books or the current Content Canvas.

## Why

Rebuild Content Canvas from scratch around three goals:

1. **Simplicity** for humans and for agentic systems.
2. **A clear hierarchy of tiers:**

| Tier | What it covers | Freedom |
|---|---|---|
| Locked base | Tokens, type scale, spacing, hit targets, motion, states, verdict colours | Locked |
| Basic components | Surface, button, option, input, pad, text, label, focus frame | Locked |
| Domain components | Maths models and objects | Tuned: the settings they take come from a fixed menu |
| Widgets and sequences | Patterns built from several components | Holes to fill; steps fixed |
| Open slot | The seat's own drawing | Free, but checked |

3. **Small, clear routing:** pointers and cards that land on exactly one thing. Nothing is copied into consumers by hand.

4. **MCP first.** Agents reach the system through MCP, not by reading files.
   - **Tools:** `find` (search by facets), `route` (need → choice and skeleton, or holes), `schema` (an id → its JSON schema, with enums), `check` (a spec → errors with fixes, plus a picture), `bundle` (specs → the minimal build).
   - **Resources:** every card, widget and token set has a stable URI (for example `canvas://card/variant/fraction.bar`), small and complete.
   - **Prompts:** the build steps a seat follows.
   - **One contract, two hosts:** the repo ships its own small MCP server for local and remote seats, and the relay can host the same contract later.
   - **The same functions in the browser** for live use.
   - **No step requires reading the repo's files.**

Then rebuild the current chapter kits on it, and compare with the current Canvas on:
- tokens a seat spends;
- read calls;
- fix loops;
- bytes shipped;
- compute;
- files touched to add a component;
- rules kept.

The relay and practice systems change, and the old Canvas is retired, only on real wins.

## Clean-room rules

1. **Intent in, code out.** From the status quo (`journey_studio_mcpiser@c16b8849 sources/content_canvas`) we take only:
   - **what** each rule or component is for, and **why**;
   - the **requirements** it states (for example "learner hit targets are 56 px in Early and Middle bands").

   No code, CSS rules, file layouts or data structures are copied or paraphrased into this repo.
2. **A reduced taxonomy, with the names it keeps held close.**
   - The status quo has 54 id kinds and 3,125 terms (`taxonomy/status-quo-ids.json`: names and one-line meanings only, for reference).
   - The new repo keeps **only the kinds and terms a seat or a check actually needs**.
   - Where a thing survives, it keeps its old id (`type:`, `variant:`, `param:`, `part:`, `interaction:`, `layout:`, `slot:`, `state:`, `role:`, `info:`, `moment:`, ...), so migration is a mapping.
   - Every old kind gets one line in `taxonomy/map.json`: kept, renamed to a new id, merged into another kind, or dropped. A dropped kind gets a reason, and the system that still uses it (for example a consumer-only term moves to that consumer).
3. **The old Canvas is a black box after the study.** Once `study/` is done, building reads only this repo's spec and the taxonomy. The status quo is consulted again only to compare behaviour: rendered boards, accept or refuse results.
4. **Every rule kept is a test here.** A stated requirement becomes an acceptance check in this repo, written fresh from the intent.
5. **Hyphens only** in all copy. No em or en dashes.

## Seats on other machines

Seats on other machines will build with this repo, so we can measure the impact in real use.

- **Portable:**
  - no absolute paths;
  - no reliance on this workspace's `env.sh`, `.journey-studio/` or caches;
  - one documented setup that works on a fresh clone.
- **Reachable:** it needs a remote they can read. Where it is hosted, and who can see it, is the human's decision, to be asked before anything is pushed.
- **Measured the same way everywhere:** a seat-run protocol and a results format, both in this repo. For each run it records:
  - the seat, the date and the machine class;
  - the kit or board built, and the repo commit;
  - Canvas reads (calls, characters, tokens if known) and tool calls;
  - check runs and fix loops;
  - bytes shipped;
  - time;
  - problems met.

  Runs against the current Canvas use the same format, so the two compare directly.
- **No secrets.** Seat runs never write tokens, keys or personal details into results.

## Layout (so far)

| Folder | Holds |
|---|---|
| `study/` | intent extraction and overkill audit of the status quo, one file per area |
| `taxonomy/` | the status-quo ids (reference) and, later, this repo's id map |

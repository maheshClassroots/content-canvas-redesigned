# How Far Is the Camp Site?

- **appId:** `g07p1c08st5j1_3-2_camp_site`  **package:** `g07p1c08st5j1_findingthewhole_3-2_camp-site`  **beats:** 2.1
- **Steps:** 0 (); pivotal: none
- **Journey:** G07P1C08ST5J1_finding-the-whole
- **Trope:** none
- **Phase card:** none
- **Built:** 2026-12-04T07:54Z by journey-kit mini/build.py; shared files on ref `main` (mcp-simulation main head `57d83f7756d9d93afb8f5bbfad47a7885a4367d5` at build time)

## Contract

- Simulation contract **1.2**, written in `policy.json` and `policy.default.js` and returned by `getIdlePolicy()`. The rules are upstream: `mcp-simulation` `main`, the folder `docs/GUIDELINES.md` names as latest (read them there; this README restates none).
- `AI_ENABLED: true` (MCP_APPLET_SPEC 1: the player does not add `?ai=1`).
- Policy keys this applet reads: `idle_nudge_s`, `idle_nudge_limit`, `idle_grace_s`, `wrong_limit`. The other keys in `policy.json` are shipped and unread.
- Student score (MCP_APPLET_SPEC "Student score"): `total` is this applet's graded questions, `solved` only the learner's own first-try right answers; with no graded question the end sends `{ solved: 1, total: 1 }`.
- `aiAutoStep` answers `deferred` while the learner has the floor. After the idle hand-off, or a miss after guided handling, it performs the gate through the learner's own handler tagged `source:'ai'`, a pivotal step recorded as demonstrated (voice-applet-04-intervention-ladder, voice-applet-05-drive-refuses-the-pivotal-act).
- `dialogues/<appId>.json` is the canonical dialogue file (SIMULATION_CONTRACT 7.5): this applet self-emits its lines; mirror it into the journey's `mcpDialoguesJson`.
- No `js/applet-mcp.js` or `mcp/` server: MCP_APPLET_SPEC "Required Files" marks them local-agent only.

## Files

| File | sha256 (16) | Source |
|---|---|---|
| `js/ai/host-mute.js` | 933e29bf184c56d3 | relay read_source `mcp-simulation` `js/ai/host-mute.js` @ `main` |
| `js/ai/scene-grounding.js` | 94dc920259231340 | relay read_source `mcp-simulation` `js/ai/scene-grounding.js` @ `main` |
| `js/ai/bridge.js` | 5860f31678c84f87 | relay read_source `mcp-simulation` `js/ai/bridge.js` @ `main` |
| `shared/tropes.js` | 4d323d93eafebb16 | relay read_source `journey_studio_mcpiser` `sources/tropes/tropes.js` @ `main` |
| `shared/canvas.css` | 75db41e8bd3eb753 | relay read_source `journey_studio_mcpiser` `sources/content_canvas/source/assets/canvas.css` @ `main` |
| `shared/canvas.js` | fde906be47317138 | relay read_source `journey_studio_mcpiser` `sources/content_canvas/source/runtime/canvas.js` @ `main` |
| `js/ai/app-api.js` | 92bc3105292d9b26 | journey-kit mini |
| `js/mini-draw.js` | 81681193f0380524 | journey-kit mini |
| `mini.css` | 5a515b816bdbbfb8 | journey-kit mini |
| `preview.css` | f6823b2e2ed02160 | journey-kit mini |
| `app.js` | 56c52a79f53ec506 | journey-kit mini |
| `kits/stage/stage.js` | 2f47fefd0ac20366 | applet source, meta.json media `../kits/stage/stage.js` |

Standalone review: serve the folder and open `index.html`. Add `?theme=dark` to force dark, `?thumb=1` for the thumbnail board.

# Which missing models to build first (Step 0)

21 Dec 2026. Ranked from relay usage. Three sources, read the same day:

1. **Allocations** (relay `allocations`): wave 1 is live and is number sense. G04C03 Pattern Around Us, G04C04 Thousands Around Us, G04C05 Sharing and Measuring, G05C01 We the Travellers I, G05C02 Fractions, G06C03 Number Play, G07P1C01 Large Numbers Around Us, G08P1C03 A Story of Numbers. Wave 2 chapters (G06C07, G07P1C03, G07P1C04, G07P1C08, G07P2C04, G08P1C01, G08P1C02, G08P2C01) are built.
2. **Kits posted on the relay** (relay `kits`, 57 packets). Seats build a kit when Canvas lacks the model, so each kit is a gap that cost a seat real work.
3. **Upstream change log** (`source/components/changes.json` at `c1d7d072`, 167 changes). A change is made because a board asked for it, so mentions per type show live demand.

| Rank | Model | Evidence | Chapters it serves |
|---|---|---|---|
| 1 | **place-value** (chart, table) | kits place-value-chart, place-value-strip, place value table (in g07p1c03); 3 upstream changes | G04C04, G05C01, G07P1C01, G08P1C03 (wave 1); G07P1C03, G07P2C04 |
| 2 | **working + arithmetic** (column add and subtract, lines of working, long division) | kits column-kit, lines-of-working (6 versions), working-line x2, long-division-board, long-division-approach-2, pair-mark; 6 upstream changes | G04C04, G05C01, G07P1C01 (wave 1); G07P1C02, G07P1C04, G07P2C04, G08P1C01 |
| 3 | **Fractions carry-over** (unit-walk, reference-compare, multiplier-pair, fill-whole; fraction bottle) | Books G5 M01 to M09 are changing these now (10 changes, the latest today) | G05C02 (wave 1), G04C05 |
| 4 | **instrument** (ruler, beaker, balance, clock first) | G04C05 Sharing and Measuring is wave 1 with 9 journeys allocated; kit unit-table | G04C05, G05C01 |
| 5 | **equation + area-model** | kits two-sides x2, distributive-board x2, rectangle-board, overlap-grid | G07P1C02, G07P1C04, G08P1C01 (built); G06C03 |
| 6 | **Variants of built models**: counting ten-frame and base-ten; number-line with a decimal min and max (decimal-line's COMPONENT-ASK); figure geometry (angle, polygon, net, solid) | figure has 30 upstream changes, driven by the G4 question bank; kits decimal-line, cube-layer | G04C03, G04C04, G07P1C03, G08P1C01 |
| 7 | **Later**: chart, graph, venn, structure, sheet, transform, construction-mark | 1 to 5 upstream changes each, and no wave 1 chapter needs them | data and geometry chapters (not yet allocated) |

## Batches that follow

- **Batch 1:** place-value, working (with column arithmetic and long division), number-line decimal range. This serves the most wave 1 chapters.
- **Batch 2:** unit-walk, reference-compare, multiplier-pair, fill-whole, fraction bottle. This serves G05C02 and the Books G5 work in flight.
- **Batch 3:** instrument (ruler, beaker, balance, clock), counting ten-frame and base-ten. This serves G04C05 and G04C04.
- **Batch 4:** equation, area-model, figure geometry.
- **Batch 5:** chart, graph, venn, structure, sheet, transform, construction-mark.

## Caveats

- **Usage is inferred, not counted per board.** The relay has no index of which Canvas type each applet uses (`applet_uses` works per sim id). Kits and upstream changes are the best proxy.
- **Wave 1 chapters show "Complete" in the knowledge graph.** That stage is the chapter's scope definition, not its boards. Their journeys are being built now.
- **Re-rank at each batch start:** read allocations and kits again.

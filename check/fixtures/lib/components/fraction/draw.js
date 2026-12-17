// Fixture only: exercises the css-tokens-only scan.
export const css = `
.ccr-fraction .piece { fill: var(--p-fill); stroke: var(--p-edge); stroke-width: var(--p-width); }
.ccr-fraction .label { font-size: var(--ccr-type-label); margin: 0.5em 0; }
`;
export function draw() { return {}; }

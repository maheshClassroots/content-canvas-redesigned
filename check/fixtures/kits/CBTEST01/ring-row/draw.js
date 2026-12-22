// CBTEST01/ring-row - the test kit's own picture: n rings in a row. Parts: ring[i] (figure).
export const css = `
.ccr-ring-row{width:100%;height:100%;overflow:visible}
.ccr-ring-row circle{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
`;

export function draw(ctx) {
  const n = ctx.values.n || 3, W = Math.min(ctx.box.w, n * 90), H = 90;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-ring-row');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${n} rings`);
  for (let i = 0; i < n; i++) {
    const c = ctx.s('circle', { cx: 45 + i * (W - 90) / Math.max(1, n - 1), cy: 45, r: 32 });
    ctx.part(c, { name: 'ring', index: i, kind: 'figure', look: 'part' });
    svg.append(c);
  }
  ctx.el.append(svg);
  return {};
}

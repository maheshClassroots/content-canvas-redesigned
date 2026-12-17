// figure - a cube of unit cubes seen from its corner, a hexagon of dots, or both at one pitch.
// Drawn 1:1 in its slot. Isometric directions from the near corner C: e30 (up-right), e150 (up-left),
// e270 (down). The cube's three visible faces are top (e30, e150), left (e150, e270), right (e270, e30);
// each is side x side facelets. A facelet (a, b) on a face (a, b from 1) belongs to:
//   corner  a = b = 1;   edge  exactly one of a, b = 1;   face  a, b >= 2.
// The hexagon puts the same cubes on dots: corner -> centre, edge k -> spoke dot k - 1, face (a, b) ->
// (a - 1) e + (b - 1) f; so the shell seen, 1 + 3(n - 1) + 3(n - 1)^2, is the hexagonal number.
// Parts: facelet[i] (figure; data { face, region, a, b }), dot[i] (figure; data { region }), outline,
//        caption[k] (text; kept inside the slot, so never past the board foot: V9).
// Rest looks: facelets in three stops of the cube's hue (lit top, darker sides); a lit region takes its
// own hue (corner azure, edges orange, faces teal); an unfilled hexagon dot is a muted slot.
// Every non-default state paints from --p-*.

export const css = `
.ccr-fig{width:100%;height:100%;overflow:visible}
.ccr-fig .ccr-fig-f{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width);stroke-linejoin:round}
.ccr-fig .ccr-fig-f[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-ink);stroke-width:1.25}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--ccr-room)}
.ccr-fig .ccr-fig-f[data-face="top"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-fill2)}
.ccr-fig .ccr-fig-f[data-face="left"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base)}
.ccr-fig .ccr-fig-f[data-face="right"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-edge)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="top"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="left"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-edge)}
.ccr-board[data-theme="dark"] .ccr-fig .ccr-fig-f[data-face="right"][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-fill2)}
.ccr-fig .ccr-fig-dot{fill:var(--p-fill);stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-fig .ccr-fig-dot[data-state="default"]:not([data-overlay]):not([data-flag]){fill:none;stroke:var(--ccr-faint);stroke-width:1.5}
.ccr-fig .ccr-fig-dot[data-filled][data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--h-base);stroke:none}
.ccr-fig .ccr-fig-outline{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width)}
.ccr-fig .ccr-fig-outline[data-state="default"]:not([data-overlay]):not([data-flag]){stroke:var(--h-base);stroke-width:2.5;stroke-dasharray:none}
.ccr-fig .ccr-fig-cap{fill:var(--ccr-body);stroke:none;font-family:var(--ccr-font);font-size:var(--ccr-type-label);font-weight:var(--ccr-weight-label)}
`;

const HUE = { corner: 'azure', edge: 'orange', face: 'teal' };
const CAP_H = 34;
const r3 = Math.sqrt(3) / 2;

const regionOf = (a, b) => (a === 1 && b === 1 ? 'corner' : a === 1 || b === 1 ? 'edge' : 'face');

export function draw(ctx) {
  const v = ctx.values;
  const W = ctx.box.w, H = ctx.box.h;
  const s = ctx.s;
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-fig');
  svg.setAttribute('role', 'img');
  const n = v.side || 4;
  const variant = ctx.variant;
  const lit = new Set(v.lit || []);
  const filled = new Set(v.filled || []);
  const caps = v.captions || [];
  const pics = variant === 'corner' ? 2 : 1;
  const room = H - (caps.length ? CAP_H : 0) - 12;
  // one unit for both pictures: the cube's outline radius is n units; a picture is 2 n units tall, 2 n r3 wide
  const colW = (W - (pics - 1) * 40) / pics;
  const u = Math.min(132 / n, (room - 8) / (2 * n), (colW - 16) / (2 * n * r3));
  const cy = 6 + room / 2;
  const centres = pics === 2 ? [W / 2 - (colW + 40) / 2, W / 2 + (colW + 40) / 2] : [W / 2];
  const P = (c, i, j, k) => [c[0] + (i - j) * r3 * u, c[1] - (i + j) * 0.5 * u + k * u]; // i e30 + j e150 + k e270
  const pts = (list) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  let fi = 0, di = 0;

  function cube(c, side) {
    const g = s('g', { 'aria-hidden': 'true' });
    // face: [axis1, axis2] as (i, j, k) unit steps
    const faces = { top: [[1, 0, 0], [0, 1, 0]], left: [[0, 1, 0], [0, 0, 1]], right: [[0, 0, 1], [1, 0, 0]] };
    for (const [face, [A, B]] of Object.entries(faces)) {
      for (let a = 1; a <= side; a++) for (let b = 1; b <= side; b++) {
        const at = (p, q) => P(c, A[0] * p + B[0] * q, A[1] * p + B[1] * q, A[2] * p + B[2] * q);
        const region = regionOf(a, b);
        const poly = s('polygon', { class: 'ccr-fig-f', points: pts([at(a - 1, b - 1), at(a, b - 1), at(a, b), at(a - 1, b)]), 'data-face': face });
        if (lit.has(region) && side === n) poly.dataset.hue = HUE[region];
        ctx.part(poly, { name: 'facelet', index: fi++, kind: 'figure', data: { face, region, a, b } });
        g.append(poly);
      }
    }
    return g;
  }

  function hexagon(c) {
    const g = s('g', {});
    const spots = [{ i: 0, j: 0, k: 0, region: 'corner' }];
    const dirs = [[[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]]];
    for (const [A, B] of dirs) {
      for (let p = 1; p < n; p++) spots.push({ i: A[0] * p, j: A[1] * p, k: A[2] * p, region: 'edge' });
      for (let p = 1; p < n; p++) for (let q = 1; q < n; q++) spots.push({ i: A[0] * p + B[0] * q, j: A[1] * p + B[1] * q, k: A[2] * p + B[2] * q, region: 'face' });
    }
    if (v.outline) {
      const R = (n - 1) * u + u * 0.6;
      const corners = [90, 30, -30, -90, -150, 150].map((d) => [c[0] + R * Math.cos((d * Math.PI) / 180), c[1] - R * Math.sin((d * Math.PI) / 180)]);
      const o = s('polygon', { class: 'ccr-fig-outline', points: pts(corners) });
      ctx.part(o, { name: 'outline', index: 0, kind: 'figure' });
      g.append(o);
    }
    for (const d of spots) {
      const [x, y] = P(c, d.i, d.j, d.k);
      const dot = s('circle', { class: 'ccr-fig-dot', cx: x.toFixed(2), cy: y.toFixed(2), r: (0.28 * u).toFixed(2) });
      if (filled.has(d.region)) { dot.dataset.filled = ''; dot.dataset.hue = HUE[d.region]; }
      ctx.part(dot, { name: 'dot', index: di++, kind: 'figure', data: { region: d.region } });
      g.append(dot);
    }
    return g;
  }

  const side = v.peeled ? Math.max(1, n - 1) : n;
  if (variant === 'cubes' || variant === 'corner') svg.append(cube([centres[0], cy], side));
  if (variant === 'hexagon') svg.append(hexagon([centres[0], cy]));
  if (variant === 'corner') svg.append(hexagon([centres[1], cy]));
  caps.slice(0, pics).forEach((t, k) => {
    // under its picture, never below the slot (V9)
    const y = Math.min(cy + n * u + 26, H - 8);
    const cap = s('text', { class: 'ccr-fig-cap', x: centres[k].toFixed(2), y: y.toFixed(2), 'text-anchor': 'middle' }, ctx.text(t));
    ctx.part(cap, { name: 'caption', index: k, kind: 'text' });
    svg.append(cap);
  });
  const hex = 3 * n * (n - 1) + 1;
  svg.setAttribute('aria-label', variant === 'hexagon' ? `A hexagon of ${hex} dots`
    : `A ${side} by ${side} by ${side} cube seen from its corner${variant === 'corner' ? `, and a hexagon of ${hex} dots in the same colours` : ''}`);
  ctx.el.append(svg);
  return {};
}

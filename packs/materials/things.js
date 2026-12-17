// Things - small drawings of countable things (thing skins), geometry only.
// thing(s, kind, r) -> [nodes] centred on 0,0, r the half size. s is the SVG element helper (ctx.s).
// Classes the drawing uses (the component's css colours them, tokens only):
//   ccr-thing-face  the body of the thing; it carries the part's paint (state, shade)
//   ccr-thing-mark  ink details on the body (a cookie's chips)
// Used by components/counting and components/story (box). Add a skin here, never colours.

export const THINGS = ['dot', 'cookie', 'plain', 'sweet'];

// Chip places on a cookie, as fractions of its radius: [x, y, size].
const CHIPS = [[-0.42, -0.3, 0.13], [0.28, -0.47, 0.11], [0.06, 0.04, 0.14], [0.47, 0.2, 0.11], [-0.44, 0.36, 0.11]];

// Speckles on a sweet (a laddoo), as fractions of its radius: [x, y, size].
const SPECKS = [[-0.4, -0.25, 0.1], [0.15, -0.45, 0.09], [0.42, -0.05, 0.1], [-0.1, 0.1, 0.09], [0.25, 0.42, 0.09], [-0.42, 0.35, 0.09]];

export function thing(s, kind, r) {
  if (kind === 'sweet') {
    const face = s('circle', { class: 'ccr-thing-face', cx: 0, cy: 0, r });
    return [face, ...SPECKS.map(([x, y, k]) => s('circle', { class: 'ccr-thing-mark', cx: +(x * r).toFixed(2), cy: +(y * r).toFixed(2), r: +(k * r).toFixed(2) }))];
  }
  if (kind === 'plain') {
    return [s('rect', { class: 'ccr-thing-face', x: -r, y: -r, width: 2 * r, height: 2 * r, rx: Math.round(r * 0.28) })];
  }
  const face = s('circle', { class: 'ccr-thing-face', cx: 0, cy: 0, r });
  if (kind !== 'cookie') return [face];
  const chips = CHIPS.map(([x, y, k]) => s('circle', { class: 'ccr-thing-mark', cx: +(x * r).toFixed(2), cy: +(y * r).toFixed(2), r: +(k * r).toFixed(2) }));
  return [face, ...chips];
}

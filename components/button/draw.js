// button - a learning action. Primary: solid base face, on-base label, the button edge (tokens edges.button) in the edge stop.
// Secondary: the white tappable (ruling P2): surface face, neutral border and the button edge, text-stop label. Pressing moves the face down by its edge.
// Parts: face (kind control, look button-primary | button-secondary), label (kind text).

export const css = `
.ccr-button{appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);
  min-width:max(var(--ccr-size-button-min), var(--ccr-hit));min-height:max(var(--ccr-size-button-min), var(--ccr-hit));
  padding:var(--ccr-pad-button-y) var(--ccr-pad-button-x);max-width:100%;margin-bottom:var(--p-edge-h)}
.ccr-button[data-shape="square"]{padding:0;width:max(var(--ccr-size-button-min), var(--ccr-hit))}
.ccr-button-label{font-size:var(--ccr-type-c-button);font-weight:var(--ccr-weight-c-button);line-height:var(--ccr-line-c-button);color:inherit}
.ccr-button[data-shape="square"] .ccr-button-label{font-size:var(--ccr-type-c-key)}
`;

export function draw(ctx) {
  const { label = '', primary = true, shape = 'rect' } = ctx.values;
  const face = ctx.h('button', { class: 'ccr-button', type: 'button', 'data-shape': shape, onclick: () => ctx.act('tap', {}) });
  ctx.part(face, { name: 'face', kind: 'control', look: primary ? 'button-primary' : 'button-secondary', hit: true });
  const words = ctx.h('span', { class: 'ccr-button-label' }, ctx.text(label));
  ctx.part(words, { name: 'label', kind: 'text' });
  face.append(words);
  ctx.el.append(face);
  return { verbs: { tap: () => ({ value: { value: true, tapped: true }, target: { part: 'face', index: 0 } }) } };
}

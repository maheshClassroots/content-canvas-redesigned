// surface - a tint behind words or things. Read-only unless its kind is card or tappable.
// Parts: face (the tint; kind surface, look = its kind), content (the words; kind text).
// The face never picks its own colour: the state matrix paints it through --p-*.

export const css = `
.ccr-surface{display:flex;align-items:center;justify-content:center;max-width:100%;max-height:100%;
  --p-radius:var(--ccr-radius-shape);border-radius:var(--p-radius);
  padding:var(--ccr-pad-surface-y) var(--ccr-pad-surface-x);text-align:center;font:inherit;border:0;margin:0;
  margin-bottom:var(--p-edge-h)}
.ccr-surface[data-fill]{width:100%;height:100%;margin-bottom:0}
.ccr-surface[data-holds]{width:100%;height:100%;margin-bottom:0;padding:0}
.ccr-surface:is([data-look="card"],[data-look="tappable"]){min-width:var(--ccr-hit);min-height:var(--ccr-hit);cursor:pointer;
  -webkit-appearance:none;appearance:none}
.ccr-surface-words{margin:0;color:inherit;font-size:var(--ccr-type-statement);font-weight:var(--ccr-weight-statement);
  line-height:var(--ccr-line-statement);letter-spacing:var(--ccr-track-statement)}
.ccr-surface-words[data-size="body"]{font-size:var(--ccr-type-body);font-weight:var(--ccr-weight-body);line-height:var(--ccr-line-body);letter-spacing:0}
`;

export function draw(ctx) {
  const { kind = 'plain', label, size = 'statement', fill = false, negative = false, holds = [] } = ctx.values;
  const holding = Array.isArray(holds) && holds.length > 0;
  const pressable = kind === 'card' || kind === 'tappable';
  const face = ctx.h(pressable ? 'button' : 'div', {
    class: 'ccr-surface', type: pressable ? 'button' : null, 'data-fill': fill || null, 'data-holds': holding || null,
    onclick: pressable ? () => ctx.act('tap', {}) : null,
  });
  ctx.part(face, { name: 'face', kind: 'surface', look: kind, hit: pressable });
  if (label && !holding) {
    const words = ctx.h('p', { class: 'ccr-surface-words', 'data-size': size }, ctx.text(label));
    ctx.part(words, { name: 'content', kind: 'text' });
    face.append(words);
  }
  ctx.el.append(face);
  if (negative) ctx.state({ part: 'face' }, 'wrong');
  const tapped = () => ({ value: { value: true, tapped: true }, target: { part: 'face', index: 0 } });
  return { verbs: { tap: tapped, choose: tapped } };
}

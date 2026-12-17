# How to write a component

A component is a folder: `components/<type>/card.json` + `draw.js`. Nothing else lists it. Copy `button` (one control), `option` (a set of controls with a verb) or `surface` (a read-only block that can become pressable).

## card.json (under 5 KB, the single authored home)

- `type`, `tier`, `status`, `purpose` (one line), `notFor` (each with "use x"), `info`, `aliases`.
- `params`: the menu. Each has a `type` (integer, number, string, boolean, enum, list, fraction, hue), bounds and a `default`, and `means`.
- `variants.<id>`: `purpose`, `params` (names from the menu), `parts` (the first is what a whole-component ref paints), `verbs`, `states` (from the matrix kind of its parts), optional `counts` (`{ "choice": "len(options)" }` so a step's index is checked).
- `rules`: cross rules in `runtime/expr.js` (`"test": "len(options) <= 4"`), with `message` and `fix`.
- `presets`, `examples` (every example must validate and draw with zero drawn-check errors at 988, 776 and phone, light and dark).

## draw.js

```js
export const css = `...`;   // only var(--ccr-*), var(--h-*), var(--p-*), 0, 100%, auto, none, inherit, currentColor, unitless, em
export function draw(ctx) {
  const face = ctx.h('button', { class: 'ccr-x', type: 'button', onclick: () => ctx.act('tap', {}) });
  ctx.part(face, { name: 'face', kind: 'control', look: 'button-primary', hit: true });
  ctx.el.append(face);
  return { verbs: { tap: () => ({ value: { tapped: true }, target: { part: 'face', index: 0 } }) } };
}
```

Rules:

1. **Never paint a state.** Mark each part with a `kind` (`text | surface | figure | control`) and a `look` (a row of `base/states.json` matrix). The runtime writes `data-state` and the stylesheet sets `--p-fill`, `--p-text`, `--p-border`, `--p-border-w`, `--p-edge`, `--p-edge-h` (and `--p-width` for SVG figures). Blocks get their fill, text, inset border and bottom edge from those for free; SVG figure parts draw with `fill: var(--p-fill); stroke: var(--p-edge); stroke-width: var(--p-width)`.
2. **Never draw a verdict badge or a ring.** The runtime adds the 26 disc at -12/-12 and the gold ring. Give a part `--p-radius` so the ring follows its corners.
3. **Hue comes from `--h-*`** (the nearest `data-hue`; violet by default). Neutrals from `--ccr-*`.
4. **Hit size:** a learner target gets `hit: true` and `min-width`/`min-height` of `max(<its own minimum>, var(--ccr-hit))`. `--ccr-hit` is the band's screen size divided by the board scale.
5. **The edge is the affordance:** reserve it with `margin-bottom: var(--p-edge-h)` so the slot holds face and edge; the runtime presses the face down by its edge.
6. **Words:** pass every string through `ctx.text()` (real minus and times). Words never shrink; a word that does not fit is the author's to cut.
7. **Verbs:** call `ctx.act(verb, detail)` on input. `verbs[verb](detail)` returns `{ value, target }`; the runtime judges, marks and climbs the ladder. Optional: `judged({ right })` (e.g. option dims the others after a right answer), `reveal(answer)` for show-it, `update(values)` to redraw in place.
8. **Hyphens only** in copy.

Check a component with `node check/render.mjs <a spec using it> --out <dir>` and look at the PNGs. The catalogue (`catalogue.html`, served by `node tools/serve.mjs`) draws every example in both themes.

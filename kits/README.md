# Chapter kits

A chapter kit is a folder of widgets that a person names for one chapter: "use CBG06P1C01 virahanka-spiral".
Kits are never picked by the router. Rulings K1-K6 in `spec/rulings.md`. The whole workflow (using a kit
in a journey, growing the library chapter by chapter) is in [HANDOFF.md](../HANDOFF.md#chapter-kits).

```
kits/
  registry.json               made by `node bin/ccr.mjs kits`; never edited by hand
  <CHAPTER>/                  e.g. CBG06P1C01 (capitals and digits)
    kit.json                  { kit, title, curriculum, grade, thread?, strand?, about, widgets: [names in order] }
    <name>/                   lower case, digits, hyphens; unique across all chapters
      widget.json             the widget: tier "kit", id "<CHAPTER>/<name>", version, status, purpose, holes, template
      card.json + draw.js     optional: the kit's own picture (type "<CHAPTER>/<name>", kit "<CHAPTER>", serves {})
      presets/*.json          at least one finished instance (the book's numbers and lines)
```

**Using one.** A board spec names the widget and fills its holes:

```json
{ "ccr": 1, "widget": "kit:CBG06P1C01/virahanka-spiral", "band": "middle", "holes": { "squares": 6 } }
```

Or start from a preset file. `find { "chapter": "CBG06P1C01" }` lists a chapter's widgets with their version
and holes; `schema kit:CBG06P1C01/<name>` gives the holes' schema; `check` and `bundle` take the spec as usual.
The bundled applet records the kit versions it baked in (`<meta name="ccr-build">`).

**Adding or changing one.**

1. Make the folder and list it in `kit.json` `widgets`.
2. Write `widget.json` (`version` 1, `status` "lab"). Reuse core components in the template where they fit;
   add `card.json` + `draw.js` only for a picture no core component draws.
3. Add at least one preset under `presets/`.
4. `node bin/ccr.mjs kits` (registry), then `node bin/ccr.mjs test` and the drawn checks on each preset
   (`node check/render.mjs kits/<CHAPTER>/<name>/presets/<p>.json --out check/out/<name>`).
5. After an applet using it has shipped, any change raises `version`.
6. When a second chapter needs the piece, promote it to `components/` or `widgets/` (ruling K6).

## Kits brought in as they are (ruling K7)

CBG04P1C05, CBG08P1C01, CBG08P1C02, CBG08P2C01 and BOOKS (Books practice, not from a chapter) are the Content
Canvas 2.5.0 chapter kits brought in unchanged: each kit widget hosts the old component on `classic`
(`components/classic`, the old runtime in `vendor/content-canvas/`) and plays its old interactions. They are
generated, not hand-written: `node tools/classic-vendor.mjs` then `node tools/classic-kits.mjs`, then
`node bin/ccr.mjs kits`. What a piece gave that is not a component interaction (an old board move or op) is listed in
its `kit.json` `notes.notBroughtIn`. CBG06P1C01 was rebuilt in ccr and is not generated.


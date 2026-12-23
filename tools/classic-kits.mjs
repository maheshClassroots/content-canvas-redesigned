// Bring the old Content Canvas 2.5.0 chapter kits into ccr as they are (ruling K7), on the `classic` component.
//   node tools/classic-kits.mjs [<old content_canvas folder>]
// Reads the old kits page's data (Chapter-Kits.html #kits-data: each chapter's pieces and what they gave) and each
// chapter's reference/kits/<CH>/chapter.json; the old interactions' samples come from vendor/content-canvas/runtime.js.
// Writes, per chapter (CBG06P1C01 is skipped: it was rebuilt in ccr), kits/<CH>/kit.json and per piece
// kits/<CH>/<piece>/widget.json with one preset per old interaction (its sample values, the interaction played) or,
// for a piece that gave only a variant, one preset at rest. What a piece gave that is not a component interaction
// (an old board move or op) is listed in kit.json notes.notBroughtIn. Run `node bin/ccr.mjs kits` after.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, '../design-system/content_canvas'));
const { specs, from } = await import(pathToFileURL(path.join(ROOT, 'vendor/content-canvas/runtime.js')).href);
const html = fs.readFileSync(path.join(SRC, 'Chapter-Kits.html'), 'utf8');
const data = JSON.parse(html.match(/<script id="kits-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const SKIP = new Set(['CBG06P1C01']);
const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sentence = (s) => { const t = String(s || '').trim(); return t ? t[0].toUpperCase() + t.slice(1).replace(/[.;:]?$/, '.') : ''; };
const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '.');
const SERVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'kits/serves.json'), 'utf8')).serves; // what each kit widget serves (ruling K2)
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };

// a sample for a variant: the first interaction on that variant that carries one
function variantSample(type, variant) {
  const its = Object.values((specs[type] || {}).interactions || {}).filter((it) => it.sample);
  const own = its.find((it) => it.sample.variant === variant) || its.find((it) => !it.sample.variant && it.variants && it.variants.includes(variant));
  return own ? keepValues(type, variant, own.sample.values || {}) : {};
}
// the values the old variant takes (a sample may carry others; the old demo page drops them too)
function keepValues(type, variant, values) {
  const keep = ((specs[type] || {}).variantValues || {})[variant];
  return keep ? Object.fromEntries(Object.entries(values).filter(([k]) => keep.includes(k))) : values;
}
// an old sample's args, held to the interaction's own menu (a few samples name a hue 2.5.0 no longer takes)
function fixArgs(it, args) {
  const out = { ...args };
  for (const [k, d] of Object.entries(it.values || {})) if (d.type === 'enum' && k in out && !(d.values || []).includes(out[k])) out[k] = d.default ?? d.values[0];
  return out;
}
const times = (t) => t.replace(/(\d)\s*x\s*(\d)/g, '$1 × $2');

const TEMPLATE = {
  ccr: 1, frame: 'stack', flow: 'one', moment: 'model',
  claim: { $hole: 'claim' },
  header: { $if: 'title', caption: { $hole: 'title' } },
  components: [{ id: 'piece', slot: 'v1', type: 'classic', variant: 'piece', role: 'explanation', focus: true,
    values: { of: { $hole: 'of' }, form: { $hole: 'form' }, with: { $hole: 'with' } } }],
  steps: [{ $each: 'plays', id: { $item: 'id' }, by: 'app', line: { $item: 'line' },
    do: [{ move: 'play', target: { id: 'piece' }, args: { name: { $item: 'name' }, with: { $item: 'with' }, before: { $item: 'before' } } }] }],
};
const HOLES = {
  claim: { means: 'the one sentence the board shows', kind: 'string', maxLength: 200 },
  title: { means: 'a caption over the board', kind: 'string', maxLength: 60, optional: true },
  of: { means: 'the old component type (Content Canvas 2.5.0)', kind: 'string' },
  form: { means: 'its old variant', kind: 'string' },
  with: { means: 'its old values, as Content Canvas 2.5.0 takes them', kind: 'object' },
  plays: { means: 'the old interactions the app plays, in order: { id, line, name, with, before } each', kind: 'list', max: 12, optional: true },
};

const chapters = [...data.chapters, { ...data.loose, code: 'BOOKS' }];
const made = [];
for (const ch of chapters) {
  if (SKIP.has(ch.code)) continue;
  const ref = path.join(SRC, 'reference/kits', ch.code, 'chapter.json');
  const meta = fs.existsSync(ref) ? JSON.parse(fs.readFileSync(ref, 'utf8')) : {};
  const dir = path.join(ROOT, 'kits', ch.code);
  const widgets = [], notBroughtIn = [];
  for (const c of ch.components) {
    const name = kebab(c.id);
    const inter = c.pieces.filter((p) => p.kind === 'interaction' && specs[p.type] && (specs[p.type].interactions[p.name] || {}).sample);
    // a piece that gave the old component itself comes in at rest in each of its variants
    const variants = c.pieces.flatMap((p) => (p.kind === 'variant' && specs[p.type] ? [p]
      : p.kind === 'type' && specs[p.gave] ? specs[p.gave].variants.map((v) => ({ ...p, kind: 'variant', type: p.gave, name: v })) : []));
    const other = c.pieces.filter((p) => !inter.includes(p) && !variants.some((v) => v === p || (p.kind === 'type' && v.type === p.gave)));
    for (const p of other) notBroughtIn.push(`${name}: ${p.gave} (${p.kind === 'type' ? 'the old component itself' : 'an old board ' + p.kind + ', not a component interaction'})`);
    if (!inter.length && !variants.length) continue;
    const type = (inter[0] || variants[0]).type;
    const presets = [];
    for (const p of inter) {
      const it = specs[p.type].interactions[p.name];
      const form = it.sample.variant || (it.variants && it.variants[0]) || (variants.find((x) => x.type === p.type) || {}).name || specs[p.type].variants[0];
      const before = (it.sample.before || []).map(([n, a]) => [n, specs[p.type].interactions[n] ? fixArgs(specs[p.type].interactions[n], a || {}) : a || {}]);
      presets.push({ file: kebab(p.name), of: p.type, form, with: keepValues(p.type, form, it.sample.values || {}),
        plays: [{ id: kebab(p.name), line: times(clip(sentence(p.for), 200)), name: p.name, with: fixArgs(it, it.sample.args || {}), before }] });
    }
    for (const p of variants) {
      if (presets.some((x) => x.of === p.type && x.form === p.name)) continue;
      presets.push({ file: 'at-rest' + (variants.length > 1 ? '-' + kebab(p.name) : ''), of: p.type, form: p.name, with: variantSample(p.type, p.name), plays: [] });
    }
    const purpose = times(clip(sentence(c.what || c.pieces.map((p) => p.for).join('; ')), 400));
    write(path.join(dir, name, 'widget.json'), {
      widget: `${ch.code}/${name}`, tier: 'kit', status: 'lab', version: 1,
      from: `Content Canvas 2.5.0 chapter kit ${c.kit} (${c.key}), brought in as it is on the classic component (${from}), 23 Dec 2026`,
      purpose, serves: SERVES[`${ch.code}/${name}`] || {}, notFor: ['new work: build it in ccr'], aliases: [`kit:${c.id}`],
      holes: HOLES, template: TEMPLATE, events: [], rules: [],
      fixed: ['the old component draws and animates itself in the model slot, in Content Canvas 2.5.0 colours and motion'],
      gave: c.pieces.map((p) => p.gave),
    });
    for (const p of presets) {
      write(path.join(dir, name, 'presets', p.file + '.json'), {
        ccr: 1, widget: `kit:${ch.code}/${name}`, key: `${name}-${p.file}`, band: 'middle',
        holes: { claim: clip(purpose, 200), of: p.of, form: p.form, with: p.with, plays: p.plays },
      });
    }
    widgets.push(name); made.push(`${ch.code}/${name} (${presets.length})`);
  }
  if (!widgets.length) continue;
  write(path.join(dir, 'kit.json'), {
    kit: ch.code,
    title: ch.code === 'BOOKS' ? 'Books practice (not from a chapter)' : `${meta.title || ch.title} (${String(meta.curriculum || 'cbse').toUpperCase()} Grade ${String(meta.grade || '').replace(/^G/, '')}, ${meta.thread || ''}, ${meta.strand || ''})`,
    curriculum: meta.curriculum || 'cbse', grade: meta.grade || 'mixed', thread: meta.thread || '', strand: meta.strand || '',
    about: `${ch.title}: the Content Canvas 2.5.0 chapter kit brought in as it is (ruling K7). Each kit widget hosts the old component on the classic component and plays its old interactions; presets are the old demos' samples.`,
    widgets,
    notes: { from: `${from}, Chapter-Kits.html kits data and reference/kits/${ch.code}`, notBroughtIn },
  });
}
console.log(`classic kits: ${made.length} kit widgets\n  ` + made.join('\n  '));

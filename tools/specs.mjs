// specs.mjs - where board specs live, so each one has exactly one copy (18 Dec 2026).
// A chapter pack's presets (packs/chapters/<code>/presets/*.json, listed in chapter.json kits.<kit>.presets) are the
// only copy of those boards: they are also the widget's reference boards and, by their key, bench rebuilds.
// widgets/<id>/boards/ holds only boards that belong to no chapter; bench/rebuild/ only targets that are no preset.
//   packPresets()     -> [{ chapter, widget, name, key, path }]   (path relative to the repo)
//   widgetBoards(w)   -> [path]  the widget's own boards, then its presets in every chapter pack
//   benchSpecs()      -> [{ key, path }]  bench/rebuild/*.json and every pack preset with a key
//   specPath(key)     -> path | null  a bench key to its one file
//   kitPresets()      -> [{ chapter, widget, name, key, path }]   kits/<CHAPTER>/<name>/presets/*.json (widget "<CHAPTER>/<name>")
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const list = (dir) => { try { return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };

export function packPresets(root = ROOT) {
  const base = path.join(root, 'packs', 'chapters');
  let chapters = [];
  try { chapters = fs.readdirSync(base).sort(); } catch { return []; }
  const out = [];
  for (const ch of chapters) {
    const file = path.join(base, ch, 'chapter.json');
    if (!fs.existsSync(file)) continue;
    const pack = json(file);
    for (const [kit, k] of Object.entries(pack.kits || {})) {
      for (const [name, pr] of Object.entries(k.presets || {})) {
        const p = path.join(base, ch, pr.file);
        const spec = fs.existsSync(p) ? json(p) : {};
        out.push({ chapter: ch, widget: spec.widget || String(k.widget || kit).replace(/^widget:/, ''), name, key: spec.key || null, path: rel(p) });
      }
    }
  }
  return out;
}

export function kitPresets(root = ROOT) {
  const base = path.join(root, 'kits');
  const dirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(); } catch { return []; } };
  const out = [];
  for (const ch of dirs(base)) for (const name of dirs(path.join(base, ch))) {
    for (const f of list(path.join(base, ch, name, 'presets'))) {
      const p = path.join(base, ch, name, 'presets', f);
      const spec = json(p);
      out.push({ chapter: ch, widget: `${ch}/${name}`, name: f.replace(/\.json$/, ''), key: spec.key || null, path: rel(p) });
    }
  }
  return out;
}

export function widgetBoards(w, root = ROOT) {
  const own = list(path.join(root, 'widgets', w, 'boards')).map((f) => `widgets/${w}/boards/${f}`);
  return [...own, ...packPresets(root).filter((p) => p.widget === w).map((p) => p.path)];
}

export function benchSpecs(root = ROOT) {
  const own = list(path.join(root, 'bench', 'rebuild')).map((f) => ({ key: f.replace(/\.json$/, ''), path: `bench/rebuild/${f}` }));
  const keys = new Set(own.map((o) => o.key));
  return [...own, ...[...packPresets(root), ...kitPresets(root)].filter((p) => p.key && !keys.has(p.key)).map((p) => ({ key: p.key, path: p.path }))]
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function specPath(key, root = ROOT) {
  const hit = benchSpecs(root).find((s) => s.key === key);
  return hit ? hit.path : null;
}

// specs.mjs - where board specs live, so each one has exactly one copy (18 Dec 2026; kits 22 Dec 2026).
// A chapter kit's presets are the only copy of those boards: kits/<CHAPTER>/<name>/presets/*.json (a kit widget's)
// and kits/<CHAPTER>/presets/*.json (the chapter's boards on shared widgets). They are also the widget's reference
// boards and, by their key, bench rebuilds. widgets/<id>/boards/ holds only boards that belong to no chapter;
// bench/rebuild/ only targets that are no preset.
//   kitPresets()      -> [{ chapter, widget, name, key, path }]   (path relative to the repo; widget bare)
//   widgetBoards(w)   -> [path]  the widget's own boards, then its presets in every chapter kit
//   benchSpecs()      -> [{ key, path }]  bench/rebuild/*.json and every kit preset with a key
//   specPath(key)     -> path | null  a bench key to its one file
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const list = (dir) => { try { return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };

export function kitPresets(root = ROOT) {
  const base = path.join(root, 'kits');
  const dirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(); } catch { return []; } };
  const out = [];
  for (const ch of dirs(base)) {
    for (const name of dirs(path.join(base, ch)).filter((n) => n !== 'presets')) {
      for (const f of list(path.join(base, ch, name, 'presets'))) {
        const p = path.join(base, ch, name, 'presets', f);
        const spec = json(p);
        out.push({ chapter: ch, widget: `${ch}/${name}`, name: f.replace(/\.json$/, ''), key: spec.key || null, path: rel(p) });
      }
    }
    for (const f of list(path.join(base, ch, 'presets'))) {
      const p = path.join(base, ch, 'presets', f);
      const spec = json(p);
      out.push({ chapter: ch, widget: String(spec.widget || '').replace(/^widget:/, ''), name: f.replace(/\.json$/, ''), key: spec.key || null, path: rel(p) });
    }
  }
  return out;
}

export function widgetBoards(w, root = ROOT) {
  const own = list(path.join(root, 'widgets', w, 'boards')).map((f) => `widgets/${w}/boards/${f}`);
  return [...own, ...kitPresets(root).filter((p) => p.widget === w).map((p) => p.path)];
}

export function benchSpecs(root = ROOT) {
  const own = list(path.join(root, 'bench', 'rebuild')).map((f) => ({ key: f.replace(/\.json$/, ''), path: `bench/rebuild/${f}` }));
  const keys = new Set(own.map((o) => o.key));
  return [...own, ...kitPresets(root).filter((p) => p.key && !keys.has(p.key)).map((p) => ({ key: p.key, path: p.path }))]
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function specPath(key, root = ROOT) {
  const hit = benchSpecs(root).find((s) => s.key === key);
  return hit ? hit.path : null;
}

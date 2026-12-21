// Bundle the motion demo boards (guide/motion/<move>.json) into guide/motion/demo.html, a self-contained
// player the guide embeds live: ?board=motion-<move>&play&bare. Rebuilt when a demo or the runtime changes.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { bundle } from '../bundle/bundle.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'guide/motion'), OUT = path.join(SRC, 'demo.html');
const mt = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const specs = fs.readdirSync(SRC).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(SRC, f));
const newest = Math.max(...specs.map(mt), ...fs.readdirSync(path.join(ROOT, 'runtime')).map((f) => mt(path.join(ROOT, 'runtime', f))));
if (!process.env.ALL && mt(OUT) >= newest) { console.log('motion demos: current'); process.exit(0); }
await bundle(specs.map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))), { out: OUT });
console.log(`motion demos: ${specs.length} boards bundled into guide/motion/demo.html`);

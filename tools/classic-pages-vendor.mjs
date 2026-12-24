// Copy the content-kit teacher pages of the posted chapter kits into ccr, unchanged, for the `classic` page variant
// (ruling K7). Each page, and every file it loads (its stylesheets and scripts, url()s in those stylesheets, and a
// library's media/ folder when its script names media/), lands under vendor/content-kit/ at the same relative path,
// so the pages run as they did.
//   node tools/classic-pages-vendor.mjs <content-kit folder> [page ...]   (default: the G07P1C03 and G07P2C04 pages)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, '../../buildjouney_new/content-kit'));
const PAGES = process.argv.slice(3).length ? process.argv.slice(3) : [
  'G07P1C03/column', 'G07P1C03/place', 'G07P1C03/run-row', 'G07P1C03/between', 'G07P1C03/lands',
  'G07P2C04/point-line', 'G07P2C04/lines-of-working', 'G07P2C04/long-division-approach-2',
];
const OUT = path.join(ROOT, 'vendor/content-kit');
const done = new Set();
function copy(rel) {
  rel = path.normalize(rel);
  if (done.has(rel)) return; done.add(rel);
  const from = path.join(SRC, rel);
  if (!fs.existsSync(from)) { console.log('  missing', rel); return; }
  if (fs.statSync(from).isDirectory()) { for (const f of fs.readdirSync(from)) copy(path.join(rel, f)); return; }
  fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
  fs.copyFileSync(from, path.join(OUT, rel));
  const dir = path.dirname(rel), text = /\.(css|js|html)$/.test(rel) ? fs.readFileSync(from, 'utf8') : '';
  if (rel.endsWith('.css')) for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) if (!/^(data:|https?:|#)/.test(m[1])) copy(path.join(dir, m[1]));
  if (rel.endsWith('.js') && /\bmedia\//.test(text) && fs.existsSync(path.join(SRC, dir, 'media'))) copy(path.join(dir, 'media'));
  // a file loaded from inside a media/ folder (rive/rive.js) brings the whole folder: the art and the wasm it loads by name
  const inMedia = rel.match(/^(.*?\bmedia)\//);
  if (inMedia && fs.existsSync(path.join(SRC, inMedia[1]))) copy(inMedia[1]);
}
for (const p of PAGES) {
  const page = path.join(p, 'index.html'), html = fs.readFileSync(path.join(SRC, page), 'utf8');
  copy(page);
  for (const m of html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))"/g)) copy(path.join(p, m[1]));
  if (fs.existsSync(path.join(SRC, p, 'teacher.js'))) copy(path.join(p, 'teacher.js'));
}
for (const f of ['README.md', 'KIT-STRUCTURE.md']) if (fs.existsSync(path.join(SRC, f))) copy(f);
let bytes = 0; for (const r of done) { const f = path.join(OUT, r); if (fs.existsSync(f) && fs.statSync(f).isFile()) bytes += fs.statSync(f).size; }
fs.writeFileSync(path.join(OUT, 'VENDORED.md'), `# vendor/content-kit\n\nThe content-kit teacher pages of the posted chapter kits and every file they load, copied unchanged from\n\`content-kit/\` by \`node tools/classic-pages-vendor.mjs\` (ruling K7). Never edited here: copy them again.\n\nPages: ${PAGES.join(', ')}.\n`);
console.log(`vendor/content-kit: ${PAGES.length} pages, ${done.size} files, ${(bytes / 1048576).toFixed(1)} MB`);

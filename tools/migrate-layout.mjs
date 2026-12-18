#!/usr/bin/env node
// Migrate boards from the old "layout": "<id>" form to frame + zones + flow (spec/layout.md §9).
// node tools/migrate-layout.mjs [--dry] [file.json | dir ...]
// With no paths: bench/rebuild, check/examples, check/fixtures/good, check/fixtures/bad (but alias.json),
// check/fixtures/render. A board (or a list of boards) with "layout" is rewritten by runtime/resolve.js fromLayout
// (the same rewrite the runtime does at load); everything else is left alone. Widget templates are migrated by
// hand (their holes and $if switches choose slots). Prints one line per file changed.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromLayout } from '../runtime/resolve.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = JSON.parse(fs.readFileSync(path.join(ROOT, 'base/layout.json'), 'utf8'));
const argv = process.argv.slice(2);
const dry = argv.includes('--dry');
let targets = argv.filter((a) => !a.startsWith('--'));
if (!targets.length) targets = ['bench/rebuild', 'check/examples', 'check/fixtures/good', 'check/fixtures/bad', 'check/fixtures/render'];

const files = [];
for (const t of targets) {
  const p = path.resolve(ROOT, t);
  if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p).sort()) { if (f.endsWith('.json')) files.push(path.join(p, f)); }
  else files.push(p);
}

/** JSON with short objects and arrays kept on one line (the repo's hand-written style). */
const flatOf = (v) => (Array.isArray(v) ? `[${v.map(flatOf).join(', ')}]`
  : v && typeof v === 'object' ? (Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${flatOf(x)}`).join(', ')} }` : '{}')
  : JSON.stringify(v) ?? 'null');

/** JSON with short objects and arrays kept on one line (the repo's hand-written style). */
export function pretty(v, ind = '', width = 120) {
  const flat = flatOf(v);
  if (typeof v !== 'object' || v === null || flat.length + ind.length <= width) return flat;
  const next = ind + '  ';
  if (Array.isArray(v)) return `[\n${v.map((x) => next + pretty(x, next, width)).join(',\n')}\n${ind}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${next}${JSON.stringify(k)}: ${pretty(x, next, width)}`).join(',\n')}\n${ind}}`;
}

const migrate = (x) => (Array.isArray(x) ? x.map(migrate) : x && typeof x === 'object' && x.layout !== undefined && Array.isArray(x.components) ? fromLayout(x, G) : x);
let n = 0;
for (const f of files) {
  const rel = path.relative(ROOT, f);
  if (rel === 'check/fixtures/bad/alias.json') continue; // the alias fixture keeps the old form on purpose
  const raw = fs.readFileSync(f, 'utf8');
  let j;
  try { j = JSON.parse(raw); } catch { continue; }
  const out = migrate(j);
  if (JSON.stringify(out) === JSON.stringify(j)) continue;
  n++;
  console.log(`${dry ? 'would migrate' : 'migrated'} ${rel}`);
  if (!dry) fs.writeFileSync(f, pretty(out) + '\n');
}
console.log(`${n} file(s) ${dry ? 'to migrate' : 'migrated'}`);

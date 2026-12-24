#!/usr/bin/env node
// Static host build (Vercel): writes the dev server's /api lists as files in static-api/, which vercel.json
// rewrites /api/components, /api/boards and /api/widgets to. Not under api/: Vercel runs that folder as functions.
// Usage: node tools/static-api.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiBody } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(ROOT, 'static-api');
fs.mkdirSync(out, { recursive: true });
for (const name of ['components', 'boards', 'widgets']) {
  fs.writeFileSync(path.join(out, `${name}.json`), apiBody(`/api/${name}`));
  console.log(`static-api/${name}.json`);
}

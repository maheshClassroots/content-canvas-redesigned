#!/usr/bin/env node
// Dev server (node:http, no dependencies): static files from the repo root,
// GET /api/components and GET /api/widgets list folders that hold a card or widget file.
// Usage: node tools/serve.mjs [port]   (default 8780, bound to 127.0.0.1)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { widgetBoards, kitPresets } from './specs.mjs';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.wasm': 'application/wasm',
};

function listing(dir, file) {
  try {
    return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(ROOT, dir, e.name, file)))
      .map((e) => e.name).sort();
  } catch { return []; }
}

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

// The JSON behind /api/components, /api/boards and /api/widgets (null for any other path). tools/static-api.mjs
// writes the same bodies to files for a static host (Vercel), so the dev server and the deployed site agree.
export function apiBody(p) {
  if (p === '/api/components') return JSON.stringify({ components: listing('components', 'card.json') });
  if (p === '/api/widgets') return JSON.stringify({ widgets: listing('widgets', 'widget.json') });
  if (p !== '/api/boards') return null;
  const groups = [['Bench rebuilds', 'bench/rebuild'], ['Examples', 'check/examples']].map(([name, dir]) => {
    let files = [];
    try { files = fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json')).sort(); } catch { /* none */ }
    return { name, boards: files.map((f) => `${dir}/${f}`) };
  });
  const wb = listing('widgets', 'widget.json').flatMap((w) => widgetBoards(w, ROOT)); // own boards + chapter-kit presets
  groups.splice(1, 0, { name: 'Widget boards', boards: wb });
  // every chapter kit's boards (kit widgets' presets and the chapter's boards on shared widgets)
  groups.splice(2, 0, { name: 'Chapter kits', boards: kitPresets(ROOT).map((k) => k.path) });
  return JSON.stringify({ groups });
}

export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let p = decodeURIComponent(url.pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'GET only');
    const api = apiBody(p);
    if (api !== null) return send(res, 200, api, MIME['.json']);
    if (p === '/') { res.writeHead(302, { location: '/player.html?spec=bench/rebuild/claim-and-judge-fraction-chart.json' }); return res.end(); }
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden');
    let target = file;
    try {
      if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
      const body = fs.readFileSync(target);
      return send(res, 200, req.method === 'HEAD' ? '' : body, MIME[path.extname(target).toLowerCase()] || 'application/octet-stream');
    } catch {
      return send(res, 404, `not found: ${p}`);
    }
  });
}

export function serve(port = 8780) {
  const server = createServer();
  server.listen(port, '127.0.0.1', () => console.error(`ccr dev server: http://127.0.0.1:${port}/`));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  serve(Number(process.argv[2]) || Number(process.env.PORT) || 8780);
}

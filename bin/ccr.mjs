#!/usr/bin/env node
// ccr: the Content Canvas CLI. Every command prints JSON (except test).
//   start | open <id...>: the author's two reads, as text
//   pointer | find <json> | route <need.json|json> | schema <id> [variant] | check <spec.json> [--render]
//   expand <instance.json> | bundle <spec.json...> --out <file.html> [--js] [--audit] | test [group] | serve [port] | mcp
//   guide [--all]: draw the guide's missing or stale pictures (Playwright via NODE_PATH), then rebuild guide/index.html

import fs from 'node:fs';
import path from 'node:path';
import * as T from '../mcp/tools.mjs';

const [cmd, ...args] = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const pos = args.filter((a) => !a.startsWith('--'));
const print = (x) => process.stdout.write(JSON.stringify(x, null, 2) + '\n');
const arg = (s) => {
  if (s === undefined) return {};
  const t = s.trim();
  return JSON.parse(t.startsWith('{') || t.startsWith('[') ? t : fs.readFileSync(s, 'utf8'));
};
const usage = 'usage: ccr start | open <id...> | pointer | design [plan|teach|words|layout|elements|states|colour|tutor] [need json | ids...] [--all] | rules [--by-eye] | find <json> | route <need> | schema <id> [variant] | check <spec.json> [--render] | expand <instance.json> | bundle <spec.json...> --out <file.html> [--js] [--audit] | kits [--check] | test [group] | serve [port] | mcp | guide [--all]';

async function main() {
  switch (cmd) {
    case 'guide': { // pictures first (only what changed), then the page
      const { spawnSync } = await import('node:child_process');
      const root = (await import('node:url')).fileURLToPath(new URL('..', import.meta.url));
      const env = { ...process.env, ...(flags.includes('--all') ? { ALL: '1' } : {}) };
      const a = spawnSync(process.execPath, [root + 'guide/shots.mjs'], { stdio: 'inherit', env });
      const m = spawnSync(process.execPath, [root + 'guide/motion.mjs'], { stdio: 'inherit', env });
      const b = spawnSync('python3', [root + 'guide/build.py'], { stdio: 'inherit' });
      return process.exit(a.status || m.status || b.status || 0);
    }
    case 'start': process.stdout.write(await T.start()); return;
    case 'open': process.stdout.write(await T.open(pos)); return;
    case 'pointer': return print(await T.pointer());
    case 'design': { // design elements '<need json>' | design elements fraction.bar tape | design layout D18 pair | --all
      const isNeed = pos[1] !== undefined && pos[1].trim().startsWith('{');
      return print(await T.design(pos[0], { need: isNeed ? arg(pos[1]) : undefined, ids: isNeed ? undefined : pos.slice(1), all: flags.includes('--all') }));
    }
    case 'rules': return print(await T.rules({ byEye: flags.includes('--by-eye') }));
    case 'find': return print(await T.find(pos[0] && !pos[0].trim().startsWith('{') && !fs.existsSync(pos[0]) ? { q: pos.join(' ') } : arg(pos[0]))); // plain words search
    case 'route': return print(await T.route(arg(pos[0])));
    case 'schema': return print(await T.schema(pos[0] || 'board', { variant: pos[1] }));
    case 'check': {
      const lf = pos[0] && !pos[0].trim().startsWith('{') ? T.ledgerFor(pos[0]) : null; // the phase ledger beside the spec
      const r = await T.check(arg(pos[0]), { render: flags.includes('--render'), ledger: lf && lf.ledger });
      if (lf) r.ledger = path.relative(process.cwd(), lf.file);
      print(r);
      process.exitCode = r.ok ? 0 : 1;
      return;
    }
    case 'expand': return print(await T.expand(arg(pos[0])));
    case 'bundle': { // bundle <spec.json...> --out <file.html> [--js] [--audit] [--no-minify]
      const at = args.indexOf('--out');
      const out = at >= 0 ? args[at + 1] : undefined;
      const specs = pos.filter((p) => p !== out).map(arg);
      const r = await T.bundle(specs, { out, js: flags.includes('--js') || flags.includes('--audit'), audit: flags.includes('--audit'), minify: !flags.includes('--no-minify') });
      if (r.html) r.html = `${r.html.length} chars (give --out to write it)`;
      print(r);
      process.exitCode = r.ok ? 0 : 1;
      return;
    }
    case 'kits': { // the chapter kit registry: write it, or --check the kit folders and that it is current
      const K = await import('../tools/kits.mjs');
      if (flags.includes('--check')) { const bad = K.checkKits(); bad.forEach((b) => console.log(b)); process.exitCode = bad.length ? 1 : 0; console.log(bad.length ? `${bad.length} kit problem(s)` : 'kits: ok'); return; }
      console.log(`wrote ${K.write()}`); return;
    }
    case 'serve': { const { serve } = await import('../tools/serve.mjs'); serve(Number(pos[0]) || 8780); return; }
    case 'mcp': { const { serve } = await import('../mcp/server.mjs'); serve(); return; }
    case 'test': {
      const { runAll } = await import('../check/tests.mjs');
      const groups = await runAll({ only: pos[0] });
      let pass = 0, fail = 0;
      for (const [name, res] of groups) {
        const bad = res.filter((r) => !r.ok);
        pass += res.length - bad.length; fail += bad.length;
        console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}: ${res.length - bad.length}/${res.length}`);
        for (const r of bad) console.log(`     - ${r.name}${r.detail ? ': ' + r.detail : ''}`);
      }
      console.log(`${fail ? 'FAILED' : 'passed'}: ${pass} passed, ${fail} failed (version ${T.version()})`);
      process.exitCode = fail ? 1 : 0;
      return;
    }
    default:
      console.error(usage);
      process.exitCode = cmd ? 1 : 0;
  }
}

main().catch((e) => { console.error(e.stack || e.message); process.exitCode = 1; });

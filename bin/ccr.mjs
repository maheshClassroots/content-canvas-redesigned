#!/usr/bin/env node
// ccr: the Content Canvas CLI. Every command prints JSON (except test).
//   pointer | find <json> | route <need.json|json> | schema <id> [variant] | check <spec.json> [--render]
//   expand <instance.json> | bundle <spec.json...> --out <file.html> [--js] | test [group] | serve [port] | mcp

import fs from 'node:fs';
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
const usage = 'usage: ccr pointer | find <json> | route <need> | schema <id> [variant] | check <spec.json> [--render] | expand <instance.json> | bundle <spec.json...> --out <file.html> [--js] | test [group] | serve [port] | mcp';

async function main() {
  switch (cmd) {
    case 'pointer': return print(await T.pointer());
    case 'find': return print(await T.find(arg(pos[0])));
    case 'route': return print(await T.route(arg(pos[0])));
    case 'schema': return print(await T.schema(pos[0] || 'board', { variant: pos[1] }));
    case 'check': {
      const r = await T.check(arg(pos[0]), { render: flags.includes('--render') });
      print(r);
      process.exitCode = r.ok ? 0 : 1;
      return;
    }
    case 'expand': return print(await T.expand(arg(pos[0])));
    case 'bundle': { // bundle <spec.json...> --out <file.html> [--js] [--no-minify]
      const at = args.indexOf('--out');
      const out = at >= 0 ? args[at + 1] : undefined;
      const specs = pos.filter((p) => p !== out).map(arg);
      const r = await T.bundle(specs, { out, js: flags.includes('--js'), minify: !flags.includes('--no-minify') });
      if (r.html) r.html = `${r.html.length} chars (give --out to write it)`;
      print(r);
      process.exitCode = r.ok ? 0 : 1;
      return;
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

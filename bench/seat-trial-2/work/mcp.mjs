// mcp.mjs <task> <label> <method> [params-json]: one JSON-RPC call to node mcp/server.mjs over stdio; logs bytes
import { spawn } from 'child_process'; import fs from 'fs';
const [task, label, method, params = '{}'] = process.argv.slice(2);
const ROOT = '/Users/mahesh/Documents/mahesh/build Journey/content-canvas-redesigned';
const p = spawn('node', ['mcp/server.mjs'], { cwd: ROOT });
let buf = ''; const send = (o) => p.stdin.write(JSON.stringify(o) + '\n');
p.stdout.on('data', (d) => { buf += d; for (const line of buf.split('\n').slice(0, -1)) { try { const m = JSON.parse(line); if (m.id === 2) { const out = JSON.stringify(m.result ?? m.error, null, 1); const f = `${ROOT}/bench/seat-trial-2/work/${task}-${label}.out`; fs.writeFileSync(f, out); fs.appendFileSync(`${ROOT}/bench/seat-trial-2/work/log.tsv`, `${task}\t${label}\t${Buffer.byteLength(out)}\t0\tmcp ${method} ${params}\n`); console.log(`[${task} ${label} bytes=${Buffer.byteLength(out)}]`); p.kill(); } } catch {} } buf = buf.split('\n').pop(); });
send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'seat', version: '1' } } });
send({ jsonrpc: '2.0', method: 'notifications/initialized' });
send({ jsonrpc: '2.0', id: 2, method, params: JSON.parse(params) });

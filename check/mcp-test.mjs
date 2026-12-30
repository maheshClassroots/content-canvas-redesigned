// Drives mcp/server.mjs over stdio with a scripted client against the test fixtures.
// run() -> { pass, fail, notes }. Also runs on its own: node check/mcp-test.mjs

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(HERE, '..', 'mcp', 'server.mjs');

export async function run({ root = path.join(HERE, 'fixtures', 'lib') } = {}) {
  const child = spawn(process.execPath, [SERVER], { env: { ...process.env, CCR_ROOT: root }, stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '';
  const waiting = new Map();
  const stray = [];
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      let msg;
      try { msg = JSON.parse(line); } catch { stray.push(line); continue; }
      const w = waiting.get(msg.id);
      if (w) { waiting.delete(msg.id); w(msg); } else stray.push(line);
    }
  });
  child.stderr.on('data', () => {});
  let next = 1;
  const call = (method, params) => new Promise((resolve, reject) => {
    const id = next++;
    const t = setTimeout(() => reject(new Error(`timeout on ${method}`)), 10000);
    waiting.set(id, (m) => { clearTimeout(t); resolve(m); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const note = (method) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
  const tool = async (name, args) => {
    const m = await call('tools/call', { name, arguments: args });
    return JSON.parse(m.result.content[0].text);
  };

  const results = [];
  const expect = (name, cond, detail = '') => results.push({ name, ok: !!cond, detail });
  try {
    const init = await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ccr-test', version: '0' } });
    expect('initialize protocol', init.result && init.result.protocolVersion === '2025-06-18');
    expect('initialize capabilities', init.result && init.result.capabilities.tools && init.result.capabilities.resources && init.result.capabilities.prompts);
    note('notifications/initialized');
    expect('ping', (await call('ping', {})).result);
    const list = await call('tools/list', {});
    const names = list.result.tools.map((t) => t.name).sort().join(',');
    expect('tools/list has 9 tools', names === 'bundle,check,design,find,open,route,rules,schema,start', names);
    expect('every tool has an inputSchema', list.result.tools.every((t) => t.inputSchema && t.inputSchema.type === 'object'));

    const g = await call('tools/call', { name: 'start', arguments: {} });
    expect('start works on any library', !g.result.isError && /^# Content Canvas/.test(g.result.content[0].text), g.result.content[0].text.slice(0, 120));
    const f = await tool('find', { model: 'part-whole' });
    expect('find part-whole', f.version && f.results.some((r) => r.id === 'fraction'), JSON.stringify(f).slice(0, 200));
    const s = await tool('schema', { id: 'fraction.bar' });
    expect('schema fraction.bar', s.version && s.schema && s.schema.$schema.includes('2020-12') && s.schema.properties.values.properties.denominator.maximum === 24);
    const sv = await tool('schema', { id: 'fraction', variant: 'bar' });
    expect('schema with a variant argument', sv.schema && sv.schema.title === 'fraction.bar');
    const sb = await tool('schema', { id: 'board' });
    expect('schema board under 8.5 KB (the layout grammar, free placement, the ladder and the waiting words)', sb.schema && JSON.stringify(sb).length < 8704, JSON.stringify(sb).length);
    const r = await tool('route', { need: { widget: 'question-and-answer', object: 'fraction.bar', numbers: { numerator: 3, denominator: 4 } } });
    expect('route widget-first', r.version && r.choice && r.choice.variant === 'bar' && r.skeleton.holes.model.values.numerator === 3, JSON.stringify(r).slice(0, 200));
    const rr = await tool('route', { need: { model: 'nothing-here' } });
    expect('route refuses with an ask', rr.refused && rr.refused.ask);
    const good = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'good', 'roti-in-quarters.json'), 'utf8'));
    const c = await tool('check', { spec: good });
    expect('check good spec ok', c.ok === true, JSON.stringify(c.errors));
    const ptr = await call('resources/read', { uri: 'canvas://pointer' });
    const p = JSON.parse(ptr.result.contents[0].text);
    expect('resources/read pointer', p.version && Object.values(p.components).flat().length > 0 && ptr.result.contents[0].text.length < 10240);
    const card = await call('resources/read', { uri: 'canvas://card/fraction' });
    expect('resources/read card', JSON.parse(card.result.contents[0].text).type === 'fraction');
    const chk = await call('resources/read', { uri: 'canvas://check/notation' });
    expect('resources/read check', chk.result && JSON.parse(chk.result.contents[0].text).severity === 'error');
    const missing = await call('resources/read', { uri: 'canvas://card/nope' });
    expect('missing resource is an error', missing.error);
    const ds = await tool('design', {});
    expect('design lists the eight stages in order', ds.order && ds.order.join(',') === 'plan,teach,words,layout,elements,states,colour,tutor', JSON.stringify(ds).slice(0, 200));
    const de = await call('resources/read', { uri: 'canvas://design/elements/all' });
    const dej = JSON.parse(de.result.contents[0].text);
    const dv = Object.values(dej.variants || {});
    expect('design/elements gives every variant of the library its affordance', dv.length > 0 && dv.every((v) => /^(read-only|tappable|by-look|model-verb)/.test(v.affordance)), JSON.stringify(dv[0]));
    const dl = await tool('design', { stage: 'layout' });
    const named = Object.values(dl.patterns.others).flat().length;
    expect('design layout: presets, the voice-led patterns in full, the rest of the 96 by name', dl.presets.pair.useWhen && dl.patterns.list.length === 9 && named === 87, `${dl.patterns.list.length} ${named}`);
    const dn = await tool('design', { stage: 'elements', need: { model: 'part-whole', asks: 'shade', grade: 4 } });
    expect('design elements takes a need', dn.variants && dn.variants['fraction.bar'] && !dn.variants['graph.plot'], JSON.stringify(dn).slice(0, 200));
    const di = await tool('design', { stage: 'layout', ids: ['D18'] });
    expect('design opens one id', di.patterns.list.length === 1 && !di.decisions, JSON.stringify(di).slice(0, 200));
    const rb = await call('resources/read', { uri: 'canvas://rules/by-eye' });
    const rbj = JSON.parse(rb.result.contents[0].text);
    expect('rules/by-eye leaves out the checked and constructed rules', rbj.count > 0 && rbj.rules.every((x) => !/^(checked|construction)$/.test(x.status)));
    const rl = await call('resources/list', {});
    expect('resources/list has the design stages', rl.result.resources.some((x) => x.uri === 'canvas://design/colour'));
    expect('resources/list', rl.result.resources.some((x) => x.uri === 'canvas://widget/question-and-answer'));
    const rt = await call('resources/templates/list', {});
    expect('resources/templates/list', rt.result.resourceTemplates.length === 4);
    const pl = await call('prompts/list', {});
    expect('prompts/list', pl.result.prompts.map((x) => x.name).join(',') === 'build-board,build-phase');
    const pg = await call('prompts/get', { name: 'build-board', arguments: { need: 'three quarters of a roti' } });
    expect('prompts/get', /Call start/.test(pg.result.messages[0].content.text));
    const bad = await call('nope/nope', {});
    expect('unknown method -32601', bad.error && bad.error.code === -32601);
    expect('stdout carries only JSON-RPC', stray.length === 0, stray.join(' | '));
  } catch (e) {
    expect('mcp session', false, e.message);
  } finally {
    child.stdin.end();
    child.kill();
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const res = await run();
  for (const r of res) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : ' ' + r.detail}`);
  process.exit(res.every((r) => r.ok) ? 0 : 1);
}

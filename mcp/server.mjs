#!/usr/bin/env node
// Dependency-free MCP server over stdio: JSON-RPC 2.0, one JSON message per line.
// Logs go to stderr only; stdout carries protocol messages and nothing else.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';
import * as T from './tools.mjs';

const PROTOCOL = '2025-06-18';
const log = (...a) => process.stderr.write(`[ccr-mcp] ${a.join(' ')}\n`);
const json = (x) => JSON.stringify(x, null, 1);

// ---------- tools

const TOOLS = [
  { name: 'find', description: 'Search components and widgets by facets. Returns id, kind, tier, status, one line and a resource URI. Chapter kit widgets (tier kit, id CBG06P1C01/name) are used only when a person names one: find { chapter } lists a chapter\'s kit widgets with their version and holes.',
    inputSchema: { type: 'object', properties: {
      model: { type: 'string', description: 'maths model, e.g. part-whole' }, visual: { type: 'string', description: 'visual model, e.g. fraction.bar' },
      idea: { type: 'string' }, info: { enum: ['context', 'explanation', 'instruction'] }, tier: { enum: ['basic', 'domain', 'widget', 'open', 'kit'] },
      status: { type: 'string' }, kind: { enum: ['component', 'widget'] }, band: { enum: ['early', 'middle', 'upper', 'senior'] }, chapter: { type: 'string', description: 'a chapter code, e.g. CBG06P1C01: its kit widgets' }, q: { type: 'string', description: 'text in id or purpose' } },
      additionalProperties: false } },
  { name: 'route', description: 'Turn a need into one choice and a skeleton to fill, or, when nothing fits exactly, an offer: the nearest components, each with the need that chooses it (offer.nearest). A need that breaks a rule is refused with the reason and the ask. Widget first: give { widget, object }. Or give { text: "a sentence" }: keywords fill the fields left out (answer.fromText says what was read).',
    inputSchema: { type: 'object', properties: { need: { type: 'object', description: 'widget, object, model (a maths model: part-whole, number-line, equal-groups ...), visual (a visual model or a component id: fraction.grid), idea, asks (the learner verb: shade, place, pick, count, fill ...), form, whole, given, numbers (["3/4"], [12, 3]), grade, band, moment (introduce | model | try | check), key, text (a free sentence: keywords fill what is left out)' } }, required: ['need'] } },
  { name: 'schema', description: 'JSON Schema (draft 2020-12) for a component type ("fraction"), one variant ("fraction.bar", or id "fraction" with variant "bar"), a widget ("widget:question-and-answer": its holes; a model hole refers to schema <type>.<variant>), a chapter kit widget ("kit:CBG06P1C01/virahanka-spiral": its holes) or "board".',
    inputSchema: { type: 'object', properties: { id: { type: 'string' }, variant: { type: 'string', description: 'optional: only this variant of a component type' } }, required: ['id'] } },
  { name: 'check', description: 'Check a board spec or a widget instance. Returns errors { check, path, message, fix } and warnings; render: true also runs the drawn checks (Playwright, every frame and theme): a drawn error fails the check, and a missing browser is an error.',
    inputSchema: { type: 'object', properties: { spec: { type: 'object' }, render: { type: 'boolean' }, ledger: { type: 'object', description: "The phase colour ledger (ledger.json): { groups: { id: { hue, means, first } } }. Give it on every board of the phase; components name their learning group with group: id." } }, required: ['spec'] } },
  { name: 'design', description: 'The why and when behind each choice, by stage in design order: plan, teach (what comes before what), words (spoken lines and copy), layout (the 12 presets, the voice-led patterns, the other layout patterns by name), elements (give the need: the few variants that could fit, with jobs, read-only or tappable, use it when, look-alikes), states, colour, tutor (what the runtime cannot do yet). No stage: the stages. Read each stage before choosing.',
    inputSchema: { type: 'object', properties: { stage: { enum: ['plan', 'teach', 'words', 'layout', 'elements', 'states', 'colour', 'tutor'] },
      need: { type: 'object', description: 'elements: the need, as for route ({ model, visual, idea, asks, grade ... } or { text: "a sentence" }): the variants that could fit, in full' },
      ids: { type: 'array', items: { type: 'string' }, description: 'open only these. elements: a variant or component (["fraction.bar", "tape"]); layout: a pattern or a preset (["D18", "pair"])' },
      all: { type: 'boolean', description: 'layout or elements: everything (26 and 90 KB). Rarely needed.' } }, additionalProperties: false } },
  { name: 'rules', description: 'The 38 visual rules, each marked construction, checked, partly, by-eye or pending. byEye: true keeps the ones no check fully covers: answer them by looking at the drawn board before calling it done.',
    inputSchema: { type: 'object', properties: { byEye: { type: 'boolean' } }, additionalProperties: false } },
  { name: 'bundle', description: 'Build the minimal runtime and data for a set of specs, with byte counts.',
    inputSchema: { type: 'object', properties: { specs: { type: 'array', items: { type: 'object' } }, out: { type: 'string' } }, required: ['specs'] } },
];

async function callTool(name, args = {}) {
  switch (name) {
    case 'find': return T.find(args);
    case 'route': return T.route(args.need);
    case 'schema': return T.schema(args.id, { variant: args.variant });
    case 'check': return T.check(args.spec, { render: !!args.render, ledger: args.ledger });
    case 'design': return T.design(args.stage, { need: args.need, ids: args.ids, all: !!args.all });
    case 'rules': return T.rules({ byEye: !!args.byEye });
    case 'bundle': return T.bundle(args.specs, { out: args.out });
    default: return null;
  }
}

// ---------- resources

function baseFiles() {
  try { return fs.readdirSync(path.join(T.ROOT, 'base')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort(); } catch { return []; }
}

async function listResources() {
  const L = await T.lib();
  const r = [{ uri: 'canvas://pointer', name: 'pointer', description: 'The short list: widgets, components, the layout grammar (frames, flows, presets). Read this first.', mimeType: 'application/json' },
    { uri: 'canvas://design', name: 'design', description: 'The design stages in order (plan, teach, words, layout, elements, states, colour, tutor): the why and when of each choice.', mimeType: 'application/json' },
    { uri: 'canvas://rules', name: 'rules', description: 'The 38 visual rules and which are checked.', mimeType: 'application/json' },
    { uri: 'canvas://rules/by-eye', name: 'rules/by-eye', description: 'The rules no check fully covers: answer them by looking.', mimeType: 'application/json' }];
  for (const s of ['plan', 'teach', 'words', 'layout', 'elements', 'states', 'colour', 'tutor']) r.push({ uri: `canvas://design/${s}`, name: `design/${s}`, mimeType: 'application/json' });
  for (const f of baseFiles()) r.push({ uri: `canvas://base/${f}`, name: `base/${f}`, mimeType: 'application/json' });
  for (const [id, c] of Object.entries(L.cards)) r.push({ uri: `canvas://card/${id}`, name: `card/${id}`, description: c.purpose, mimeType: 'application/json' });
  for (const [id, w] of Object.entries(L.widgets)) r.push({ uri: `canvas://widget/${id}`, name: `widget/${id}`, description: w.purpose, mimeType: 'application/json' });
  return r;
}

const TEMPLATES = [
  { uriTemplate: 'canvas://card/{type}', name: 'card', description: 'One component card (under 5 KB).', mimeType: 'application/json' },
  { uriTemplate: 'canvas://widget/{id}', name: 'widget', description: 'One widget: holes, template, rules.', mimeType: 'application/json' },
  { uriTemplate: 'canvas://base/{file}', name: 'base', description: 'One base data file: tokens, type, bands, states, layout (frames, zones, flows, presets), moves, sounds, verbs.', mimeType: 'application/json' },
  { uriTemplate: 'canvas://check/{id}', name: 'check', description: 'One acceptance check: its rule and severity.', mimeType: 'application/json' },
];

async function readResource(uri) {
  const m = /^canvas:\/\/([a-z]+)(?:\/(.+))?$/.exec(uri || '');
  if (!m) return null;
  const [, kind, id] = m;
  const L = await T.lib();
  let body;
  if (kind === 'pointer') body = await T.pointer();
  else if (kind === 'card') body = L.cards[(id || '').replace(/^type:/, '')];
  else if (kind === 'widget') body = L.widgets[decodeURIComponent(id || '').replace(/^(widget|kit):/, '')];
  else if (kind === 'base') { const f = (id || '').replace(/\.json$/, ''); body = L.base[f] !== undefined ? L.base[f] : (L.design || {})[f]; }
  else if (kind === 'design') { const [stage, all] = (id || '').split('/'); body = all && all !== 'all' ? undefined : await T.design(stage || undefined, { all: all === 'all' }); }
  else if (kind === 'rules') body = await T.rules({ byEye: id === 'by-eye' });
  else if (kind === 'check') body = T.checks()[id && id.startsWith('check:') ? id : `check:${id}`];
  if (body === undefined) return null;
  if (body && body.error) return null;
  const text = kind === 'pointer' || kind === 'check' ? json({ version: L.version, ...body }) : json(body);
  return { contents: [{ uri, mimeType: 'application/json', text }] };
}

// ---------- prompts

const PROMPTS = [
  { name: 'build-board', description: 'Steps to build one board through the Canvas tools.', arguments: [{ name: 'need', description: 'what the board must teach, in a sentence or as need JSON', required: false }] },
  { name: 'build-phase', description: 'Steps to build a phase (several boards) through the Canvas tools.', arguments: [{ name: 'phase', description: 'the phase: its boards and what each teaches', required: false }] },
];

const STEPS = [
  '0. Plan before any JSON: read design (canvas://design/plan) and write a brief: the claim, the one focus, what Max says and what the learner does at each ask, model or picture. Read design teach for the order of ideas and design words before writing any line. Then at each stage read its design guidance before choosing: layout (pattern and preset), elements (pass the need: which variant; read-only or tappable; open a look-alike with ids), states (the state per step, one look-now signal, the ladder), colour (roles, learning groups in the phase ledger.json, hues apart).',
  '1. Route first. Read canvas://pointer if you do not know the ids. Call route with { widget, object } when a widget fits; else with { model or visual or idea, numbers, grade, moment }.',
  '2. If route answers with an offer, nothing fits exactly: read each nearest one\'s useWhen and notFor, and if one can carry the claim call route again with its need. If route refuses, read its reason and ask. Change the need or raise the ask; never force a poor fit.',
  '2b. Compose only when route answers with "compose" and none of the nearest it offers can carry the claim (no model in the library draws the idea: a balance, a clock face, an area model of a product). Use compose.model: shapes in a box, parts named once ({ name, kind }), a hue and look per shape, no colour or size. Steps name the parts (tap, pick, shade, place with drag); a hint plays a system gesture on them (args.gesture). Motion: values.timelines (move, turn, scale, fade, hue at a pace) played by the move play { timeline }. Paint beyond kind, hue and look: weight, tone, pattern. Only if none of that can draw it: raw { svg, css }, which check refuses until a reviewer signs review { by, on } after looking at the PNGs. A composed board needs a look review: render it (check --render) and look at every PNG in both themes before it ships.',
  '3. Fill only the holes (or the skeleton\'s "fill" paths): claim, lines, answer, options. Get exact fields with schema(<id>); a model\'s values with schema(<type>.<variant>). An answer has its verb\'s shape (route gives it in "answer"; canvas://base/verbs lists every verb).',
  '3b. Never state the answer in a line or text before the learner gives it; hints and the right line may.',
  '4. Call check on the spec. Fix every error with its "fix" and check again until ok is true.',
  '5. Never write style, colour, size, timing or motion code. The open slot is the only free drawing, and it is checked too.',
  '6. ok from check is not done. Run check with render: true, open every picture it writes (each step, light and dark), and answer each rule from rules { byEye: true } that the board touches. Report the brief, the choices and why, the by-eye answers, and anything ccr could not do with the design rule it breaks. List what the applet still needs from design tutor; never claim a pending rule.',
];

function getPrompt(name, args = {}) {
  if (name === 'build-board') {
    const need = args.need ? `\nThe need: ${args.need}` : '';
    return { description: PROMPTS[0].description, messages: [{ role: 'user', content: { type: 'text', text: `Build one Content Canvas board with the canvas tools.${need}\n${STEPS.join('\n')}` } }] };
  }
  if (name === 'build-phase') {
    const ph = args.phase ? `\nThe phase: ${args.phase}` : '';
    const extra = '7. One board per idea. Keep each learning group in the same hue on every board. Use one model for one quantity across the phase.';
    return { description: PROMPTS[1].description, messages: [{ role: 'user', content: { type: 'text', text: `Build a phase of Content Canvas boards, one board at a time, with the canvas tools.${ph}\nFor each board:\n${STEPS.join('\n')}\n${extra}` } }] };
  }
  return null;
}

// ---------- JSON-RPC

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

export async function handle(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg && msg.id !== undefined ? msg.id : null, -32600, 'Invalid Request');
  const { id, method, params = {} } = msg;
  const isNote = id === undefined;
  try {
    switch (method) {
      case 'initialize':
        return ok(id, { protocolVersion: PROTOCOL,
          capabilities: { tools: { listChanged: false }, resources: { listChanged: false, subscribe: false }, prompts: { listChanged: false } },
          serverInfo: { name: 'content-canvas-redesigned', version: T.version() },
          instructions: 'Content Canvas: plan with design (plan, teach, words, layout, elements, states, colour, tutor) before choosing; route first, fill holes, schema for exact fields, check until ok, then check with render, look at every picture and answer rules { byEye }. Never write style. Start at canvas://pointer.' });
      case 'notifications/initialized': case 'notifications/cancelled': return null;
      case 'ping': return ok(id, {});
      case 'tools/list': return ok(id, { tools: TOOLS });
      case 'tools/call': {
        if (!TOOLS.some((t) => t.name === params.name)) return fail(id, -32602, `Unknown tool: ${params.name}`);
        let out, isError = false;
        try { out = await callTool(params.name, params.arguments || {}); isError = !!(out && out.error); }
        catch (e) { out = { version: T.version(), error: e.message }; isError = true; }
        return ok(id, { content: [{ type: 'text', text: JSON.stringify(out) }], isError });
      }
      case 'resources/list': return ok(id, { resources: await listResources() });
      case 'resources/templates/list': return ok(id, { resourceTemplates: TEMPLATES });
      case 'resources/read': {
        const r = await readResource(params.uri);
        return r ? ok(id, r) : fail(id, -32002, `Resource not found: ${params.uri}`);
      }
      case 'prompts/list': return ok(id, { prompts: PROMPTS });
      case 'prompts/get': {
        const p = getPrompt(params.name, params.arguments || {});
        return p ? ok(id, p) : fail(id, -32602, `Unknown prompt: ${params.name}`);
      }
      default:
        return isNote ? null : fail(id, -32601, `Method not found: ${method}`);
    }
  } catch (e) {
    log('error', method, e.stack || e.message);
    return isNote ? null : fail(id, -32603, e.message);
  }
}

export function serve(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let queue = Promise.resolve();
  rl.on('line', (line) => {
    if (!line.trim()) return;
    queue = queue.then(async () => {
      let msg;
      try { msg = JSON.parse(line); } catch { output.write(JSON.stringify(fail(null, -32700, 'Parse error')) + '\n'); return; }
      const res = await handle(msg);
      if (res) output.write(JSON.stringify(res) + '\n');
    });
  });
  rl.on('close', () => queue.then(() => log('stdin closed')));
  log(`ready, protocol ${PROTOCOL}, version ${T.version()}`);
}

const main = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href;
if (import.meta.url === main) serve();

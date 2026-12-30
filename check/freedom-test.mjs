// What an agent may change, and what check says about the picture as a whole.
// run() -> [{ name, ok, detail }], added to the suite by check/tests.mjs (group "freedom").
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadLib } from '../runtime/lib.js';
import { validate } from '../runtime/validate.js';
import { tryExpand } from '../runtime/expand.js';
import { composeProblems, autoBox, expandShapes } from '../runtime/compose.js';
import { FIXED, fixedWhy, allowProblems, applyAllow } from '../runtime/allow.js';
import { visualFindings, covered, LIMITS } from './visual.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(REPO, p), 'utf8'));
const t = (name, ok, detail = '') => ({ name, ok: !!ok, detail: ok ? '' : String(detail) });
const say = (l) => l.map((e) => `${e.check} ${e.path} ${e.message}`).join('; ');
const errs = (l) => l.filter((e) => e.severity !== 'warn');
const clone = (x) => JSON.parse(JSON.stringify(x));

// ---- the picture as a whole, on boxes ----
const ROOM = { x: 0, y: 0, w: 924, h: 520 };
const thing = (id, x, y, w, h, o = {}) => ({ id, type: 'number-line', tier: 'domain', model: true, slot: 'v1', focus: true, ink: { x, y, w, h }, room: { x: 0, y: 0, w: 760, h: 409 }, words: [{ s: '1', z: 24 }], ...o });
const words = (id, z, o = {}) => thing(id, 200, 60, 500, 380, { type: 'working', model: false, words: [{ s: '1', z }], ...o });
const seen = (things, o) => visualFindings([{ label: '0-mount', room: ROOM, flow: 'one', things }], o).map((f) => `${f.check.slice(6)}:${f.severity}`);

function pictureTests() {
  const out = [];
  const is = (name, got, want) => out.push(t(`visual: ${name}`, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got)));
  is('a full board has nothing to say', seen([thing('a', 80, 60, 740, 400)]), []);
  is('a model at half its room is an error', seen([thing('a', 260, 60, 380, 200)]).filter((x) => /small/.test(x)), ['model-small:error']);
  is('a model that could be 1.5 times bigger is a warning', seen([thing('a', 200, 60, 506, 270)]).filter((x) => /model/.test(x)), ['model-small:warn']);
  is('a size the author chose is only a warning', seen([thing('a', 260, 60, 380, 200, { sized: 1.2 })]).filter((x) => /model/.test(x)), ['model-small:warn']);
  is('working beside the picture is not a small model', seen([thing('a', 40, 60, 560, 400), words('w', 24, { focus: false, slot: 'e1', ink: { x: 640, y: 200, w: 120, h: 60 } })]).filter((x) => /model/.test(x)), []);
  is('a board drawn on 10% of its room is an error', seen([thing('a', 300, 200, 300, 160, { room: null })]).filter((x) => /empty/.test(x)), ['empty:error']);
  is('small words on a board with room to spare', seen([thing('a', 80, 150, 740, 230, { words: [{ s: '3', z: 16 }] })]).filter((x) => /text/.test(x)), ['text-small:warn']);
  is('small words on a full board are left alone', seen([thing('a', 60, 40, 800, 440, { words: [{ s: '3', z: 16 }] })]).filter((x) => /text/.test(x)), []);
  is('working at body size as the focus', seen([words('w', 24)]).filter((x) => /focus/.test(x)), ['focus-quiet:warn']);
  is('working at figure size as the focus', seen([words('w', 44)]).filter((x) => /focus/.test(x)), []);
  const three = (a, b, c) => [thing('a', 0, 0, a, 200), thing('b', 0, 210, b, 200, { focus: false }), thing('c', 0, 420, c, 90, { focus: false })];
  is('three things and none leads', seen(three(400, 390, 300)).filter((x) => /hier/.test(x)), ['hierarchy:warn']);
  is('three things and one leads', seen(three(700, 300, 200)).filter((x) => /hier/.test(x)), []);
  is('equal partners in a row are one thing', visualFindings([{ label: 'x', room: ROOM, flow: 'across', things: ['v1', 'v2', 'v3'].map((s, i) => thing(s, i * 300, 60, 290, 400, { slot: s, room: null })) }]).filter((f) => /hier/.test(f.check)).length, 0);
  is('an opening or end board is not judged', seen([thing('a', 300, 200, 100, 60)], { kind: 'end' }), []);
  const f = visualFindings([{ label: '0-mount', room: ROOM, flow: 'one', things: [thing('a', 260, 60, 380, 200)] }]).find((x) => /model/.test(x.check));
  out.push(t('visual: a message names the thing, the measure and the change', f && f.path === 'a' && /380 x 200/.test(f.message) && /times bigger/.test(f.message) && /"scale": "fit"/.test(f.fix), JSON.stringify(f)));
  out.push(t('visual: covered counts shared ink once', Math.abs(covered([thing('a', 0, 0, 462, 520), thing('b', 0, 0, 462, 520)], ROOM) - 0.5) < 0.03));
  out.push(t('visual: every check may be released by the author', ['model-small', 'empty', 'text-small', 'focus-quiet', 'hierarchy', 'text-overlap'].every((c) => !fixedWhy(c)) && LIMITS.small[0] > 1));
  return out;
}

// ---- allow ----
function allowTests() {
  const out = [];
  const why = 'the lid sits on the box';
  const F = [{ check: 'check:no-overlap', path: 'lid x box', message: 'm' }, { check: 'check:no-overlap', path: 'a x b', message: 'm' }, { check: 'check:text-floor', path: 'lid', message: 'm' }];
  const r = applyAllow(F, { components: [{ id: 'lid' }], allow: [{ check: 'no-overlap', on: 'lid', why }] });
  out.push(t('allow: releases the named finding only, and lists it with its reason', r.kept.length === 2 && r.allowed.length === 1 && r.allowed[0].why === why, JSON.stringify(r)));
  out.push(t('allow: a pair matches in either order', applyAllow(F, { allow: [{ check: 'no-overlap', on: 'box x lid', why }] }).allowed.length === 1));
  out.push(t('allow: without on, the whole board', applyAllow(F, { allow: [{ check: 'check:no-overlap', why }] }).allowed.length === 2));
  out.push(t('allow: a check that protects something cannot be released, and says what it protects', applyAllow(F, { allow: [{ check: 'text-floor', why }] }).allowed.length === 0 && /could not see, read or press/.test(say(allowProblems([{ check: 'text-floor', why }])))));
  out.push(t('allow: needs a reason', /say why/.test(say(allowProblems([{ check: 'no-overlap' }])))));
  out.push(t('allow: every fixed check has one reason', new Set(Object.values(FIXED).flat()).size === Object.values(FIXED).flat().length));
  return out;
}

// ---- the spec: places, sizes, counts, widgets, composed pictures ----
async function specTests(lib) {
  const out = [];
  const V = (s) => validate(s, lib);
  const base = read('check/fixtures/visual/good/line-placed.json');
  const put = (fn) => { const s = clone(base); fn(s, s.components[0]); return s; };
  out.push(t('place: a component placed with "at" is accepted', errs(V(base)).length === 0, say(errs(V(base)))));
  out.push(t('place: scale, text, turn and layer are accepted', errs(V(put((s, c) => Object.assign(c, { scale: 1.2, text: 1.3, turn: -20, layer: 2 })))).length === 0, say(errs(V(put((s, c) => Object.assign(c, { scale: 1.2, text: 1.3, turn: -20, layer: 2 })))))));
  out.push(t('place: a bad box is refused with the shape it needs', errs(V(put((s, c) => { c.at = [1, 2]; }))).some((e) => /\[x, y, w, h\]/.test(e.fix + e.message)), say(V(put((s, c) => { c.at = [1, 2]; })))));
  const off = V(put((s, c) => { c.at = [700, 30, 500, 300]; }));
  out.push(t('place: off the board warns, it does not block', off.some((e) => e.check === 'check:off-board' && e.severity === 'warn') && !errs(off).some((e) => e.check === 'check:off-board'), say(off)));
  const two = V(put((s, c) => { c.slot = 'v1'; }));
  out.push(t('place: slot and at together warns', two.some((e) => e.check === 'check:two-places' && e.severity === 'warn'), say(two)));

  const story = read('check/examples/compose-circle-strip.json');
  out.push(t('relayout: a step may move and resize a thing', errs(V(story)).length === 0, say(errs(V(story)))));

  const past = V(put((s, c) => { c.values = { ...c.values, min: -6, max: 24 }; }));
  out.push(t('counts: past the tested count is a warning, not a refusal', errs(past).filter((e) => /param-bounds|rule/.test(e.check)).length === 0, say(errs(past))));
  const hard = read('check/fixtures/bad/param-bounds.json');
  out.push(t('counts: a limit the drawing breaks on is still an error, with a fix', errs(validate(hard, await loadLib(path.join(REPO, 'check/fixtures/lib')))).some((e) => e.check === 'check:param-bounds' && e.fix)));

  const wid = Object.values(lib.widgets).find((w) => w.id && (w.examples || w.presets || []).length) || Object.values(lib.widgets)[0];
  const inst = fs.readdirSync(path.join(REPO, 'check/examples')).map((f) => read(`check/examples/${f}`)).find((s) => s.widget && lib.widgets[s.widget.replace(/^widget:/, '')]);
  if (inst) {
    const plain = tryExpand(lib.widgets[inst.widget.replace(/^widget:/, '')], inst).spec, id = plain.components[0].id;
    const ch = tryExpand(lib.widgets[inst.widget.replace(/^widget:/, '')], { ...inst, change: { components: { [id]: { scale: 1.3 } }, header: { title: 'Mine' } } });
    out.push(t('widget: change edits a component and the header, and keeps the rest', ch.spec && ch.spec.components.find((c) => c.id === id).scale === 1.3 && ch.spec.header.title === 'Mine' && ch.spec.components.length === plain.components.length, JSON.stringify(ch).slice(0, 300)));
  } else out.push(t('widget: an example instance to change', !!wid, 'no widget instance in check/examples'));

  // every soft rule: a little past its tested size warns, far past it is an error (a line of 100,000 ticks stalls a board)
  const many = (n, x = 'a') => Array.from({ length: n }, (_, i) => (typeof x === 'function' ? x(i) : x)), long = (n) => 'a'.repeat(n);
  const spots = (n) => many(n, (i) => ({ points: [[i, 0], [i + 1, 0], [i + 1, 1]] }));
  const SOFT = {
    'rule:arrange-many': [{ targets: many(5) , layout: 'row' }, { targets: many(13), layout: 'row' }],
    'rule:base-ten-room': [{ blocks: [9, 9, 9, 15] }, { blocks: [40, 40, 41] }, 'places'],
    'rule:blank.fraction-value': [{ form: 'whole', value: '1234567' }, { form: 'whole', value: '1'.repeat(19) }],
    'rule:button-square-symbol': [{ shape: 'square', label: 'abc' }, { shape: 'square', label: 'abcdefg' }],
    'rule:callout.pointer-short': [{ text: long(25) }, { text: long(73) }, 'pointer'],
    'rule:card-face-short': [{ front: long(25), back: 'a', answer: 'a' }, { front: 'a', back: long(73), answer: 'a' }],
    'rule:collection-size': [{ groups: 5, perGroup: 5, left: 0 }, { groups: 10, perGroup: 8, left: 0 }, 'groups'],
    'rule:set-12': [{ denominator: 13 }, { denominator: 37 }, 'set'],
    'rule:gr-size': [{ xmin: 0, xmax: 15, ymin: 0, ymax: 5 }, { xmin: 0, xmax: 43, ymin: 0, ymax: 5 }],
    'rule:list-rows': [{ items: many(6) }, { items: many(16) }],
    'rule:maths-text.items': [{ items: many(9, '1') }, { items: many(25, '1') }],
    'rule:nl-fraction-marks': [{ min: 0, max: 1, denominator: 13 }, { min: 0, max: 10, denominator: 10 }, 'parts'],
    'rule:nl-wide-marks': [{ min: 0, max: 25, denominator: 1 }, { min: 0, max: 100, denominator: 1000 }, 'wide'],
    'rule:nl-point-ticks': [{ min: 0, max: 21, step: 1 }, { min: 0, max: 100, step: 0.001 }, 'point'],
    'rule:options-fair': [{ options: many(5) }, { options: many(13) }],
    'rule:pill.short': [{ label: long(41) }, { label: long(121) }],
    'rule:pv-places': [{ high: 7, low: -3 }, { high: 20, low: -8 }],
    'rule:slider-marks': [{ min: 0, max: 13, step: 1, notches: true, readout: 'value' }, { min: 0, max: 100, step: 0.001, notches: true, readout: 'value' }, 'track'],
    'rule:table-size': [{ rows: many(6), columns: many(2) }, { rows: many(2), columns: many(16) }],
    'rule:target-count': [{ kind: 'zone', targets: spots(13) }, { kind: 'zone', targets: spots(37) }],
    'rule:uw-marks': [{ max: 13, denominator: 1 }, { max: 100, denominator: 10 }],
  };
  const softRules = Object.values(lib.cards || lib.components).flatMap((c) => (c.rules || []).filter((r) => r.soft).map((r) => [c, r]));
  out.push(t('counts: every soft rule has its two cases here', softRules.map(([, r]) => r.id).sort().join() === Object.keys(SOFT).sort().join(), softRules.map(([, r]) => r.id).filter((id) => !SOFT[id]).join()));
  for (const [c, r] of softRules) {
    if (!SOFT[r.id]) continue;
    const [near, far, variant = (r.variants || Object.keys(c.variants))[0]] = SOFT[r.id];
    const at = (values) => V({ ...base, components: [{ id: 'm', slot: 'v1', type: c.type, variant, role: 'explanation', focus: true, values }], steps: [] }).filter((e) => e.rule === r.id).map((e) => `${e.check.slice(6)}:${e.severity || 'error'}`).join();
    out.push(t(`counts: ${r.id}: a little past warns, more than 3 times is an error`, at(near) === 'past-tested:warn' && at(far) === 'rule:error', `${at(near)} | ${at(far)}`));
  }
  const wide = { ...base, components: [{ ...base.components[0], values: { min: 0, max: 10, denominator: 1, points: [1] } }] };
  const stepTo = (values) => V({ ...wide, steps: [{ id: 's', by: 'app', line: 'Look.', do: [{ set: { id: wide.components[0].id, values } }] }] }).filter((e) => e.check === 'check:rule' && /set\.values/.test(e.path));
  out.push(t('counts: a step that sets values meets the same ceiling', stepTo({ max: 100, denominator: 1000 }).length === 1 && stepTo({ max: 20 }).length === 0, say(stepTo({ max: 20 }))));
  const kitCard = Object.values(lib.cards || lib.components).find((c) => c.kit && c.type.endsWith('/figure-row'));
  if (kitCard) {
    const k = (figures) => V({ ...base, components: [{ id: 'm', slot: 'v1', type: kitCard.type, variant: 'koch', role: 'explanation', focus: true, values: { figures } }], steps: [] }).filter((e) => /figures/.test(e.path));
    out.push(t('counts: a kit picture keeps its limits as written (each snowflake has 4 times the edges)', k(21).some((e) => e.check === 'check:param-bounds' && e.severity !== 'warn') && !k(3).length, say(k(21))));
  }

  const terms = V(put((s) => { s.components[1] = { ...s.components[1], type: 'maths-text', variant: 'expression', values: { items: ['3', '×', '4', '=', '12'] } }; delete s.components[1].scale; }));
  out.push(t('load: the terms of one sum are not steps of working', !terms.some((e) => e.check === 'check:reading-load' && /steps/.test(e.message)), say(terms)));
  const pad = V({ ccr: 1, key: 'p', band: 'middle', moment: 'try', claim: 'Six.', frame: 'stack', flow: 'one', components: [{ ...base.components[0] }, { id: 'keys', slot: 'footer', type: 'pad', variant: 'keys', role: 'instruction', values: { mode: 'whole', digits: 2 } }], steps: [] });
  out.push(t('place: a hand-placed board is not judged by the slot zones', !pad.some((e) => e.check === 'check:zone-share'), say(pad)));

  const P = (shapes, o = {}) => composeProblems({ parts: [], shapes, ...o });
  out.push(t('compose: arrow, ellipse, many lines of words and any size', errs(P([{ shape: 'arrow', x1: 0, y1: 0, x2: 90, y2: 0, bend: 20, ends: 'both' }, { shape: 'ellipse', cx: 50, cy: 50, rx: 40, ry: 20 }, { shape: 'text', x: 50, y: 50, text: 'one\ntwo', size: 'body' }, { shape: 'text', x: 50, y: 80, text: '7', size: 60 }])).length === 0, say(errs(P([{ shape: 'arrow', x1: 0, y1: 0, x2: 90, y2: 0, bend: 20, ends: 'both' }, { shape: 'ellipse', cx: 50, cy: 50, rx: 40, ry: 20 }, { shape: 'text', x: 50, y: 50, text: 'one\ntwo', size: 'body' }, { shape: 'text', x: 50, y: 80, text: '7', size: 60 }])))));
  out.push(t('compose: words under 12 units are still refused', errs(P([{ shape: 'text', x: 1, y: 1, text: 'a', size: 7 }])).length > 0));
  const b = autoBox({ shapes: [{ shape: 'circle', cx: 100, cy: 100, r: 50 }] });
  out.push(t('compose: without a box the picture is measured', Array.isArray(b) && b.length === 4 && b[0] <= 50 && b[0] + b[2] >= 150 && b[2] < 140, JSON.stringify(b)));
  let n = 0; expandShapes([{ shape: 'repeat', count: 5, dx: 0, dy: 10, of: { shape: 'repeat', count: 4, dx: 10, dy: 0, of: { shape: 'point', x: 0, y: 0 } } }], (e) => { if (e.sh.shape === 'point') n++; });
  out.push(t('compose: a repeat inside a repeat', n === 20, n));
  return out;
}

// ---- drawn: bad boards are caught, good boards pass clean, and a place is where it says ----
async function drawnTests() {
  let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { return []; }
  const out = [], tools = await import('../mcp/tools.mjs');
  const dir = (k) => fs.readdirSync(path.join(REPO, 'check/fixtures/visual', k)).sort().map((f) => `check/fixtures/visual/${k}/${f}`);
  const visual = ['model-small', 'empty', 'text-small', 'focus-quiet', 'hierarchy', 'text-overlap'].map((c) => `check:${c}`);
  const full = ['area-model-split', 'chart-bar-favourite', 'place-value-pick', 'fraction-hundred-grid', 'venn-common-factors', 'compose-area', 'shape-net-fold', 'compose-circle-strip'].map((k) => `check/examples/${k}.json`);
  const jobs = [...dir('bad').map((f) => ['bad', f]), ...[...dir('good'), ...full].map((f) => ['good', f])];
  const res = [];
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const [k, f] = jobs.shift(), r = await tools.check(read(f), { render: true, frames: ['988'], themes: ['light'] });
      const drawn = r.render || {}, all = [...r.errors, ...r.warnings, ...(drawn.errors || []), ...(drawn.warnings || [])], got = [...new Set(all.map((e) => e.check))], name = path.basename(f, '.json');
      if (k === 'bad') { const e = all.find((x) => x.check === `check:${name}`); res.push(t(`drawn bad ${name}: caught, with a measure and a fix`, e && /\d/.test(e.message) && e.fix, got.join(', '))); }
      else { const e = [...r.errors, ...(drawn.errors || []), ...all.filter((x) => visual.includes(x.check))]; res.push(t(`drawn good ${name}: no error and no visual flag`, r.ok && drawn.counts && !e.length, say(e) || JSON.stringify(drawn))); }
    }
  }));
  out.push(...res.sort((a, b) => (a.name < b.name ? -1 : 1)));

  // a deliberate sparse board is released with a reason, and the choice stays on the record
  const sparse = { ...read('check/fixtures/visual/bad/model-small.json') };
  const before = await tools.check(sparse, { render: true, frames: ['988'], themes: ['light'] });
  const allow = [...new Set(before.render.errors.map((e) => e.check.slice(6)))].map((check) => ({ check, why: 'one quiet square, so the count is all there is to see' }));
  const after = await tools.check({ ...sparse, allow }, { render: true, frames: ['988'], themes: ['light'] });
  out.push(t('drawn: a deliberate sparse board passes with allow, and check lists what was released', !before.ok && after.ok && (after.allowed || []).some((a) => a.check === 'check:model-small' && a.why), JSON.stringify([before.render.errors, after.errors, after.render, after.allowed]).slice(0, 900)));

  const { createServer } = await import('../tools/serve.mjs');
  const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const br = await pw.chromium.launch();
  try {
    const p = await br.newPage({ viewport: { width: 988, height: 555 } });
    await p.goto(`http://127.0.0.1:${srv.address().port}/check/harness.html`); await p.waitForFunction(() => window.ccrReady);
    const go = (spec, steps = 0) => p.evaluate(async ([s, n]) => {
      const m = await window.ccr.mount(s, {}); for (let i = 0; i < n; i++) { const q = await window.ccr.begin(); if (q.waiting) await window.ccr.give('right'); await window.ccr.rest(); }
      return { errors: m.errors, things: Object.fromEntries(window.ccr.measure().things.map((x) => [x.id, { ink: x.ink, big: Math.max(0, ...x.words.map((w) => w.z)) }])) };
    }, [spec, steps]);
    const one = (o) => ({ ccr: 1, key: 'k', band: 'middle', moment: 'model', claim: 'Six is five and one more.', components: [{ id: 'm', type: 'number-line', variant: 'wide', role: 'explanation', focus: true, values: { denominator: 0, min: 0, max: 10, points: [6] }, ...o }], steps: [{ id: 's', by: 'app', line: 'Look at six.', do: [{ relayout: { id: 'm', at: [462, 260, 440, 240] } }] }] });
    const inside = (k, [x, y, w, h]) => k.x >= x - 1 && k.y >= y - 1 && k.x + k.w <= x + w + 1 && k.y + k.h <= y + h + 1;
    const A = (await go(one({ at: [24, 24, 440, 240], scale: 'fit' }))).things.m;
    out.push(t('drawn: "at" puts a thing in its box', inside(A.ink, [24, 24, 440, 240]), JSON.stringify(A)));
    const B = (await go(one({ at: [24, 24, 440, 240], scale: 'fit' }), 1)).things.m;
    out.push(t('drawn: a relayout moves it to its new box', inside(B.ink, [462, 260, 440, 240]), JSON.stringify(B)));
    const C1 = (await go(one({ at: [24, 24, 876, 460] }))).things.m, C2 = (await go(one({ at: [24, 24, 876, 460], text: 1.5 }))).things.m;
    out.push(t('drawn: "text" makes its words bigger', C2.big > C1.big * 1.35, `${C1.big} -> ${C2.big}`));
    const D1 = (await go(one({ at: [200, 100, 500, 300], scale: 0.5 }))).things.m, D2 = (await go(one({ at: [200, 100, 500, 300], scale: 1 }))).things.m;
    out.push(t('drawn: a number scale is that many times', Math.abs(D2.ink.w / D1.ink.w - 2) < 0.12, `${D1.ink.w} -> ${D2.ink.w}`));
    const T1 = (await go(one({ at: [262, 60, 400, 400], turn: 90 }))).things.m;
    out.push(t('drawn: "turn" turns it about its middle', T1.ink.h > T1.ink.w * 1.5 && Math.abs(T1.ink.x + T1.ink.w / 2 - 462) < 60, JSON.stringify(T1.ink)));
    const spin = one({ at: [262, 60, 400, 400], scale: 'fit' }); spin.steps[0].do = [{ move: 'move', target: { id: 'm' }, args: { form: 'turn', deg: 90 } }];
    const S1 = (await go(spin, 1)).things.m;
    out.push(t('drawn: a resized thing that a move turns stays in its place', S1.ink.h > S1.ink.w * 1.5 && inside(S1.ink, [252, 50, 420, 420]), JSON.stringify(S1.ink)));
    const tray = { ccr: 1, key: 'k', band: 'middle', moment: 'model', claim: 'A tray turns.', components: [{ id: 'm', at: [262, 40, 400, 400], scale: 'fit', type: 'compose', variant: 'model', role: 'explanation', focus: true, values: { label: 'a tray', box: [0, 0, 100, 100], parts: [{ name: 'tray', kind: 'figure' }], shapes: [{ shape: 'rect', x: 5, y: 25, w: 90, h: 50, part: 'tray' }], timelines: { turn: [{ part: 'tray', do: 'turn', to: 90, about: [50, 50], pace: 'steady' }] } } }], steps: [{ id: 's', by: 'app', line: 'Turn.', do: [{ move: 'play', target: { id: 'm' }, args: { timeline: 'turn' } }] }] };
    const K1 = (await go(tray)).things.m.ink, K2 = (await go(tray, 1)).things.m.ink;
    out.push(t('drawn: a composed picture with its own box keeps its size as it turns', Math.abs(K1.w - K2.h) < 8 && Math.abs(K1.h - K2.w) < 8, JSON.stringify([K1, K2])));
    const L = await p.evaluate(async (s) => { await window.ccr.mount(s, {}); const z = (id) => Number(getComputedStyle(window.__board.slotEls[id]).zIndex) || 0; return [z('m'), z('n')]; },
      { ...one({ at: [100, 100, 400, 240], layer: 3 }), components: [one({ at: [100, 100, 400, 240], layer: 3 }).components[0], { ...one({ at: [200, 150, 400, 240] }).components[0], id: 'n', focus: false }] });
    out.push(t('drawn: "layer" decides what is in front', L[0] > L[1], JSON.stringify(L)));
  } finally { await br.close(); srv.close(); }
  return out;
}

export async function run() {
  const lib = await loadLib(REPO);
  return [...pictureTests(), ...allowTests(), ...(await specTests(lib)), ...(await drawnTests())];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await run(), bad = r.filter((x) => !x.ok);
  for (const x of bad) console.log(`FAIL ${x.name}\n     - ${x.detail}`);
  console.log(`freedom: ${r.length - bad.length} passed, ${bad.length} failed`);
  process.exitCode = bad.length ? 1 : 0;
}

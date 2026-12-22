#!/usr/bin/env node
// Fit test (render): every domain component fits any in-bounds values into its box.
// node check/fit-test.mjs [type...] [--frames 988,phone] [--verbose]
//
// For each domain card and variant, value sets are made from: the defaults, the examples and presets, each
// numeric param at its max and at its min (the others at default), all numerics at max, and seeded random
// sets. A set is kept only when the static validator passes it (in bounds, cross rules). Each set is drawn
// in four real slots (stack/one with a header, e1 working and footer options; stack/one; across v1 of two; beside v1) at
// each frame, with every hidden part shown (a later step may enter it), and check:inside-slot is measured.
// Exit 1 when any drawing leaves its slot.

import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { loadLib } from '../runtime/lib.js';
import { validate, paramDefs } from '../runtime/validate.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = { frames: ['988', 'phone'], verbose: argv.includes('--verbose'), only: [] };
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--frames') opt.frames = argv[++i].split(',');
  else if (!argv[i].startsWith('--')) opt.only.push(argv[i]);
}

const L = await loadLib(ROOT);
const domain = Object.values(L.cards).filter((c) => c.tier === 'domain' && (!opt.only.length || opt.only.includes(c.type)));

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function boards(type, variant, values) {
  const model = (slot) => ({ id: 'model', slot, type, variant, values, role: 'explanation', focus: true });
  return {
    ask: { ccr: 1, key: 'fit', band: 'middle', frame: 'stack', flow: 'one', moment: 'try', header: { caption: 'Fit' },
      components: [model('v1'),
        { id: 'work', slot: 'e1', type: 'maths-text', variant: 'expression', role: 'instruction', values: { items: ['1 + 1', '2'] } },
        { id: 'answers', slot: 'footer', type: 'option', variant: 'set', role: 'instruction', values: { options: ['1', '2', '3'] } }],
      steps: [] },
    stage: { ccr: 1, key: 'fit', band: 'middle', frame: 'stack', flow: 'one', moment: 'model', header: { caption: 'Fit' }, components: [model('v1')], steps: [] },
    row: { ccr: 1, key: 'fit', band: 'middle', frame: 'stack', flow: 'across', moment: 'model', components: [model('v1'), { ...model('v2'), id: 'twin', focus: false }], steps: [] },
    scene: { ccr: 1, key: 'fit', band: 'middle', frame: 'beside', flow: 'one', moment: 'model', components: [model('v1')], steps: [] },
  };
}

function valueSets(card, vid) {
  const defs = paramDefs(card, vid);
  const names = Object.keys(defs);
  const nums = names.filter((n) => ['integer', 'number'].includes(defs[n].type) && defs[n].max !== undefined);
  const sets = [['defaults', {}]];
  for (const ex of card.examples || []) if ((ex.variant || vid) === vid) sets.push([`example ${ex.title || ''}`.trim(), ex.values || {}]);
  for (const [k, p] of Object.entries(card.presets || {})) if (p.variant === vid) sets.push([`preset ${k}`, p.values || {}]);
  for (const n of nums) {
    sets.push([`${n} max`, { [n]: defs[n].max }]);
    if (defs[n].min !== undefined) sets.push([`${n} min`, { [n]: defs[n].min }]);
  }
  sets.push(['all max', Object.fromEntries(nums.map((n) => [n, defs[n].max]))]);
  const r = rng(card.type.length * 97 + vid.length);
  for (let i = 0; i < 24; i++) {
    const v = {};
    for (const n of nums) {
      const d = defs[n], lo = d.min ?? 0, hi = d.max;
      v[n] = d.type === 'integer' ? lo + Math.floor(r() * (hi - lo + 1)) : Math.round((lo + r() * (hi - lo)) * 100) / 100;
    }
    sets.push([`random ${i}`, v]);
  }
  // keep the sets the validator passes (in bounds, cross rules)
  const ok = [];
  const seen = new Set();
  for (const [name, values] of sets) {
    const spec = boards(card.type, vid, values).stage;
    const errs = validate(spec, L).filter((e) => e.severity !== 'warn' && /^\$\.components/.test(e.path || ''));
    const key = JSON.stringify(values);
    if (errs.length || seen.has(key)) continue;
    seen.add(key);
    ok.push([name, values]);
  }
  return ok;
}

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
const fails = [];
let runs = 0;
for (const frame of opt.frames) {
  const [w, h] = { 988: [988, 555], 776: [776, 437], phone: [667, 375], player: [544, 306] }[frame];
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => fails.push({ frame, error: e.message }));
  await page.goto(`${url}/check/harness.html`);
  await page.waitForFunction(() => window.ccrReady === true);
  for (const card of domain) {
    for (const vid of Object.keys(card.variants || {})) {
      for (const [name, values] of valueSets(card, vid)) {
        for (const [where, spec] of Object.entries(boards(card.type, vid, values))) {
          runs++;
          const found = await page.evaluate(async ([s, f]) => {
            const m = await window.ccr.mount(s, { frame: f, theme: 'light', reducedMotion: true });
            if (m.errors && m.errors.length) return m.errors.map((e) => `mount: ${e.message || e.check}`);
            await window.ccr.rest();
            // every hidden part shown: a later step may enter it
            for (const n of document.querySelectorAll('[data-comp="model"] [data-ccr-out]')) delete n.dataset.ccrOut;
            const r = window.ccr.measure();
            return r.findings.filter((x) => x.check === 'check:inside-slot' && x.path === 'model').map((x) => x.message);
          }, [spec, frame]);
          for (const msg of found) fails.push({ frame, id: `${card.type}.${vid}`, set: name, values, where, msg });
        }
      }
    }
  }
  await page.close();
}
await browser.close(); srv.close();
const byId = {};
for (const f of fails) (byId[f.id || 'page'] ||= []).push(f);
for (const [id, list] of Object.entries(byId)) {
  console.log(`FAIL ${id}: ${list.length}`);
  for (const f of list.slice(0, opt.verbose ? 1000 : 4)) console.log(`   ${f.frame} ${f.where} [${f.set}] ${JSON.stringify(f.values)}: ${f.msg || f.error}`);
}
console.log(`${fails.length ? 'FAILED' : 'passed'}: ${runs} drawings, ${fails.length} outside their slot (${domain.map((c) => c.type).join(', ')})`);
process.exitCode = fails.length ? 1 : 0;

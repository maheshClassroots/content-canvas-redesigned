#!/usr/bin/env node
// relayout-test.mjs - the zones follow the narration (spec/layout.md section 8), in Chromium through check/harness.html.
//   1. header alone, centred -> the visualisation enters (header rises) -> the footer enters
//   2. a relayout act re-frames stack -> beside (the imagery takes a full-height column)
//   3. with motion: the board glides (Web Animations, id ccr-glide) BEFORE the step's acts start
//   4. reduced motion: no glide time, and every step rests in the same boxes as with motion
// Usage: NODE_PATH=<node_modules with playwright> node check/relayout-test.mjs

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);

const SPEC = {
  ccr: 1, key: 'relayout-test', band: 'middle', profile: 'learn', moment: 'model', claim: 'Zones follow the narration.',
  frame: 'stack', flow: 'one',
  components: [
    { id: 'title', slot: 'header', type: 'text', variant: 'line', values: { role: 'heading', text: 'Three quarters' } },
    { id: 'pie', slot: 'v1', type: 'fraction', variant: 'circle', values: { numerator: 3, denominator: 4 }, role: 'explanation', focus: true },
    { id: 'note', slot: 'e1', type: 'text', variant: 'line', values: { role: 'body', text: 'Three of four equal parts.' }, role: 'explanation' },
    { id: 'cue', slot: 'footer', type: 'text', variant: 'line', values: { role: 'cue', text: 'Count the shaded parts.' } },
  ],
  steps: [
    { id: 'head', by: 'app', line: 'Three quarters.', do: [{ move: 'enter', target: 'title' }] },
    { id: 'vis', by: 'app', line: 'Here is a circle.', do: [{ together: [{ move: 'enter', target: 'pie' }, { move: 'enter', target: 'note' }] }] },
    { id: 'foot', by: 'app', line: 'Count them.', do: [{ move: 'enter', target: 'cue' }] },
    { id: 'beside', by: 'app', line: 'Side by side.', do: [{ relayout: { frame: 'beside', flow: 'one' } }, { move: 'pulse', target: 'pie' }] },
  ],
};

const srv = createServer();
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
const results = [];
const t = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); };

async function play(reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 988, height: 555 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${url}/check/harness.html`);
  await page.waitForFunction(() => window.ccrReady === true);
  await page.evaluate(() => {
    window.__anims = [];
    const orig = Element.prototype.animate;
    Element.prototype.animate = function (kf, opts) {
      const a = orig.call(this, kf, opts);
      const o = typeof opts === 'object' ? opts : { duration: opts };
      window.__anims.push({ id: o.id || '', t: performance.now(), dur: Number(o.duration) || 0, delay: Number(o.delay) || 0 });
      return a;
    };
  });
  const m = await page.evaluate(([s, rm]) => window.ccr.mount(s, { frame: '988', reducedMotion: rm, pacing: 1 }), [SPEC, reducedMotion]);
  if (m.errors.length) errs.push(...m.errors.map((e) => `${e.check} ${e.message}`));
  const states = [];
  for (let i = 0; i < SPEC.steps.length; i++) {
    await page.evaluate(() => { window.__anims = []; });
    await page.evaluate(() => window.ccr.begin());
    await page.evaluate(() => window.ccr.rest());
    states.push(await page.evaluate(() => {
      const b = window.__board;
      return { zones: b.layout.zones, boxes: b.layout.boxes, frame: b.cur.frame, anims: window.__anims };
    }));
  }
  await page.close();
  return { states, errs };
}

const full = await play(false);
const reduced = await play(true);
const [s1, s2, s3, s4] = full.states;
const IH = 519.75 - 48;
t('no runtime errors', !full.errs.length && !reduced.errs.length, [...full.errs, ...reduced.errs].join('; '));
t('step 1: the header alone sits centred; no visualisation or footer zone', s1.zones.header && !s1.zones.vis && !s1.zones.footer
  && Math.abs(s1.zones.header[1] + s1.zones.header[3] / 2 - (24 + IH / 2)) < 1, JSON.stringify(s1.zones));
t('step 2: the visualisation enters, the header rises to the top', s2.zones.vis && Math.abs(s2.zones.header[1] - 24) < 0.5 && !s2.zones.footer
  && s2.zones.vis[3] >= 0.55 * IH, JSON.stringify(s2.zones));
t('step 3: the footer enters at the foot; the visualisation gives it room', s3.zones.footer && Math.abs(s3.zones.footer[1] + s3.zones.footer[3] - (24 + IH)) < 0.5
  && s3.zones.vis[3] < s2.zones.vis[3], JSON.stringify(s3.zones));
t('step 4: relayout re-frames stack -> beside (imagery column beside the text)', s4.frame === 'beside' && s4.boxes.pie && s4.boxes.note
  && s4.boxes.pie[0] + s4.boxes.pie[2] <= s4.boxes.note[0] + 0.5 && s4.boxes.pie[3] > s3.boxes.pie[3] - 0.5, JSON.stringify(s4.boxes));
// glide before acts: in step 2 the header's glide starts first and every act's animation starts after it ends
const g2 = s2.anims.filter((a) => a.id === 'ccr-glide'), acts2 = s2.anims.filter((a) => a.id !== 'ccr-glide');
const glideEnd = Math.max(...g2.map((a) => a.t + a.delay + a.dur));
t('with motion: the board glides before the step acts', g2.length > 0 && g2.every((a) => a.dur > 0) && acts2.length > 0
  && acts2.every((a) => a.t + a.delay >= glideEnd - 20), `glides ${g2.length}, end ${glideEnd && glideEnd.toFixed(0)}, first act ${acts2.length && Math.min(...acts2.map((a) => a.t + a.delay)).toFixed(0)}`);
const g4 = s4.anims.filter((a) => a.id === 'ccr-glide');
t('with motion: the relayout act glides the objects to their new boxes', g4.length > 0 && g4.every((a) => a.dur > 0));
const rg = reduced.states.flatMap((s) => s.anims.filter((a) => a.id === 'ccr-glide' && a.dur > 0));
t('reduced motion: the board lands at once (no glide time)', !rg.length, `${rg.length} timed glides`);
const r = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v) : v));
t('reduced motion: every step rests in the same boxes', reduced.states.every((s, i) => r(s.boxes) === r(full.states[i].boxes) && r(s.zones) === r(full.states[i].zones)));

await browser.close();
srv.close();
for (const x of results) console.log(`${x.ok ? 'ok  ' : 'FAIL'} ${x.name}${x.ok || !x.detail ? '' : `\n     ${x.detail}`}`);
const bad = results.filter((x) => !x.ok).length;
console.log(bad ? `FAILED: ${bad} of ${results.length}` : `all ${results.length} relayout checks passed`);
process.exit(bad ? 1 : 0);

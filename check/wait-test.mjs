// The question while it is open, played on the bundled page with real taps and a fast clock:
// a reply for each wrong answer and what it points with, the waiting reminders, the take-over, and the host's own clock.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { bundle } from '../bundle/bundle.mjs';
const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const { chromium } = createRequire(import.meta.url)('playwright');
const out = path.join(ROOT, 'check/out/wait'); fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'check/examples/replies-and-waiting.json'), 'utf8'));
const html = (await bundle([spec, { ...spec, key: 'second' }], {})).html;
const file = path.join(out, 'applet.html'); fs.writeFileSync(file, html);
const browser = await chromium.launch();
let bad = 0;
const expect = (what, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(got)}`}`); if (!ok) bad += 1; };

async function open(query = '') {
  const p = await browser.newPage({ viewport: { width: 988, height: 720 }, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => expect('no page error', false, e.message));
  await p.clock.install();
  await p.goto(`${pathToFileURL(file).href}${query}`);
  await tick(p, 500);
  await p.waitForFunction(() => window.ccr);
  await p.evaluate(() => { window.ev = []; for (const n of ['remind', 'takeover', 'judged', 'shown', 'ask']) board.on(n, (d) => ev.push([n, d.index ?? d.result ?? ''])); });
  for (let i = 0; i < 2; i++) { await p.click('#next'); await tick(p, 3000); }
  return p;
}
// run the fast clock in small turns so the page's own promises settle between them
async function tick(p, ms) { for (let t = 0; t < ms; t += 250) await p.clock.runFor(250); }
const line = (p) => p.textContent('#line');
const strip = (p) => p.evaluate(() => (document.querySelector('[data-text-slot=header]') || {}).textContent || '');
const lit = (p) => p.evaluate(() => /emphasis/.test(document.querySelector('[data-comp=work][data-part=token][data-index="0"]').dataset.overlay || ''));
const tap = async (p, i) => { await p.click(`[data-comp=answers][data-part=choice][data-index="${i}"]`); await tick(p, 4000); };

const a = await open();
expect('the next board waits for this one', await a.isDisabled('#board'), 'open');
await tap(a, 1);
expect('a wrong answer gets its own reply', /flipped the first fraction/.test(await line(a)), await line(a));
expect('the reply points: strip and term', /Keep/.test(await strip(a)) && await lit(a), [await strip(a), await lit(a)]);
await tap(a, 2);
expect('the other wrong answer gets its own reply', /did not flip/.test(await line(a)), await line(a));
await tap(a, 0);
expect('right is said', /^Yes/.test(await line(a)), await line(a));
expect('what the reply pointed with is gone', !(await strip(a)).trim() && !(await lit(a)), [await strip(a), await lit(a)]);
expect('the answer stays in the working, stacked', await a.evaluate(() => document.querySelectorAll('[data-comp=work] .ccr-mt-blank .ccr-frac').length === 2), 'flat');
expect('the next board opens', !(await a.isDisabled('#board')), 'closed');
await tick(a, 70000);
expect('nothing is said after the answer', (await a.evaluate(() => ev.filter((e) => e[0] === 'remind' || e[0] === 'takeover').length)) === 0, await a.evaluate(() => ev));

const b = await open();
await tick(b, 14000);
expect('the first turn only points', (await b.evaluate(() => ev.filter((e) => e[0] === 'remind').length)) === 0 && /second step/.test(await line(b)), await line(b));
await tick(b, 17000);
expect('the first reminder', /becomes times/.test(await line(b)), await line(b));
await tick(b, 17000);
expect('the second reminder', /swap its top/.test(await line(b)), await line(b));
await tick(b, 20000);
expect('Max takes over and the answer is shown', /Let me show you/.test(await line(b)) && await b.evaluate(() => document.querySelector('[data-comp=answers][data-part=choice][data-index="0"]').dataset.flag === 'revealed' || document.querySelector('[data-comp=answers][data-part=choice][data-index="0"]').dataset.state === 'correct'), [await line(b), await b.evaluate(() => document.querySelector('[data-comp=answers][data-part=choice][data-index="0"]').outerHTML.slice(0, 300))]);
expect('the reminders cost no try', (await b.evaluate(() => ev.filter((e) => e[0] === 'judged').length)) === 0, await b.evaluate(() => ev));
await b.screenshot({ path: path.join(out, 'takeover.png') });

expect('the take-over writes the answer where it belongs, and the options leave', await b.evaluate(() => document.querySelectorAll('[data-comp=work] .ccr-mt-blank .ccr-frac').length === 2 && [...document.querySelectorAll('[data-comp=answers][data-part=choice]')].every((n) => n.closest('[data-ccr-out]') || !n.offsetWidth || getComputedStyle(n).visibility === 'hidden')), 'not written');
expect('the filled blank is no longer the thing to do', await b.evaluate(() => !/emphasis/.test(document.querySelector('[data-comp=work] .ccr-mt-blank').dataset.overlay || '')), 'emphasis');
expect('the hand could point: no message on the page', !(await b.textContent('#err')).trim(), await b.textContent('#err'));
const c = await open('?wait=host');
await tick(c, 90000);
expect('?wait=host leaves the clock to the host', (await c.evaluate(() => ev.length)) === 1 || (await c.evaluate(() => ev.every((e) => e[0] === 'ask'))), await c.evaluate(() => ev));
await c.evaluate(() => { board.remind(); }); await tick(c, 3000);
expect('the host can call the reminder', /becomes times/.test(await line(c)), await line(c));
// the answer shown on a shaded figure is seen: its frame stands behind the parts, not over them
const roti = path.join(out, 'roti.html'); fs.writeFileSync(roti, (await bundle([JSON.parse(fs.readFileSync(path.join(ROOT, 'check/examples/fraction-roti.json'), 'utf8'))], {})).html);
const d = await browser.newPage({ viewport: { width: 988, height: 720 }, reducedMotion: 'reduce' });
await d.goto(`${pathToFileURL(roti).href}?wait=host`); await d.waitForFunction(() => window.ccr);
await d.click('#next'); await d.waitForFunction(() => !document.querySelector('#next').disabled); await d.click('#next'); await d.waitForFunction(() => board.verbs.live);
await d.evaluate(() => board.takeOver()); await d.waitForTimeout(300);
expect('the frame of a shown answer stands behind the parts', await d.evaluate(() => { const f = document.querySelector('[data-ccr-motion=frame][data-form=answer]'), p = document.querySelector('[data-comp=roti][data-part=piece]'); return !!f && !!p && !!(f.compareDocumentPosition(p) & 4); }), 'over them');
// an answer that names a part nobody can tap is reported at once, never waited for
const { render } = await import('./render.mjs');
const pick = JSON.parse(fs.readFileSync(path.join(ROOT, 'check/examples/construction-mark-isosceles.json'), 'utf8'));
for (const s of pick.steps) if (s.expect) s.expect.answer = { index: 9 };
const lost = await Promise.race([render(pick, { key: 'lost', out: path.join(out, 'lost'), frames: ['988'], themes: ['light'], wrong: true, motion: true }), new Promise((r) => setTimeout(() => r(null), 20000))]);
expect('an answer no part can give is an error, not a hang', !!lost && lost.errors.some((e) => e.check === 'check:answer-shape'), lost ? lost.errors.map((e) => e.check).join(', ') : 'it hung');
await browser.close();
console.log(bad ? `FAILED: ${bad}` : 'ok: replies and waiting');
process.exit(bad ? 1 : 0);

// UI paths: real pointer drag, tap-to-place, keyboard, counter presses (pending), slider arrows.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 988, height: 555 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto(`${url}/check/harness.html`);
await page.waitForFunction(() => window.ccrReady === true);
const SHOTS = path.join(ROOT, 'check/out/ui'); fs.mkdirSync(SHOTS, { recursive: true });
const spec = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'check/examples', n + '.json'), 'utf8'));
const log = [];
const events = () => page.evaluate(() => { const b = window.__board; const out = window.__ev || []; window.__ev = []; return out; });
async function mount(n) {
  await page.evaluate((s) => window.ccr.mount(s, { frame: '988', theme: 'light', reducedMotion: true }), spec(n));
  await page.evaluate(() => { window.__ev = []; window.__board.on('*', (name, d) => { if (['judged', 'held', 'rung'].includes(name)) window.__ev.push([name, d.result || d.rung || '']); }); });
}
async function toLearner() { for (;;) { const b = await page.evaluate(() => window.ccr.begin()); if (b.waiting) return; } }
const center = async (sel) => { const r = await page.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };

// arrange: drag 1/2 to bin 0 (held), tap 1/3 then tap bin 0 (wrong), drag 1/3 to bin 1, keyboard 2/4, 3/6
await mount('arrange'); await toLearner();
async function dragTo(itemSel, slotSel) {
  const [x, y] = await center(itemSel); const [tx, ty] = await center(slotSel);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 10, y + 5, { steps: 3 }); await page.mouse.move(tx, ty, { steps: 8 }); await page.mouse.up();
  await page.evaluate(() => window.ccr.rest());
}
await dragTo('[data-part=item][data-index="0"]', '[data-part=slot][data-index="0"]');
console.log('drag 1/2 -> bin0', await events());
await page.click('[data-part=item][data-index="2"]'); await page.click('[data-part=slot][data-index="0"]'); await page.evaluate(() => window.ccr.rest());
console.log('tap 1/3, tap bin0', await events(), await page.evaluate(() => document.querySelector('[data-part=item][data-index="2"]').parentElement.className));
await dragTo('[data-part=item][data-index="2"]', '[data-part=slot][data-index="1"]');
console.log('drag 1/3 -> bin1', await events());
await page.evaluate(() => document.querySelector('[data-part=item][data-index="1"]').addEventListener('click', (e) => console.log('CLICK', e.detail), true));
page.on('console', (m) => console.log('C>', m.text()));
await page.focus('[data-part=item][data-index="1"]'); console.log('focused', await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80))); await page.keyboard.press('Enter');
console.log('held?', await page.getAttribute('[data-part=item][data-index="1"]', 'data-held'));
await page.focus('[data-part=slot][data-index="0"]'); await page.keyboard.press('Enter');
await page.evaluate(() => window.ccr.rest());
console.log('keys 2/4 -> bin0', await events());
await dragTo('[data-part=item][data-index="3"]', '[data-part=slot][data-index="0"]');
console.log('drag 3/6 -> bin0', await events(), 'live?', await page.evaluate(() => !!window.__board.verbs.live));
await page.screenshot({ path: path.join(SHOTS, 'ui-arrange.png') });

// counter: start 1, answer 4: + + (held), - (judged wrong), + + + (right)
await mount('counter'); await toLearner();
const plus = '[data-part=plus]', minus = '[data-part=minus]';
console.log('hit', await page.evaluate(() => { const b = document.querySelector('[data-part=plus]'); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2); return [JSON.stringify(r), e.className, getComputedStyle(b).pointerEvents, getComputedStyle(b.parentElement).pointerEvents, window.scrollY]; }));
console.log('counter states', await page.evaluate(() => [...document.querySelectorAll('[data-comp=count][data-part]')].map((n) => `${n.dataset.part}:${n.dataset.state}`).join(' ')));
for (const s of [plus, plus, minus, plus, plus]) { await page.click(s, { timeout: 3000 }); await page.evaluate(() => window.ccr.rest()); console.log(' after', s, await page.textContent('[data-part=value]'), await page.evaluate(() => [...document.querySelectorAll('[data-comp=count][data-part]')].map((n) => `${n.dataset.part}:${n.dataset.state}`).join(' '))); }
console.log('counter', await events(), await page.textContent('[data-part=value]'));

// slider: keyboard arrows 0 -> 3 (held, held, right)
await mount('slider'); await toLearner();
await page.focus('.ccr-slider-input');
for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); await page.evaluate(() => window.ccr.rest()); }
console.log('slider keys', await events());
// slider pointer: click at value 1 (wrong) on a fresh mount
await mount('slider'); await toLearner();
const r = await page.locator('.ccr-slider-rail').boundingBox();
await page.mouse.click(r.x + r.width * 0.25, r.y + r.height / 2); await page.evaluate(() => window.ccr.rest());
await page.mouse.click(r.x + r.width * 0.75, r.y + r.height / 2); await page.evaluate(() => window.ccr.rest());
console.log('slider clicks', await events());

// toggle click; target taps; card-turn click
await mount('toggle'); await toLearner(); await page.click('[data-part=switch]'); await page.evaluate(() => window.ccr.rest());
console.log('toggle', await events());
await mount('target'); await toLearner();
await page.click('.ccr-target-hit >> nth=1'); await page.evaluate(() => window.ccr.rest());
await page.click('.ccr-target-hit >> nth=2'); await page.evaluate(() => window.ccr.rest());
console.log('tap', await events()); await toLearner();
await page.click('.ccr-target-hit >> nth=0'); await page.evaluate(() => window.ccr.rest());
await page.click('.ccr-target-hit >> nth=1'); await page.evaluate(() => window.ccr.rest());
console.log('target', await events());
await page.screenshot({ path: path.join(SHOTS, 'ui-target.png') });
await mount('card-turn'); await toLearner(); await page.click('[data-part=card]'); await page.evaluate(() => window.ccr.rest());
console.log('card', await events(), await page.getAttribute('[data-part=card]', 'data-side'));
// ruling S4: a wrong mark stays until the question is solved, then clears; the correct mark stays
await mount('ask-pick'); await toLearner();
const choiceStates = () => page.evaluate(() => [...document.querySelectorAll('[data-comp=answers][data-part=choice]')].map((n) => n.dataset.state || ''));
const armed = () => page.evaluate(() => [...document.querySelectorAll('[data-ccr-armed]')].map((n) => n.dataset.comp).join(','));
const armedOpen = await armed();
await page.click('[data-comp=answers][data-part=choice] >> nth=0'); await page.evaluate(() => window.ccr.rest());
const afterWrong = await choiceStates();
await page.click('[data-comp=answers][data-part=choice] >> nth=1'); await page.evaluate(() => window.ccr.rest());
const afterRight = await choiceStates();
const armedAfter = await armed();
console.log('armed while asking:', armedOpen, '| after solved:', armedAfter || '(none)');
if (armedOpen !== 'answers' || armedAfter) { console.log('FAIL armed mark: only the asked component, only while its step is open'); process.exitCode = 1; }
console.log('S4 wrong then right', afterWrong.join(','), '->', afterRight.join(','));
if (afterWrong[0] !== 'wrong' || afterRight[0] === 'wrong' || afterRight[1] !== 'correct') { console.log('FAIL S4: wrong marks clear when solved'); process.exitCode = 1; }
// two blanks in one line, one pad: key 12 then put in, then 3 then put in, with real taps
await mount('expression-two-blanks'); await toLearner();
const key = async (k) => { await page.click(`[data-comp=keys] [data-key="${k}"]`); await page.evaluate(() => window.ccr.rest()); };
const blankStates = () => page.evaluate(() => [...document.querySelectorAll('[data-comp=eq] .ccr-mt-blank')].map((n) => `${n.textContent.replace(/[^\d?]/g, '')}:${n.dataset.state || ''}${/emphasis/.test(n.dataset.overlay || '') ? '+emphasis' : ''}`).join(' '));
await key('1'); await key('2'); await key('put');
const mid = await blankStates();
const keyOpen = () => page.evaluate(() => !document.querySelector('[data-comp=keys] [data-key="3"]').matches('[data-state="disabled"]'));
const between = await keyOpen();
await page.click('[data-comp=keys] [data-key="4"]', { force: true }).catch(() => {}); // a press between questions is ignored
const ignored = await blankStates();
await toLearner();
const open = await keyOpen();
await key('3'); await key('put');
const end = await blankStates();
console.log('two blanks:', mid, '| keys between questions:', between ? 'open' : 'locked', '| press between ignored:', ignored === mid, '| open when asked:', open, '| end:', end);
if (!/^12:correct \?:default\+emphasis$/.test(mid) || between || ignored !== mid || !open || !/^12:correct 3:correct$/.test(end)) { console.log('FAIL two blanks: the pad fills them in order'); process.exitCode = 1; }
await browser.close(); srv.close();

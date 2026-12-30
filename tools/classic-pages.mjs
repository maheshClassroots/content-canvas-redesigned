// Bring the posted content-kit chapter kits into ccr as they are (ruling K7): one kit widget per teacher page in
// vendor/content-kit (copied by tools/classic-pages-vendor.mjs), on the classic component's page variant.
//   node tools/classic-pages.mjs [<content-kit folder>] [--only <chapter>]      (needs Playwright through NODE_PATH)
// --only G07P1C01 writes that chapter alone. Use it: a full run writes every page kit again, and drops what was added to one
// by hand since (run-row's scene hole and its train and river presets).
// Each page is opened as it ships and played through with its own Next; each step's line (what the page's tutor says)
// becomes a step of the kit widget's preset, which presses the page's Next once. Chapter and component titles come from
// the content-kit chapter.json. Run `node bin/ccr.mjs kits` after.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), oi = argv.indexOf('--only'), ONLY = oi >= 0 ? argv.splice(oi, 2)[1] : '';
const SRC = path.resolve(argv[0] || path.join(ROOT, '../../buildjouney_new/content-kit'));
const V = path.join(ROOT, 'vendor/content-kit');
const SERVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'kits/serves.json'), 'utf8')).serves; // what each kit widget serves (ruling K2)
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };
const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '.');
const times = (t) => String(t).replace(/(\d)\s*x\s*(\d)/g, '$1 × $2').replace(/(\d)\s+-\s+(\d)/g, '$1 − $2').replace(/\s+/g, ' ').trim();
const kebab = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const TEMPLATE = {
  ccr: 1, frame: 'stack', flow: 'one', moment: 'model',
  claim: { $hole: 'claim' },
  components: [{ id: 'piece', slot: 'v1', type: 'classic', variant: 'page', role: 'explanation', focus: true, values: { page: { $hole: 'page' } } }],
  steps: [{ $each: 'plays', id: { $item: 'id' }, by: 'app', line: { $item: 'line' }, do: [{ move: 'next', target: { id: 'piece' } }] }],
};
const HOLES = {
  claim: { means: 'the one sentence the board shows', kind: 'string', maxLength: 200 },
  title: { means: 'the board\'s name in lists (not drawn: the page takes the whole board)', kind: 'string', maxLength: 60, optional: true },
  page: { means: 'the content-kit teacher page under vendor/content-kit (<chapter>/<component>)', kind: 'string' },
  plays: { means: "the page's own steps, in order, each played with its Next: { id, line } each", kind: 'list', max: 60 },
};

// A page that teaches several ideas, each with its own examples: one preset per example, named here in the page's order
// (its ideas, then each idea's examples). The widget takes the idea and the example as holes and presses the page's own buttons.
const EXAMPLES = {
  'G07P1C01/place-value-table': {
    strand: 'large-numbers', from: 'the teacher page as redesigned on 30 Dec 2026, brought in as it is on the classic component, 30 Dec 2026',
    boards: { // idea: { preset: its claim }
      step: { 'step-into-lakhs': '1 more than 99,999 is 1,00,000: one lakh.',
        'step-into-ten-lakhs': '1 more than 9,99,999 is 10,00,000: ten lakh.',
        'step-back-from-a-lakh': '1 less than 1,00,000 is 99,999.',
        'step-on-by-ten': 'Adding 10 three times takes 7,99,980 past 8 lakh.' },
      name: { 'name-by-groups': 'Read a large number one group at a time, from the left.',
        'name-empty-places': 'A group of zeros is not said: 3,00,600 is three lakh six hundred.',
        'name-zero-group': '6,00,407 is six lakh four hundred seven: the thousands are not said.' },
      commas: { 'commas-from-the-right': 'Indian commas go in from the right: three digits first, then every two.' },
      systems: { 'two-systems-arabs': 'The same ten digits are grouped and named in two ways.',
        'two-systems-lakhs': '12,78,830 and 1,278,830 are the same number.' },
      terms: { 'terms': 'A number is the sum of each digit times its place value.' },
      compare: { 'compare': 'From the left, the first place that differs decides which number is greater.' },
      change: { 'swap-digits': 'Swapping two digits changes what each of them is worth.',
        'strike-a-digit': 'Striking out a digit moves every digit on its left one place down.' },
      build: { 'build-from-cards': 'Each digit has its own place in 3,40,00,600, the zeros too.' },
    },
  },
};
const holesFor = (ex) => (!ex ? HOLES : { claim: HOLES.claim, title: HOLES.title, page: HOLES.page,
  idea: { means: "what the board teaches: one of the page's own ideas", kind: 'enum', values: Object.keys(ex.boards) },
  example: { means: "which of that idea's examples on the page, counted from 0; it sets the numbers, so take plays from the same preset", kind: 'integer', min: 0, max: Math.max(...Object.values(ex.boards).map((b) => Object.keys(b).length)) - 1 },
  plays: HOLES.plays });
const templateFor = (ex) => { const t = structuredClone(TEMPLATE); if (ex) t.components[0].values.set = { ideas: { $hole: 'idea' }, presets: { $hole: 'example' } }; return t; };

// open a page, press an idea and an example when given, and play it through: [the line at each step]
async function play(url, pick) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, reducedMotion: pick ? 'reduce' : 'no-preference' });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => /of \d+/.test((document.getElementById('count') || {}).textContent || ''), null, { timeout: 15000 });
  const label = pick ? await page.evaluate(async ([idea, i]) => {
    document.querySelector(`#ideas button[data-idea="${idea}"]`).click();
    const b = document.querySelector(`#presets button[data-preset="${i}"]`), t = b.querySelector('b').textContent, n = document.querySelectorAll('#presets button').length;
    b.click(); await new Promise((r) => setTimeout(r, 300)); return { t, n };
  }, pick) : null;
  const lines = await page.evaluate(async () => {
    const $ = (i) => document.getElementById(i), n = +$('count').textContent.match(/of (\d+)/)[1], out = [];
    for (let i = 0; i < n; i++) {
      const before = $('count').textContent; $('next').click();
      const t0 = Date.now();
      await new Promise((res, rej) => { const t = setInterval(() => { const done = $('count').textContent !== before && !document.querySelector('#dots i.now'); if (done || Date.now() - t0 > 60000) { clearInterval(t); done ? res() : rej(Error(`step ${i + 1} did not end`)); } }, 50); });
      out.push($('say').textContent);
    }
    return out;
  });
  await page.close();
  if (errs.length) throw Error(`${url} ${pick || ''}: ${errs[0]}`);
  return { lines, label };
}

const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
const made = [];
for (const ch of fs.readdirSync(V).filter((d) => /^G\d\d/.test(d) && (!ONLY || d === ONLY))) {
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, ch, 'chapter.json'), 'utf8'));
  const code = meta.code || 'CB' + ch, widgets = [];
  const own = Object.entries(EXAMPLES).find(([k]) => k.startsWith(`${ch}/`))?.[1];
  for (const c of meta.components) {
    if (!fs.existsSync(path.join(V, ch, c.id, 'index.html'))) continue;
    const ex = EXAMPLES[`${ch}/${c.id}`], url = `http://127.0.0.1:${srv.address().port}/vendor/content-kit/${ch}/${c.id}/index.html?in=kits`;
    const name = kebab(c.id);
    const what = c.what || c.short || c.title;
    const purpose = times(what.length <= 400 ? what : what.slice(0, 400).replace(/([.!?])\s[^.!?]*$/, '$1')); // whole sentences only
    write(path.join(ROOT, 'kits', code, name, 'widget.json'), {
      widget: `${code}/${name}`, tier: 'kit', status: 'lab', version: ex ? 1 : 2,
      from: `content-kit ${ch}/${c.id} (${c.title}), ${ex ? ex.from : 'the teacher page as posted, brought in as it is on the classic component, 23 Dec 2026'}`,
      purpose, serves: SERVES[`${code}/${name}`] || {}, notFor: ['new work: build it in ccr'], aliases: [`kit:${ch.toLowerCase()}-${c.id}`],
      holes: holesFor(ex), template: templateFor(ex), events: [], rules: [],
      fixed: [`the teacher page's board draws and animates itself over the whole board, with ${ex ? 'the chosen example' : "the page's default settings"}; each step presses its Next`],
      libs: c.lib || [],
    });
    const claim = times(clip(c.short ? c.short.replace(/^./, (x) => x.toUpperCase()) + '.' : purpose, 200));
    const preset = (key, holes, lines) => write(path.join(ROOT, 'kits', code, name, 'presets', `${key}.json`), {
      ccr: 1, widget: `kit:${code}/${name}`, key: `${name}-${key}`, band: 'middle',
      holes: { ...holes, plays: lines.map((l, i) => ({ id: `step-${i + 1}`, line: times(clip(l || `Step ${i + 1}.`, 300)) })) },
    });
    let count = 0;
    if (ex) {
      const all = Object.entries(ex.boards).flatMap(([idea, b]) => Object.entries(b).map(([key, claim], i, l) => ({ idea, i, key, claim, n: l.length })));
      const next = async () => { for (let b; (b = all.shift());) {
        const { lines, label } = await play(url, [b.idea, b.i]);
        if (label.n !== b.n) throw Error(`${ch}/${c.id}: idea ${b.idea} has ${label.n} examples, EXAMPLES names ${b.n}`);
        preset(b.key, { claim: b.claim, title: times(clip(label.t, 60)), page: `${ch}/${c.id}`, idea: b.idea, example: b.i }, lines); count += lines.length;
      } };
      await Promise.all([1, 2, 3, 4, 5].map(next));
    } else {
      const { lines } = await play(url); count = lines.length;
      preset('default', { claim, title: clip(c.title, 60), page: `${ch}/${c.id}` }, lines);
    }
    widgets.push(name); made.push(`${code}/${name} (${count} steps)`);
  }
  write(path.join(ROOT, 'kits', code, 'kit.json'), {
    kit: code, title: `${meta.title} (CBSE Grade ${meta.grade}, ${own ? 'content-kit' : 'posted'} kit)`,
    curriculum: 'cbse', grade: `G${meta.grade}`, thread: 'numbers', strand: own ? own.strand : 'decimals',
    about: `${meta.title}: the ${own ? '' : 'posted '}content-kit chapter kit brought in as it is (ruling K7). Each kit widget hosts the chapter's teacher page (vendor/content-kit/${ch}) on the classic component and plays its own steps.`,
    widgets, notes: { from: `content-kit/${ch} (chapter.json, teacher pages and lib/, unchanged)` },
  });
}
await browser.close(); srv.close();
console.log(`classic pages: ${made.length} kit widgets\n  ` + made.join('\n  '));

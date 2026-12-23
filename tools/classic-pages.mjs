// Bring the posted content-kit chapter kits into ccr as they are (ruling K7): one kit widget per teacher page in
// vendor/content-kit (copied by tools/classic-pages-vendor.mjs), on the classic component's page variant.
//   node tools/classic-pages.mjs [<content-kit folder>]      (needs Playwright through NODE_PATH)
// Each page is opened as it ships and played through with its own Next; each step's line (what the page's tutor says)
// becomes a step of the kit widget's preset, which presses the page's Next once. Chapter and component titles come from
// the content-kit chapter.json. Run `node bin/ccr.mjs kits` after.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, '../../buildjouney_new/content-kit'));
const V = path.join(ROOT, 'vendor/content-kit');
const SERVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'kits/serves.json'), 'utf8')).serves; // what each kit widget serves (ruling K2)
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };
const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '.');
const times = (t) => String(t).replace(/(\d)\s*x\s*(\d)/g, '$1 × $2').replace(/(\d)\s+-\s+(\d)/g, '$1 − $2').replace(/\s+/g, ' ').trim();
const kebab = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const TEMPLATE = {
  ccr: 1, frame: 'stack', flow: 'one', moment: 'model',
  claim: { $hole: 'claim' },
  header: { $if: 'title', caption: { $hole: 'title' } },
  components: [{ id: 'piece', slot: 'v1', type: 'classic', variant: 'page', role: 'explanation', focus: true, values: { page: { $hole: 'page' } } }],
  steps: [{ $each: 'plays', id: { $item: 'id' }, by: 'app', line: { $item: 'line' }, do: [{ move: 'next', target: { id: 'piece' } }] }],
};
const HOLES = {
  claim: { means: 'the one sentence the board shows', kind: 'string', maxLength: 200 },
  title: { means: 'a caption over the board', kind: 'string', maxLength: 60, optional: true },
  page: { means: 'the content-kit teacher page under vendor/content-kit (<chapter>/<component>)', kind: 'string' },
  plays: { means: "the page's own steps, in order, each played with its Next: { id, line } each", kind: 'list', max: 60 },
};

const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'tools/serve.mjs')).href);
const srv = createServer(); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const made = [];
for (const ch of fs.readdirSync(V).filter((d) => /^G\d\d/.test(d))) {
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, ch, 'chapter.json'), 'utf8'));
  const code = meta.code || 'CB' + ch, widgets = [];
  for (const c of meta.components) {
    if (!fs.existsSync(path.join(V, ch, c.id, 'index.html'))) continue;
    await page.goto(`http://127.0.0.1:${srv.address().port}/vendor/content-kit/${ch}/${c.id}/index.html?in=kits`);
    await page.waitForFunction(() => /of \d+/.test((document.getElementById('count') || {}).textContent || ''), null, { timeout: 15000 });
    const lines = await page.evaluate(async () => {
      const $ = (i) => document.getElementById(i), n = +$('count').textContent.match(/of (\d+)/)[1], out = [];
      for (let i = 0; i < n; i++) {
        const before = $('count').textContent; $('next').click();
        const t0 = Date.now();
        await new Promise((res) => { const t = setInterval(() => { if (($('count').textContent !== before && !document.querySelector('#dots i.now')) || Date.now() - t0 > 60000) { clearInterval(t); res(); } }, 50); });
        out.push($('say').textContent);
      }
      return out;
    });
    const name = kebab(c.id);
    const purpose = times(clip(c.what || c.short || c.title, 400));
    write(path.join(ROOT, 'kits', code, name, 'widget.json'), {
      widget: `${code}/${name}`, tier: 'kit', status: 'lab', version: 1,
      from: `content-kit ${ch}/${c.id} (${c.title}), the teacher page as posted, brought in as it is on the classic component, 23 Dec 2026`,
      purpose, serves: SERVES[`${code}/${name}`] || {}, notFor: ['new work: build it in ccr'], aliases: [`kit:${ch.toLowerCase()}-${c.id}`],
      holes: HOLES, template: TEMPLATE, events: [], rules: [],
      fixed: ["the teacher page's board draws and animates itself in the model slot, with the page's default settings; each step presses its Next"],
      libs: c.lib || [],
    });
    write(path.join(ROOT, 'kits', code, name, 'presets', 'default.json'), {
      ccr: 1, widget: `kit:${code}/${name}`, key: `${name}-default`, band: 'middle',
      holes: { claim: times(clip(c.short ? c.short.replace(/^./, (x) => x.toUpperCase()) + '.' : purpose, 200)), title: clip(c.title, 60), page: `${ch}/${c.id}`,
        plays: lines.map((l, i) => ({ id: `step-${i + 1}`, line: times(clip(l || `Step ${i + 1}.`, 300)) })) },
    });
    widgets.push(name); made.push(`${code}/${name} (${lines.length} steps)`);
  }
  write(path.join(ROOT, 'kits', code, 'kit.json'), {
    kit: code, title: `${meta.title} (CBSE Grade ${meta.grade}, posted kit)`,
    curriculum: 'cbse', grade: `G${meta.grade}`, thread: 'numbers', strand: 'decimals',
    about: `${meta.title}: the posted content-kit chapter kit brought in as it is (ruling K7). Each kit widget hosts the chapter's teacher page (vendor/content-kit/${ch}) on the classic component and plays its own steps.`,
    widgets, notes: { from: `content-kit/${ch} (chapter.json, teacher pages and lib/, unchanged)` },
  });
}
await browser.close(); srv.close();
console.log(`classic pages: ${made.length} kit widgets\n  ` + made.join('\n  '));

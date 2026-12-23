// kits.mjs - the chapter kit registry (kits/registry.json), made from the kit folders, never written by hand.
//
// A chapter kit is a folder of widgets a person names for a chapter: kits/<CHAPTER>/
//   kit.json                    { kit, title, curriculum, grade, thread?, strand?, about, widgets: [name, ...] (their order) }
//   <name>/widget.json          a widget (tier "kit", id "<CHAPTER>/<name>", version, status lab | core, purpose, holes, template)
//   <name>/card.json, draw.js   the kit's own picture, when it draws one (type "<CHAPTER>/<name>", kit "<CHAPTER>")
//   <name>/presets/*.json       finished instances: the book's numbers and lines (also the widget's reference boards)
//   presets/*.json              the chapter's boards on shared widgets (widgets/<id>), e.g. its sequence-strip boards
// "presets" is the one folder name in a chapter that is not a kit widget.
// The registry holds what a person or a seat needs to steer: per chapter, per widget its id, one line, status,
// version, hole names, presets and whether it draws its own picture. ccr kits writes it; ccr kits --check says if it is stale.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KIT_ID } from '../runtime/resolve.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const dirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(); } catch { return []; } };
const has = (p) => fs.existsSync(p);
const widgetDirs = (d) => dirs(d).filter((n) => n !== 'presets');
const jsonFiles = (d) => { try { return fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };
const line = (s) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); const i = t.search(/[.:](\s|$)/); return (i > 12 ? t.slice(0, i) : t).slice(0, 140); };

/** registry(root) -> { about, chapters: { CODE: { title, curriculum, grade, thread, strand, widgets: { name: {...} } } } } */
export function registry(root = ROOT) {
  const out = { about: 'Chapter kits: widgets for a chapter, named by a person or found by route and find through their serves (ruling K2). Made by node bin/ccr.mjs kits from kits/<CHAPTER>/; do not edit by hand.', chapters: {} };
  for (const ch of dirs(path.join(root, 'kits'))) {
    const kf = path.join(root, 'kits', ch, 'kit.json');
    if (!has(kf)) continue;
    const k = json(kf);
    const widgets = {};
    const names = [...(k.widgets || []), ...widgetDirs(path.join(root, 'kits', ch)).filter((n) => !(k.widgets || []).includes(n))];
    for (const name of names) {
      const d = path.join(root, 'kits', ch, name);
      if (!has(path.join(d, 'widget.json'))) continue;
      const w = json(path.join(d, 'widget.json'));
      const presets = has(path.join(d, 'presets')) ? fs.readdirSync(path.join(d, 'presets')).filter((f) => f.endsWith('.json')).sort().map((f) => f.replace(/\.json$/, '')) : [];
      widgets[name] = {
        id: `kit:${ch}/${name}`, line: line(w.purpose), status: w.status, version: w.version,
        holes: Object.keys(w.holes || {}), presets, picture: has(path.join(d, 'draw.js')), ...(w.serves ? { serves: w.serves } : {}),
        ...(w.from ? { from: w.from } : {}),
      };
    }
    // the chapter's boards on shared widgets: name -> the widget it fills
    const boards = {};
    for (const f of jsonFiles(path.join(root, 'kits', ch, 'presets'))) boards[f.replace(/\.json$/, '')] = { widget: `widget:${String(json(path.join(root, 'kits', ch, 'presets', f)).widget || '').replace(/^widget:/, '')}` };
    out.chapters[ch] = { title: k.title, curriculum: k.curriculum, grade: k.grade, ...(k.thread ? { thread: k.thread } : {}), ...(k.strand ? { strand: k.strand } : {}), widgets, ...(Object.keys(boards).length ? { boards } : {}) };
  }
  return out;
}

export const text = (root = ROOT) => JSON.stringify(registry(root), null, 2) + '\n';

/** checkKits(root) -> [problem]: every rule a kit folder keeps (ccr test runs it). */
export function checkKits(root = ROOT) {
  const bad = [];
  const sf = path.join(root, 'kits', 'serves.json'), SERVES = has(sf) ? json(sf).serves : null; // the kit widgets' serves, when the repo keeps them in one place
  const seen = new Map();
  for (const ch of dirs(path.join(root, 'kits'))) {
    const kf = path.join(root, 'kits', ch, 'kit.json');
    if (!has(kf)) { bad.push(`kits/${ch}: no kit.json`); continue; }
    let k;
    try { k = json(kf); } catch (e) { bad.push(`kits/${ch}/kit.json: ${e.message}`); continue; }
    if (k.kit !== ch) bad.push(`kits/${ch}/kit.json: kit is "${k.kit}", not the folder name`);
    for (const f of ['title', 'curriculum', 'grade', 'about']) if (!k[f]) bad.push(`kits/${ch}/kit.json: no ${f}`);
    const folders = widgetDirs(path.join(root, 'kits', ch));
    for (const f of jsonFiles(path.join(root, 'kits', ch, 'presets'))) {
      const w = String(json(path.join(root, 'kits', ch, 'presets', f)).widget || '').replace(/^widget:/, '');
      if (!w || w.includes('/') || !has(path.join(root, 'widgets', w, 'widget.json'))) bad.push(`kits/${ch}/presets/${f}: widget "${w}" is not a shared widget (a kit widget's boards go in its own presets/)`);
    }
    for (const n of k.widgets || []) if (!folders.includes(n)) bad.push(`kits/${ch}/kit.json: lists "${n}", which has no folder`);
    for (const n of folders) if (!(k.widgets || []).includes(n)) bad.push(`kits/${ch}/${n}: not listed in kit.json widgets`);
    for (const name of folders) {
      const d = path.join(root, 'kits', ch, name), at = `kits/${ch}/${name}`, id = `${ch}/${name}`;
      if (!KIT_ID.test(id)) bad.push(`${at}: "${id}" is not a kit id (CHAPTER in capitals and digits, name in lower case, digits and hyphens)`);
      if (seen.has(name)) bad.push(`${at}: the name is also used in ${seen.get(name)} (a name says one thing across chapters)`);
      seen.set(name, `kits/${ch}`);
      if (!has(path.join(d, 'widget.json'))) { bad.push(`${at}: no widget.json`); continue; }
      let w;
      try { w = json(path.join(d, 'widget.json')); } catch (e) { bad.push(`${at}/widget.json: ${e.message}`); continue; }
      if (w.widget !== id && w.widget !== `kit:${id}`) bad.push(`${at}/widget.json: widget is "${w.widget}", not "${id}"`);
      if (w.tier !== 'kit') bad.push(`${at}/widget.json: tier is "${w.tier}", not "kit"`);
      if (!['lab', 'core'].includes(w.status)) bad.push(`${at}/widget.json: status is "${w.status}", not lab or core`);
      if (!Number.isInteger(w.version) || w.version < 1) bad.push(`${at}/widget.json: version is not a whole number from 1 (raise it on every change after a ship)`);
      for (const f of ['purpose', 'holes', 'template']) if (w[f] === undefined) bad.push(`${at}/widget.json: no ${f}`);
      if (!w.serves || !Object.values(w.serves).some((x) => Array.isArray(x) && x.length)) bad.push(`${at}/widget.json: no serves (maths-model, visual-model, idea: how route and find reach the kit, ruling K2)`);
      if (SERVES && JSON.stringify(SERVES[id] || null) !== JSON.stringify(w.serves || null)) bad.push(`${at}/widget.json: serves differs from kits/serves.json (edit both, or rerun the kit generator)`);
      const card = has(path.join(d, 'card.json')), draw = has(path.join(d, 'draw.js'));
      if (card !== draw) bad.push(`${at}: card.json and draw.js come together (the kit's own picture)`);
      if (card) {
        const c = json(path.join(d, 'card.json'));
        if (c.type !== id) bad.push(`${at}/card.json: type is "${c.type}", not "${id}"`);
        if (c.kit !== ch) bad.push(`${at}/card.json: kit is "${c.kit}", not "${ch}"`);
        if (Object.values(c.serves || {}).some((x) => (x || []).length)) bad.push(`${at}/card.json: serves must stay empty (a kit picture is reached through its kit widget, which carries the serves)`);
        if (Buffer.byteLength(fs.readFileSync(path.join(d, 'card.json'))) >= 5120) bad.push(`${at}/card.json: 5 KB or more`);
      }
      const pd = path.join(d, 'presets');
      if (!has(pd) || !fs.readdirSync(pd).some((f) => f.endsWith('.json'))) bad.push(`${at}: no presets (each kit widget ships at least one finished instance)`);
      else for (const f of fs.readdirSync(pd).filter((x) => x.endsWith('.json'))) {
        const sp = json(path.join(pd, f));
        if (String(sp.widget || '').replace(/^kit:/, '') !== id) bad.push(`${at}/presets/${f}: widget is "${sp.widget}", not "${id}"`);
      }
    }
  }
  const file = path.join(root, 'kits', 'registry.json');
  if (dirs(path.join(root, 'kits')).length || has(file)) {
    if (!has(file) || fs.readFileSync(file, 'utf8') !== text(root)) bad.push('kits/registry.json is stale: run node bin/ccr.mjs kits');
  }
  return bad;
}

/** write(root) -> the registry path, written. */
export function write(root = ROOT) {
  const file = path.join(root, 'kits', 'registry.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text(root));
  return file;
}

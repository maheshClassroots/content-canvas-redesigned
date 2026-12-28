// The element short list: the few variants that could draw a need, so a seat reads those and not the whole library.
// shortlist(need, L) -> { fits, also, basics, nearest, read }. Pure and deterministic: the same need gives the same
// list, and ties fall to card order, then variant order. It suggests; route still chooses and check still judges.

import { bare } from '../runtime/lib.js';
import { route, textNeed } from '../router/route.js';

export const FITS = 7;      // models given in full
const PER_TYPE = 2;         // variants of one component among them, so one card cannot fill the list
const ALSO = 8;            // the next ones, one line each

// The basic components an act needs, whatever the model (chapter 7: the act decides the element).
const ACT = {
  choose: ['option.set'], key: ['blank.slot', 'pad.keys'], fill: ['blank.slot', 'pad.keys'], tap: ['pill.tap', 'target'], pick: ['target'],
  place: ['arrange.set', 'target'], sort: ['arrange.set'], match: ['arrange.set'], order: ['arrange.set'], slide: ['slider'], step: ['counter'],
  toggle: ['toggle'], flip: ['card-turn'], commit: ['button'],
};
const WORDS = ['text.line', 'maths-text.expression'];
const ANY_ASK = ['option.set', 'blank.slot', 'pad.keys'];
const FACETS = [['model', 'maths-model'], ['visual', 'visual-model'], ['idea', 'idea']];
const STOP = new Set(('a an and are as at be by can do each for from has have how in is it its many much not now of on one or so than that the their them then there '
  + 'they this to two up use we what when which who will with you your learner max app board show shows grade grades three four five six').split(' '));

const stem = (w) => (w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w);
const tokens = (s) => [...new Set(String(s || '').toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 2 && !STOP.has(w)).map(stem))];

/** Every variant a seat may choose: kits are reached by name, classic by its bridge, compose by route's refusal. */
function library(L) {
  const use = ((L.design || {}).use || {}).variants || {};
  const out = [];
  for (const c of Object.values(L.cards)) {
    const type = bare(c.type);
    if (c.kit || type === 'classic' || type === 'compose') continue;
    for (const [vid, v] of Object.entries(c.variants || {})) {
      const id = `${type}.${vid}`;
      const sv = (f) => [...((c.serves || {})[f] || []), ...((v.serves || {})[f] || [])].map(bare);
      const serves = { 'maths-model': sv('maths-model'), 'visual-model': sv('visual-model'), idea: sv('idea') };
      out.push({ id, type, card: c, v, serves, name: tokens(id), says: tokens(Object.values(serves).flat().join(' ')),
        tells: tokens(`${v.purpose} ${(use[id] || {}).useWhen || ''}`) });
    }
  }
  return out;
}

export function shortlist(need = {}, L) {
  const tx = need.text ? textNeed(need, (L.rules || {}).text) : { need, read: {} };
  const n = tx.need;
  const all = library(L);
  const df = new Map();
  for (const e of all) for (const w of new Set([...e.name, ...e.says, ...e.tells])) df.set(w, (df.get(w) || 0) + 1);
  const rare = (w) => Math.log(1 + all.length / df.get(w));

  const obj = n.object === undefined ? null : typeof n.object === 'string' ? bare(n.object) : `${bare(n.object.type || '')}${n.object.variant ? `.${n.object.variant}` : ''}`;
  const named = [obj, n.visual && bare(n.visual)].filter(Boolean);
  const words = tokens([n.model, n.visual, n.idea, obj, n.whole, n.text].filter(Boolean).join(' ')).filter((w) => df.has(w));
  const asks = n.asks ? bare(n.asks) : null;
  const verbsOf = (e) => (e.v.verbs || []).map((x) => bare(typeof x === 'string' ? x : x.id));
  const takers = asks ? all.filter((e) => verbsOf(e).includes(asks)).length : 0;
  // what route would choose for this need belongs on the list, then what it names after it
  const r = route(n.text === undefined ? n : Object.fromEntries(Object.entries(n).filter(([k]) => k !== 'text')), L);
  const routed = r.refused || !r.choice ? [] : [`${r.choice.type}.${r.choice.variant}`, ...(r.others || [])];
  // what the seat said itself outweighs what the keywords read out of its sentence
  const weight = (k) => (need[k] !== undefined ? 30 : 12);

  const scored = all.map((e, order) => {
    let hit = 0;
    if (named.includes(e.id)) hit += 100; else if (named.includes(e.type)) hit += 50;
    for (const [k, f] of FACETS) if (n[k] !== undefined && e.serves[f].includes(bare(n[k]))) hit += weight(k);
    let near = 0;
    for (const w of words) near += rare(w) * (e.name.includes(w) ? 3 : e.says.includes(w) ? 2 : e.tells.includes(w) ? 1 : 0);
    const at = routed.indexOf(e.id);
    if (at >= 0) near += at === 0 ? weight('route') : 4;
    // an act few variants take says more than one that many do
    if (near + hit && takers && verbsOf(e).includes(asks)) near += 4 * Math.log(1 + all.length / takers);
    return { ...e, order, hit, score: hit + near };
  });
  const byScore = (a, b) => b.score - a.score || a.order - b.order;
  const models = scored.filter((e) => e.score > 0 && e.card.tier !== 'basic').sort(byScore);
  const fits = [], rest = [], count = {};
  for (const e of models) {
    count[e.type] = (count[e.type] || 0) + 1;
    (fits.length < FITS && count[e.type] <= PER_TYPE ? fits : rest).push(e);
  }

  // The words always; the parts the act needs; and any basic component the need names.
  const wants = [...WORDS, ...(asks ? ACT[asks] || [] : ['try', 'check'].includes(n.moment) ? ANY_ASK : []), ...named];
  const basics = scored.filter((e) => e.card.tier === 'basic' && (wants.includes(e.id) || wants.includes(e.type)));
  const more = scored.filter((e) => e.card.tier === 'basic' && e.score > 0 && !basics.includes(e));
  const also = [...rest, ...more].sort(byScore).slice(0, ALSO);
  const asked = FACETS.some(([k]) => need[k] !== undefined) || obj;
  return { fits: fits.map((e) => e.id), also: also.map((e) => e.id), basics: basics.map((e) => e.id),
    nearest: !!asked && !fits.some((e) => e.hit > 0), read: tx.read };
}

// The element short list: the few variants that could draw a need, so a seat reads those and not the whole library.
// shortlist(need, L) -> { fits, also, basics, nearest, read }. Pure and deterministic: the same need gives the same
// list, and ties fall to card order, then variant order. It suggests; route still chooses and check still judges.

import { bare } from '../runtime/lib.js';
import { route, ruledOut, textNeed } from '../router/route.js';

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
  + 'nothing here some any other they this to two up use we what when which who will with you your learner max app board show shows grade grades three four five six').split(' '));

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
      out.push({ id, type, variant: vid, card: c, v, serves, name: tokens(id), says: tokens(Object.values(serves).flat().join(' ')),
        tells: tokens(`${v.purpose} ${(use[id] || {}).useWhen || ''}`) });
    }
  }
  return out;
}

// Every variant scored against the need: what it serves, the words it shares, what route would choose, the act it takes.
function rank(need, L) {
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
  const missed = tokens([n.model, n.visual, n.idea, obj, n.text].filter(Boolean).join(' ')).filter((w) => !df.has(w));
  return { tx, n, obj, named, asks, words, missed, scored };
}

const verbsOf = (e) => (e.v.verbs || []).map((x) => bare(typeof x === 'string' ? x : x.id));
const byScore = (a, b) => b.score - a.score || a.order - b.order;

export function shortlist(need = {}, L) {
  const { tx, n, obj, named, asks, scored } = rank(need, L);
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

const NEAREST = 4;
const keep = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

/**
 * nearest(need, refused, L) -> what to offer when route finds no component for the need: up to four, best first, each
 * with the need that chooses it. Every one is put through route first, so an offer is never refused in turn, and one
 * that a rule struck (a circle in sevenths) never comes back. Null when nothing is near, or the refusal is about
 * something else (an unknown field, a rule, a widget that does not fit): those stay refusals.
 */
export function nearest(need, refused, L) {
  const struck = refused.struck || [];
  const noModel = refused.ask === 'ask:need' && !refused.means && typeof need.text === 'string';
  if (!refused.compose && !noModel) return null;
  const { n, asks, words, missed, scored } = rank(need, L);
  // numbers it has no place for do not rule a variant out (the offer says so); any other rule does
  const out = (e) => struck.some((s) => s.candidate === e.id && s.rule !== 'rule:numbers-bind');
  const near = scored.filter((e) => e.score > 0 && (e.card.tier === 'domain' || e.type === 'maths-text') && !out(e)).sort(byScore);
  // a short idea of several words (fraction-division) is offered on each of them, not four times on its rarest
  const uses = (e, w) => e.name.includes(w) || e.says.includes(w) || e.tells.includes(w);
  // the idea or model written as a phrase a text rule knows (keep change flip): the variant it names leads
  const phrase = [need.model, need.idea].filter((x) => typeof x === 'string').join(' ').replace(/[-_]+/g, ' ');
  // topic words only (route's guess): its pick leads the offer
  const known = refused.guess ? refused.guess : phrase && need.visual === undefined ? String(textNeed({ text: phrase }, (L.rules || {}).text).read.visual || '') : '';
  const said = scored.find((e) => e.id === known && !out(e));
  // a variant struck only for its numbers was named by the need: it is offered, and does not crowd out the others
  const named = near.filter((e) => struck.some((s) => s.candidate === e.id));
  const rest = near.filter((e) => e !== said && !named.includes(e));
  const near0 = said ? rest.filter((e) => words.filter((w) => uses(e, w)).length > 1) : rest;
  const first = said ? [said] : near0.slice(0, 1);
  if (!said && words.length > 1 && words.length <= 3) {
    for (const w of words) {
      if (first.some((e) => uses(e, w))) continue;
      const e = rest.find((x) => x.name.includes(w)) || rest.find((x) => x.says.includes(w));
      if (e) first.push(e);
    }
  }
  first.sort(byScore);
  const list = [], count = {};
  for (const e of [...named.slice(0, 1), ...first, ...near0.filter((x) => !first.includes(x) && x.score >= near0[0].score * 0.5)]) {
    if (list.length === NEAREST) break;
    if ((count[e.type] || 0) >= PER_TYPE) continue;
    const takes = !asks || verbsOf(e).includes(asks);
    const facets = keep(n, ['model', 'idea'].filter((k) => n[k] !== undefined && e.serves[k === 'model' ? 'maths-model' : 'idea'].includes(bare(n[k]))));
    const again = { visual: e.id, ...facets, ...keep(n, ['numbers', 'grade', 'band', 'whole', 'moment', 'key', ...(takes ? ['asks'] : [])]) };
    let r = route(again, L), numbers = true;
    // numbers this variant has no place for are the seat's to write; numbers a rule turned down stay turned down
    if (r.refused && (r.refused.struck || []).length && r.refused.struck.every((s) => s.rule === 'rule:numbers-bind')) {
      delete again.numbers; numbers = false; r = route(again, L);
    }
    if (r.refused || !r.choice || `${r.choice.type}.${r.choice.variant}` !== e.id || ruledOut(e.type, e.variant, n, r.choice.values, L.rules)) continue;
    count[e.type] = (count[e.type] || 0) + 1;
    const shares = words.filter((w) => uses(e, w));
    list.push({ id: e.id, shares, need: again, ...(takes ? {} : { act: `does not take "${asks}"${verbsOf(e).length ? `; takes ${verbsOf(e).join(', ')}` : ': read-only'}` }),
      ...(numbers ? {} : { numbers: 'takes none of the numbers as given: write its values yourself' }) });
  }
  return list.length ? { list, missed } : null;
}

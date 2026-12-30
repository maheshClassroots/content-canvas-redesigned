// The picture as a whole, judged from measured boxes (check/measure.js things): is the model big enough for its room, are
// its words big enough to read, is the board used, does one thing lead? Pure: no DOM, so check/tests.mjs feeds it boxes.
//
// These are judgements, not laws. Every one names the thing, the number measured and the change to make, and the author may
// release it (runtime/allow.js). Thresholds were set on the 132 examples and 23 test boards of 26 Dec 2026: boards that
// look full draw their model within 1.35 times its room and cover a quarter of the board or more.

export const LIMITS = {
  small: [1.35, 1.8],   // model-small: could be drawn this many times bigger (warn, error)
  empty: [0.26, 0.16],  // empty: the share of the board that anything is drawn on (warn, error)
  labels: 18.5,         // text-small: a picture whose biggest word is under this ...
  labelsRoom: 0.42,     // ... on a board covered less than this has room for bigger words
  words: 24,            // focus-quiet: working or an expression at body size, as the focus
  lead: 1.25,           // hierarchy: the biggest thing over the next
};

const area = (b) => Math.max(0, b.w) * Math.max(0, b.h);
const r1 = (n) => Math.round(n * 10) / 10;
const side = (slot) => (slot === 'header' || slot === 'footer' || slot === 'relation' || /^c\d$/.test(slot || ''));

/** The share of the room (or of a part of it) that ink boxes cover. */
export function covered(things, room, part = room, N = 48, M = 28) {
  let c = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const x = part.x + ((i + 0.5) * part.w) / N, y = part.y + ((j + 0.5) * part.h) / M;
    if (things.some((t) => x >= t.ink.x && x <= t.ink.x + t.ink.w && y >= t.ink.y && y <= t.ink.y + t.ink.h)) c++;
  }
  return c / (N * M);
}

/** visualFindings(states) -> findings. states: one per rest ({ label, things, room, flow }), in order. kind: the board's. */
export function visualFindings(states, { kind = 'content' } = {}) {
  const F = [];
  const add = (check, path, message, fix, severity = 'warn') => F.push({ check: `check:${check}`, severity, path, message, fix });
  states = states.filter((s) => s.things && s.things.length);
  if (kind !== 'content' || !states.length) return F;
  const cover = states.map((s) => covered(s.things, s.room));
  const at = cover.indexOf(Math.max(...cover)), full = states[at], cov = cover[at];

  // each thing over the whole board: everything it ever draws, against the least room it has
  const all = {};
  for (const s of states) for (const t of s.things) {
    const u = (all[t.id] ||= { ...t, ink: { ...t.ink }, g: Infinity, big: 0, small: Infinity, seen: [] });
    const x1 = Math.max(u.ink.x + u.ink.w, t.ink.x + t.ink.w), y1 = Math.max(u.ink.y + u.ink.h, t.ink.y + t.ink.h);
    u.ink.x = Math.min(u.ink.x, t.ink.x); u.ink.y = Math.min(u.ink.y, t.ink.y); u.ink.w = x1 - u.ink.x; u.ink.h = y1 - u.ink.y;
    u.focus = u.focus || t.focus;
    if (t.room) u.seen.push(t.room);
    for (const w of t.words) { u.big = Math.max(u.big, w.z); u.small = Math.min(u.small, w.z); }
  }
  for (const u of Object.values(all)) for (const rm of u.seen) u.g = Math.min(u.g, rm.w / Math.max(1, u.ink.w), rm.h / Math.max(1, u.ink.h));

  // --- check:model-small: the drawing leaves its own room unused
  for (const u of Object.values(all)) {
    if (!['domain', 'open'].includes(u.tier) || side(u.slot) || u.turn || !Number.isFinite(u.g)) continue;
    if (!u.model && (!u.focus || u.big >= 40)) continue; // a line of working beside the picture, or one already at result size
    const asked = u.sized === 'fit' || typeof u.sized === 'number'; // the author chose its size
    if (u.g < LIMITS.small[0] || (asked && u.g < LIMITS.small[1])) continue;
    const rm = u.seen[u.seen.length - 1];
    add('model-small', u.id, `"${u.id}" is drawn ${Math.round(u.ink.w)} x ${Math.round(u.ink.h)} where it could take ${Math.round(rm.w)} x ${Math.round(rm.h)}: ${r1(u.g)} times bigger fits`,
      u.sized === 'fit' ? 'It is already at its fit size: give it a smaller place, or more to show.' : `Give "${u.id}" "scale": "fit" (it then fills its place), or a smaller place beside something that explains it.`, u.g >= LIMITS.small[1] && !asked ? 'error' : 'warn');
  }

  // --- check:empty: most of the board is never used
  if (cov < LIMITS.empty[0]) {
    const R = full.room, h = (n, x, y, w, hh) => [n, covered(full.things, R, { x: R.x + x * R.w, y: R.y + y * R.h, w: w * R.w, h: hh * R.h })];
    const blank = [h('left third', 0, 0, 1 / 3, 1), h('right third', 2 / 3, 0, 1 / 3, 1), h('top third', 0, 0, 1, 1 / 3), h('bottom third', 0, 2 / 3, 1, 1 / 3)].filter(([, c]) => c < 0.04).map(([n]) => n);
    add('empty', 'board', `at its fullest (${full.label}) the board draws on ${Math.round(100 * cov)}% of its room${blank.length ? `; its ${blank.join(' and ')} ${blank.length > 1 ? 'are' : 'is'} blank` : ''}`,
      'Draw the main thing bigger ("scale": "fit", or a bigger "at"), put its explanation or working beside it, or bring in the picture the words are about. Never fill with decoration.', cov < LIMITS.empty[1] ? 'error' : 'warn');
  }

  // --- check:text-small: the words of the main picture, on a board with room to spare
  for (const u of Object.values(all)) {
    if (!u.focus || !u.big || !['domain', 'open'].includes(u.tier) || !u.model) continue;
    if (u.big < LIMITS.labels && cov < LIMITS.labelsRoom) add('text-small', u.id, `the biggest words in "${u.id}" are ${Math.round(u.big)} units, and only ${Math.round(100 * cov)}% of the board is used`,
      `Give "${u.id}" "text": 1.5 (its words grow, the picture keeps its room)${u.g > 1.15 ? ' and "scale": "fit"' : ''}.`);
  }

  // --- check:focus-quiet: the focus is words or maths and is no louder than the title or the body text round it
  const title = Math.max(0, ...Object.values(all).filter((u) => u.slot === 'header').map((u) => u.big));
  for (const u of Object.values(all)) {
    if (!u.focus || !['working', 'maths-text'].includes(u.type) || side(u.slot) || !u.big) continue;
    if (u.big <= LIMITS.words + 0.5) add('focus-quiet', u.id, `the focus "${u.id}" is at ${Math.round(u.big)} units${title > u.big ? `, under the title's ${Math.round(title)}` : ', the size of plain body text'}: nothing on the board leads`,
      `Give "${u.id}" "scale": 1.6 or "fit", or its larger size (working: "size": "figure").`);
  }

  // --- check:hierarchy: three or more things and none of them leads
  const last = states.reduce((a, s) => (s.things.length >= a.things.length ? s : a), states[0]);
  const groups = {};
  for (const t of last.things) {
    if (t.slot === 'header' || t.slot === 'footer' || t.slot === 'relation' || t.type === 'surface') continue;
    // equal partners are one thing to the eye: what is compared, and the items of a row or a column
    const k = t.group ? `=${t.group}` : last.flow && last.flow !== 'one' && /^[vec]\d$/.test(t.slot) ? t.slot[0] : t.id;
    (groups[k] ||= { ids: [], a: 0 }).ids.push(t.id); groups[k].a += area(t.ink);
  }
  const g = Object.values(groups).sort((p, q) => q.a - p.a);
  if (g.length >= 3 && g[0].a < LIMITS.lead * g[1].a) add('hierarchy', 'board', `nothing leads: "${g[0].ids.join(', ')}" and "${g[1].ids.join(', ')}" take the same room (${r1(g[0].a / Math.max(1, g[1].a))} times) among ${g.length} things`,
    'Make the one the board is about clearly biggest: "scale": "fit", a larger share (flowSettings.share, frameSettings.split) or its own "at"; let the rest be smaller or arrive later.');
  return F;
}

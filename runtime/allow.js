// What an author may override (spec "allow"). Two kinds of check:
//   fixed  protects something real: the board running, the maths being judged, access, the visual language
//   yours  a judgement (layout, density, emphasis, wording): a good default, released in the spec with a reason:
//          "allow": [{ "check": "no-overlap", "on": "lid", "why": "the lid sits on the box" }]
// on names a component, a pair "a x b", or a path; without it the whole board is meant. A released finding is not
// dropped: check lists it under allowed, with the reason, so whoever reviews the board sees the choice.

export const FIXED = {
  'the board could not run': ['spec-shape', 'id-defined', 'slot-exists', 'param-bounds', 'rule', 'part-exists', 'move-args', 'hole', 'holds', 'allow', 'runtime', 'render',
    'compose-shape', 'compose-parts', 'compose-motion', 'compose-raw'],
  'the learner could not answer, or be judged': ['expect-present', 'verb-not-accepted', 'answer-shape', 'ladder-ends', 'judged-once', 'hit-reachable', 'state-not-allowed'],
  'some learners could not see, read or press it': ['text-floor', 'contrast-text', 'contrast-graphic', 'compose-apart', 'hit-target', 'reduced-motion'],
  'it would leave the visual language': ['hue-reserved', 'verdict-colour', 'type-weight', 'font-local', 'css-tokens-only', 'ledger'],
};
const WHY = Object.fromEntries(Object.entries(FIXED).flatMap(([why, ids]) => ids.map((id) => [id, why])));
const bareId = (id) => String(id || '').replace(/^check:/, '');
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** fixedWhy(check) -> why it cannot be released, or null when it is the author's to release. */
export const fixedWhy = (check) => WHY[bareId(check)] || null;

/** Problems in the allow list itself. known: the check ids (without the prefix), when the caller has them. */
export function allowProblems(allow, known = null) {
  if (allow === undefined) return [];
  const E = [];
  const add = (path, message, fix) => E.push({ check: 'check:allow', severity: 'error', path, message, fix });
  if (!Array.isArray(allow)) { add('$.allow', 'allow is a list', 'Give [{ "check": "no-overlap", "on": "<component id>", "why": "..." }].'); return E; }
  allow.forEach((a, i) => {
    const p = `$.allow[${i}]`;
    if (!isObj(a) || typeof a.check !== 'string') { add(p, 'an entry names the check it releases', 'Give { "check": "no-overlap", "on"?: "<component id>", "why": "..." }.'); return; }
    for (const k of Object.keys(a)) if (!['check', 'on', 'why'].includes(k)) add(`${p}.${k}`, `"${k}" is not a field of allow`, 'Use check, on, why.');
    const why = fixedWhy(a.check);
    if (why) add(`${p}.check`, `${bareId(a.check)} cannot be released: without it ${why}`, 'Follow the fix that check gives.');
    else if (known && !known.includes(bareId(a.check))) add(`${p}.check`, `no check is called "${a.check}"`, 'Copy the id from the message you want to release.');
    if (typeof a.why !== 'string' || a.why.trim().length < 8) add(`${p}.why`, 'say why this board is better for it', 'Write one short reason a reviewer can judge.');
  });
  return E;
}

/** Does this entry cover this finding? ids: the component ids in spec order, so $.components[2] is read as its id. */
function covers(a, e, ids) {
  if (bareId(a.check) !== bareId(e.check)) return false;
  if (a.on === undefined) return true;
  const on = String(a.on), path = String(e.path || '');
  const m = /^\$\.components\[(\d+)\]/.exec(path);
  const names = [path, ...path.split(' x ').map((x) => x.split('.')[0]), ...(m ? [ids[Number(m[1])]] : []), ...[].concat(e.ids || [])];
  return names.includes(on) || path.startsWith(`${on}.`) || path.startsWith(`${on}[`) || on.split(' x ').sort().join() === path.split(' x ').sort().join();
}

/** applyAllow(findings, spec) -> { kept, allowed: [{ check, path, message, why }] } */
export function applyAllow(list, spec) {
  const allow = isObj(spec) && Array.isArray(spec.allow) ? spec.allow.filter((a) => isObj(a) && typeof a.why === 'string' && !fixedWhy(a.check)) : [];
  if (!allow.length) return { kept: list, allowed: [] };
  const ids = (Array.isArray(spec.components) ? spec.components : []).map((c) => (isObj(c) ? c.id : undefined));
  const kept = [], allowed = [];
  for (const e of list) {
    const a = allow.find((x) => covers(x, e, ids));
    if (a) allowed.push({ check: e.check, path: e.path, message: e.message, why: a.why }); else kept.push(e);
  }
  return { kept, allowed };
}

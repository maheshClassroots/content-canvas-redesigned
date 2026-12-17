// The feedback ladder (D6, ruling M2). Pure: no DOM.
//
//   right            -> the right line + right.do
//   wrong try 1      -> the reply
//   wrong try 2      -> hint 1 if given, else show-it
//   wrong try 3      -> hint 2 if given, else show-it
//   wrong try 4+     -> show-it (the demonstration beside the kept wrong attempt)
//
// Each entry is judged once: giving the same entry again is not a new try.

import { isObj } from './resolve.js';

/** Does a learner's value match the expected answer? An object answer matches when every key it names matches. */
export function matches(answer, value) {
  if (isObj(answer)) {
    if (!isObj(value)) return false;
    return Object.entries(answer).every(([k, a]) => matches(a, value[k]));
  }
  if (Array.isArray(answer)) {
    return Array.isArray(value) && answer.length === value.length && answer.every((a, i) => matches(a, value[i]));
  }
  if (isObj(value)) {
    // A bare answer (3, "B", true) may name the value, the index or the label.
    return ['value', 'index', 'label', 'count'].some((k) => k in value && value[k] === answer);
  }
  return answer === value;
}

const key = (v) => JSON.stringify(v, (k, x) => (isObj(x) ? Object.fromEntries(Object.entries(x).sort()) : x));

/** createLadder(step, { match }) -> { judge(value), wrongs, done, rungs }. match(answer, value) defaults to matches;
 *  the board passes the typed matcher of base/verbs.json (resolve.matchAnswer), the table check:answer-shape reads. */
export function createLadder(step, { match = matches } = {}) {
  const expect = step.expect || {};
  const l = step.ladder || {};
  const hints = Array.isArray(l.hints) ? l.hints.slice(0, 2) : [];
  const seen = new Set();
  const state = { wrongs: 0, done: false, solved: false, rungs: [] };

  function rungFor(n) {
    if (n === 1) return { rung: 'reply', text: l.reply || '', kind: l.kind || 'reply' };
    if (n === 2 && hints[0] !== undefined) return { rung: 'hint', index: 0, text: hints[0] };
    if (n === 3 && hints[1] !== undefined) return { rung: 'hint', index: 1, text: hints[1] };
    return { rung: 'show', show: l.show === undefined ? 'auto' : l.show };
  }

  return {
    get wrongs() { return state.wrongs; },
    get done() { return state.done; },
    get solved() { return state.solved; },
    get rungs() { return state.rungs.slice(); },
    /** judge(value) -> { result: 'right' | 'wrong' | 'repeat' | 'closed', rung? } */
    judge(value) {
      if (state.done) return { result: 'closed' };
      const k = key(value);
      if (seen.has(k)) return { result: 'repeat' };
      seen.add(k);
      if (match(expect.answer, value)) {
        state.done = true;
        state.solved = true;
        return { result: 'right', tries: state.wrongs + 1 };
      }
      state.wrongs += 1;
      const r = rungFor(state.wrongs);
      state.rungs.push(r.rung);
      if (r.rung === 'show') state.done = true;
      return { result: 'wrong', tries: state.wrongs, ...r };
    },
  };
}

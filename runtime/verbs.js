// Learner verbs: an act from a component is routed to the open learner step,
// judged against expect, and the ladder runs (D6, ruling M2).
//
// A draw module calls ctx.act(verb, detail) when the learner acts. The runtime then calls the
// component's verbs[verb](detail), which returns { value, target? }:
//   value  - what is judged against expect.answer (see ladder.matches)
//   target - { part, index } that carries the verdict (default: the component's first part)
// Optional hooks on the draw module's return: reveal(answer) -> [{ part, index }] for show-it,
// judged({ right, target }) after each verdict.
// A verb may return { pending: true, value } for an entry still being built (one tap of several):
// nothing is judged and the ladder does not move.

import { createLadder } from './ladder.js';
import { notate } from './text.js';
import { bare } from './lib.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export class Verbs {
  constructor(board) {
    this.board = board;
    this.live = null; // { step, ladder, resolve, lastTarget }
  }

  /** Open a learner step and wait until its ladder ends (right, or show-it). */
  ask(step) {
    const ladder = createLadder(step);
    return new Promise((resolve) => {
      this.live = { step, ladder, resolve, busy: Promise.resolve() };
      this.board.emit('ask', { id: step.id, verb: (step.expect || {}).verb, on: (step.expect || {}).on });
    });
  }

  cancel() {
    if (this.live) { const r = this.live.resolve; this.live = null; r(); }
  }

  /** act(componentId, verb, detail) -> the judgement, or null when nothing is open for it. */
  async act(id, verb, detail = {}) {
    const b = this.board;
    const live = this.live;
    const expect = live && live.step.expect;
    const on = expect && (typeof expect.on === 'string' ? { id: expect.on } : expect.on);
    const open = !!(live && on && on.id === id && bare(expect.verb) === verb && !live.ladder.done);
    b.emit('act', { id, verb, detail, step: live ? live.step.id : null, open });
    if (!open) return null;
    // One judgement at a time: a second tap waits for the first to finish its acts.
    const run = live.busy.then(() => this.judge(live, id, verb, detail));
    live.busy = run.catch(() => {});
    return run;
  }

  async judge(live, id, verb, detail) {
    const b = this.board;
    if (live.ladder.done) return null;
    const rec = b.comps.get(id);
    const fn = rec && rec.api.verbs && rec.api.verbs[verb];
    const out = fn ? fn(detail, { expect: live.step.expect }) || {} : { value: detail };
    // A verb may return { wait: true } while the learner is still building an answer (e.g. shading one of
    // several parts): nothing is judged and no try is spent.
    if (out.wait) { b.emit('judged', { id, step: live.step.id, value: out.value, result: 'wait' }); return { result: 'wait' }; }
    // An entry still being built (a tap that keeps a group or a count going) is not judged yet.
    if (out.pending) {
      b.emit('judged', { id, step: live.step.id, value: out.value, result: 'pending', pending: true });
      return { result: 'pending' };
    }
    const target = out.target || {};
    const r = live.ladder.judge(out.value);
    const step = live.step;
    if (r.result === 'repeat' || r.result === 'closed') {
      b.emit('judged', { id, step: step.id, value: out.value, result: r.result, repeat: true });
      return r;
    }
    const right = r.result === 'right';
    // target.id: the verdict lands on another component (the pad judges into its linked blank).
    const tref = { id: target.id || id, ...(target.part !== undefined ? { part: target.part, index: target.index } : {}) };
    live.lastTarget = tref;
    b.releaseAttention();
    // { quiet: true }: the ladder closes the act but no verdict mark is painted (flip, commit: "not judged").
    if (!out.quiet) {
      b.setState(tref, right ? 'correct' : 'wrong');
      for (const n of b.targets(tref)) n.dataset.ccrJudged = '';
    }
    if (rec && rec.api.judged) rec.api.judged({ right, target: tref, value: out.value });
    b.emit('judged', { id, step: step.id, value: out.value, result: r.result, right, tries: r.tries });
    b.sound(right ? 'right' : 'wrong');
    if (right) {
      const line = step.right && step.right.line;
      if (line) b.emit('line', { id: step.id, text: notate(line, { maths: false }), kind: 'right' });
      if (step.right && step.right.do) await b.runActs(step.right.do);
      this.finish(live);
      return r;
    }
    b.emit('rung', { id: step.id, rung: r.rung, index: r.index, text: r.text ? notate(r.text, { maths: false }) : undefined, tries: r.tries });
    if (r.text) b.emit('line', { id: step.id, text: notate(r.text, { maths: false }), kind: r.rung });
    if (r.rung === 'show') {
      await this.show(live, rec);
      this.finish(live);
    }
    return r;
  }

  /** Show-it: the right answer drawn as revealed beside the kept wrong attempt. */
  async show(live, rec) {
    const b = this.board;
    const step = live.step;
    const given = (step.ladder || {}).show;
    if (Array.isArray(given)) { await b.runActs(given); return; }
    const answer = (step.expect || {}).answer;
    const id = rec && rec.spec.id;
    let refs = rec && rec.api.reveal ? rec.api.reveal(answer) : null;
    if (!refs) {
      const part = (live.lastTarget && live.lastTarget.part) || ((typeof step.expect.on === 'object' && step.expect.on.part)) || null;
      const index = isObj(answer) ? answer.index : typeof answer === 'number' ? answer : undefined;
      refs = part !== null && index !== undefined ? [{ part, index }] : [{}];
    }
    for (const r of refs) {
      const tref = { id, ...r };
      b.setState(tref, 'revealed');
    }
    b.emit('shown', { id: step.id, answer });
  }

  finish(live) {
    if (this.live !== live) return;
    this.live = null;
    live.resolve();
  }

  /**
   * candidates(step) -> [{ detail, right }] the entries a tester can give: the right one first.
   * Index answers (choose, tap on one of several) offer every other index as a wrong entry.
   */
  candidates(step) {
    const b = this.board;
    const x = step.expect || {};
    const on = typeof x.on === 'string' ? { id: x.on } : x.on || {};
    const ans = x.answer;
    const right = isObj(ans) ? { ...ans } : typeof ans === 'number' ? { index: ans } : { value: ans };
    const out = [{ detail: right, right: true }];
    const rec = b.comps.get(on.id);
    if (rec && rec.api.candidates) return rec.api.candidates(x.verb, ans).map((d, i) => ({ detail: d, right: i === 0 }));
    const idx = isObj(ans) ? ans.index : typeof ans === 'number' ? ans : undefined;
    if (idx !== undefined && rec) {
      const hits = b.parts.all(on.id).filter((p) => p.hit);
      const name = on.part || (hits[0] && hits[0].name);
      const n = b.parts.all(on.id).filter((p) => p.name === name).length;
      for (let i = 0; i < n; i++) if (i !== idx) out.push({ detail: { ...right, index: i }, right: false });
    }
    return out;
  }

  /** autoAnswer('right' | 'wrong') - for players and checks: give the right entry, or every wrong one then the right. */
  async autoAnswer(mode = 'right', { onEach } = {}) {
    const b = this.board;
    await waitFor(() => this.live);
    const live = this.live;
    const step = live.step;
    const on = typeof step.expect.on === 'string' ? { id: step.expect.on } : step.expect.on;
    const list = this.candidates(step);
    const order = mode === 'wrong' ? [...list.filter((c) => !c.right), ...list.filter((c) => c.right)] : list.filter((c) => c.right);
    for (const c of order) {
      if (this.live !== live) break;
      await this.act(on.id, bare(step.expect.verb), c.detail);
      if (onEach) await onEach(c);
    }
  }
}

async function waitFor(fn, ms = 5000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error('timed out waiting for a learner step');
    await new Promise((r) => setTimeout(r, 10));
  }
}

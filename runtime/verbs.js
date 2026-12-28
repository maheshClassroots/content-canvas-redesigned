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

import { createLadder, said } from './ladder.js';
import { notate } from './text.js';
import { bare, isObj, CHECK, answerEntry, matchAnswer } from './resolve.js';

// Elements whose show-it writes the answer in place (chapter 06 'written'), with no paint.
const WRITTEN = ['field', 'pad', 'counter', 'slider'];


export class Verbs {
  constructor(board) {
    this.board = board;
    this.live = null; // { step, ladder, resolve, lastTarget }
  }

  /** Open a learner step and wait until its ladder ends (right, or show-it). */
  ask(step) {
    // The answer is judged by the verb's entry in base/verbs.json, the same table check:answer-shape reads.
    const x = step.expect || {};
    const on = typeof x.on === 'string' ? { id: x.on } : x.on || {};
    const rec = this.board.comps.get(on.id);
    const entry = rec && answerEntry((this.board.base || {}).verbs, rec.card.type, rec.variantId, x.verb);
    const ladder = createLadder(step, entry ? { match: (answer, value) => matchAnswer(entry, answer, value) } : {});
    return new Promise((resolve) => {
      this.live = { step, ladder, resolve, busy: Promise.resolve() };
      this.arm(rec);
      const w = step.wait;
      this.board.emit('ask', { id: step.id, verb: (step.expect || {}).verb, on: (step.expect || {}).on,
        // what the board has to say while nobody answers; the host owns the clock (M4) and calls remind() and takeOver()
        ...(w ? { wait: { every: w.every || (((this.board.opts.profile || {}).cue || {}).wait || {}).every || 12, pulse: !!w.pulse, reminders: (w.reminders || []).length, takeover: !!w.takeover } } : {}) });
    });
  }

  /**
   * The learner has not answered: the next waiting reminder of the open step ({ pulse: true }: only point, say nothing).
   * Costs no try. Returns { index } or null when none is left. The host decides when (ruling M4).
   */
  async remind({ pulse = false } = {}) {
    const live = this.live, b = this.board;
    if (!live || live.ladder.done) return null;
    const list = ((live.step.wait || {}).reminders) || [];
    const at = live.reminded || 0;
    if (!pulse && at >= list.length) return null;
    const run = live.busy.then(async () => {
      if (live.ladder.done) return;
      if (!pulse) {
        live.reminded = at + 1;
        const r = said(list[at]);
        b.emit('remind', { id: live.step.id, index: at });
        b.emit('line', { id: live.step.id, text: notate(r.text, { maths: false }), kind: 'reminder' });
        await this.point(live, r.do);
      }
      if (!pulse && said(list[at]).do.length) return; // the reminder pointed at something of its own
      // the hand visits everything that takes the act once, in turn, and rests on none (never on one option, M4 and 12)
      const id = this.askedId(live.step), part = isObj(live.step.expect.on) ? live.step.expect.on.part : undefined;
      const hits = b.parts.all(id).filter((p) => p.hit && (part === undefined || p.name === bare(part)));
      const name = hits[0] && hits[0].name;
      const many = hits.filter((p) => p.name === name).map((p) => p.index);
      await b.runAct({ move: 'point', target: many.length && many.length <= 6 ? { id, part: name, index: many } : { id }, args: { form: 'sweep' } });
    });
    // a pointer that cannot play never stops the reminders
    live.busy = run.catch((e) => { b.fail('check:runtime', `a waiting reminder could not point: ${e.message}`); });
    await live.busy;
    return { index: pulse ? null : at };
  }

  /** The tutor takes over: says the step's takeover line and shows the answer, as the last rung does. The step ends. */
  async takeOver() {
    const live = this.live, b = this.board;
    if (!live || live.ladder.done) return null;
    live.ladder.close();
    const run = live.busy.then(async () => {
      if (b.checkMode && live.held) { live.held = null; b.setState(CHECK, 'disabled'); }
      const line = (live.step.wait || {}).takeover;
      b.emit('takeover', { id: live.step.id });
      if (line) b.emit('line', { id: live.step.id, text: notate(line, { maths: false }), kind: 'takeover' });
      await this.show(live, b.comps.get(this.askedId(live.step)));
      await this.solved(live);
      this.finish(live);
    });
    live.busy = run.catch(() => {});
    await run;
    return { result: 'shown' };
  }

  askedId(step) { const on = step.expect.on; return typeof on === 'string' ? on : on.id; }

  /** Acts that point while the question is open (a reply, a hint, a reminder). They are undone when the question closes. */
  async point(live, list) {
    if (!list || !list.length) return;
    const b = this.board;
    await this.unlight(live); // the last reply's highlight makes way for this one's
    const undo = live.undo;
    const note = (a) => {
      if (!isObj(a)) return;
      if (a.together) { a.together.forEach(note); return; }
      if (a.text && !undo.some((u) => u.text && u.text.slot === a.text.slot)) {
        const was = b.textSlots.get(a.text.slot);
        undo.push({ text: { slot: a.text.slot, ...(was && !was.held ? was.values : {}) }, held: !!(was && was.held) });
      }
      if (a.state) {
        const ref = typeof a.target === 'string' ? { id: a.target } : a.target;
        for (const p of (ref.part !== undefined ? b.parts.find(ref) : b.parts.all(ref.id).filter((x) => x.name === b.rootPart(b.recOf(ref.id))))) {
          if (!undo.some((u) => u.node === p.node)) undo.push({ node: p.node, part: p, at: { id: ref.id, part: p.name, index: p.index }, state: p.node.dataset.state || 'default', lit: bare(a.state) === 'attention' });
        }
      }
      if (a.move && bare(a.move) === 'annotate') undo.push({ clear: a.target });
      if (a.move && bare(a.move) === 'highlight' && !(a.args || {}).release) undo.push({ light: a });
    };
    list.forEach(note);
    await b.runActs(list);
  }

  /** Lets go of every highlight a reply, hint or reminder gave. */
  async unlight(live) {
    const on = (live.undo || []).filter((u) => u.light);
    live.undo = (live.undo || []).filter((u) => !u.light);
    for (const { light } of on) await this.board.runAct({ ...light, args: { ...(light.args || {}), release: true } });
  }

  /** The question closed: what replies, hints and reminders pointed with goes back to how it was. */
  async solved(live) {
    await this.unlight(live);
    const b = this.board, undo = live.undo || [];
    live.undo = [];
    for (const u of undo) {
      // a redraw (the answer written in) makes the part anew, with its overlay: find it again
      if (u.node && !u.node.isConnected) { const p = b.parts.find(u.at)[0]; if (!p) continue; u.part = p; u.node = p.node; }
      if (u.text) await b.renderText(u.text.slot, u.held ? { hold: true } : Object.keys(u.text).length > 1 ? (({ slot, ...x }) => x)(u.text) : null);
      else if (u.clear) await b.runAct({ move: 'annotate', target: u.clear, args: { form: 'clear' } });
      else if (u.node.isConnected && u.lit) b.parts.paint(u.part, 'attention', { off: true });
      else if (u.node.isConnected && !['correct', 'wrong', 'revealed'].includes(u.node.dataset.state)) b.parts.paint(u.part, u.state);
    }
  }

  cancel() {
    if (this.live) { const r = this.live.resolve; this.live = null; this.arm(null); r(); }
  }

  /** The armed mark: only the component a learner step asks for hovers and presses, and only while the step is open. */
  arm(rec) {
    for (const n of this.board.el.querySelectorAll('[data-ccr-armed]')) delete n.dataset.ccrArmed;
    if (rec && rec.el) rec.el.dataset.ccrArmed = '';
    // a component that keeps its own input (a pad) hears when it is asked and when the asking ends (right, or show-it)
    const prev = this.armedRec;
    this.armedRec = rec || null;
    if (prev && prev !== rec && prev.api && prev.api.armed) prev.api.armed(false);
    if (rec && rec.api && rec.api.armed) rec.api.armed(true);
  }

  /** act(componentId, verb, detail) -> the judgement, or null when nothing is open for it. */
  async act(id, verb, detail = {}) {
    const b = this.board;
    const live = this.live;
    const expect = live && live.step.expect;
    const on = expect && (typeof expect.on === 'string' ? { id: expect.on } : expect.on);
    const open = !!(live && on && on.id === id && bare(expect.verb) === verb && !live.ladder.done);
    if (id === CHECK && b.checkMode) return this.commit();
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
    // Practice (M6): the act is held, and judged when the learner presses Check.
    if (b.checkMode) return this.hold(live, id, out);
    // A verb may return { wait: true } while the learner is still building an answer (e.g. shading one of
    // several parts): nothing is judged and no try is spent.
    if (out.wait) { b.emit('judged', { id, step: live.step.id, value: out.value, result: 'wait' }); return { result: 'wait' }; }
    // An entry still being built (a tap that keeps a group or a count going) is not judged yet.
    if (out.pending) {
      b.emit('judged', { id, step: live.step.id, value: out.value, result: 'pending', pending: true });
      return { result: 'pending' };
    }
    return this.verdict(live, id, rec, out);
  }

  /** Practice: keep the latest entry (selected) and wake Check. */
  hold(live, id, out) {
    const b = this.board;
    const tref = this.trefOf(id, out);
    const sel = (ref) => b.parts.find(ref.part !== undefined ? ref : { ...ref, part: b.rootPart(b.comps.get(ref.id)) });
    if (live.held) for (const p of sel(live.held.tref)) if (p.node.dataset.state === 'selected') b.parts.paint(p, 'default');
    const states = ((b.comps.get(tref.id).card.variants || {})[b.comps.get(tref.id).variantId] || {}).states || b.comps.get(tref.id).card.states || [];
    if (states.includes('selected')) for (const p of sel(tref)) if (p.node.dataset.state === 'default') b.parts.paint(p, 'selected');
    live.held = { id, out, tref };
    b.setState(CHECK, 'default');
    b.emit('judged', { id, step: live.step.id, value: out.value, result: 'held' });
    return { result: 'held' };
  }

  /** Practice: Check judges the held entry. */
  async commit() {
    const live = this.live;
    if (!live || !live.held || live.ladder.done) return null;
    const { id, out } = live.held;
    live.held = null;
    this.board.setState(CHECK, 'disabled');
    const run = live.busy.then(() => this.verdict(live, id, this.board.comps.get(id), out));
    live.busy = run.catch(() => {});
    return run;
  }

  trefOf(id, out) {
    const target = out.target || {};
    return { id: target.id || id, ...(target.part !== undefined ? { part: target.part, index: target.index } : {}) };
  }

  async verdict(live, id, rec, out) {
    const b = this.board;
    const r = live.ladder.judge(out.value);
    const step = live.step;
    if (r.result === 'repeat' || r.result === 'closed') {
      b.emit('judged', { id, step: step.id, value: out.value, result: r.result, repeat: true });
      return r;
    }
    const right = r.result === 'right';
    // target.id: the verdict lands on another component (the pad judges into its linked blank).
    const tref = this.trefOf(id, out);
    live.lastTarget = tref;
    b.releaseAttention();
    // { quiet: true }: the ladder closes the act but no verdict mark is painted (flip, commit: "not judged").
    if (!out.quiet) {
      const judgedRec = b.comps.get(tref.id);
      if (judgedRec && b.judgedIn(judgedRec) === 'slot') b.parts.outcome(judgedRec, right ? 'correct' : 'wrong', tref);
      else b.setState(tref, right ? 'correct' : 'wrong');
      for (const n of b.targets(tref)) n.dataset.ccrJudged = '';
      // ruling S4 (chapter 06 judge()): wrong marks stay until the question is solved, then clear; the correct mark stays
      if (right) for (const w of live.wrongs || []) this.clearWrong(w, tref);
      else (live.wrongs ||= []).push(tref);
    }
    if (rec && rec.api.judged) rec.api.judged({ right, target: tref, value: out.value });
    b.emit('judged', { id, step: step.id, value: out.value, result: r.result, right, tries: r.tries });
    b.sound(right ? 'right' : 'wrong');
    if (right) {
      await this.solved(live);
      const line = step.right && step.right.line;
      if (line) b.emit('line', { id: step.id, text: notate(line, { maths: false }), kind: 'right' });
      if (step.right && step.right.do) await b.runActs(step.right.do);
      this.finish(live);
      return r;
    }
    b.emit('rung', { id: step.id, rung: r.rung, index: r.index, text: r.text ? notate(r.text, { maths: false }) : undefined, tries: r.tries });
    if (r.text) b.emit('line', { id: step.id, text: notate(r.text, { maths: false }), kind: r.rung });
    if (r.do && r.do.length) await this.point(live, r.do);
    if (r.rung === 'show') {
      // the answer is shown with words: the storyboard's take-over line, when it has one
      const line = (step.wait || {}).takeover;
      if (line && !r.text) b.emit('line', { id: step.id, text: notate(line, { maths: false }), kind: 'takeover' });
      await this.show(live, rec);
      await this.solved(live);
      this.finish(live);
    }
    return r;
  }

  /**
   * Show-it (chapter 06): the right answer is shown by what its element allows. Revealed (correct tint, dashed edge)
   * only on an option, or a figure on a practice board; a field, pad, counter or slider has the answer written in place;
   * a figure on a Learn board is framed as the answer (Frame answer, quiet: no solved sound); a tap pill or chip takes
   * the gold highlight. A part that now shows the right answer drops its wrong mark.
   */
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
    const E = (b.base.states || {}).elements || {};
    for (const r of refs) {
      const tref = { id, ...r };
      const trec = b.comps.get(tref.id);
      const el = trec ? b.elementOf(trec) : null;
      const reveals = ((E[el] || {}).learning || []).includes('revealed') && (el !== 'figure' || b.profile === 'practice');
      // a part that now shows the right answer (written in, or moved home) no longer carries the wrong mark
      if (trec) {
        const parts = tref.part !== undefined ? b.parts.find(tref) : b.parts.all(tref.id).filter((p) => p.name === b.rootPart(trec));
        for (const p of parts) if (p.node.dataset.state === 'wrong') b.parts.paint(p, 'default');
      }
      if (reveals) b.setState(tref, 'revealed');
      else if (WRITTEN.includes(el)) {
        // reveal() wrote the answer in place (06: written, the settled answer); the kept cross no longer refers to anything
        if (b.judgedIn(trec) === 'slot') b.parts.outcome(trec, null);
        continue;
      }
      else await b.runActs([el === 'figure' ? { move: 'frame', target: tref, args: { form: 'answer', quiet: true } } : { move: 'highlight', target: tref }]);
    }
    // the board ends as it does after a right answer: the answer is written where it belongs, the options leave
    if (step.right && step.right.do) await b.runActs(step.right.do);
    b.emit('shown', { id: step.id, answer });
  }

  /** Take one kept wrong mark off (S4), unless that target has since been judged right. */
  clearWrong(tref, rightRef) {
    const b = this.board;
    const rec = b.comps.get(tref.id);
    if (!rec) return;
    if (b.judgedIn(rec) === 'slot') { if (!rightRef || rightRef.id !== tref.id) b.parts.outcome(rec, null, tref); return; }
    const parts = tref.part !== undefined ? b.parts.find(tref) : b.parts.all(tref.id).filter((p) => p.name === b.rootPart(rec));
    for (const p of parts) if (p.node.dataset.state === 'wrong') { b.parts.paint(p, 'default'); delete p.node.dataset.ccrJudged; }
  }

  finish(live) {
    if (this.live !== live) return;
    this.live = null;
    this.arm(null);
    this.board.showCheck();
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
      if (b.checkMode) await this.commit();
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

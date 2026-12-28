// The drawn-check harness: check/render.mjs drives window.ccr through Playwright.
import { mount, loadBase } from '../runtime/index.js';
import { measure } from './measure.js';

const FRAMES = { 988: [988, 555], 776: [776, 437], phone: [667, 375], player: [544, 306] };
let board = null, pending = null, t0 = 0;

window.ccr = {
  frames: FRAMES,
  async mount(spec, { frame = '988', theme = 'light', reducedMotion = true, pacing = 4 } = {}) {
    if (board) { board.destroy(); board = null; }
    const [w, h] = FRAMES[frame];
    const f = document.getElementById('frame');
    Object.assign(f.style, { width: `${w}px`, height: `${h}px` });
    document.body.dataset.theme = theme;
    const base = await loadBase();
    t0 = performance.now();
    board = await mount(f, spec, { theme, reducedMotion, pacing, sounds: false, base });
    const ms = performance.now() - t0;
    window.__board = board;
    return { ms, steps: (board.spec.steps || []).map((s) => ({ id: s.id, by: s.by })), errors: board.errors };
  },
  /** Start the next step; resolves when it rests or waits for the learner. */
  async begin() {
    const step = board.spec.steps[board.stepIndex + 1];
    pending = board.next();
    if (step.by === 'learner') {
      await new Promise((r) => { const t = setInterval(() => { if (board.verbs.live) { clearInterval(t); r(); } }, 5); });
      return { id: step.id, by: step.by, waiting: true };
    }
    await pending; pending = null;
    return { id: step.id, by: step.by, waiting: false };
  },
  /** Give one candidate entry (0 = right, then the wrong ones) to the open learner step; resolves at rest. */
  async give(which = 'right') {
    const live = board.verbs.live;
    if (!live) return { done: true };
    const list = board.verbs.candidates(live.step);
    const c = which === 'right' ? list.find((x) => x.right) : list.filter((x) => !x.right)[which];
    if (!c) return { done: false, none: true };
    const on = typeof live.step.expect.on === 'string' ? { id: live.step.expect.on } : live.step.expect.on;
    let r = await board.verbs.act(on.id, live.step.expect.verb.replace(/^interaction:/, ''), c.detail);
    if (r && r.result === 'held') { await board.rest(); r = await board.verbs.commit(); } // Practice: press Check
    await board.rest();
    const done = !board.verbs.live;
    if (done && pending) { await pending; pending = null; }
    return { done, result: r && r.result, rung: r && r.rung, wrongs: live.ladder.wrongs };
  },
  /** Where a child would tap to give the right answer to the open step (pick, choose, tap): the centre of the
   *  target part, in page px. Arms a recorder so afterPointer() can tell whether the tap reached the runtime. */
  pointFor() {
    const live = board.verbs.live;
    if (!live) return null;
    const verb = live.step.expect.verb.replace(/^interaction:/, '');
    if (!['pick', 'choose', 'tap'].includes(verb)) return null;
    const c = board.verbs.candidates(live.step).find((x) => x.right);
    const idx = c && c.detail && (Number.isInteger(c.detail.index) ? c.detail.index : null);
    const on = typeof live.step.expect.on === 'string' ? { id: live.step.expect.on } : live.step.expect.on;
    const hits = [...board.el.querySelectorAll(`[data-comp="${on.id}"] [data-ccr-hit], [data-comp="${on.id}"][data-ccr-hit]`)]
      .filter((e) => (!on.part || e.dataset.part === on.part) && (idx === null || Number(e.dataset.index) === idx));
    // a tap step on a component that draws no hit area at all: a child cannot give the answer (the surface tap trap)
    if (!board.el.querySelector(`[data-comp="${on.id}"] [data-ccr-hit], [data-comp="${on.id}"][data-ccr-hit]`)) return { none: true, path: on.id };
    // the answer names a part by a number no drawn part has: nobody could ever give it
    const has = [...new Set([...board.el.querySelectorAll(`[data-comp="${on.id}"] [data-ccr-hit][data-index]`)].filter((e) => !on.part || e.dataset.part === on.part).map((e) => Number(e.dataset.index)))];
    if (idx !== null && has.length && !has.includes(idx)) return { missing: idx, has, path: `${on.id}.${on.part || 'part'}` };
    if (hits.length !== 1) return null;
    const el = hits[0], r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    // the hardest honest point: one inside the target where something else is drawn on top (a picture on a row);
    // a real tap there must still reach the target. Otherwise the centre.
    let at = [r.left + r.width / 2, r.top + r.height / 2], cover = '';
    find: for (const fy of [0.5, 0.35, 0.65]) for (const fx of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy, st = document.elementsFromPoint(x, y);
      if (st[0] && !el.contains(st[0]) && st.some((n) => el.contains(n)) && !st[0].closest('[data-ccr-motion]') && !st[0].closest('[data-ccr-hit]')) { at = [x, y]; cover = (st[0].closest('[data-part]') || st[0]).dataset?.part || st[0].tagName.toLowerCase(); break find; } // another target on top is overlap, not a cover
    }
    window.__ccrAct = null;
    if (!board.verbs.__rec) {
      const act = board.verbs.act.bind(board.verbs);
      board.verbs.act = (...a) => { const pr = act(...a); window.__ccrAct = { args: a, pr }; return pr; };
      board.verbs.__rec = true;
    }
    if (!cover) { const t0 = document.elementFromPoint(at[0], at[1]); if (t0 && !el.contains(t0)) cover = (t0.closest('[data-part]') || t0).dataset?.part || t0.tagName.toLowerCase(); }
    return { x: at[0], y: at[1], cover, path: `${on.id}.${hits[0].dataset.part}[${hits[0].dataset.index}]` };
  },
  /** After a real click: did it act? Resolves at rest, like give(). */
  async afterPointer() {
    const live = board.verbs.live;
    const t = performance.now();
    while (!window.__ccrAct && performance.now() - t < 1500) await new Promise((r) => setTimeout(r, 20));
    if (!window.__ccrAct) return { acted: false };
    let r = await window.__ccrAct.pr;
    if (r && r.result === 'held') { await board.rest(); r = await board.verbs.commit(); }
    await board.rest();
    const done = !board.verbs.live;
    if (done && pending) { await pending; pending = null; }
    return { acted: true, done, result: r && r.result, wrongs: live && live.ladder.wrongs };
  },
  wrongCount() { const l = board.verbs.live; return l ? board.verbs.candidates(l.step).filter((x) => !x.right).length : 0; },
  async rest() { await board.rest(); },
  measure() {
    const bands = board.base.bands;
    const tokens = board.base.tokens;
    const decorative = (tokens.lines.decorative || []).map((k) => tokens.neutrals[board.theme][k]);
    return measure(board, { hitPx: board.hitPx(), decorative });
  },
  snapshot() { return board.snapshot(); },
  setState(ref, st) { return board.setState(ref, st); },
};
window.ccrReady = true;

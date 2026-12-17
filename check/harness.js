// The drawn-check harness: check/render.mjs drives window.ccr through Playwright.
import { mount, loadBase } from '../runtime/index.js';
import { measure } from './measure.js';

const FRAMES = { 988: [988, 555], 776: [776, 437], phone: [667, 375] };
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

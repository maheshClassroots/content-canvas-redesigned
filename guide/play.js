// Inline players for the guide pages: every <article class="playcard" data-spec="..."> gets its own
// board, mounted when it comes near the screen, with the same step bar as the player
// (Back, the step dots, Start over, Play to the end, Next) and the spoken line under it.
import { mount, loadBase } from '../runtime/index.js';

const cards = [...document.querySelectorAll('.playcard[data-spec]')];
const live = new Set();
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

function bar(card) {
  const el = (tag, attrs = {}, text = '') => Object.assign(document.createElement(tag), attrs, text ? { textContent: text } : {});
  const nav = el('nav', { className: 'ccr-bar', ariaLabel: 'Steps' });
  const b = {
    back: el('button', { type: 'button' }, 'Back'),
    dots: el('span', { className: 'ccr-dots', ariaHidden: 'true' }),
    where: el('span', { className: 'ccr-where' }),
    gap: el('span', { className: 'ccr-bar-gap' }),
    again: el('button', { type: 'button' }, 'Start over'),
    end: el('button', { type: 'button' }, 'Play to the end'),
    next: el('button', { type: 'button' }, 'Next'),
  };
  b.next.dataset.primary = '';
  nav.append(b.back, b.dots, b.where, b.gap, b.again, b.end, b.next);
  card.querySelector('.playbar').append(nav);
  return b;
}

async function start(card) {
  const frame = card.querySelector('.ccr-panel');
  const lineEl = card.querySelector('.ccr-line');
  const b = bar(card);
  const spec = await (await fetch(card.dataset.spec)).json();
  let board = null, gen = 0, pending = null;
  const steps = () => (board && board.spec.steps) || [];
  const asking = (x) => !!(x && x.step && x.step.by === 'learner' && x.step.expect);
  const sync = () => {
    const n = steps().length, i = board ? board.stepIndex : -1;
    b.where.textContent = !n ? '' : i < 0 ? `${n} step${n === 1 ? '' : 's'}` : `Step ${i + 1} of ${n}`;
    b.dots.replaceChildren(...Array.from({ length: n }, (_, k) => {
      const d = document.createElement('i');
      if (k < i) d.dataset.done = ''; else if (k === i) d.dataset.now = '';
      return d;
    }));
    b.back.disabled = i < 0;
    b.again.disabled = i < 0;
    b.next.disabled = !!pending || i >= n - 1;
    b.end.disabled = i >= n - 1 || (!!pending && !(board.verbs && board.verbs.live));
  };
  const track = (p) => {
    const g = gen;
    pending = p; sync();
    p.catch((e) => card.querySelector('.playerr').append(`${e.message || e}\n`))
      .finally(() => { if (g === gen) { pending = null; sync(); } });
    return p;
  };
  const show = async () => {
    gen += 1; pending = null;
    if (board) { live.delete(board); board.destroy(); }
    frame.replaceChildren(); lineEl.textContent = '';
    board = await mount(frame, spec, { theme, sounds: true });
    live.add(board); card.ccrBoard = board; // for check/kits-preview-test.mjs
    card.querySelector('.playbar').style.setProperty('--bar-hit', '40px');
    board.on('line', (d) => { lineEl.textContent = d.text; lineEl.dataset.kind = d.kind; });
    board.on('step', sync);
    sync();
  };
  const goTo = async (k) => {
    await show();
    if (k < 0) return;
    const x = board, rm = x.reducedMotion;
    x.reducedMotion = true;
    while (x.stepIndex < k - 1 && x === board) { const p = x.next(); if (asking(x)) await x.verbs.autoAnswer('right'); await p; }
    x.reducedMotion = rm;
    if (x === board) track(x.next());
  };
  const toEnd = async () => {
    const x = board, open = pending;
    if (open) { if (asking(x)) await x.verbs.autoAnswer('right'); await open; }
    while (x === board && x.stepIndex < steps().length - 1) { const p = x.next(); if (asking(x)) await x.verbs.autoAnswer('right'); await p; }
  };
  await show();
  // data-start="ask" (the components page): open on the first learner step, the app's steps before it played at once
  if (card.dataset.start === 'ask') {
    const k = steps().findIndex((s) => s.by === 'learner' && s.expect);
    if (k >= 0) {
      const x = board, rm = x.reducedMotion;
      x.reducedMotion = true;
      while (x === board && x.stepIndex < k - 1) await x.next();
      x.reducedMotion = rm;
      if (x === board) track(x.next());
    }
  }
  b.next.onclick = () => { if (!pending) track(board.next()); };
  b.end.onclick = () => track(toEnd());
  b.back.onclick = () => goTo(board.stepIndex - 1);
  b.again.onclick = () => show();
  card.classList.add('ready');
}

export function setTheme(t) {
  theme = t;
  document.querySelectorAll('.playcard, .playcard .ccr-page').forEach((c) => { c.dataset.theme = t; });
  live.forEach((x) => x.setTheme(t));
}

await loadBase();
setTheme(theme);
const io = new IntersectionObserver((es) => es.forEach((en) => {
  if (!en.isIntersecting) return;
  io.unobserve(en.target);
  start(en.target).catch((e) => { en.target.querySelector('.playerr').append(String(e.message || e)); });
}), { rootMargin: '600px 0px' });
cards.forEach((c) => io.observe(c));
window.guideSetTheme = setTheme;

// Example boards: journey applets played in a ccr card. Each card holds the applet in a frame (?in=ccr: only its board,
// in the ccr skin), the tutor's line under the board and the ccr bar. Before Play the frame shows the applet's finished
// board (?thumb=1); Play starts it from its first step at Max's pace. Only one card plays at a time. The page's theme
// reaches every frame.

import { loadBase } from '../runtime/index.js';
import { ensureStyle } from '../runtime/style.js';

const cards = [...document.querySelectorAll('.playcard[data-applet]')];
// the ccr chrome (panel, tutor line, bar) is the runtime's own stylesheet, themed on each .ccr-page
loadBase().then((b) => ensureStyle(b)).catch(() => {});
const chrome = (t) => document.querySelectorAll('.playcard[data-applet], .playcard[data-applet] .ccr-page').forEach((e) => { e.dataset.theme = t; });
const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
let playing = null;

function el(tag, attrs = {}, text) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

function setup(card) {
  const panel = card.querySelector('.ccr-panel'), line = card.querySelector('.ccr-line'), bar = card.querySelector('.playbar');
  const n = Number(card.dataset.steps) || 0;
  const frame = el('iframe', { class: 'applet-frame', title: card.querySelector('figcaption b').textContent, scrolling: 'no', loading: 'lazy' });
  panel.append(frame);
  bar.classList.add('ccr-bar');
  const play = el('button', { type: 'button', 'data-primary': '' }, 'Play');
  const again = el('button', { type: 'button' }, 'Start over');
  const track = el('div', { class: 'applet-track', 'aria-hidden': 'true' }); track.append(el('i'));
  const where = el('span', { class: 'ccr-where' }, n ? `${n} steps` : '');
  bar.append(play, again, el('span', { class: 'ccr-bar-gap' }), track, where);
  again.disabled = true;

  const st = { card, frame, line, play, again, where, track, state: 'idle', timer: 0, n };
  card._applet = st;
  const base = card.dataset.applet;
  st.poster = () => { if (st.near) frame.src = `${base}?in=ccr&thumb=1&theme=${theme()}`; };
  // a frame costs a 1 MB runtime: each card loads only when it comes near the screen
  new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting) && !st.near) { st.near = true; if (st.state === 'idle') st.poster(); } }, { rootMargin: '400px' }).observe(card);
  st.start = () => {
    if (playing && playing !== st) playing.stop();
    playing = st; st.state = 'playing'; st.done = false; st.near = true;
    frame.src = `${base}?in=ccr&theme=${theme()}&t=${Date.now()}`;
    line.textContent = 'Loading the applet...'; line.removeAttribute('data-kind');
    play.textContent = 'Pause'; again.disabled = false;
    clearInterval(st.timer); st.timer = setInterval(() => watch(st), 250);
  };
  st.stop = () => {
    clearInterval(st.timer); st.state = 'idle'; if (playing === st) playing = null;
    play.textContent = 'Play'; again.disabled = true; line.textContent = ''; where.textContent = n ? `${n} steps` : '';
    track.firstChild.style.width = '0%'; st.poster();
  };
  const press = (sel) => { const d = frame.contentDocument; const b = d && d.querySelector(sel); if (b) b.click(); };
  play.onclick = () => {
    if (st.state === 'idle' || st.done) return st.start();
    if (st.state === 'playing') { press('[data-pause]'); st.state = 'paused'; play.textContent = 'Resume'; }
    else if (st.state === 'paused') { press('[data-pause]'); st.state = 'playing'; play.textContent = 'Pause'; }
  };
  again.onclick = () => st.start();
}

// read the applet's own state: its step, the line Max is saying, whether it has ended
function watch(st) {
  const w = st.frame.contentWindow, d = st.frame.contentDocument;
  if (!w || !d || !w.AppAPI || !w.Stage) return;
  let s; try { s = w.AppAPI.state(); } catch (e) { return; }
  const steps = (w.Stage.steps || []).length || st.n, i = Math.min(steps, (s.stepIndex || 0) + 1);
  const cap = (d.querySelector('[data-caption]') || {}).textContent || '';
  const ended = s.lifecycle === 'completed' || /^Done\./.test(cap);
  if (ended) {
    if (!st.done) { st.done = true; st.play.textContent = 'Play again'; st.line.dataset.kind = 'right'; }
    st.line.textContent = 'Done. That is the whole applet.';
    st.where.textContent = `${steps} of ${steps}`; st.track.firstChild.style.width = '100%';
    return;
  }
  const said = cap.replace(/^Max:\s*/, '');
  if (said && st.line.textContent !== said) st.line.textContent = said;
  st.where.textContent = `Step ${i} of ${steps}`;
  st.track.firstChild.style.width = `${(100 * i) / steps}%`;
}

cards.forEach(setup);
chrome(theme());

// the page's theme switch calls this
window.guideApplets = {
  setTheme(t) {
    chrome(t);
    for (const c of cards) {
      const st = c._applet; if (!st) continue;
      if (st.state === 'idle') st.poster();
      else if (st.frame.contentWindow) st.frame.contentWindow.postMessage({ type: 'sim:theme', theme: t }, '*');
    }
  },
};

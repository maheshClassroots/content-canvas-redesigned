// classic - a Content Canvas 2.5.0 component, drawn and played by the old runtime itself, in a ccr slot (ruling K7).
// The old runtime and stylesheet are vendor/content-canvas/runtime.js (copied unchanged by tools/classic-vendor.mjs);
// they are evaluated once per page. The old component draws itself, in its own colours and motion, inside a
// .cc-theme root that follows the board's theme.
// Part: piece (the whole old component, figure).
// Move: play { name, with, before } - the old interaction (api.interact(name, with)), after the interactions in before
//       ([[name, args], ...]); it keeps the values it ends on.
// Verb: tap - a learner act the old component raises (cc:act { interaction, args }) is passed on as
//       { interaction, ...args }; when it is judged right (or no question is open) the interaction is played.

import { code, sheet } from '../../vendor/content-canvas/runtime.js';

export const css = `
.ccr-classic{width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.ccr-classic > .cc-theme{width:100%;height:100%;background:none}
.ccr-classic .ccr-classic-host{width:100%;height:100%}
.ccr-classic-page{position:relative;overflow:hidden}
.ccr-classic-frame{border:0;position:absolute;left:50%;top:50%;translate:-50% -50%;transform-origin:50% 50%;background:none}
`;

function boot(doc) {
  const w = doc.defaultView;
  if (!doc.getElementById('ccr-classic-sheet')) {
    const st = doc.createElement('style'); st.id = 'ccr-classic-sheet'; st.textContent = sheet; doc.head.append(st);
  }
  if (!w.ContentCanvas) new w.Function('window', code)(w);
  return w.ContentCanvas;
}

export function draw(ctx) {
  if (ctx.variant === 'page') return drawPage(ctx);
  const doc = ctx.el.ownerDocument, CC = boot(doc), v = ctx.values;
  const theme = ctx.h('div', { class: 'cc-theme', 'data-theme': ctx.theme === 'dark' ? 'dark' : 'light' });
  const host = ctx.h('div', { class: 'ccr-classic-host' });
  const wrap = ctx.h('div', { class: 'ccr-classic' });
  theme.append(host); wrap.append(theme); ctx.el.append(wrap);
  // follow the board's theme
  const board = ctx.el.closest('[data-theme]');
  if (board && doc.defaultView.MutationObserver) {
    new doc.defaultView.MutationObserver(() => { theme.dataset.theme = board.dataset.theme === 'dark' ? 'dark' : 'light'; CC.setTheme && CC.setTheme(theme, theme.dataset.theme); })
      .observe(board, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (CC.setTheme) CC.setTheme(theme, theme.dataset.theme);
  // as the old demo pages do: keep only the values the old variant takes (a sample may carry others)
  const spec = (CC.componentSpecs || {})[v.of] || {}, form = v.form || (spec.variants || [])[0];
  const keep = (spec.variantValues || {})[form];
  const given = v.with || {};
  const config = { type: v.of, values: keep ? Object.fromEntries(Object.entries(given).filter(([k]) => keep.includes(k))) : { ...given } };
  if (v.form) config.variant = v.form;
  const dropped = keep ? Object.keys(given).filter((k) => !keep.includes(k)) : [];
  if (dropped.length) host.dataset.dropped = dropped.join(' ');
  if (v.state) config.state = v.state;
  let api;
  try { api = CC.createComponent(host, config); } catch (e) {
    host.append(ctx.h('p', { class: 'ccr-classic-refused' }, ctx.text('Content Canvas 2.5.0 refused this piece: ' + e.message)));
  }
  ctx.part(host, { name: 'piece', kind: 'figure', look: 'figure' });

  let last = null;
  host.addEventListener('cc:act', (e) => {
    const d = e.detail || {};
    last = { interaction: d.interaction, args: d.args || {} };
    const r = ctx.act('tap', { interaction: d.interaction, ...(d.args || {}) });
    if (r == null && api) api.interact(last.interaction, last.args).catch(() => {});
  });

  return {
    verbs: { tap: (dt = {}) => ({ value: dt, target: { part: 'piece', index: 0 } }) },
    judged: ({ right }) => { if (right && api && last) return api.interact(last.interaction, last.args).catch(() => {}); },
    candidates: (verb, answer) => (verb === 'tap' && answer ? [answer] : []),
    moves: {
      play: async (args = {}) => {
        if (!api || !args.name) return;
        if (CC.host) CC.host({ reducedMotion: !!ctx.reducedMotion });
        // what the old sample plays first to make the state this interaction needs ([[name, args], ...])
        for (const b of args.before || []) await api.interact(b[0], b[1] || {});
        await api.interact(args.name, args.with || {});
      },
    },
  };
}

// ----- page: a content-kit teacher page (vendor/content-kit/<page>/index.html, unchanged) -----
// The page runs in a frame with ?in=kits; only its board shows, scaled to the slot, always in its own light theme. Move next presses the page's own
// Next and rests when its step is done (the page's "Step i of n" moves on and no dot is playing).
const PAGE_HIDE = `.top,.side,.panel,.teaches,.intro,.steps,.say,.mock,.err{display:none!important}
html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important}
.shell,.work,.play,.stage,main{display:block!important;margin:0!important;padding:0!important;max-width:none!important;border:0!important;box-shadow:none!important;background:transparent!important}`;

function drawPage(ctx) {
  const doc = ctx.el.ownerDocument, v = ctx.values;
  const url = new URL(`../../vendor/content-kit/${v.page}/index.html?in=kits`, import.meta.url).href;
  const wrap = ctx.h('div', { class: 'ccr-classic ccr-classic-page' });
  // the page lays out at the old board's width (924), then the whole board is scaled into the slot
  const frame = ctx.h('iframe', { class: 'ccr-classic-frame', src: url, title: v.page, scrolling: 'no', style: 'width:924px;height:520px' });
  wrap.append(frame); ctx.el.append(wrap);
  ctx.part(frame, { name: 'piece', kind: 'figure', look: 'figure' });
  let ready;
  const loaded = new Promise((r) => { ready = r; });
  // the teacher pages were made light only: the page keeps its light board, a light card on a dark board
  const theme = () => { const d = frame.contentDocument; if (!d) return; d.documentElement.dataset.theme = 'light'; const b = d.getElementById('board'); if (b) b.dataset.theme = 'light'; };
  const fit = () => {
    const d = frame.contentDocument, b = d && d.getElementById('board'); if (!b) return;
    frame.style.width = '924px';
    const r = b.getBoundingClientRect(), W = Math.max(1, Math.ceil(r.right) + Math.floor(r.left)), H = Math.max(1, Math.ceil(r.bottom) + Math.floor(r.top));
    const box = wrap.getBoundingClientRect(), k = Math.min(box.width / W, box.height / H) || 1;
    frame.style.height = H + 'px'; frame.style.transform = `scale(${Math.min(k * W / 924, box.height / H) || 1})`;
  };
  frame.addEventListener('load', () => {
    const d = frame.contentDocument;
    const st = d.createElement('style'); st.textContent = PAGE_HIDE; d.head.append(st);
    d.documentElement.classList.add('ccr-host');
    // set: the page's own switches, pressed once before its first step ({ segScene: "train" } presses #segScene's train button)
    for (const [id, val] of Object.entries(v.set || {})) {
      const btn = val != null && d.querySelector(`#${CSS.escape(id)} button[data-v="${CSS.escape(String(val))}"]`);
      if (btn) btn.click();
    }
    theme(); requestAnimationFrame(() => { fit(); ready(); });
  });
  const board = ctx.el.closest('[data-theme]');
  if (board && doc.defaultView.MutationObserver) new doc.defaultView.MutationObserver(theme).observe(board, { attributes: true, attributeFilter: ['data-theme'] });
  if (doc.defaultView.ResizeObserver) new doc.defaultView.ResizeObserver(fit).observe(wrap);
  const busy = (d) => !!d.querySelector('#dots i.now') || (d.getElementById('next') || {}).disabled && !/of/.test((d.getElementById('count') || {}).textContent || '');
  return {
    verbs: { tap: (dt = {}) => ({ value: dt, target: { part: 'piece', index: 0 } }) },
    moves: {
      next: async () => {
        await loaded;
        const d = frame.contentDocument, n = d.getElementById('next'), c = d.getElementById('count');
        if (!n || n.disabled) return;
        const before = c ? c.textContent : '';
        n.click();
        const t0 = Date.now();
        await new Promise((res) => { const t = setInterval(() => {
          const moved = !c || c.textContent !== before;
          if ((moved && !busy(d)) || Date.now() - t0 > 60000) { clearInterval(t); res(); } }, 60); });
        fit();
      },
    },
  };
}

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
/* clipped at the board's own margin: the empty part of an enlarged drawing must not take taps meant for a button outside it */
.ccr-classic{width:100%;height:100%;display:flex;align-items:center;justify-content:center;clip-path:inset(calc(-1 * var(--ccr-space-block)))}
.ccr-classic > .cc-theme{width:100%;height:100%;background:none}
.ccr-classic .ccr-classic-host{width:100%;height:100%}
.ccr-classic > .cc-theme{transform-origin:0 0}
.ccr-classic-page{container-type:size}
.ccr-classic-window{position:relative;overflow:hidden;border-radius:calc(var(--ccr-radius-panel) / var(--ccr-scale, 1));flex:none;width:min(100cqw,calc(100cqh * var(--p-shape)));aspect-ratio:var(--p-shape)}
.ccr-classic-frame{border:0;position:absolute;left:0;top:0;transform-origin:0 0;background:none}
`;

// ----- fit: an old piece fills its slot -----
// The old code lays itself out a moment after it is drawn, so the runtime's draw-time fit would measure it half placed
// and keep it small. Both variants say ownFit and scale themselves instead, once they are laid out.
const MOST = 2;  // a small old drawing is never blown up past this
const AIR = 2;   // board units kept free at the slot's edge
const PAINTS = 'path,rect,circle,ellipse,line,polyline,polygon,text,image,use';
const clear = (c) => !c || c === 'none' || c === 'transparent' || /[,/] 0\)$/.test(c);

/** What is seen of the piece, in the piece's own units: [left, top, right, bottom], or null when nothing is. */
function inkOf(root) {
  const w = root.ownerDocument.defaultView, o = root.getBoundingClientRect(), k = o.width / (root.offsetWidth || 1);
  if (!k) return null;
  let u = null;
  const visit = (el) => {
    const cs = w.getComputedStyle(el);
    if (cs.display === 'none' || +cs.opacity < 0.05 || el.matches('defs,clipPath,mask,symbol,marker,style,script')) return;
    const svg = !!el.ownerSVGElement;
    // an old part's finger area (cc-…-hit) is not seen, but it stays in the slot with the part
    const drawn = cs.visibility !== 'hidden' && (svg ? el.matches(PAINTS) && (el.matches('image,use,[class*="-hit"]') || !clear(cs.fill) || !clear(cs.stroke))
      : el.matches('img,canvas') || !clear(cs.backgroundColor) || cs.backgroundImage !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && !clear(cs.borderTopColor))
        || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    if (drawn) {
      const r = el.getBoundingClientRect();
      if (r.width || r.height) {
        const b = [(r.left - o.left) / k, (r.top - o.top) / k, (r.right - o.left) / k, (r.bottom - o.top) / k];
        u = u ? [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])] : b;
      }
    }
    for (const c of el.children) visit(c);
  };
  for (const c of root.children) visit(c);
  return u;
}

/**
 * fitPiece(ctx, wrap, inner) -> { during }: inner is scaled (up to MOST) and centred so what it draws fills wrap.
 */
function fitPiece(ctx, wrap, inner) {
  const w = wrap.ownerDocument.defaultView;
  let at = null; // { k, x, y } once something has been seen
  const put = (u, glide) => {
    const W = wrap.offsetWidth, H = wrap.offsetHeight, uw = Math.max(1, u[2] - u[0]), uh = Math.max(1, u[3] - u[1]);
    if (!W || !H) return;
    const k = Math.min(MOST, (W - 2 * AIR) / uw, (H - 2 * AIR) / uh);
    at = { k, x: W / 2 - (k * (u[0] + u[2])) / 2, y: H / 2 - (k * (u[1] + u[3])) / 2 };
    inner.style.transition = glide && !ctx.reducedMotion ? 'transform .3s ease-out' : 'none';
    inner.style.transform = `translate(${at.x.toFixed(2)}px, ${at.y.toFixed(2)}px) scale(${at.k.toFixed(4)})`;
  };
  const settle = () => { const u = inkOf(inner); if (u) put(u, false); };
  const out = (u) => {
    const p = at || { k: 1, x: 0, y: 0 }, W = wrap.offsetWidth, H = wrap.offsetHeight;
    return p.x + p.k * u[0] < -0.5 || p.y + p.k * u[1] < -0.5 || p.x + p.k * u[2] > W + 0.5 || p.y + p.k * u[3] > H + 0.5;
  };
  let over = 0, eased = false; // checks in a row it has been outside; whether this play has moved it
  // while a play moves: only what stays outside counts, not a part flying in from beyond the slot
  const watch = () => { const u = inkOf(inner); over = u && out(u) ? over + 1 : 0; if (over > 1) { put(u, true); eased = true; } };
  // at rest: the size holds from step to step unless the drawing left the slot, was eased for, or is seen for the first time
  const keep = () => { const u = inkOf(inner); if (u && (!at || eased || out(u))) put(u, true); over = 0; eased = false; };
  // the old code places itself in the next moments: follow it until its first play
  let played = false;
  const early = () => { if (!played) settle(); };
  w.requestAnimationFrame(() => { early(); w.requestAnimationFrame(early); });
  for (const ms of [120, 400, 900]) w.setTimeout(early, ms);
  if (w.ResizeObserver) new w.ResizeObserver(() => { if (played) keep(); else settle(); }).observe(wrap);
  return {
    /** Runs a play; while it moves, a drawing that outgrows the slot is eased back into it. */
    during: async (run) => {
      if (!played) { early(); played = true; }
      const t = w.setInterval(watch, 120);
      try { return await run(); } finally { w.clearInterval(t); keep(); }
    },
  };
}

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
  ctx.part(wrap, { name: 'piece', kind: 'figure', look: 'figure' }); // the slot-sized box: the piece inside it is scaled
  const fit = fitPiece(ctx, wrap, theme);
  const play = (name, args) => fit.during(() => api.interact(name, args));

  let last = null;
  host.addEventListener('cc:act', (e) => {
    const d = e.detail || {};
    last = { interaction: d.interaction, args: d.args || {} };
    const r = ctx.act('tap', { interaction: d.interaction, ...(d.args || {}) });
    if (r == null && api) play(last.interaction, last.args).catch(() => {});
  });

  return {
    ownFit: true,
    verbs: { tap: (dt = {}) => ({ value: dt, target: { part: 'piece', index: 0 } }) },
    judged: ({ right }) => { if (right && api && last) return play(last.interaction, last.args).catch(() => {}); },
    candidates: (verb, answer) => (verb === 'tap' && answer ? [answer] : []),
    moves: {
      play: async (args = {}) => {
        if (!api || !args.name) return;
        if (CC.host) CC.host({ reducedMotion: !!ctx.reducedMotion });
        // what the old sample plays first to make the state this interaction needs ([[name, args], ...])
        for (const b of args.before || []) await play(b[0], b[1] || {});
        await play(args.name, args.with || {});
      },
    },
  };
}

// ----- page: a content-kit teacher page (vendor/content-kit/<page>/index.html, unchanged) -----
// The page runs in a frame with ?in=kits; only its board shows, over the whole board (card wholeBoard), in its own light theme. Move next presses the page's own
// Next and rests when its step is done (the page's "Step i of n" moves on and no dot is playing).
const PAGE_W = 924, PAGE_H = 520; // the old board
// the page's own parts only: a board may use the same class names (place-value-table's answer line is .say)
const PAGE_HIDE = `:is(.top,.side,.panel,.teaches,.intro,.steps,.say,.mock,.err):not(#board *){display:none!important}
html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important}
.shell,.work,.play,.stage,main{display:block!important;margin:0!important;padding:0!important;max-width:none!important;border:0!important;box-shadow:none!important;background:transparent!important}
html:not(.ccr-ground) :is(#board,.cc-viewport,.ck-wrap,.ck-frame){background:transparent!important;border-color:transparent!important;box-shadow:none!important}`;

// teacher.css styles its caption (.say) and its settings text (.plain) by bare class names: keep those rules off the board
function keepOffBoard(d) {
  for (const sh of d.styleSheets) {
    if (!/\/teacher-page\//.test(sh.href || '')) continue;
    for (const r of sh.cssRules) if (/^\.(say|plain)\b/.test(r.selectorText || '')) r.selectorText = r.selectorText.replace(/^\.(say|plain)\b/, '$&:where(:not(#board *))');
  }
}

function drawPage(ctx) {
  const doc = ctx.el.ownerDocument, v = ctx.values;
  const url = new URL(`../../vendor/content-kit/${v.page}/index.html?in=kits`, import.meta.url).href;
  const wrap = ctx.h('div', { class: 'ccr-classic ccr-classic-page' });
  // the page lays out at the old board's width (924); the window takes the board's shape and as much of the slot as that
  // shape allows (CSS, so it is right before the page has loaded), and the frame is scaled to the window
  const win = ctx.h('div', { class: 'ccr-classic-window', style: `--p-shape:${PAGE_W / PAGE_H}` });
  const frame = ctx.h('iframe', { class: 'ccr-classic-frame', src: url, title: v.page, scrolling: 'no', style: `width:${PAGE_W}px;height:${PAGE_H}px` });
  win.append(frame); wrap.append(win); ctx.el.append(wrap);
  ctx.part(win, { name: 'piece', kind: 'figure', look: 'figure' });
  let ready;
  const loaded = new Promise((r) => { ready = r; });
  // no ground of its own: the board shows through. The teacher pages were made light only (dark ink), so on a dark
  // board they keep their light ground (ccr-ground)
  const board = ctx.el.closest('[data-theme]');
  const theme = () => { const d = frame.contentDocument; if (!d) return; d.documentElement.dataset.theme = 'light'; d.documentElement.classList.toggle('ccr-ground', ((board && board.dataset.theme) || ctx.theme) === 'dark'); const b = d.getElementById('board'); if (b) b.dataset.theme = 'light'; };
  const fit = () => {
    const d = frame.contentDocument, b = d && d.getElementById('board'), H = b && b.offsetWidth ? Math.ceil((b.offsetHeight * PAGE_W) / b.offsetWidth) : 0;
    if (H) { frame.style.height = `${H}px`; win.style.setProperty('--p-shape', String(PAGE_W / H)); }
    // layout sizes, not drawn ones: the board above is scaled, and the page's own board may be for a moment
    if (win.offsetWidth) frame.style.transform = `scale(${win.offsetWidth / PAGE_W})`;
  };
  frame.addEventListener('load', () => {
    const d = frame.contentDocument;
    const st = d.createElement('style'); st.textContent = PAGE_HIDE; d.head.append(st); keepOffBoard(d);
    d.documentElement.classList.add('ccr-host');
    // set: the page's own switches, pressed in order before its first step ({ segScene: "train" } presses #segScene's train
    // button; { ideas: "compare", presets: 0 } picks the idea, then its first example)
    for (const [id, val] of Object.entries(v.set || {})) {
      const btn = val != null && d.querySelector(['v', 'idea', 'preset'].map((k) => `#${CSS.escape(id)} button[data-${k}="${CSS.escape(String(val))}"]`).join(','));
      if (btn) btn.click();
    }
    theme(); fit();
    // the page sizes its board a moment later, and may change it at a step
    const RO = frame.contentWindow.ResizeObserver, b = d.getElementById('board');
    if (RO && b) new RO(fit).observe(b);
    requestAnimationFrame(() => { fit(); ready(); });
  });
  if (board && doc.defaultView.MutationObserver) new doc.defaultView.MutationObserver(theme).observe(board, { attributes: true, attributeFilter: ['data-theme'] });
  if (doc.defaultView.ResizeObserver) new doc.defaultView.ResizeObserver(fit).observe(win);
  const busy = (d) => !!d.querySelector('#dots i.now') || (d.getElementById('next') || {}).disabled && !/of/.test((d.getElementById('count') || {}).textContent || '');
  return {
    ownFit: true,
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

// tool-dial - the geometry tools, called up when needed. The board shows one secondary button (Tools); pressing it
// opens the dial over the board: a ring of tool sectors round a hub that names the tool under the pointer. Picking a
// tool raises pick { index }; with no question open the dial folds away and the button names the tool chosen.
// Escape, or the hub, closes it unchanged. Arrow keys go round the ring; Enter or Space picks.
// Parts: tool[i] (figure, look part: the sector; carries the verdict), button (control, button-secondary), hub (text).

export const css = `
.ccr-dial{position:relative;display:flex;justify-content:center;align-items:center}
.ccr-dial-button{appearance:none;-webkit-appearance:none;border:0;margin:0 0 var(--p-edge-h);font:inherit;display:inline-flex;align-items:center;justify-content:center;
  --p-radius:var(--ccr-radius-control);border-radius:var(--p-radius);min-width:max(var(--ccr-size-button-min), var(--ccr-hit));
  min-height:max(var(--ccr-size-button-min), var(--ccr-hit));padding:var(--ccr-pad-button-y) var(--ccr-pad-button-x);
  font-size:var(--ccr-type-c-button);font-weight:var(--ccr-weight-c-button);line-height:var(--ccr-line-c-button)}
.ccr-dial-ring{position:absolute;z-index:6;translate:-50% -50%;display:none;filter:drop-shadow(var(--ccr-shadow-raised))}
.ccr-dial[data-open] .ccr-dial-ring{display:block}
.ccr-dial[data-open] .ccr-dial-button{visibility:hidden}
.ccr-dial-ring svg{display:block;width:100%;height:100%;overflow:visible}
.ccr-dial-tool{cursor:pointer;outline:none}
.ccr-dial-tool path.ccr-dial-face{stroke:var(--p-edge);stroke-width:var(--p-width, var(--ccr-stroke-hairline));fill:var(--p-fill)}
.ccr-dial-tool path.ccr-dial-face[data-state="default"]:not([data-overlay]):not([data-flag]){fill:var(--ccr-surface);stroke:var(--ccr-line2)}
.ccr-dial-tool:hover path.ccr-dial-face[data-state="default"],.ccr-dial-tool:focus-visible path.ccr-dial-face[data-state="default"]{fill:var(--h-tint1);stroke:var(--h-fill2)}
.ccr-dial-tool:focus-visible path.ccr-dial-face{stroke:var(--ccr-ring);stroke-width:var(--ccr-ring-w)}
.ccr-dial-icon .i{fill:var(--h-fill);stroke:var(--h-base);stroke-width:2.4;stroke-linejoin:round}
.ccr-dial-icon .l{fill:none;stroke:var(--h-base);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.ccr-dial-name{fill:var(--ccr-ink);font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);text-anchor:middle}
.ccr-dial-hub circle{fill:var(--h-base);cursor:pointer}
.ccr-dial-hub text{fill:var(--ccr-on-base);font-size:var(--ccr-type-c-button);font-weight:var(--ccr-weight-c-button);text-anchor:middle;dominant-baseline:central;pointer-events:none}
.ccr-dial-tool[data-folded]{opacity:0.25;pointer-events:none}
`;

// tool drawings in a 60-unit box round 0,0: i = a filled body, l = a line
const ICON = {
  ruler: '<rect x="-24" y="-9" width="48" height="18" rx="3" class="i"/><path d="M-17 -9v7M-9 -9v4M-1 -9v7M7 -9v4M15 -9v7" class="l"/>',
  protractor: '<path d="M-24 8 A24 24 0 0 1 24 8 Z" class="i"/><path d="M0 8 L0 -8M-15 -6 L-11 -3M15 -6 L11 -3" class="l"/>',
  compass: '<path d="M0 -20 L-13 20 M0 -20 L13 20" class="l" style="stroke-width:3.5"/><circle cy="-21" r="5" class="i"/>',
  setsquare: '<path d="M-20 18 L20 18 L-20 -22 Z" class="i"/><path d="M-12 10 L2 10 L-12 -4Z" class="l"/>',
  pencil: '<g transform="rotate(40)"><rect x="-6" y="-24" width="12" height="36" rx="2" class="i"/><path d="M-6 12 L6 12 L0 24Z" class="l"/></g>',
  eraser: '<g transform="rotate(-25)"><rect x="-20" y="-10" width="40" height="20" rx="4" class="i"/><path d="M-4 -10v20" class="l"/></g>',
};
const NAME = { ruler: 'Ruler', protractor: 'Protractor', compass: 'Compass', setsquare: 'Set square', pencil: 'Pencil', eraser: 'Eraser' };
const D = { size: 400, inner: 70, outer: 196, icon: 128, hub: 62 };

export function draw(ctx) {
  const tools = (ctx.values.tools && ctx.values.tools.length ? ctx.values.tools : Object.keys(ICON)).filter((t) => ICON[t]);
  const label = ctx.values.label || 'Tools';
  const motion = (ctx.tokens.motion || {}).durations || {};
  const calm = () => ctx.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pace = (ms) => ms / (ctx.pacing || 1);
  const n = tools.length;

  const root = ctx.h('div', { class: 'ccr-dial' });
  const button = ctx.h('button', { class: 'ccr-dial-button', type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'true' }, ctx.text(label));
  ctx.part(button, { name: 'button', kind: 'control', look: 'button-secondary', hit: true });

  const ring = ctx.h('div', { class: 'ccr-dial-ring', role: 'menu', 'aria-label': ctx.text(label) });
  const H = D.size / 2;
  const svg = ctx.s('svg', { viewBox: `${-H} ${-H} ${D.size} ${D.size}` });
  const P = (r, t) => `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`;
  const gap = (2 * Math.PI) / 180;
  const groups = tools.map((t, i) => {
    const a = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / n + gap, b = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n - gap, m = (a + b) / 2;
    const big = b - a > Math.PI ? 1 : 0;
    const face = ctx.s('path', { class: 'ccr-dial-face', d: `M${P(D.inner, a)}L${P(D.outer, a)}A${D.outer} ${D.outer} 0 ${big} 1 ${P(D.outer, b)}L${P(D.inner, b)}A${D.inner} ${D.inner} 0 ${big} 0 ${P(D.inner, a)}Z` });
    const cx = D.icon * Math.cos(m), cy = D.icon * Math.sin(m);
    const icon = ctx.s('g', { class: 'ccr-dial-icon', transform: `translate(${cx.toFixed(1)} ${(cy - 14).toFixed(1)}) scale(0.9)` });
    icon.innerHTML = ICON[t];
    const name = ctx.s('text', { class: 'ccr-dial-name', x: cx.toFixed(1), y: (cy + 30).toFixed(1) });
    name.textContent = NAME[t];
    const g = ctx.s('g', { class: 'ccr-dial-tool', role: 'menuitem', tabindex: '-1', 'aria-label': NAME[t], 'data-i': String(i) }, face, icon, name);
    g.style.transformOrigin = '0 0';
    ctx.part(face, { name: 'tool', index: i, kind: 'figure', look: 'part', data: { index: i, label: NAME[t] } });
    svg.append(g);
    return g;
  });
  const hubText = ctx.s('text', { x: '0', y: '0' });
  hubText.textContent = ctx.text(label);
  const hub = ctx.s('g', { class: 'ccr-dial-hub', role: 'button', 'aria-label': `Close ${label}` }, ctx.s('circle', { r: String(D.hub) }), hubText);
  ctx.part(hubText, { name: 'hub', kind: 'text' });
  svg.append(hub);
  ring.append(svg);
  root.append(button, ring);
  ctx.el.append(root);

  let open = false, done = false, chosen = -1, focus = 0;
  function show(on) {
    if (open === on) return;
    open = on;
    button.setAttribute('aria-expanded', String(on));
    // the ring takes the pointer only while it is open (the runtime lets an SVG piece take it with data-ccr-hit)
    [...groups, hub].forEach((g) => g.toggleAttribute('data-ccr-hit', on));
    if (!on) { delete root.dataset.open; hubText.textContent = ctx.text(label); button.focus?.(); return; }
    // the dial opens in the middle of the component's slot, as large as the slot allows
    const room = ctx.el.closest('.ccr-slot') || ctx.el.parentElement || root;
    const k = (root.offsetWidth && root.getBoundingClientRect().width / root.offsetWidth) || 1;
    const S = room.getBoundingClientRect(), R = root.getBoundingClientRect();
    const side = Math.max(200, Math.min(D.size, S.width / k, S.height / k));
    ring.style.width = `${side}px`;
    ring.style.height = `${side}px`;
    ring.style.left = `${(S.left + S.width / 2 - R.left) / k}px`;
    ring.style.top = `${(S.top + S.height / 2 - R.top) / k}px`;
    root.dataset.open = '';
    ctx.sound && ctx.sound('open');
    if (!calm()) {
      groups.forEach((g, i) => g.animate && g.animate([{ scale: '0.2', opacity: 0 }, { scale: '1', opacity: 1 }],
        { duration: pace(motion.enter || 340), delay: pace((motion.stagger || 28) * i), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    }
    const first = groups.findIndex((g) => !g.hasAttribute('data-folded'));
    move(first < 0 ? 0 : first);
  }
  function move(i) {
    focus = (i + n) % n;
    groups.forEach((g, j) => g.setAttribute('tabindex', j === focus ? '0' : '-1'));
    groups[focus].focus?.({ preventScroll: true });
    hubText.textContent = NAME[tools[focus]];
  }
  async function pick(i) {
    if (done || groups[i].hasAttribute('data-folded')) return;
    const r = await ctx.act('pick', { index: i });
    if (r === null) choose(i); // no question open: the tool is taken and the dial folds away
  }
  function choose(i) {
    chosen = i;
    button.textContent = ctx.text(NAME[tools[i]]);
    const fold = () => show(false);
    if (calm()) return fold();
    const others = groups.filter((_, j) => j !== i);
    Promise.all(others.map((g) => g.animate ? g.animate([{ scale: '1', opacity: 1 }, { scale: '0.2', opacity: 0 }],
      { duration: pace(motion.fast || 240), easing: 'ease-in' }).finished.catch(() => {}) : null)).then(fold);
  }

  button.addEventListener('click', () => show(!open));
  hub.addEventListener('click', () => show(false));
  groups.forEach((g, i) => {
    g.addEventListener('click', () => pick(i));
    g.addEventListener('pointerenter', () => { if (!done) hubText.textContent = NAME[tools[i]]; });
    g.addEventListener('pointerleave', () => { if (!done) hubText.textContent = ctx.text(label); });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(focus + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(focus - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); }
    });
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); show(false); } });

  return {
    hint: (args = {}, g) => (open ? g.gesture('tap', groups[args.index ?? 0]) : g.gesture('tap', button)),
    verbs: {
      pick: ({ index } = {}) => {
        if (!open) show(true);
        return { value: { index, label: NAME[tools[index]] }, target: { part: 'tool', index } };
      },
    },
    judged: ({ right, target }) => {
      if (right) {
        done = true;
        groups.forEach((g, j) => { if (j !== (target && target.index)) g.setAttribute('data-folded', ''); });
        button.textContent = ctx.text(NAME[tools[target.index]]);
        hubText.textContent = NAME[tools[target.index]];
        return;
      }
      const i = target && target.index;
      if (i !== undefined && groups[i]) delete groups[i].querySelector('path').dataset.ccrJudged; // stays live for the next try
    },
    reveal: (answer) => {
      done = true;
      const i = answer && Number.isInteger(answer.index) ? answer.index : 0;
      show(true);
      groups.forEach((g, j) => { if (j !== i) g.setAttribute('data-folded', ''); });
      hubText.textContent = NAME[tools[i]];
      return [{ part: 'tool', index: i }];
    },
    chosen: () => chosen,
  };
}

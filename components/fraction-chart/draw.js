// fraction-chart - a fraction wall (component reference: fraction.strip-stack). Rows of equal unit
// pieces, one row per fraction, every row exactly one whole long and left-aligned, so lengths compare.
// Drawn in a 640-wide model space (row 34 high, gap 8), scaled whole into the slot.
//
// Parts (figure parts paint from the state matrix through --p-*; never a state here):
//   row[r]    the row group: its outline reads the row's --p-edge, so a row takes a verdict or a ring;
//             data { row, parts, shaded }. Rows at or past `shown` are drawn hidden; enter brings one in.
//   piece[k]  one unit piece, numbered row by row from the top-left; data { row, place, shaded, more }.
//   label[r]  the row's fraction, stacked (V12), at the right end of the row; data { row }.
// Rest look by value only: a shaded piece rests in its row hue, an unshaded one on the surface,
// a "more" piece (laid on from another row) in its own hue. An uncut row (cut: false) is one plain whole.
// Moves (own): split { row } cuts an uncut row along its piece lines (a knife per line), then its
// shading fades in. lay { from, onto } copies the shaded pieces of row `from` onto row `onto`, after
// its shaded pieces, where they stay (more / moreHue). Both write their end values into ctx.values.

const W = 608, ROW = 34, GAP = 8, PAD = 6, X0 = 12, BAR = 548;

export const css = `
.ccr-fc{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.ccr-fc .ccr-fcp{pointer-events:none}
.ccr-fc .ccr-fco{fill:none;stroke:var(--p-edge);stroke-width:var(--p-width);pointer-events:none}
.ccr-fc .ccr-fct,.ccr-fc .ccr-fct text{fill:currentColor;stroke:none;font-family:var(--ccr-font);font-weight:var(--ccr-w-control)}
.ccr-board .ccr-fc .ccr-fct[data-state="default"]{color:var(--ccr-ink)}
.ccr-fc .ccr-fcb{stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.ccr-fc .ccr-fcs{fill:none;stroke:var(--h-base);stroke-width:1.5;pointer-events:none}
.ccr-fc g[data-cut="0"] .ccr-fcs{opacity:0}
.ccr-board .ccr-fc .ccr-fcp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:1.5}
.ccr-board .ccr-fc .ccr-fcp[data-shaded="0"][data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface)}
.ccr-board .ccr-fc g[data-cut="0"] .ccr-fcp[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-fill:var(--ccr-surface);--p-edge:var(--ccr-surface);--p-width:.8}
.ccr-board .ccr-fc .ccr-fcr[data-state="default"]:not([data-overlay~="emphasis"]):not([data-flag]){--p-edge:var(--h-base);--p-width:2}
`;

const FRAC = /^([−-])?(\d+)\/(\d+)$/;
const int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);

/** One row's values, defaulted and clamped. */
function rowOf(r) {
  r = r && typeof r === 'object' ? r : {};
  const parts = int(r.parts, 1, 24, 1);
  const shaded = int(r.shaded, 0, parts, 0);
  return { parts, shaded, more: int(r.more, 0, parts - shaded, 0), hue: r.hue || null, moreHue: r.moreHue || null, label: r.label == null ? '' : String(r.label), cut: r.cut !== false };
}

function stacked(ctx, x, cy, str, fs) {
  const g = ctx.s('g', { class: 'ccr-fct' });
  const m = FRAC.exec(String(str).trim());
  if (!m) {
    g.append(ctx.s('text', { x, y: cy + fs * 0.35, 'text-anchor': 'middle', 'font-size': fs }, ctx.text(str)));
    return g;
  }
  const lh = fs * 1.02, w = Math.max(m[2].length, m[3].length) * fs * 0.6 + 4;
  g.append(ctx.s('text', { x, y: cy - 3, 'text-anchor': 'middle', 'font-size': fs }, m[2]));
  g.append(ctx.s('line', { class: 'ccr-fcb', x1: x - w / 2, x2: x + w / 2, y1: cy, y2: cy }));
  g.append(ctx.s('text', { x, y: cy + lh + 1, 'text-anchor': 'middle', 'font-size': fs }, m[3]));
  return g;
}

export function draw(ctx) {
  const v = ctx.values;
  const rows = (Array.isArray(v.rows) ? v.rows : []).slice(0, 8).map(rowOf);
  const n = rows.length;
  const shown = Number.isInteger(v.shown) ? v.shown : n;
  const H = Math.max(n * ROW + (n - 1) * GAP + 2 * PAD, 120);
  const y0 = (H - (n * ROW + (n - 1) * GAP)) / 2;
  const sc = Math.min(ctx.box.w / W, ctx.box.h / H) || 1;
  const fs = Math.max(13, Math.ceil(12.5 / sc)); // never under 12 after the scale (the stacked labels fit a row's height)
  const svg = ctx.svg(W, H);
  svg.setAttribute('class', 'ccr-fc');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `a fraction chart of ${n} rows: ${rows.map((r) => r.label || `${r.shaded}/${r.parts}`).join(', ')}`);
  const dur = (k) => (((ctx.tokens.motion || {}).durations || {})[k] || 340) / (ctx.pacing || 1);
  const ease = () => ((ctx.tokens.motion || {}).easings || {}).move || 'ease-in-out';
  const live = () => !ctx.reducedMotion && typeof svg.animate === 'function';
  const groups = [], pieces = [];
  let k = 0;

  rows.forEach((r, i) => {
    const y = y0 + i * (ROW + GAP), pw = BAR / r.parts;
    const g = ctx.s('g', { class: 'ccr-fcr', 'data-cut': r.cut ? '1' : '0' });
    if (r.hue) g.dataset.hue = r.hue;
    if (i >= shown) g.dataset.ccrOut = '';
    const ps = [];
    for (let p = 0; p < r.parts; p++) {
      const more = p >= r.shaded && p < r.shaded + r.more;
      const el = ctx.s('rect', { class: 'ccr-fcp', x: X0 + p * pw, y, width: pw, height: ROW, 'data-shaded': p < r.shaded || more ? '1' : '0' });
      if (more && r.moreHue) el.dataset.hue = r.moreHue;
      ctx.part(el, { name: 'piece', index: k++, kind: 'figure', data: { row: i, place: p, shaded: p < r.shaded, more } });
      g.append(el);
      ps.push(el);
    }
    for (let p = 1; p < r.parts; p++) g.append(ctx.s('path', { class: 'ccr-fcs', d: `M${X0 + p * pw} ${y}v${ROW}`, pathLength: 1 }));
    g.append(ctx.s('rect', { class: 'ccr-fco', x: X0, y, width: BAR, height: ROW }));
    if (r.label && v.labels !== 'none') {
      const t = stacked(ctx, X0 + BAR + 30, y + ROW / 2, r.label, fs);
      ctx.part(t, { name: 'label', index: i, kind: 'text', data: { row: i } });
      g.append(t);
    }
    ctx.part(g, { name: 'row', index: i, kind: 'figure', data: { row: i, parts: r.parts, shaded: r.shaded } });
    svg.append(g);
    groups.push(g);
    pieces.push(ps);
  });
  ctx.el.append(svg);

  const keep = () => { v.rows = rows.map((r) => ({ ...r })); };

  return {
    moves: {
      // split: an uncut row is cut along its piece lines, one knife after another; its shading then fades in.
      async split(args = {}) {
        const i = int(args.row, 0, n - 1, 0), g = groups[i];
        if (!g) return;
        delete g.dataset.ccrOut;
        const scores = [...g.querySelectorAll('.ccr-fcs')];
        if (!rows[i].cut && live()) {
          g.dataset.cut = '1';
          await Promise.all(scores.map((el, j) => el.animate(
            [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }],
            { duration: dur('knife'), delay: j * dur('stagger'), easing: ease(), fill: 'backwards' }).finished.catch(() => {})));
          await Promise.all(pieces[i].filter((el) => el.dataset.shaded === '1').map((el) => el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: dur('enter'), easing: 'ease' }).finished.catch(() => {})));
        }
        g.dataset.cut = '1';
        rows[i].cut = true;
        keep();
      },
      // lay: the shaded pieces of one row travel onto another row, after its own shaded pieces, and stay.
      async lay(args = {}) {
        const a = int(args.from, 0, n - 1, 0), b = int(args.onto, 0, n - 1, 0);
        const src = rows[a], dst = rows[b];
        const count = Math.min(src.shaded, dst.parts - dst.shaded);
        const targets = pieces[b].slice(dst.shaded, dst.shaded + count);
        if (live() && count) {
          const from = pieces[a].slice(0, count);
          await Promise.all(from.map((el, j) => {
            const c = el.cloneNode(true);
            for (const key of ['part', 'index', 'comp']) delete c.dataset[key];
            if (src.hue) c.dataset.hue = src.hue;
            svg.append(c);
            const dx = Number(targets[j].getAttribute('x')) - Number(el.getAttribute('x'));
            const dy = Number(targets[j].getAttribute('y')) - Number(el.getAttribute('y'));
            return c.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${dx}px, ${dy - 18}px)`, offset: 0.6 }, { transform: `translate(${dx}px, ${dy}px)` }],
              { duration: dur('morph'), delay: j * dur('stagger'), easing: ease(), fill: 'backwards' }).finished.catch(() => {}).then(() => c.remove());
          }));
        }
        targets.forEach((el) => { el.dataset.shaded = '1'; if (src.hue) el.dataset.hue = src.hue; });
        dst.more = count;
        dst.moreHue = src.hue;
        keep();
      },
    },
  };
}

// media - a picture in a fixed box, keeping the information. Radius 16, no border, no shadow.
// Ratios 16:9 (default), 4:3, 1:1, 3:4, circle. Height caps: one picture 200; two or three 150; four or more 120 (rule:media-height).
// Parts: frame (kind surface, look media: selected = 2 base outline; disabled = grey, from the base sheet), image, caption.

export const css = `
.ccr-media{display:flex;flex-direction:column;align-items:center;gap:var(--ccr-space-tight);max-width:100%;margin:0}
.ccr-media-frame{position:relative;flex:none;--p-radius:var(--ccr-radius-media);border-radius:var(--p-radius);overflow:hidden;background:var(--ccr-surface2)}
.ccr-media-frame[data-ratio="circle"]{--p-radius:var(--ccr-radius-circle)}
.ccr-media-frame[data-state="muted"] img{opacity:var(--ccr-opacity-rest)}
.ccr-media img{display:block;width:100%;height:100%;object-fit:contain}
.ccr-media img[data-fit="cover"]{object-fit:cover}
.ccr-media-caption{margin:0;text-align:center;font-size:var(--ccr-type-caption);font-weight:var(--ccr-weight-caption);
  line-height:var(--ccr-line-caption);color:var(--p-text, var(--ccr-muted))}
`;

const RATIOS = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '3:4': 3 / 4, circle: 1 };
const CAPS = [0, 200, 150, 150, 120];

export function draw(ctx) {
  const { src = '', alt = '', ratio = '16:9', fit = 'contain', caption = '', among = 1 } = ctx.values;
  const r = RATIOS[ratio] || RATIOS['16:9'];
  const capH = CAPS[Math.min(among, 4)] || 120;
  const roomH = ctx.box.h - (caption ? 16 * 1.3 + 8 : 0);
  let h = Math.min(capH, roomH), w = h * r;
  if (w > ctx.box.w) { w = ctx.box.w; h = w / r; }
  const fig = ctx.h('figure', { class: 'ccr-media' });
  const frame = ctx.h('div', { class: 'ccr-media-frame', 'data-ratio': ratio, style: { width: `${w}px`, height: `${h}px` } });
  ctx.part(frame, { name: 'frame', kind: 'surface', look: 'media' });
  const img = ctx.h('img', { src, alt: ctx.text(alt), 'data-fit': fit, draggable: 'false' });
  ctx.part(img, { name: 'image', kind: 'text' });
  frame.append(img);
  fig.append(frame);
  if (caption) {
    const cap = ctx.h('figcaption', { class: 'ccr-media-caption' }, ctx.text(caption));
    ctx.part(cap, { name: 'caption', kind: 'text' });
    fig.append(cap);
  }
  ctx.el.append(fig);
  return {};
}

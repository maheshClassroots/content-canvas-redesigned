// card-turn - flip: a card (surface card look: tint, 2 border-step inset, 4 card edge) with a front at figure
// 44/800 and a back at 16/700; a tap turns it (squeeze to the edge, swap, open; a morph in all).
// reveal: an answer card (title 36/800 + detail 16/700 muted) under a cover in base with on-base words;
// a tap on the cover lifts it off as in Content Canvas 2.5 (card reveal): the cover slides up and away with a slight
// tilt while the answer rises into place, fading in; then one sheen crosses the card. Both acts are not judged (quiet): the ladder closes, no mark is painted.
// Parts: card (surface, look card), face[0 front, 1 back] or cover (control, button-primary), content[i] (text).

import { mathsInline, css as mathsCss } from '../maths-text/draw.js';
import { kit } from '../../packs/motion/kit.js';

export const css = `
.ccr-cardturn{position:relative;flex:none;--p-radius:var(--ccr-radius-media);border-radius:var(--p-radius);margin:0;margin-bottom:var(--p-edge-h);
  appearance:none;-webkit-appearance:none;border:0;font:inherit;padding:var(--ccr-space-inner);display:flex;align-items:center;justify-content:center;
  min-width:var(--ccr-hit);min-height:var(--ccr-hit);text-align:center}
.ccr-cardturn-face{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--ccr-radius-row);width:100%;height:100%}
.ccr-cardturn[data-side="front"] .ccr-cardturn-face[data-face="back"],.ccr-cardturn[data-side="back"] .ccr-cardturn-face[data-face="front"]{display:none}
.ccr-cardturn-big{color:inherit;font-size:var(--ccr-type-figure);font-weight:var(--ccr-weight-figure);line-height:var(--ccr-line-figure);font-variant-numeric:tabular-nums}
.ccr-cardturn-small{color:inherit;font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip);overflow-wrap:break-word;max-width:100%}
.ccr-cardturn-answer{color:inherit;font-size:var(--ccr-type-title);font-weight:var(--ccr-weight-title);line-height:var(--ccr-line-title)}
.ccr-cardturn-detail{color:var(--p-text, var(--ccr-muted));font-size:var(--ccr-type-c-chip);font-weight:var(--ccr-weight-c-chip);line-height:var(--ccr-line-c-chip)}
.ccr-cardturn-cover{position:absolute;inset:0;appearance:none;-webkit-appearance:none;border:0;margin:0;font:inherit;--p-radius:var(--ccr-radius-media);
  border-radius:var(--p-radius);display:flex;align-items:center;justify-content:center;padding:var(--ccr-space-inner);cursor:pointer;
  font-size:var(--ccr-type-title);font-weight:var(--ccr-weight-title);line-height:var(--ccr-line-title)}
.ccr-cardturn-cover[data-open]{visibility:hidden}
.ccr-cardturn[data-opening]{overflow:hidden}
.ccr-cardturn-sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2}
` + mathsCss;

export function draw(ctx) {
  const v = ctx.values;
  const flip = ctx.variant === 'flip';
  const H = Math.min(flip ? 260 : 220, ctx.box.h - 8), W = flip ? 220 : 230;
  const dur = ((ctx.tokens.motion || {}).durations || {}).morph || 600;
  const calm = () => ctx.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pace = (ms) => ms / (ctx.pacing || 1);
  const card = ctx.h(flip ? 'button' : 'div', { class: 'ccr-cardturn', type: flip ? 'button' : null, style: { width: `${W}px`, height: `${H}px` } });
  ctx.part(card, { name: 'card', kind: 'surface', look: 'card', hit: flip });
  ctx.el.append(card);

  if (flip) {
    let side = v.side || 'front';
    card.dataset.side = side;
    card.setAttribute('aria-label', `turn the card: ${ctx.text(side === 'front' ? v.front : v.back)}`);
    [['front', v.front, 'ccr-cardturn-big'], ['back', v.back, 'ccr-cardturn-small']].forEach(([name, words, cls], i) => {
      const face = ctx.h('div', { class: 'ccr-cardturn-face', 'data-face': name });
      ctx.part(face, { name: 'face', index: i, kind: 'text', data: { side: name } });
      const c = ctx.h('span', { class: cls }, ...mathsInline(ctx, words || ''));
      ctx.part(c, { name: 'content', index: i, kind: 'text', data: { side: name } });
      face.append(c);
      card.append(face);
    });
    const turn = async (to) => {
      side = to || (side === 'front' ? 'back' : 'front');
      const show = () => { card.dataset.side = side; card.setAttribute('aria-label', `turn the card: ${ctx.text(side === 'front' ? v.front : v.back)}`); };
      if (calm() || !card.animate) { show(); return; }
      await card.animate([{ scale: '1 1' }, { scale: '0 1' }], { duration: pace(dur / 2), easing: 'ease-in' }).finished.catch(() => {});
      show();
      await card.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: pace(dur / 2), easing: 'ease-out' }).finished.catch(() => {});
    };
    card.addEventListener('click', async () => { if ((await ctx.act('flip', {})) === null) turn(); });
    return {
      verbs: { flip: (d = {}) => { turn(d.side); return { quiet: true, value: { value: true, side }, target: { part: 'card', index: 0 } }; } },
      moves: { turn: (a = {}) => turn(a.side) },
      candidates: () => [{}],
      reveal: (answer) => { turn((answer && answer.side) || (side === 'front' ? 'back' : 'front')); return [{ part: 'card', index: 0 }]; },
    };
  }

  const face = ctx.h('div', { class: 'ccr-cardturn-face' });
  const a = ctx.h('span', { class: 'ccr-cardturn-answer' }, ...mathsInline(ctx, v.answer || ''));
  ctx.part(a, { name: 'content', index: 0, kind: 'text' });
  face.append(a);
  if (v.detail) {
    const d = ctx.h('span', { class: 'ccr-cardturn-detail' }, ...mathsInline(ctx, v.detail));
    ctx.part(d, { name: 'content', index: 1, kind: 'text' });
    face.append(d);
  }
  card.append(face);
  face.setAttribute('aria-hidden', 'true'); // the hidden face is not read until shown
  const cover = ctx.h('button', { class: 'ccr-cardturn-cover', type: 'button' }, ctx.text(v.cue || 'Tap to see'));
  ctx.part(cover, { name: 'cover', kind: 'control', look: 'button-primary', hit: true });
  card.append(cover);
  let open = false;
  const uncover = async () => {
    if (open) return;
    open = true;
    face.removeAttribute('aria-hidden');
    const K = kit(ctx);
    if (K.reduced || calm()) { cover.dataset.open = ''; return; }
    card.dataset.opening = ''; // the cover leaves through the card's own edge
    K.sound('sound:lift');
    await Promise.all([
      K.done(K.anim(cover, [{ translate: '0 0', rotate: '0deg' }, { translate: '0 -108%', rotate: '-4deg' }], { duration: K.D('morph'), easing: K.E('move'), fill: 'forwards' })),
      K.done(K.anim(face, [{ opacity: 0, translate: `0 ${K.X('cardRise')}px` }, { opacity: 1, translate: '0 0' }], { duration: K.D('enter'), easing: K.E('out') })),
    ]);
    cover.dataset.open = '';
    cover.getAnimations().forEach((a) => a.cancel());
    K.sound('sound:open');
    const band = ctx.h('span', { class: 'ccr-cardturn-sheen', 'aria-hidden': 'true' });
    band.style.background = 'linear-gradient(100deg,transparent 30%,var(--ccr-sheen) 50%,transparent 70%)'; // as the runtime's ring sheen
    card.append(band);
    await K.done(K.anim(band, [{ translate: '-100% 0' }, { translate: '100% 0' }], { duration: K.D('morph'), easing: K.E('move') }));
    band.remove();
    delete card.dataset.opening;
  };
  cover.addEventListener('click', async () => { if ((await ctx.act('commit', {})) === null) uncover(); });
  return {
    verbs: { commit: () => { uncover(); return { quiet: true, value: { value: true, open: true }, target: { part: 'card', index: 0 } }; } },
    moves: { uncover: () => uncover() },
    candidates: () => [{}],
    reveal: () => { uncover(); return [{ part: 'card', index: 0 }]; },
  };
}

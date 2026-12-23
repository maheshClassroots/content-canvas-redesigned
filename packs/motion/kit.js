// packs/motion/kit.js - the shared pieces a component's own moves are built from (ruling M1, 18 Dec 2026).
// A component move changes the component's values (ctx.set: the end state, drawn) and animates the way there.
// Every timing, easing and distance comes from base/tokens.json motion: a component never writes its own.
// Reduced motion: the move sets the end values and plays nothing (the kit's pieces resolve at once).
// Only transforms, opacity and fill animate; every animation ends on the drawn end state (fill: 'backwards'
// at most), so check:reduced-motion holds and a redraw at rest changes nothing.

/** The kit for one move run: kit(ctx) -> { reduced, D, E, X, wait, sound, anim, ... }. */
export function kit(ctx) {
  const M = ((ctx.tokens || {}).motion) || {};
  const pace = ctx.pacing || 1;
  const reduced = !!ctx.reducedMotion || typeof document === 'undefined' || !document.body.animate;
  const D = (k) => ((M.durations || {})[k] ?? 340) / pace;
  const E = (k) => (M.easings || {})[k] || 'ease';
  const X = (k) => (M.distances || {})[k] ?? 10;
  const done = (a) => (a ? a.finished.then(() => {}, () => {}) : Promise.resolve());
  const wait = (ms) => (reduced ? Promise.resolve() : new Promise((r) => setTimeout(r, ms)));
  const sound = (id) => { if (ctx.sound) ctx.sound(id); };

  /** el.animate with the board's pacing already in the timing; null when reduced. */
  function anim(el, frames, o = {}) {
    if (reduced || !el || !el.animate) return null;
    return el.animate(frames, { fill: 'backwards', easing: 'linear', ...o });
  }

  /** The travel curve of the old kit (G6Kit.motion): ease-move sampled, a light back-step, a run-on, an arc of `lift`. */
  function travelFrames(dx, dy, { lift = 0, from = 1, away = false } = {}) {
    const d = Math.hypot(dx, dy) || 1;
    const back = Math.min(X('anticipate') || 6, d * 0.05) / d, over = 0.035;
    const cv = bezier(0.65, 0, 0.35, 1);
    // the apex sits `lift` above the HIGHER end (the motion rule for an arc), not above the straight line between them
    const L = lift ? lift + Math.sign(lift) * Math.abs(dy) / 2 : 0;
    const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 2);
    const fr = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, q = cv(t), p = q - back * bump(t, 0, 0.2) + over * bump(t, 0.62, 1), bend = 4 * q * (1 - q) * L;
      const k = away ? p : 1 - p; // away: from where it is drawn out to (dx, dy); else from (dx, dy) home
      fr.push({ translate: `${(dx * k).toFixed(2)}px ${(dy * k - bend).toFixed(2)}px`, opacity: t < 0.08 ? t / 0.08 * (1 - from) + from : 1, offset: t });
    }
    return { frames: fr, duration: D(d < 300 ? 'morph' : 'draw') };
  }

  return {
    reduced, D, E, X, wait, sound, anim, done,
    /** Travel from an offset (dx, dy) to where the element is drawn, on an arc. */
    arrive(el, dx, dy, { lift = X('arcLift'), delay = 0, appear = true } = {}) {
      const m = travelFrames(dx, dy, { lift, from: appear ? 0 : 1 });
      return done(anim(el, m.frames, { duration: m.duration, delay }));
    },
    /** Travel out from where it is drawn to (dx, dy), on an arc, and stay there (the caller removes the copy). */
    go(el, dx, dy, { lift = X('arcLift'), delay = 0 } = {}) {
      const m = travelFrames(dx, dy, { lift, away: true });
      return done(anim(el, m.frames, { duration: m.duration, delay, fill: 'both' }));
    },
    /** Written in one after another: each rises into place (type-gap apart). */
    typeIn(els, { delay = 0 } = {}) {
      return Promise.all(els.map((el, i) => done(anim(el, [{ opacity: 0, translate: `0 ${X('rise')}px` }, { opacity: 1, translate: '0 0' }],
        { duration: D('enter'), delay: delay + i * D('typeGap'), easing: E('out') }))));
    },
    /** Leave: fade and rise off (the element is removed by the caller). */
    leave(els) {
      return Promise.all(els.map((el) => done(anim(el, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: `0 ${-X('rise')}px` }],
        { duration: D('enter'), easing: E('in'), fill: 'forwards' }))));
    },
    /** A number bounces as it lands: up a lift (1.5 x stressed), a quarter past its place, back. */
    bounce(el, stressed = false) {
      const L = X('lift') * (stressed ? 1.5 : 1);
      return done(anim(el, [{ translate: '0 0' }, { translate: `0 ${-L}px`, offset: 0.35 }, { translate: `0 ${L * 0.25}px`, offset: 0.7 }, { translate: '0 0' }],
        { duration: D('swell'), easing: E('out') }));
    },
    /** Step back for a while (the rest greys while one part is shown), then come back. */
    dim(els, ms) {
      const hold = Math.max(ms, D('enter') * 2);
      return Promise.all(els.map((el) => done(anim(el, [{ opacity: 1 }, { opacity: 0.28, offset: D('fast') / hold }, { opacity: 0.28, offset: 1 - D('enter') / hold }, { opacity: 1 }],
        { duration: hold, easing: E('move') }))));
    },
    /** One element's fill from a colour to its drawn colour. */
    recolour(el, from, { delay = 0 } = {}) {
      const to = getComputedStyle(el).fill;
      if (!from || from === to) return Promise.resolve();
      return done(anim(el, [{ fill: from }, { fill: to }], { duration: D('enter'), delay, easing: E('move') }));
    },
    /** A number travels from one drawn element to another anywhere on the board (even another component's):
     *  a copy in the board's own layer travels AS IT IS (its own size and look) on an arc to where `to` is drawn;
     *  only when it has arrived does it morph into the size and look of what replaces it (`look`, default `to`).
     *  - to is the value itself (default): `to` is held hidden while the copy travels; on arrival the copy grows
     *    into it and they cross-fade.
     *  - wait: true: `to` is a space waiting for the value (a blank). It stays in view until the copy arrives,
     *    then gives way as the copy grows to `look`'s size over it.
     *  - handoff: true (with wait): the grown copy stays a beat and fades while the step brings `look` in
     *    where it stands (enter form fade), so the value never leaves the box. */
    async fly(from, to, { look = to, text, lift = X('arcLift'), wait: holdSpace = false, handoff = false } = {}) {
      if (reduced || !from || !to) return;
      const host = to.closest('.ccr-board') || document.body;
      const hb = host.getBoundingClientRect(), sc = host.offsetWidth ? hb.width / host.offsetWidth : 1;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), cs = getComputedStyle(from), ls = getComputedStyle(look);
      const copy = document.createElement('div');
      copy.textContent = text ?? from.textContent;
      for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'fontVariantNumeric']) copy.style[k] = cs[k];
      if (cs.color === 'rgba(0, 0, 0, 0)' || !from.textContent.trim()) copy.style.color = ls.color;
      Object.assign(copy.style, { position: 'absolute', margin: '0', padding: '0', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', zIndex: '3', pointerEvents: 'none',
        left: `${(a.left + a.width / 2 - hb.left) / sc}px`, top: `${(a.top + a.height / 2 - hb.top) / sc}px`, width: '0', height: '0', overflow: 'visible' });
      copy.dataset.ccrMotion = ''; copy.setAttribute('aria-hidden', 'true');
      host.append(copy);
      const was = to.style.visibility;
      if (!holdSpace) to.style.visibility = 'hidden';
      const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / sc, dy = (b.top + b.height / 2 - (a.top + a.height / 2)) / sc;
      sound('sound:whoosh');
      await this.go(copy, dx, dy, { lift });
      sound('sound:drop');
      // arrived: now it takes the size of what it becomes (and, where that is in view, its look by a cross-fade)
      const k = (parseFloat(ls.fontSize) || 1) / (parseFloat(cs.fontSize) || 1), T = D('fast') + D('enter') / 2;
      const grow = anim(copy, [{ scale: '1' }, { scale: String(k) }], { duration: T, easing: E('out'), fill: 'forwards' });
      if (holdSpace) {
        const gone = anim(to, [{ opacity: 1 }, { opacity: 0 }], { duration: T, easing: E('out'), fill: 'forwards' });
        await Promise.all([done(grow), done(gone)]);
        to.style.visibility = 'hidden'; if (gone) gone.cancel();
        if (!handoff) { copy.remove(); to.style.visibility = was; return; }
        // the step brings the value in where it stands now: the copy fades as it comes, then steps aside
        const fade = anim(copy, [{ opacity: 1 }, { opacity: 0 }], { duration: D('enter'), easing: E('in'), fill: 'forwards' });
        done(fade).then(() => { copy.remove(); to.style.visibility = was; });
        return;
      }
      to.style.visibility = was;
      const show = anim(to, [{ opacity: 0 }, { opacity: 1 }], { duration: T, easing: E('out') });
      const fade = anim(copy, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: T, easing: E('out'), fill: 'forwards' });
      await Promise.all([done(grow), done(show), done(fade)]);
      copy.remove();
    },
    /** A copy of what was drawn, laid over the new drawing and faded away (what changed cross-fades; the rest holds). */
    fadeOver(copy, { delay = 0 } = {}) {
      if (!copy) return Promise.resolve();
      copy.setAttribute('data-ccr-motion', '');
      copy.setAttribute('aria-hidden', 'true');
      copy.style.pointerEvents = 'none';
      const a = anim(copy, [{ opacity: 1 }, { opacity: 0 }], { duration: D('enter'), delay, easing: E('in'), fill: 'forwards' });
      return done(a).then(() => copy.remove());
    },
  };
}

/** A cubic-bezier as a function of t (Newton on x). */
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const dx = f(x1, x2, t) - x;
      const d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(dx) < 1e-5 || !d) break;
      t = Math.min(1, Math.max(0, t - dx / d));
    }
    return f(y1, y2, t);
  };
}

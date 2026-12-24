/* stage - the one kit of the second review's applets (G07P1C08ST5J1, 2026-12-03): a drawing layer, math lines whose terms
   glide, copy, cross the equals sign and flip, a footer question with Content Canvas answer options, and a tap on the
   picture. Tokens only; states are Content Canvas's own. All places are board units (924 x 519.75). Copy law: hyphens only. */
(function (w) {
  'use strict';
  var C = w.ContentCanvas, NS = 'http://www.w3.org/2000/svg', board = document.querySelector('.cc-board');
  var THUMB = /[?&]thumb=1\b/.test(location.search), VOICE_MS = 700, GREEN_MS = 1500, FINGER_MS = 900;
  var S = { THUMB: THUMB };
  var css = document.createElement('style');
  css.textContent = [
    '.st-layer{position:absolute;inset:0;width:924px;height:519.75px;overflow:visible}',   // canvas-check: allow the board-sized layer
    '.st-html{pointer-events:none}',
    '.st-t{position:absolute;left:0;top:0;white-space:nowrap;line-height:1.1;font-size:var(--cc-body-size);font-weight:var(--cc-w-control);color:var(--cc-ink)}',
    '.st-t[data-size=label]{font-size:var(--cc-label)}',
    '.st-t[data-size=statement]{font-size:var(--cc-statement)}',
    '.st-t[data-hue]{color:var(--cc-text)}',
    '.st-t[data-quiet]{color:var(--cc-muted)}',
    '.st-t .cc-fraction{font-size:inherit}',
    '.st-hl{position:absolute;left:0;top:0;border-radius:var(--cc-r-chip);background:var(--cc-highlight)}',
    '.st-surface{position:absolute;left:0;top:0;padding:0;border-radius:var(--cc-r-row)}',
    '.st-gold.cc-surface{background:var(--cc-highlight);color:var(--cc-ink)}', '.st-no.cc-surface.cc-surface{background:var(--cc-wrong-tint)}', '.st-yes.cc-surface.cc-surface{background:var(--cc-correct-tint)}',
    '.st-ask{position:absolute;left:0;top:0;width:500px;display:flex;flex-direction:column;align-items:center;row-gap:var(--cc-gap-tight)}',   // canvas-check: allow the footer's width, the board's own
    '.st-q{font-size:var(--cc-body-size);font-weight:var(--cc-w-control);color:var(--cc-ink);text-align:center;line-height:1.2;max-width:480px;text-wrap:balance}',
    '.st-q .cc-fraction,.st-opts .cc-fraction{font-size:var(--cc-label);margin:0 .15em}',
    '.st-opts{display:flex;justify-content:center;column-gap:var(--cc-gap-inner);pointer-events:auto}',
    '.st-opts .cc-choice{width:100%;justify-self:stretch;white-space:nowrap;padding:var(--cc-gap-tight) var(--cc-gap-inner)}',
    '.st-opts[data-off]{pointer-events:none}', '.st-opts .cc-outcome{display:none}', '.st-opts .cc-choice-row{width:100%;grid-template-columns:minmax(0,1fr)}',
    '.st-tap{position:absolute;left:0;top:0;pointer-events:auto;background:transparent;border:0;border-radius:var(--cc-r-row);cursor:pointer}',
    '.st-ink{stroke:var(--cc-ink);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.st-line{stroke:var(--cc-ink);stroke-width:2}',
    '.st-dash{stroke:var(--cc-ink);stroke-width:2;stroke-dasharray:6 5;fill:none}',
    '.st-edge{stroke:var(--cc-ink);stroke-width:2;fill:none}',
    '.st-face{fill:var(--cc-fill);stroke:none}', '.st-face2{fill:var(--cc-fill2);stroke:none}', '.st-base{fill:var(--cc-base);stroke:none}',
    '.st-empty{fill:var(--cc-line);stroke:none}', '.st-paper{fill:var(--cc-surface);stroke:none}', '.st-dark{fill:var(--cc-ink);stroke:none}',
    '.st-muted{fill:var(--cc-muted);stroke:none}'
  ].join('\n');
  document.head.appendChild(css);

  function api() { return w.AppAPI; }
  function reduced() { return THUMB || (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function ms(name) { var v = getComputedStyle(board).getPropertyValue(name).trim(); return /ms$/.test(v) ? parseFloat(v) : parseFloat(v) * 1000 || 0; }
  function ease() { return getComputedStyle(board).getPropertyValue('--cc-ease-move').trim() || 'ease-in-out'; }
  function run(el, frames, d) { if (reduced() || !el.animate) return Promise.resolve(); return el.animate(frames, { duration: d || ms('--cc-morph'), easing: ease(), fill: 'backwards' }).finished.then(function () {}, function () {}); } // canvas-check: allow a kit move, token lengths
  function wait(d) { return THUMB ? Promise.resolve() : new Promise(function (r) { api().later(r, d); }); }
  function seq() { return [].slice.call(arguments).reduce(function (p, f) { return p.then(function () { return f && f(); }); }, Promise.resolve()); }
  function all(a) { return Promise.all(a); }
  function list(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  function sound(n) { if (!THUMB && C.sfx) try { C.sfx.play(n); } catch (e) {} }
  Object.assign(S, { run: run, wait: wait, seq: seq, all: all, ms: ms, sound: sound });

  // ---------- pictures (SVG) ----------
  function el(tag, at, parent) { var e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(function (k) { if (at[k] != null) e.setAttribute(k, at[k]); }); (parent || S.svg).appendChild(e); return e; }
  function g(parent, at) { return el('g', at || {}, parent); }
  function hide(x) { list(x).forEach(function (e) { e.style.display = 'none'; }); return x; }
  function show(x, still) { return all(list(x).map(function (e) { var was = e.style.display === 'none'; e.style.display = ''; return was && !still ? run(e, [{ opacity: 0 }, { opacity: 1 }], ms('--cc-enter')) : null; })); }
  function gone(x) { return all(list(x).filter(function (e) { return e.style.display !== 'none'; }).map(function (e) { return run(e, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-enter')).then(function () { e.style.display = 'none'; }); })); }
  // moves an SVG group to a place, from where it stands (translate only)
  function slide(e, x, y, d) { var f = e.stAt || [0, 0]; e.stAt = [x, y]; e.setAttribute('transform', 'translate(' + x + ',' + y + ')'); return run(e, [{ translate: (f[0] - x) + 'px ' + (f[1] - y) + 'px' }, { translate: '0px 0px' }], d); }
  // a brace: across (from a to b at y, opening up or down) or down the side (dir 'right')
  function brace(a, b, at, dir, parent) {
    var d, m = (a + b) / 2, k = dir === 'up' ? -1 : 1;
    if (dir === 'right') d = 'M' + at + ' ' + a + ' q8 0 8 8 V' + (m - 8) + ' q0 8 8 8 q-8 0 -8 8 V' + (b - 8) + ' q0 8 -8 8';
    else d = 'M' + a + ' ' + at + ' q0 ' + 8 * k + ' 8 ' + 8 * k + ' H' + (m - 8) + ' q8 0 8 ' + 8 * k + ' q0 ' + -8 * k + ' 8 ' + -8 * k + ' H' + (b - 8) + ' q8 0 8 ' + -8 * k;
    return el('path', { d: d, 'class': 'st-ink' }, parent);
  }
  // the camera: the scene close up on a place, then back to the whole scene (the picture only, never a quantity)
  S.zoom = function (e, k, x, y) { e.dataset.ccScale = ''; e.style.transformOrigin = '0 0'; e.style.scale = String(k); e.style.translate = (462 - k * x) + 'px ' + (230 - k * y) + 'px'; }; // canvas-check: allow the camera's close-up of the story (H22)
  S.unzoom = function (e) { var a = e.style.scale, b = e.style.translate; e.style.scale = ''; e.style.translate = ''; delete e.dataset.ccScale; return run(e, [{ scale: a, translate: b }, { scale: '1', translate: '0px 0px' }], 2 * ms('--cc-draw')); };
  S.wobble = function (e) { return run(e, [-0, -8, 8, -5, 0].map(function (d) { return { translate: d + 'px' }; })); };
  Object.assign(S, { el: el, g: g, hide: hide, show: show, gone: gone, slide: slide, brace: brace });

  // ---------- math lines: each term is its own element, so it can glide, be copied, cross over and flip ----------
  function rich(e, text) {
    e.textContent = '';
    String(text).split(/(\d+\/\d+)/).forEach(function (p) {
      var m = /^(\d+)\/(\d+)$/.exec(p);
      if (m) { var f = document.createElement('span'); f.className = 'cc-fraction'; [m[1], m[2]].forEach(function (n) { var s = document.createElement('span'); s.textContent = n; f.appendChild(s); }); e.appendChild(f); }
      else if (p) e.appendChild(document.createTextNode(p));
    });
  }
  S.rich = rich;
  function Tok(id, text, o) {
    var e = document.createElement('span'); e.className = 'st-t'; e.dataset.ccKind = 'text'; if (o.size) e.dataset.size = o.size; if (o.hue) e.dataset.hue = o.hue;
    rich(e, text); S.html.appendChild(e);
    return { id: id, el: e, text: String(text), x: 0, y: 0, hue: o.hue, size: o.size };
  }
  function put(t, x, y) { t.x = x; t.y = y; t.el.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
  function box(t) { return { x: t.x, y: t.y, w: t.el.offsetWidth, h: t.el.offsetHeight }; }
  // o: x, y (its middle line), align 'center' | 'left' | 'right' | 'eq' (the "=" sits at x), size, hue, gap
  function Line(o) { this.o = Object.assign({ align: 'center', gap: 8 }, o); this.t = []; this.marks = []; S.lines.push(this); }
  Line.prototype = {
    tok: function (id) { return this.t.filter(function (t) { return t.id === id; })[0]; },
    places: function () {
      var o = this.o, x = 0, self = this, out = this.t.map(function (t, i) { var p = { t: t, x: x, w: t.el.offsetWidth, h: t.el.offsetHeight }; x += p.w + (i < self.t.length - 1 ? (t.tight ? 0 : o.gap) : 0); return p; });
      var eq = out.filter(function (p) { return p.t.id === 'eq'; })[0];
      var x0 = o.align === 'left' ? o.x : o.align === 'right' ? o.x - x : o.align === 'eq' && eq ? o.x - eq.x - eq.w / 2 : o.x - x / 2;
      out.forEach(function (p) { p.x += x0; p.y = o.y - p.h / 2; }); return out;
    },
    // every term to its place; from: {id: a term or {x,y}} - that term comes from there
    flow: function (from, still, d) {
      from = from || {}; var p = all(this.places().map(function (q) {
        var t = q.t, was = t.placed ? { x: t.x, y: t.y } : null, src = from[t.id]; put(t, q.x, q.y); t.placed = true;
        if (still) return null;
        if (src) { var b = src.el ? box(src) : src; was = { x: b.x + (b.w ? (b.w - q.w) / 2 : 0), y: b.y + (b.h ? (b.h - q.h) / 2 : 0) }; }
        if (was) return was.x === q.x && was.y === q.y ? null : run(t.el, [{ translate: (was.x - q.x) + 'px ' + (was.y - q.y) + 'px' }, { translate: '0px 0px' }], d);
        return run(t.el, [{ opacity: 0 }, { opacity: 1 }], ms('--cc-enter'));
      }));
      this.marks.forEach(function (m) { m.fit(); }); return p;
    },
    // terms: [id, text, opts]; opts.from a term to come from, opts.hue; at: index to insert at
    add: function (terms, o) {
      o = o || {}; var self = this, from = {}, at = o.at == null ? this.t.length : o.at;
      terms.forEach(function (a) { var q = a[2] || {}, t = Tok(a[0], a[1], { size: self.o.size, hue: q.hue || self.o.hue }); t.tight = q.tight; if (q.from) from[a[0]] = q.from; self.t.splice(at++, 0, t); });
      if (Object.keys(from).length) sound('whoosh'); else if (!o.still) sound('tick');
      return this.flow(from, o.still, o.d);
    },
    order: function (ids) { var self = this; this.t = ids.map(function (i) { return self.tok(i); }); sound('whoosh'); return this.flow(null, false, ms('--cc-draw')); },
    drop: function (ids) { var self = this, d = list(ids).map(function (i) { return self.tok(i); }).filter(Boolean); this.t = this.t.filter(function (t) { return d.indexOf(t) < 0; }); return all(d.map(function (t) { return run(t.el, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-fast')).then(function () { t.el.remove(); }); })).then(function () { return self.flow(); }); },
    // a term is rewritten where it stands; turn: it turns half a turn into its new form (the flip, the sign)
    swap: function (id, text, turn) {
      var t = this.tok(id), self = this, mid = box(t); t.text = String(text); rich(t.el, text); sound(turn ? 'flip' : 'tick');
      var p = this.flow(); void mid;
      return all([p, turn ? run(t.el, [{ rotate: '-180deg' }, { rotate: '0deg' }], ms('--cc-draw')) : run(t.el, [{ opacity: 0 }, { opacity: 1 }], ms('--cc-enter'))]).then(function () { return self; });
    },
    union: function (ids) { var b = (ids ? list(ids).map(this.tok, this) : this.t).map(box); var x = Math.min.apply(null, b.map(function (q) { return q.x; })), y = Math.min.apply(null, b.map(function (q) { return q.y; })), r = Math.max.apply(null, b.map(function (q) { return q.x + q.w; })), d = Math.max.apply(null, b.map(function (q) { return q.y + q.h; })); return { x: x, y: y, w: r - x, h: d - y }; },
    backing: function (cls, ids, px, py) {
      var self = this, e = document.createElement('div'); e.className = cls; S.html.insertBefore(e, S.html.firstChild);
      var m = { el: e, fit: function () { if (ids && list(ids).some(function (i) { return !self.tok(i); })) return; var u = self.union(ids); e.style.width = u.w + 2 * px + 'px'; e.style.height = u.h + 2 * py + 'px'; e.style.transform = 'translate(' + (u.x - px) + 'px,' + (u.y - py) + 'px)'; } };
      m.fit(); this.marks.push(m); run(e, [{ opacity: 0 }, { opacity: 1 }], ms('--cc-enter')); return m;
    },
    // gold behind what Max is naming now: one highlight on the board at a time
    hl: function (ids) { S.unhl(); var m = this.backing('st-hl', ids, 5, 3); S.lit.push([this, m]); sound('tick'); return Promise.resolve(); },
    judge: function (state) { var m = this.backing('cc-surface st-surface', null, 16, 6); m.el.dataset.ccKind = 'surface'; m.el.classList.add(state === 'wrong' ? 'st-no' : 'st-yes'); C.setState(m.el, state); sound(state === 'correct' ? 'right' : 'wrong'); return m; },
    surface: function (cls, px, py) { var m = this.backing('cc-surface st-surface ' + (cls || ''), null, px, py); m.el.dataset.ccKind = 'surface'; return m; },
    move: function (o) { Object.assign(this.o, o); return this.flow(); },
    quiet: function (on) { this.t.forEach(function (t) { if (on === false) delete t.el.dataset.quiet; else t.el.dataset.quiet = ''; }); return Promise.resolve(); },
    leave: function () { var self = this; S.lines = S.lines.filter(function (l) { return l !== self; }); return all(this.t.map(function (t) { return t.el; }).concat(this.marks.map(function (m) { return m.el; })).map(function (e) { return run(e, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-enter')).then(function () { e.remove(); }); })); }
  };
  S.line = function (o, terms, still) { var l = new Line(o); if (terms) l.ready = l.add(typeof terms === 'string' ? [['t', terms]] : terms, { still: still }); return l; };
  S.unhl = function () { S.lit.forEach(function (q) { var l = q[0], m = q[1]; l.marks = l.marks.filter(function (x) { return x !== m; }); run(m.el, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-enter')).then(function () { m.el.remove(); }); }); S.lit = []; return Promise.resolve(); };

  // ---------- the working moves every problem shares ----------
  // the line above is copied down whole: each term comes from its own term above
  S.copyDown = function (from, o) { var l = new Line(Object.assign({}, from.o, o)); from.quiet(); l.ready = l.add(from.t.map(function (t) { return [t.id, t.text, { from: t, hue: t.hue }]; })); return l; };
  // "f × T = A" becomes "T = A ÷ f": f is lit, crosses the equals sign, and its × turns into ÷
  S.crossOver = function (from, o) { var l = S.copyDown(from, o); return l.ready.then(function () { return S.crossIn(l); }); };
  S.crossIn = function (l) {
    return seq( function () { return l.hl(['x', 'f']); }, function () { return wait(500); }, function () {
      S.unhl(); var after = ['T', 'eq', 'A'].concat(l.tok('u') ? ['u'] : []).concat(['x', 'f']); l.o.align = 'eq';
      return all([l.order(after), l.swap('x', '÷', true)]);
    }, function () { return l.hl(['x', 'f']); }).then(function () { return l; });
  };
  // "÷ f" is lit and a copy of it comes down into the next line, after a copy of the amount
  S.liftDown = function (from, o) {
    var l = new Line(Object.assign({}, from.o, o));
    return seq(function () { return from.hl(['x', 'f']); }, function () { return wait(400); }, function () {
      return l.add(['eq', 'A'].concat(from.tok('u') ? ['u'] : []).concat(['x', 'f']).map(function (i) { var t = from.tok(i); return [i, t.text, { from: t, hue: t.hue }]; }), { d: ms('--cc-draw') });
    }, function () { from.quiet(); return l.hl(['x', 'f']); }).then(function () { return l; });
  };
  // the copy flips: the fraction turns over and ÷ turns into ×
  S.flip = function (l, f) { return all([l.swap('f', f, true), l.swap('x', '×', true)]); };

  // ---------- the footer question with its options; the tap on the picture ----------
  function finger(t, o) { try { return C.tapHint(t, o); } catch (e) { return null; } }
  function stopHints() { board.querySelectorAll('.cc-hint').forEach(function (h) { if (h.ccStop) h.ccStop(); }); }
  function say(path) { return api().getDialogue(path); }
  function offer(st) {
    var G = st.gate, a = S.ask = { id: st.id, host: {}, opt: {}, busy: false, solved: false };
    a.el = document.createElement('div'); a.el.className = 'st-ask'; a.el.style.transform = 'translate(' + ((G.cx || 462) - 250) + 'px,' + G.y + 'px)';
    if (G.q) { var q = document.createElement('div'); q.className = 'st-q'; q.dataset.ccKind = 'text'; rich(q, G.q); a.el.appendChild(q); }
    var row = a.row = document.createElement('div'); row.className = 'st-opts'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'answer options'); a.el.appendChild(row); row.dataset.off = '';
    G.opts.forEach(function (o) {
      var h = document.createElement('div'); row.appendChild(h); a.host[o[0]] = h;
      var c = a.opt[o[0]] = C.createComponent(h, { type: 'control', variant: 'option', values: { label: o[1], badge: 'none' } });
      var draw = function () { var b = h.querySelector('.cc-button'); if (b) b.style.width = '100%'; if (b && /\d\/\d/.test(o[1]) && !b.querySelector('.cc-fraction')) { rich(b, o[1]); b.setAttribute('aria-label', o[1].replace(/(\d+)\/(\d+)/g, '$1 over $2')); } };
      draw(); var set = c.setState; c.setState = function () { var r = set.apply(c, arguments); draw(); return r; };
      h.addEventListener('click', function () { if (row.hasAttribute('data-off') || a.solved || a.busy || (a.out || {})[o[0]]) return; w.__appletBridge.choose({ id: o[0] }); });
    });
    S.html.appendChild(a.el);
    var wmax = Math.max.apply(null, Object.keys(a.host).map(function (k) { var b = a.host[k].querySelector('.cc-button'); b.style.width = 'max-content'; var n = b.offsetWidth; b.style.width = '100%'; return n; }));
    Object.keys(a.host).forEach(function (k) { a.host[k].style.width = wmax + 6 + 'px'; });
    if (THUMB) return;
    a.el.style.visibility = 'hidden';
    api().until('speech').then(function () { if (S.ask !== a || a.solved) return; a.el.style.visibility = ''; run(a.el, [{ opacity: 0 }, { opacity: 1 }], ms('--cc-enter')); delete row.dataset.off; });
  }
  function closeAsk(a) { if (S.ask === a) S.ask = null; stopHints(); return run(a.el, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-enter')).then(function () { a.el.remove(); }); }
  function choose(args, source, state) {
    var st = S.steps[state.stepIndex], a = S.ask, G = st && st.gate; stopHints();
    if (!G || !G.opts || !a || !a.opt[args.id]) return { ok: false, error: { message: 'no option ' + args.id + ' now' } };
    a.el.style.visibility = '';
    if (G.ungraded || args.id === G.right) {
      a.solved = true; a.row.dataset.off = '';
      var own = source !== 'ai' && !state.attempts[st.id] && !state.guided[st.id], next = S.steps[state.stepIndex + 1], gd = say('guide');
      if (G.ungraded) { if (next && G.replies) gd.steps[next.id] = G.replies[args.id]; }
      else if (own && next && S.base[next.id] && !next.gate) gd.steps[next.id] = ['Yes!', 'Nice.', 'Good.'][(S.praised++) % 3] + ' ' + S.base[next.id];
      var land = function () { a.opt[args.id].setState(G.ungraded ? 'selected' : 'correct'); if (!G.ungraded) sound('right'); S.clearing = wait(GREEN_MS).then(function () { return closeAsk(a); }); };
      if (source === 'ai' && !S.pointed) { var f = finger(a.host[args.id].querySelector('.cc-button'), { reveal: true }); return { ok: true, result: { stepDone: true }, playing: wait(FINGER_MS).then(function () { if (f && f.stop) f.stop(); land(); }) }; }
      S.pointed = false; land(); return { ok: true, result: { stepDone: true } };
    }
    var o = G.opts.filter(function (x) { return x[0] === args.id; })[0], wr = say('guide.wrong');
    a.busy = true; a.row.dataset.off = ''; a.out = a.out || {}; var again = a.out[args.id]; a.out[args.id] = true;
    a.opt[args.id].setState('wrong'); sound('wrong');
    if (wr) wr[st.id] = { tiers: [again ? G.hint : o[2]] };
    api().until('speech').then(function () { a.busy = false; if (a.solved) return; a.opt[args.id].setState('disabled'); if (!state.guided[st.id] || state.attempts[st.id] <= 3) delete a.row.dataset.off; });
    return { ok: false, error: { message: 'not that one' } };
  }
  // a tap on the picture: targets {id: {box: function -> {x,y,w,h}}}; G.need how many right taps
  function tapOn(st) {
    var G = st.gate; S.taps = {}; G.left = {};
    G.targets().forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'st-tap'; b.dataset.ccKind = 'control'; b.setAttribute('aria-label', t.label); b.style.width = t.w + 'px'; b.style.height = t.h + 'px'; b.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px)';
      b.addEventListener('click', function () { if (S.taps[t.id]) w.__appletBridge.tap({ id: t.id }); }); S.html.appendChild(b); S.taps[t.id] = b;
    });
  }
  function tap(args, source, state) {
    var st = S.steps[state.stepIndex], G = st && st.gate, b = S.taps && S.taps[args.id]; stopHints();
    if (!G || !G.targets || !b) return { ok: false, error: { message: 'nothing to tap there now' } };
    var go = function () { b.remove(); delete S.taps[args.id]; sound('tap'); return G.onTap(args.id); }, f = source === 'ai' ? finger(b) : null, rest = Object.keys(S.taps).length - 1;
    return { ok: true, result: rest ? {} : { stepDone: true }, playing: source === 'ai' ? wait(FINGER_MS).then(function () { if (f && f.stop) f.stop(); return go(); }) : go() };
  }

  // ---------- the applet: steps [{id, say, do, gate, trope, voicedBy}] on the shared shell ----------
  var chain = Promise.resolve();
  function cue(st, i) {
    return function () {
      if (st.gate && st.gate.opts) { if (st.do) chain = chain.then(st.do); var ready = S.clearing && !THUMB ? S.clearing : null; S.ready = ready; if (S.ask && S.ask.solved) { var old = S.ask; S.ask = null; run(old.el, [{ opacity: 1 }, { opacity: 0 }], ms('--cc-fast')).then(function () { old.el.remove(); }); } offer(st); return; }
      if (THUMB && S.ask) { S.ask.el.remove(); S.ask = null; }
      if (st.gate) { chain = chain.then(function () { return st.do && st.do(); }).then(function () { tapOn(st); }).catch(fail(st)); return; }
      if (THUMB && S.ask) { S.ask.el.remove(); S.ask = null; }
      if (!st.do) return;
      var v = i === 0 || THUMB ? Promise.resolve() : wait(VOICE_MS);
      chain = all([chain, v]).then(function () { return st.do(); }).catch(fail(st));
    };
  }
  function fail(st) { return function (e) { if (w.console) console.error('[stage] ' + st.id + ': ' + (e && e.stack || e)); }; }
  function build() {
    S.lines = []; S.lit = []; S.ask = null; S.taps = {}; S.praised = 0; chain = Promise.resolve();
    S.root = document.createElement('div'); S.root.className = 'st-layer'; S.root.setAttribute('data-focal', ''); board.appendChild(S.root);
    S.svg = document.createElementNS(NS, 'svg'); S.svg.setAttribute('class', 'st-layer'); S.svg.setAttribute('viewBox', '0 0 924 519.75'); S.svg.setAttribute('role', 'img'); S.svg.setAttribute('aria-label', S.spec.picture || S.spec.concept); S.root.appendChild(S.svg);
    S.html = document.createElement('div'); S.html.className = 'st-layer st-html'; S.root.appendChild(S.html);
    S.spec.scene();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { S.lines.forEach(function (l) { l.flow(null, true); }); });
  }
  S.app = function (spec) {
    S.spec = spec; S.steps = spec.steps; S.base = {}; spec.steps.forEach(function (s) { S.base[s.id] = s.say; });
    var steps = spec.steps.map(function (st, i) {
      var o = { id: st.id, kind: st.trope ? 'trope' : st.gate ? 'gesture' : 'speech', cue: cue(st, i), cueText: st.board || st.say || '' };
      if (st.trope) { o.trope = st.trope; o.hold = st.hold || 'speech'; }
      if (st.voicedBy) o.voicedBy = st.voicedBy;
      if (st.gate && st.gate.opts) {
        o.action = 'choose'; o.auto = function () { return { id: st.gate.right || st.gate.auto }; };
        if (st.gate.ungraded) o.ungraded = true; else o.expected = function () { return { action: 'choose', args: { id: st.gate.right }, value: st.gate.right, reason: st.gate.guided }; };
        o.reveal = function () { var s = api().state(); if (s.attempts[st.id] && S.ask && !S.revealedGuided) { S.revealedGuided = true; return null; } S.revealedGuided = false; S.pointed = true; return S.ask ? finger(S.ask.host[st.gate.right || st.gate.auto].querySelector('.cc-button'), { reveal: true }) : null; };
      } else if (st.gate) {
        var first = function () { return Object.keys(S.taps)[0]; };
        o.action = 'tap'; o.auto = function () { return { id: first() }; }; o.expected = function () { var f = first(); return f ? { action: 'tap', args: { id: f }, value: f, reason: st.say } : null; };
        o.hint = function () { var f = first(); return f ? finger(S.taps[f]) : null; };
      }
      return o;
    });
    var actions = {};
    if (spec.steps.some(function (s) { return s.gate && s.gate.opts; })) actions.choose = { description: 'Tap an answer option on the board', args: { id: 'string' }, handler: choose };
    if (spec.steps.some(function (s) { return s.gate && s.gate.targets; })) actions.tap = { description: 'Tap the part of the picture Max asks for', args: { id: 'string' }, handler: tap };
    w.MiniShell.create({
      appId: (w.APP_CONFIG || {}).appId, concept: spec.concept, goalKind: 'section', goal: spec.goal, steps: steps, actions: actions,
      init: build, reset: function () { if (S.root) S.root.remove(); build(); },
      values: function () { return { lines: (S.lines || []).map(function (l) { return l.t.map(function (t) { return t.text; }).join(' '); }).join(' | ') }; },
      scene: function () { return { inventory: spec.inventory || [{ id: 'picture', label: spec.picture || spec.concept, kind: 'figure' }], facts: spec.facts || {} }; }
    });
  };
  // a weight of the font that arrives late changes the terms' widths: the lines take their places again
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { (S.lines || []).forEach(function (l) { l.flow(null, true); }); });
  w.Stage = S;
})(window);

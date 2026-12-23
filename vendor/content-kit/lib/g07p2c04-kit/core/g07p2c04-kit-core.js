/* g07p2c04-kit-core.js - the G07P2C04 chapter kit's shared core (D211, D212). Copy law: hyphens only.

   Every piece of the kit is defined here once and played the same way:

   G7Kit.define(name, spec)        spec = { title, what, params, presets, create(host, v, api) }
     params                        { key: {type, default, min, max, values, maxLength, label, when(v)} }
                                   types: integer, number, decimal (a string of digits with at most one point),
                                   enum (values), bool, string. `when` says whether the parameter applies for these values.
     presets                       [{ label, values }]: the chapter's own examples
     create(host, v, api)          draws the piece in host (inside a mounted .cc-board) and returns
                                   { stages: [{ id, name, pause, run }] } built from v. run() is async and resolves at rest.
                                   pause: true marks a recommended pause point (kit-stages.v1).

   G7Kit.create(name, host, values) -> piece
     checks every value against params BEFORE drawing (as Content Canvas checks a component's values), then draws.
     piece.stages()                [{ id, name, pause }]
     piece.next()                  plays the next stage; resolves at rest with its id (null at the end)
     piece.playTo(id)              plays up to and including that stage
     piece.play({ pauseAt })       plays on, resting after each stage named in pauseAt; resolves with where it rested
     piece.reset()                 redraws from the same values, at the start
     piece.stop()                  play and playTo rest after the stage in hand (never mid-stage)
     piece.destroy()               this piece is finished with (its host is being redrawn): any stage still running
                                   ends quietly and nothing more plays. Creating a new piece on the same host does
                                   this for the old one.
     piece.at()                    the id of the last stage played (null before the first)
     Each stage announces itself on host: CustomEvent 'kit:stage', detail { kit, stage, name, index, phase: 'start'|'rest' }.

   Nothing here sets a colour, size, timing, easing or sound: those are Content Canvas's (tokens, stage moves, sfx).
   The kit never judges a learner's answer: a gesture raises cc:act and the applet decides (Content Canvas IR05). */
(function (w) {
  'use strict';
  var CC = w.ContentCanvas;
  if (!CC) throw Error('g07p2c04-kit-core: load Content Canvas (2.4.0 or later) first');

  function still() { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /* a --cc-* token read as a number: ms for times, px for lengths */
  function tok(node, name) {
    var v = getComputedStyle(node).getPropertyValue(name).trim();
    return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : parseFloat(v) || 0;
  }
  /* a wait, on the shell's pause-aware timer when there is one (journey-kit AppAPI.later) */
  function wait(ms) {
    if (still() || !(ms > 0)) return Promise.resolve();
    var later = w.AppAPI && w.AppAPI.later;
    return new Promise(function (r) { if (later) later(r, ms); else setTimeout(r, ms); });
  }
  function snd(name, arg) { if (still()) return; try { CC.sfx.play(name, arg); } catch (e) { /* a missing sound never stops a move */ } }

  var DEC = /^\d{1,7}(\.\d{1,6})?$/;
  function check(name, params, values) {
    var v = {}, k, p, x;
    values = values || {};
    for (k in params) { p = params[k]; v[k] = values[k] !== undefined && values[k] !== '' ? values[k] : p.default; }
    for (k in params) {
      p = params[k];
      if (p.when && !p.when(v)) continue;
      x = v[k];
      var bad = function (why) { throw Error(name + ': ' + (p.label || k) + ' ' + why); };
      if (p.type === 'integer' || p.type === 'number') {
        x = Number(x);
        if (!Number.isFinite(x)) bad('must be a number');
        if (p.type === 'integer' && !Number.isInteger(x)) bad('must be a whole number');
        if (p.min !== undefined && x < p.min) bad('must be at least ' + p.min);
        if (p.max !== undefined && x > p.max) bad('must be at most ' + p.max);
        v[k] = x;
      } else if (p.type === 'decimal') {
        x = String(x).trim();
        if (!DEC.test(x)) bad('must be digits with at most one point (up to 7 before it and 6 after)');
        if (p.positive && !/[1-9]/.test(x)) bad('must be more than 0');
        v[k] = x;
      } else if (p.type === 'enum') {
        if (p.values.indexOf(x) < 0) bad('must be one of ' + p.values.join(', '));
      } else if (p.type === 'bool') {
        v[k] = x === true || x === 'true';
      } else if (p.type === 'string') {
        x = String(x); if (x.length > (p.maxLength || 40)) bad('is too long'); v[k] = x;
      }
    }
    if (pieces[name].validate) pieces[name].validate(v);
    return v;
  }

  var pieces = {};
  function define(name, spec) { pieces[name] = spec; return spec; }

  function create(name, host, values) {
    var spec = pieces[name];
    if (!spec) throw Error('g07p2c04-kit: no piece called ' + name);
    var v = check(name, spec.params, values);       // refuses before anything is drawn
    var built, i, gen = 0, stopping = false, dead = false, cut = null;
    /* review (handoff): a stage whose board is redrawn or destroyed may never settle (an animation on a part no longer on
       the page never finishes), so each stage also races a cut that a reset or destroy fires */
    function newCut() { var c = {}; c.p = new Promise(function (r) { c.fire = r; }); return c; }
    function fireCut() { if (cut) cut.fire(); cut = newCut(); }
    function draw() {
      fireCut();
      gen += 1;
      host.replaceChildren();
      host.dataset.g7kit = name;
      built = spec.create(host, v, api);
      i = 0;
    }
    function emit(s, idx, phase) {
      host.dispatchEvent(new CustomEvent('kit:stage', { bubbles: true, detail: { kit: name, stage: s.id, name: s.name, index: idx, phase: phase } }));
    }
    var piece = {
      name: name, values: v,
      stages: function () { return built.stages.map(function (s) { return { id: s.id, name: s.name, pause: !!s.pause, learner: !!s.learner }; }); },
      at: function () { return i ? built.stages[i - 1].id : null; },
      next: function () {
        if (dead || i >= built.stages.length) return Promise.resolve(null);
        var s = built.stages[i], idx = i, g = gen;
        i += 1;
        emit(s, idx, 'start');
        /* a stage started before a reset or destroy ends quietly: its board has gone, so its result means nothing */
        var c = cut;
        return Promise.race([Promise.resolve().then(function () { return s.run(); }), c.p]).then(
          function () { if (g !== gen || dead) return null; emit(s, idx, 'rest'); return s.id; },
          function (e) { if (g !== gen || dead) return null; throw e; });
      },
      /* playTo and play rest early when stop() is called: after the stage in hand, never in the middle of one */
      playTo: function (id) {
        var self = this, g = gen;
        if (!built.stages.some(function (s) { return s.id === id; })) return Promise.reject(Error(name + ': no stage ' + id));
        function step() {
          if (stopping || dead || g !== gen) { stopping = false; return Promise.resolve(self.at()); }
          return self.next().then(function (done) { return done === id || done === null ? done : step(); });
        }
        return step();
      },
      /* a learner stage (learner: true, 0.3.0, k35) hands the board to the learner: play always rests after it, so the
         learner gets their turn (drag the cards, tap a cell) before the board goes on; next() or playTo() go on */
      play: function (o) {
        var self = this, at = (o && o.pauseAt) || [], g = gen;
        function learnerAt(id) { return built.stages.some(function (s) { return s.id === id && s.learner; }); }
        function step() {
          if (stopping || dead || g !== gen) { stopping = false; return Promise.resolve(self.at()); }
          return self.next().then(function (done) { return done === null || at.indexOf(done) >= 0 || learnerAt(done) ? done : step(); });
        }
        return step();
      },
      stop: function () { stopping = true; return piece; },
      reset: function () { stopping = false; draw(); return piece; },
      destroy: function () { dead = true; gen += 1; fireCut(); return piece; }
    };
    var api = { CC: CC, tok: tok, wait: wait, snd: snd, still: still };
    /* review (handoff): one piece per board. A new piece on a host finishes the one before it, so a stage of the old
       piece still running ends quietly instead of acting on parts the new piece has replaced */
    if (host.g7kPiece && host.g7kPiece !== piece) host.g7kPiece.destroy();
    host.g7kPiece = piece;
    draw();
    return piece;
  }

  /* exact place-value arithmetic on decimal strings (no floating point): a number as its digits and the point's place */
  function parse(s) {
    var p = String(s).split('.'), ip = p[0], fp = p[1] || '';
    return { digits: (ip + fp).split(''), point: ip.length, hasPoint: p.length > 1 };
  }
  function show(digits, point) {
    var d = digits.slice(), pt = point;
    while (pt <= 0) { d.unshift('0'); pt += 1; }
    while (pt > d.length) d.push('0');
    var ip = d.slice(0, pt).join('').replace(/^0+(?=\d)/, ''), fp = d.slice(pt).join('').replace(/0+$/, '');
    return fp ? ip + '.' + fp : ip;
  }
  /* shift the point: k > 0 to the right (multiply by 10^k), k < 0 to the left (divide) */
  function shift(s, k) { var n = parse(s); return show(n.digits, n.point + k); }
  function places(s) { var p = String(s).split('.')[1]; return p ? p.length : 0; }

  /* exact arithmetic on decimal strings with BigInt (0.1 + 0.2 is 0.3 here), for the Canvas entries' scripts (0.2.0) */
  function big(s) { var p = String(s).replace(/,/g, '').split('.'); return { n: BigInt(p[0] + (p[1] || '')), p: (p[1] || '').length }; }
  function str(n, p) {
    var neg = n < BigInt(0); if (neg) n = -n;
    var s = n.toString(); while (s.length <= p) s = '0' + s;
    var ip = s.slice(0, s.length - p), fp = s.slice(s.length - p).replace(/0+$/, '');
    return (neg ? '-' : '') + (fp ? ip + '.' + fp : ip);
  }
  function ten(k) { return BigInt(10) ** BigInt(k); }
  function align(a, b) { var x = big(a), y = big(b), p = Math.max(x.p, y.p); return [x.n * ten(p - x.p), y.n * ten(p - y.p), p]; }
  var dec = {
    add: function (a, b) { var t = align(a, b); return str(t[0] + t[1], t[2]); },
    sub: function (a, b) { var t = align(a, b); return str(t[0] - t[1], t[2]); },
    mul: function (a, b) { var x = big(a), y = big(b); return str(x.n * y.n, x.p + y.p); },
    div: function (a, b) {                                        // exact within 8 places, else null
      var x = big(a), y = big(b), num = x.n * ten(y.p), den = y.n * ten(x.p), k, t;
      if (den === BigInt(0)) return null;
      for (k = 0; k <= 8; k += 1) { t = num * ten(k); if (t % den === BigInt(0)) return str(t / den, k); }
      return null;
    },
    cmp: function (a, b) { var t = align(a, b); return t[0] < t[1] ? -1 : t[0] > t[1] ? 1 : 0; },
    norm: function (a) { var x = big(a); return str(x.n, x.p); }
  };

  /* held: made now, shown at its stage. Content Canvas's own pattern: its working writes every token at opacity 0
     (mk(), cloneN()) and its moves' show() clears exactly that, so appear, typeIn and fadeIn reveal a held element. It is
     not a tint or a shade; it keeps the element's place in the layout, which the hidden attribute would not. */
  function held(el) {
    // canvas-check: allow held until its stage: Content Canvas's own hold (its working tokens start at 0; show() clears it)
    el.style.opacity = '0'; return el;
  }
  function release(el) {
    // canvas-check: allow shown without a move (a point already in place, a slip written at once): the hold cleared
    el.style.opacity = ''; return el;
  }
  /* drawArrow (v4, Mahesh's review): a hop's arrow in three beats: the tail grows (Canvas's draw, solid), then the head
     appears at its end, then the tail turns dotted. Before, the head (an SVG marker) showed at the start, ahead of the
     tail. `marker` is the url Canvas's arrowDefs gave. Under reduced motion it lands drawn, headed and dotted at once. */
  function drawArrow(path, marker) {
    path.removeAttribute('marker-end'); path.classList.add('g7k-arrow-growing');
    return CC.draw(path).then(function () {
      path.setAttribute('marker-end', marker);
      return wait(tok(path, '--cc-fast'));
    }).then(function () { path.classList.remove('g7k-arrow-growing'); });
  }
  /* bounce (v4): Content Canvas 2.5's Bounce primitive ("yes; this landed"), which 2.5 names but its runtime does not yet
     export. Translate only, never scale: a lift of --cc-lift over --cc-swell with one small overshoot, eased out.
     'stressed' lifts 1.5 times, for the one moment a board is for. Lands at rest at once under reduced motion. */
  function bounce(el, strength) {
    if (still() || !el || !el.animate) return Promise.resolve();
    var lift = tok(el, '--cc-lift') * (strength === 'stressed' ? 1.5 : 1);
    var a = el.animate([{ translate: '0 0' }, { translate: '0 ' + (-lift) + 'px', offset: 0.35 },
      { translate: '0 ' + (lift * 0.25) + 'px', offset: 0.7 }, { translate: '0 0' }],
      { duration: tok(el, '--cc-swell'), easing: getComputedStyle(el).getPropertyValue('--cc-ease-out').trim() || 'ease', composite: 'add' });
    return a.finished.then(function () {}, function () {});
  }

  /* motion (v4 round 9, Mahesh: "follow the animation principle as defined in the design system and Content Canvas, a
     light anticipation and eased movements"). The law's Move: anticipation + arc + overshoot (Canvas's send). One path
     from (ax, ay) to (bx, by), as translate keyframes (lift: an arc that high, up; negative dips below). {light}: the
     small version for a short step (the point's hop). {duration} overrides --cc-morph / --cc-draw. Round 13 makes it
     one continuous curve (below). The kit's tokens are placed by left / top, which Canvas's send (a translate it keeps)
     does not fit. */
  function easeCurve(node) {
    var v = getComputedStyle(node).getPropertyValue('--cc-ease-move').trim(), k = CC._kit;
    return k && k.curve ? k.curve(v) : function (t) { return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); };
  }
  /* v4 round 13 (Mahesh: "a bit jerky, it needs to be smooth and anticipation needs to be subtle"): one continuous
     curve, not three pieces joined end to end. Progress follows --cc-ease-move, with a small dip back at the start (a
     sine-squared bump: it starts and ends at rest, so nothing stops dead) and a small run-on before the end that settles
     the same way ({calm}: neither, a plain eased glide; round 14). The back-step is about a third of --cc-anticipate (never more than 8% of the move; a hop: a sixth,
     5%), the run-on half of --cc-overshoot (a hop: a third). Inside the move's own time, not added to it. 60 samples. */
  function motion(e, ax, ay, bx, by, o) {
    o = o || {};
    var dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
    var D = o.duration || tok(e, d < 300 ? '--cc-morph' : '--cc-draw');
    var back = o.calm ? 0 : Math.min(tok(e, '--cc-anticipate') * (o.light ? 1 / 6 : 1 / 3), d * (o.light ? 0.05 : 0.08)) / d;
    var ov = o.calm ? 0 : (tok(e, '--cc-overshoot') || 0.07) * (o.light ? 1 / 3 : 0.5), lift = o.lift || 0, cv = easeCurve(e);
    var TA = 0.2, TB = 0.62, N = 60, fr = [];
    function bump(t, a, b) { if (t <= a || t >= b) return 0; var s = Math.sin(Math.PI * (t - a) / (b - a)); return s * s; }
    for (var i = 0; i <= N; i += 1) {
      var t = i / N, q = cv(t), p = q - back * bump(t, 0, TA) + ov * bump(t, TB, 1), bend = 4 * q * (1 - q) * lift;
      fr.push({ translate: (ax + dx * p).toFixed(2) + 'px ' + (ay + dy * p - bend).toFixed(2) + 'px', offset: t });
    }
    return { frames: fr, duration: D };
  }
  /* move: the elements travel to where mutate puts them (FLIP), with the motion above; {lift} defaults to
     --cc-arc-lift (Canvas's arc: over the others), 0 for a straight move (whoosh, drop on landing). */
  function move(els, mutate, o) {
    o = o || {}; els = [].concat(els).filter(Boolean);
    var first = els.map(function (e) { return e.getBoundingClientRect(); });
    if (mutate) mutate();
    if (still() || !els.length) return Promise.resolve();
    if (o.sound !== false) snd('whoosh');
    return Promise.all(els.map(function (e, i) {
      var l = e.getBoundingClientRect(), sc = (e.offsetWidth && l.width / e.offsetWidth) || 1;
      var fx = (first[i].left - l.left) / sc, fy = (first[i].top - l.top) / sc;
      if (!fx && !fy) return null;
      var m = motion(e, fx, fy, 0, 0, { lift: o.lift != null ? o.lift : tok(e, '--cc-arc-lift'), duration: o.duration, light: o.light, calm: o.calm });
      return e.animate(m.frames, { duration: m.duration, easing: 'linear', fill: 'backwards', composite: 'add' }).finished.then(function () {}, function () {});
    })).then(function () { if (o.sound !== false) snd('drop'); });
  }

  /* ---- the kit's working language (0.3.0, DJ's review round 4, 2026-11-27): every entry that writes on Content
     Canvas's working (lines-of-working, word-problem, divide-by-reciprocal) uses these, so a line reads the same way in
     each. The point's hop is not here: it is the point line's own (G7Kit.pointRow, in point-line.js, k37, k38). ---- */

  /* reason (k29): why a line was written, beside it in brackets, as Canvas label tokens (small, muted), so it travels
     with its line when the working glides up (a note would stay behind: k30, k32, k33). One token per word (a token is
     one word in Canvas's working). reason('r1', 'each as one fraction') -> { spec: 'r1w0=@(each r1w1=@as ...', ids: [...] } */
  function reason(prefix, text) {
    var words = ('(' + String(text).trim() + ')').split(/\s+/);
    var ids = words.map(function (_, i) { return prefix + 'w' + i; });
    return { spec: words.map(function (wd, i) { return ids[i] + '=@' + wd; }).join(' '), ids: ids };
  }

  /* calm (k28, k34, k39): Content Canvas's own merge, with its --cc-merge-at at 1 for this board, so what merges has gone
     before what it becomes appears (Canvas's default 0.55 shows both on top of each other for a moment). Canvas reads the
     token once, when the working is created: call calm(host) BEFORE createComponent (k39: called after, it did nothing). */
  function calm(host) {
    // canvas-check: allow Content Canvas's own merge timing token, set for this board only (k28, k34: no overlap in a merge)
    host.style.setProperty('--cc-merge-at', '1');
  }

  /* merge (k25, k34, k39): Content Canvas's merge glides the old tokens to the new one's place fading them, but that fade
     does not hold its end, so the old tokens snap back into view at the new place while the new one fades in (the
     "6.44", the 3 and 3 under the 9). So the old tokens first fade out where they stand (Canvas's swapGlyph to empty, all
     together), then Canvas's merge brings the new form in: the old is gone before the new appears, nothing snaps back.
     merge(['nfa', 'x1', 'nfb'], 'tn=9') -> the two Canvas ops, for any working script. */
  function merge(ids, spec) {
    return [['together', ids.map(function (id) { return ['swapGlyph', id, '']; })], ['merge', ids, spec]];
  }

  /* history (k28, DJ: "reducing the size of the lines ... focusing on the line in working progress"): every line the
     working has muted (Canvas's IR25) is drawn smaller about its own place, keeping its left edge, so the line being
     worked stands out. HISTORY_SCALE is DJ's to set. Canvas's own glide moves the line (translate); this scales it
     (transform), so the two never fight. Call after each stage. */
  var HISTORY_SCALE = 0.7;
  function history(host, on) {
    var all = [].slice.call(host.querySelectorAll('.cc-work .cc-work-token, .cc-work [class*=bar]'));
    if (!all.length) return Promise.resolve();
    var x0 = Math.min.apply(null, all.map(function (e) { return e.offsetLeft; }));
    // canvas-check: allow reads Content Canvas's own muted mark on its history lines (IR25) to find them; sets no state
    var muted = all.filter(function (e) { return e.dataset.state === 'muted'; }), runs = [];
    var D = still() ? 0 : tok(host, '--cc-enter'), ease = getComputedStyle(host).getPropertyValue('--cc-ease-out').trim();
    muted.forEach(function (e) {
      var s = on ? HISTORY_SCALE : 1, cx = e.offsetLeft + e.offsetWidth / 2, dx = (x0 + (cx - x0) * s) - cx;
      var to = 'translateX(' + dx.toFixed(1) + 'px) scale(' + s + ')';
      if (e._g7k && e._g7k.to === to) return;
      var from = e._g7k ? e._g7k.to : 'none';
      if (e._g7k) e._g7k.a.cancel();
      // canvas-check: allow history lines drawn smaller about their place (k28, DJ's ask); Canvas only mutes them
      var a = e.animate([{ transform: from }, { transform: to }], { duration: D || 1, easing: ease || 'linear', fill: 'forwards' });
      e._g7k = { a: a, to: to };
      if (D) runs.push(a.finished);                 // with motion reduced it lands at once: nothing to wait for
    });
    return D ? Promise.all(runs).then(function () {}, function () {}) : Promise.resolve();
  }

  /* step (k39, DJ: "in the middle of the next line, the previous line shortens ... the focus changes"): a working step
     that starts a new line (copyDown or newline) runs that first op alone; the line it leaves behind shrinks in the same
     beat as it is copied down (k27: "when that line is over, that becomes smaller, and then the next line is under
     focus"); only then does the rest of the step change the new line. Nothing else moves while the change happens. */
  function shrinkWhenMuted(host, was) {
    var t0 = Date.now();
    function look() {
      // canvas-check: allow reads Content Canvas's own muted mark (IR25) to know the old line has been copied; sets no state
      if (!was.length || was.some(function (e) { return e.dataset.state === 'muted'; }) || Date.now() - t0 > 2000) return history(host, true);
      return new Promise(function (r) { setTimeout(r, 16); }).then(look);
    }
    return look();
  }
  function liveNow(host) { return [].slice.call(host.querySelectorAll('.cc-work .cc-work-token')).filter(function (e) { return e.dataset.state !== 'muted'; }); }
  function step(host, cmp, id, ops, smaller) {
    if (!ops || !ops.length) return Promise.resolve();
    var first = ops[0][0];
    if (!smaller || (first !== 'copyDown' && first !== 'newline')) return Promise.resolve(cmp.interact('step', { id: id, ops: ops }));
    var was = liveNow(host);
    return Promise.all([Promise.resolve(cmp.interact('step', { id: id, ops: [ops[0]] })), shrinkWhenMuted(host, was)]).then(function () {
      return ops.length > 1 ? cmp.interact('step', { id: id + '-then', ops: ops.slice(1) }) : null;
    });
  }
  /* the same, around any action that writes a new working line itself (the point line's row on a working) */
  function alongside(host, action, smaller) {
    if (!smaller) return Promise.resolve(action());
    var was = liveNow(host);
    return Promise.all([Promise.resolve(action()), shrinkWhenMuted(host, was)]).then(function (r) { return r[0]; });
  }

  w.G7Kit = { version: '0.5.0', canvas: CC.VERSION, define: define, create: create, pieces: pieces, check: check,
    tok: tok, wait: wait, snd: snd, still: still, held: held, release: release, bounce: bounce, drawArrow: drawArrow, motion: motion, move: move,
    reason: reason, calm: calm, merge: merge, history: history, step: step, alongside: alongside,
    num: { parse: parse, show: show, shift: shift, places: places }, dec: dec };
})(window);

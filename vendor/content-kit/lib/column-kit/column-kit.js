/* column-kit.js 0.25.0 (2026-12-03, G07P1C03ST4J1) - board moves for adding and subtracting decimals in columns.
 * READ FIRST: COMPONENTS.md (tiles, numbers, highlight: what each is, its attributes, when to use it), then KIT-NOTES.md (the moves and the rulings).
 * Looked at in the catalogue first (applet-canvas-12): see KIT-NOTES.md. Runs on the Content Canvas 2.4.0 tokens (--cc-*) and sound
 * library (ContentCanvas.sfx); the kit's own parts are plain positioned elements on a 924 x 520 board.
 * House rules: one motion at a time (a move with parts awaits each part), nothing moves before it is called, objects enter sharp,
 * short phrases, "decimal" never "point", hyphens only. Reduced motion (prefers-reduced-motion, or CK.forceReduced(true)): every
 * transition is off and every wait is 0. B.clear() cancels any wait still pending.
 * Colours (0.5.0, Content Canvas 2026-12-03 palette): places are ones orange, tenths teal, hundredths pink, thousandths blue, four stops each (CK.PLACES);
 *   0.25.0: the whole places mirror them about the ones: tens teal (as tenths), hundreds pink (as hundredths), thousands blue (as thousandths);
 * a number outside the table is ink with a violet decimal; in the table each place is a tile (CK.tile) with its digit; the ANSWER row (CK.ANS) is the
 * violet of the DECIMAL (CK.DOT), which is violet wherever it appears. S = sum(B, {plain: true}) draws everything in ink.
 *
 *   B = ColumnKit.board(host)
 *   T = ColumnKit.tile(B, {...}); N = ColumnKit.number(B, {...})   see COMPONENTS.md
 *   S.highlight(which, on) / S.flash(which)   gold on a digit, a place, a row or a group
 *   S = ColumnKit.sum(B, {op, a, b, ans, table, cx, ya, cw, rh, fs, plain})
 *     1 slide into the table   S.table(rows); S.stageNum(row, str); S.copyInto(row)
 *     2 ring an empty place    S.ring(row, key)
 *     3 fill the 0             S.fillZeros(list) (lit cells, tap finger, 0) or S.tapHoles(list) (the learner taps)
 *     4 add a column           S.heads(); S.column(key, 'primary' | 'secondary') - primary (the default): column highlight, a small sum on the
 *                              right, its result comes down; secondary: column highlight, each digit lit in turn, the answer appears
 *     5 carry                  the same call: 14 sits whole in the answer place, jerks, the 4 stays and the 1 lifts over the next column (on a table, into its carry tile)
 *     6 borrow                 S.borrowChain(key) or S.borrow(from, to), then S.column(key, mode); subtraction works the same ("12 - 5 = 7")
 *     7 bring down the decimal S.bringDown()
 *     8 RETIRED (the book computation was removed in round 5)
 *     9 step card              ColumnKit.stepCard(B, 'add' | 'sub')
 *    10 digit-by-digit entry   ColumnKit.entry(S, {onChange, onCheck})
 *    12 drag into the table   D = ColumnKit.dragIn(S, {items:[{row,str,x,y}], onDigit, onRight, onWrong, onDone}): a pill for each digit; D.move, D.release (one pill), D.glide, D.drop, D.alignedX (a whole number)
 *    13 written working       W = ColumnKit.working(host, steps, {x,y,w,fs}); W.next() plays one line, W.light(i)
 *    14 MCQ practice board    M = ColumnKit.mcq(B, {question, a, b, op, options:[{text,right,detailed}], onRight, onWrong}); ColumnKit.detailed(B, S) is its detailed form
 *    11 reveal                 S.revealButton(ans, mode) (a Reveal button, disabled while the tutor speaks: CK.speaking; on tap S.reveal(ans, mode) plays column by column, mode 'primary' | 'secondary')
 */
(function (w) {
  'use strict';
  var CK = w.ColumnKit = {};
  var CANCEL = CK.CANCEL = { cancelled: true };
  var forced = false, mq = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)');
  CK.reduced = function () { return forced || !!(mq && mq.matches); };
  CK.forceReduced = function (v) { forced = !!v; document.documentElement.classList.toggle('ck-rm-on', forced); };
  CK.MORPH = 600; CK.ENTER = 340;
  /* the look a part shows (2026-12-16): one of Content Canvas's contract states goes in data-state; the kit's own looks (a tile's empty, input, name
   * and highlight, an input's written, a pill's ghost) go in data-look. Not ContentCanvas.setState: it disables buttons the tutor still presses. */
  var CONTRACT = ['default', 'selected', 'wrong', 'correct', 'excluded', 'complete', 'revealed', 'disabled', 'attention', 'muted', 'emphasis'];
  CK.look = function (e, st) {
    if (CONTRACT.indexOf(st) < 0) { e.removeAttribute('data-state'); e.setAttribute('data-look', st); return st; }
    e.removeAttribute('data-look'); e.dataset.state = st; return st;   // canvas-check: allow the kit's own parts take the contract's states here (see above)
  };
  CK.stateOf = function (e) { return e.getAttribute('data-state'); };
  CK.GROW = 260; CK.PEAK = 1.28;   // a travelling number first grows where it is (how long, how much), then travels for CK.MORPH
  /* speech: while the tutor speaks, every Reveal button is disabled; when the line ends it is in emphasis again. The host reports it (sim:hostState, hostSpeaking);
   * an applet that speaks by itself calls CK.speaking(true) and CK.speaking(false). CK.speaking() reads it. */
  var talking = false, btns = [], pads = [];
  function paintBtn(b) { CK.look(b, talking ? 'disabled' : 'emphasis'); if (talking) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
  CK.speaking = function (on) {
    if (on === undefined) return talking;
    talking = !!on; btns = btns.filter(function (b) { return b.isConnected; }); btns.forEach(paintBtn); pads = pads.filter(function (p) { return p.el.isConnected; }); pads.forEach(function (p) { p.paint(); p.held(); }); return talking;
  };
  /* 2026-12-16: the kit no longer listens to the host's speech itself (applet-play-02: pacing is the shell's alone); the shell or applet calls CK.speaking. */
  CK.sfxLog = [];
  CK.sfx = function (n, a) { CK.sfxLog.push(n); try { var C = w.ContentCanvas; if (C && C.sfx && C.sfx.play) C.sfx.play(n, a); } catch (e) { /* sound is never allowed to break a move */ } };
  /* place colours: the Content Canvas 2026-12-03 palette, four stops per hue (tint, soft, base, deep). Base is the place's colour everywhere. */
  var PLACES = CK.PLACES = {
    ones:        { tint: '#FAD1B7', soft: '#F5AB77', base: '#AE5C12', deep: '#693506' },   // orange   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    tenths:      { tint: '#A4EAE5', soft: '#59D4CD', base: '#137F7A', deep: '#084E4B' },   // teal   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    hundredths:  { tint: '#F9CBE0', soft: '#F4A0C8', base: '#C43B88', deep: '#7C1652' },   // pink   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    thousandths: { tint: '#C3DEFA', soft: '#92C3F5', base: '#1374C4', deep: '#07467A' },   // blue   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    answer:      { tint: '#E7CFFF', soft: '#D1ABF5', base: '#5E33B2', deep: '#472885' },   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    muted:       { tint: '#F1F3F5', soft: '#A2A7AD', base: '#626975', deep: '#626975' },   // Content Canvas muted: every carry and borrow digit   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    plain:       { tint: '#F1F3F5', soft: '#CED4DA', base: '#495057', deep: '#212529' }   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  };
  var PC = { whole: PLACES.ones.base, t: PLACES.tenths.base, h: PLACES.hundredths.base, th: PLACES.thousandths.base, x: '#5C940D' };   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  function placeOf(c) { return c.kind === 'whole' ? ['', 'ones', 'tenths', 'hundredths', 'thousandths'][c.idx] || 'plain' : ['', 'tenths', 'hundredths', 'thousandths'][c.idx] || 'plain'; }   // tens take the tenths colours, hundreds the hundredths: the same distance from the ones
  var INK = 'var(--cc-ink,#212529)';
  var NAMES_W = ['', 'ones', 'tens', 'hundreds', 'thousands'], NAMES_D = ['', 'tenths', 'hundredths', 'thousandths'];
  function pcol(kind, idx) { return kind === 'whole' ? [null, PC.whole, PC.t, PC.h, PC.th][idx] || PC.th : [null, PC.t, PC.h, PC.th, PC.x][idx] || PC.h; }
  function px(n) { return n + 'px'; }

  /* ---------------------------------------------------------------- the board */
  CK.board = function (host) {
    var B = { gen: 0, quiet: false, host: host, scale: 1, lines: [] };
    var wrap = document.createElement('div'); wrap.className = 'ck-wrap'; host.appendChild(wrap);
    var fr = document.createElement('div'); fr.className = 'ck-frame'; wrap.appendChild(fr);
    var root = B.root = document.createElement('div'); root.className = 'ck-board cc-board'; fr.appendChild(root);
    B.fit = function () { var s = Math.min(1, (host.clientWidth || 924) / 924); fr.style.transform = 'scale(' + s + ')'; wrap.style.width = (924 * s) + 'px'; wrap.style.height = (520 * s) + 'px'; B.scale = s; B.lines.forEach(function (l) { l.update(); }); };   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
    B.fit(); if (w.ResizeObserver) new ResizeObserver(function () { w.requestAnimationFrame(B.fit); }).observe(host); else w.addEventListener('resize', B.fit);
    B.sfx = function (n, a) { if (!B.quiet) CK.sfx(n, a); };   // no sound while a state is built or jumped to
    B.wait = function (ms) {
      var g = B.gen;
      var p = new Promise(function (res, rej) { setTimeout(function () { if (g === B.gen) res(); else rej(CANCEL); }, CK.reduced() ? 0 : ms); });
      p.catch(function () {}); return p;   // a scene cleared mid-wait is not an error
    };
    B.run = function (fn) { return Promise.resolve().then(fn).catch(function (e) { if (e !== CANCEL) { console.error(e); throw e; } }); };
    B.mk = function (cls, text, x, y, o) {
      o = o || {};
      var e = document.createElement('div'); e.className = 'ck-o ' + cls;
      if (text != null && text !== '') { if (o.html) e.innerHTML = text; else e.textContent = text; }
      if (x != null) e.style.left = px(x); if (y != null) e.style.top = px(y);
      if (o.w != null) e.style.width = px(o.w); if (o.h != null) e.style.height = px(o.h);
      if (o.fs) e.style.fontSize = px(o.fs); if (o.color) e.style.color = o.color; if (o.bg) e.style.background = o.bg;
      if (o.still) (o.parent || root).appendChild(e); else B.add(e, o.parent);   // still: there at once, with no fade (a clone lies exactly on its source)
      return e;
    };
    B.add = function (e, parent) {
      var p = parent || root;
      if (!B.quiet && !CK.reduced()) { e.classList.add('ck-out'); p.appendChild(e); void e.offsetWidth; e.classList.remove('ck-out'); } else p.appendChild(e);
      return e;
    };
    B.rm = function (e) { if (!e || !e.parentNode) return; if (CK.reduced() || B.quiet) { e.remove(); return; } e.classList.add('ck-out'); setTimeout(function () { e.remove(); }, CK.ENTER); };
    B.at = function (e, x, y) { if (x != null) e.style.left = px(x); if (y != null) e.style.top = px(y); };
    B.dotInk = function () { var p = document.createElement('div'), k; p.className = 'ck-o ck-d'; p.style.visibility = 'hidden'; p.textContent = '.'; root.appendChild(p); k = inkOf(p); p.remove(); return k; };   // reads the board's own font
    B.instant = function (fn) {   // build or jump to a state at once (setup and Reset): no fade, no glide
      root.classList.add('ck-noanim'); B.quiet = true;
      try { var r = fn(); if (r && r.catch) r.catch(function () {}); } finally { B.quiet = false; void root.offsetWidth; root.classList.remove('ck-noanim'); }
    };
    /* where a number is drawn now, in board units: its centre, text size and colour. Exact for a digit inside a word too (pass the index of the character). */
    B.spot = function (e, i) {
      var cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), q = { fs: fs, color: cs.color };
      if (i == null && e.parentNode === root && e.style.left && e.style.top) { q.x = parseFloat(e.style.left); q.y = parseFloat(e.style.top); return q; }
      var n = e; while (n && n.nodeType !== 3) n = n.firstChild;
      var r = e.getBoundingClientRect(), b = root.getBoundingClientRect(), s = b.width / 924 || 1;
      if (n) { var rg = document.createRange(); rg.setStart(n, i || 0); rg.setEnd(n, i == null ? n.length : i + 1); r = rg.getBoundingClientRect(); }
      q.x = ((r.left + r.right) / 2 - b.left) / s; q.y = ((r.top + r.bottom) / 2 - b.top) / s; return q;
    };
    /* fly: the one motion of a number that travels. list = [{el, from, x, y, fs, color, lift, drop}]. Three parts, and all the numbers of a list do them together:
     *   1 start   exactly on its source: the same place, size and colour, with no fade
     *   2 grow    it swells where it is (CK.PEAK, over CK.GROW): the anticipation
     *   3 travel  it goes along a shallow arc to its target (CK.MORPH), and on the way its size and colour turn into the target's; a small settle as it lands
     * lift: how high the arc is (minus: below). drop: down first, then across. from: a spot (B.spot), or nothing for where the element is now. o = {sfx, vol, onGo (as the travel starts), grow: false (its source has grown already)}. */
    B.fly = async function (list, o) {
      o = o || {};
      var grow = o.grow === false ? 0 : CK.GROW, T = grow + CK.MORPH, N = 24, live = !(CK.reduced() || B.quiet);
      list.forEach(function (it) {
        var e = it.el, f = it.from || B.spot(e), to = { x: it.x, y: it.y, fs: it.fs || f.fs, color: it.color || f.color };
        e.style.transition = 'none'; e.style.transformOrigin = '0 0';
        e.style.left = px(to.x); e.style.top = px(to.y); e.style.fontSize = px(to.fs); e.style.color = to.color; e.classList.remove('ck-out');
        if (live && e.animate) {
          var z = e.style.zIndex; e.style.zIndex = 7; void e.offsetWidth;
          var r0 = f.fs / to.fs * (it.grown || 1), pk = r0 * (grow ? CK.PEAK : 1), dx = f.x - to.x, dy = f.y - to.y, lift = it.lift == null ? Math.min(34, Math.hypot(dx, dy) * .1) : it.lift;
          var rb = f.fs / to.fs, ink = e.textContent === '.' ? (inkOf(e).cy - .5) * to.fs : 0;   // a decimal sits low in its box: it grows about itself, not about the box
          var K = [{ offset: 0, translate: px(dx) + ' ' + px(dy - ink * (r0 - rb)), scale: String(r0), color: f.color, easing: 'cubic-bezier(.3,0,.2,1)' }];   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
          for (var i = grow ? 0 : 1; i <= N; i++) {
            var t = i / N, m = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;   // ease in and out
            var settle = 1 - .07 * Math.sin(Math.PI * Math.max(0, (t - .72) / .28));
            var sc = (pk + (1 - pk) * m) * settle, mix = Math.min(1, t * 2.6);   // the colour is the target's early, so a white digit off a tile is never pale on the board
            K.push({ offset: (grow + t * CK.MORPH) / T, translate: px(dx * (1 - (it.drop ? Math.pow(m, 2.2) : m))) + ' ' + px(dy * (1 - m) - lift * 4 * m * (1 - m) - ink * (sc - rb - (1 - rb) * m)), scale: String(sc),
              color: 'color-mix(in srgb, ' + to.color + ' ' + (mix * 100).toFixed(1) + '%, ' + f.color + ')' });
          }
          var an = e.animate(K, { duration: T }); an.onfinish = an.oncancel = function () { e.style.zIndex = z; };
        }
        if (it.onSet) it.onSet(e);
      });
      B.follow(T + 200);
      if (grow) await B.wait(grow);
      if (o.sfx) B.sfx(o.sfx, o.vol); if (o.onGo) o.onGo();
      await B.wait(CK.MORPH);
      list.forEach(function (it) { it.el.style.transition = ''; it.el.style.transformOrigin = ''; });
    };
    /* clone: a copy of a number that lies exactly on it, ready for B.fly. i: one character of it. */
    B.clone = function (src, i, cls) {
      var s = B.spot(src, i), n = B.mk(cls || 'ck-d', i == null ? src.textContent : src.textContent[i], s.x, s.y, { fs: s.fs, color: s.color, still: true }), q = B.spot(n, 0), p = src.parentNode === root && i == null ? null : B.spot(src, i == null ? 0 : i);
      if (p) { s.x += p.x - q.x; s.y += p.y - q.y; n.style.left = px(s.x); n.style.top = px(s.y); }   // ink on ink, to a fraction of a pixel
      n._from = s; return n;
    };
    B.arc = function (e, tx, ty, lift) {   // one arcing glide (a carry): keyframes up and over, final value set
      var fx = parseFloat(e.style.left), fy = parseFloat(e.style.top);
      e.style.left = px(tx); e.style.top = px(ty);
      if (CK.reduced() || B.quiet || !e.animate) return;
      e.animate([{ left: px(fx), top: px(fy) }, { left: px((fx + tx) / 2), top: px(Math.min(fy, ty) - lift), offset: .5 }, { left: px(tx), top: px(ty) }],
        { duration: CK.MORPH, easing: 'cubic-bezier(.65,0,.35,1)' });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
    };
    B.clear = function () { B.gen++; B.lines = []; root.innerHTML = ''; };
    /* the decimal lines follow whatever changes on the board: a decimal written, moved, scaled or removed, a resize, a late font */
    var until = 0, raf = 0;
    function tick() { raf = 0; B.lines.forEach(function (l) { l.update(); }); if (B.lines.length && w.performance.now() < until) raf = w.requestAnimationFrame(tick); }
    B.follow = function (ms) { if (!B.lines.length) return; until = Math.max(until, w.performance.now() + ms); if (!raf) raf = w.requestAnimationFrame(tick); };   // the decimal line keeps clear of a decimal for this long
    function kick() { if (!B.lines.length) return; until = Math.max(until, w.performance.now() + 1000); B.lines.forEach(function (l) { l.update(); }); if (!raf) raf = w.requestAnimationFrame(tick); }
    if (w.MutationObserver) new MutationObserver(kick).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { inkOf.memo = {}; kick(); });
    return B;
  };
  CK.css = '.ck-noanim .ck-o{transition:none!important;animation:none!important}';
  (function () { var s = document.createElement('style'); s.textContent = CK.css; document.head.appendChild(s); })();

  /* ---------------------------------------------------------------- components: the place tile and the number */
  /* The design of these parts (attributes, states, when to use each) is written in COMPONENTS.md. Read it before using or changing them. */
  /* tile: one rounded box for a place, used for digits and for place names alike. CK.tile(B, {x, y, w, h, place, state, text, fs}) -> T
   *   place: a key of CK.PLACES. state: one of CK.TILE_STATES:
   *   'default' (a digit at rest: tint, no border; it stays so while its column is worked) | 'empty' (no digit yet: pale, dashed) |
   *   'input' (a digit goes here: white, base border) | 'highlight' (look at this digit, place or group: gold) | 'name' (a place name)
   *   'correct' | 'wrong' (a judged input: Canvas green or red, no mark)
   * T.set(state); T.highlight(on) goes gold and comes back to the state beneath; T.flash() gold once, then gone (a promise);
   * T.ink() is the colour a digit on it takes; T.hold(el) ties a digit to it, so the digit follows the tile's state. */
  CK.TILE_STATES = ['default', 'empty', 'input', 'highlight', 'name', 'correct', 'wrong'];   // 0.24.0: no 'emphasis' (an old call to it gets 'default')
  CK.GOLD = { fill: '#FFF0B7', border: '#F3D55F', ink: '#6E5400' };   // Content Canvas Flash (--cc-highlight and its border); ink: the text on gold, a dark gold of the same hue   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  CK.JUDGE = { correct: 'oklch(36% .11 145)', wrong: 'oklch(40% .14 25)' };   // Content Canvas correct and wrong ink
  CK.FLASH = 480;                                     // how long a flash holds its gold
  CK.tile = function (B, o) {
    o = Object.assign({ place: 'plain', state: 'empty', text: '', w: 76, h: 76 }, o || {});
    if (!PLACES[o.place]) throw new Error('unknown place: ' + o.place);
    var p = PLACES[o.place], e = B.mk('ck-tile', o.text, o.x, o.y, { w: o.w, h: o.h, fs: o.fs }), T = { el: e, place: o.place, els: [], under: null };
    hue(e, o.place);
    function paint(st) { if (st === 'emphasis') st = 'default'; if (CK.TILE_STATES.indexOf(st) < 0) throw new Error('unknown tile state: ' + st); T.state = CK.look(e, st); T.els.forEach(function (d) { d.style.color = inkFor(d); }); }
    function inkFor(d) { return d._muted && T.state === 'default' ? PLACES.muted.base : T.ink(); }   // a borrowed 1 in a borrow box is muted at rest
    e.dataset.place = o.place; if (o.carry) e.classList.add('ck-tile-carry');
    T.ink = function () { return T.state === 'name' ? '#fff' : T.state === 'highlight' ? CK.GOLD.ink : T.state === 'correct' || T.state === 'wrong' ? CK.JUDGE[T.state] : p.deep; };   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    T.set = function (st) { if (T.under !== null && st !== 'highlight') T.under = st; else paint(st); return T; };   // while gold, a new state waits beneath
    T.highlight = function (on) {
      if (on !== false) { if (T.under === null) { T.under = T.state; paint('highlight'); } } else if (T.under !== null) { var u = T.under; T.under = null; paint(u); }
      return T;
    };
    T.flash = async function () { T.highlight(true); await B.wait(CK.ENTER + CK.FLASH); T.highlight(false); await B.wait(CK.ENTER); return T; };
    T.hold = function (d) { if (T.els.indexOf(d) < 0) T.els.push(d); d.style.color = inkFor(d); return T; };
    paint(o.state); return T;
  };
  function hue(e, place) { var p = PLACES[place]; ['tint', 'soft', 'base', 'deep'].forEach(function (k) { e.style.setProperty('--t-' + k, p[k]); }); return e; }   // a part takes a place's four colours
  var meas = document.createElement('canvas').getContext('2d');
  CK.fitName = function (names, w2, max) {   // one size for a row of place names, so the longest fits its tile
    meas.font = '700 100px Roboto, "Helvetica Neue", Arial, sans-serif';
    var m = Math.max.apply(null, names.map(function (n) { return meas.measureText(n).width / 100; }).concat([.01]));
    return Math.min(max || 16, Math.floor((w2 - 13) / m * 2) / 2);
  };
  /* where the ink of a decimal sits in its box (line height 1), as fractions of the box height: centre and radius. Measured, so any font works. */
  function inkOf(el) {
    var cs = getComputedStyle(el), f = cs.fontWeight + ' 100px ' + cs.fontFamily; inkOf.memo = inkOf.memo || {};   // canvas-check: allow the kit's own text measured in the board font (approved look, 14 Dec handoff)
    if (inkOf.memo[f]) return inkOf.memo[f];
    meas.font = f; var m = meas.measureText('.'), A = m.fontBoundingBoxAscent, De = m.fontBoundingBoxDescent;
    if (!(A > 0)) { A = 93; De = 24; }
    var base = (100 - A - De) / 2 + A;
    return (inkOf.memo[f] = { cy: (base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) / 100, r: Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 200 });
  }
  /* decimal line: the one dashed line at the decimal. It never touches a decimal: it opens a gap around each one, and follows it while it moves or grows.
   * CK.decimalLine(B, {x, top, bottom, dots, anchor, pitch}) -> L. dots: a function that gives the decimal elements. anchor: a y the dashes are even about;
   * pitch: the row height, so every row's decimal sits evenly between two dashes. L.update() redraws; the board calls it on every change. */
  CK.LINE = { color: '#D1ABF5', width: 3, dash: 10, period: 17, gap: 6 };   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  CK.decimalLine = function (B, o) {
    o = Object.assign({ x: 462, top: 100, bottom: 400, dots: null, anchor: null, pitch: 0 }, o || {});
    var C = CK.LINE, H = o.bottom - o.top, W2 = 20, el = B.mk('ck-dline', '', o.x, (o.top + o.bottom) / 2, { w: W2, h: H }), NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('stroke', C.color); path.setAttribute('fill', 'none'); svg.appendChild(path); el.appendChild(svg);
    var per = o.pitch ? o.pitch / Math.max(1, Math.round(o.pitch / C.period)) : C.period, last = '', L = { el: el, gaps: [] };
    L.update = function () {
      if (!el.isConnected) return;
      var box = el.getBoundingClientRect(), s = box.height / H, gaps = [], anc = o.anchor;
      var lw = Math.max(C.width, 1.5 / (B.scale || 1));   // never thinner than 1.5 screen px on a small screen
      if (s > 0) (o.dots ? o.dots() : []).forEach(function (d) {
        if (!d || !d.isConnected) return;
        var r = d.getBoundingClientRect(), k = inkOf(d), dx = ((r.left + r.right) / 2 - (box.left + box.right) / 2) / s, cy = (r.top + r.height * k.cy - box.top) / s, rad = r.height * k.r / s, R = rad + C.gap + lw / 2;
        if (Math.abs(dx) < R) { var h = Math.sqrt(R * R - dx * dx); gaps.push([cy - h, cy + h]); }   // a decimal that flies in opens the gap as it arrives
      });
      var a0 = anc == null ? H / 2 : anc - o.top, n0 = Math.floor(-a0 / per) - 1, n1 = Math.ceil((H - a0) / per) + 1, out = '';
      for (var n = n0; n <= n1; n++) {
        var y0 = a0 + n * per - C.dash / 2, segs = y0 < 0 || y0 + C.dash > H ? [] : [[y0, y0 + C.dash]];   // whole dashes only at the ends
        gaps.forEach(function (g) { var nx = []; segs.forEach(function (q) { if (g[1] <= q[0] || g[0] >= q[1]) nx.push(q); else { if (g[0] > q[0]) nx.push([q[0], g[0]]); if (g[1] < q[1]) nx.push([g[1], q[1]]); } }); segs = nx; });
        segs.forEach(function (q) { if (q[1] - q[0] >= 6) out += 'M' + W2 / 2 + ' ' + q[0].toFixed(2) + 'V' + q[1].toFixed(2); });   // a stub shorter than this would read as a dot
      }
      L.gaps = gaps; var key = out + lw; if (key === last) return; last = key; path.setAttribute('d', out); path.setAttribute('stroke-width', lw);
    };
    B.lines.push(L); L.update(); return L;
  };
  /* number: a decimal written as one normal number (the font's own spacing), ink digits and a violet decimal. N.at(i) is the centre of character i.
   * N.highlight(which, on) puts gold behind characters; which = a place ('ones', 'tenths', ...), 'whole', 'decimals', or a list of character indexes. N.flash(which): once. */
  CK.number = function (B, o) {
    o = Object.assign({ str: '', x: 230, y: 260, fs: 70, color: INK, dot: DOT }, o || {});
    var el = B.mk('ck-d ck-number', '', o.x, o.y, { fs: o.fs, color: o.color }), N = { el: el, str: o.str, fs: o.fs, chars: [] };
    o.str.split('').forEach(function (ch) { var sp = document.createElement('span'); sp.textContent = ch; sp.style.color = ch === '.' ? o.dot : o.color; el.appendChild(sp); N.chars.push(sp); });
    N.at = function (i) { var sp = N.chars[i]; return { x: o.x - el.offsetWidth / 2 + sp.offsetLeft + sp.offsetWidth / 2, y: o.y }; };
    function pick(q) {
      if (Array.isArray(q)) return q;
      var di = o.str.indexOf('.'), wl = di < 0 ? o.str.length : di, ix = o.str.split('').map(function (_, i) { return i; });
      if (q === 'whole') return ix.slice(0, wl);
      if (q === 'decimals') return di < 0 ? [] : ix.slice(di + 1);
      var w2 = NAMES_W.indexOf(q), d2 = NAMES_D.indexOf(q);
      return ix.filter(function (i) { return w2 > 0 ? i === wl - w2 : (d2 > 0 && di >= 0 && i === di + d2); });
    }
    N.highlight = function (q, on) {   // neighbouring characters of a group share one gold surface
      var l = pick(q);
      l.forEach(function (i) { var sp = N.chars[i], c = sp.classList; if (sp.textContent !== '.') sp.style.color = on !== false ? CK.GOLD.ink : o.color; c.toggle('ck-hl', on !== false); c.toggle('ck-hl-l', on !== false && l.indexOf(i - 1) < 0); c.toggle('ck-hl-r', on !== false && l.indexOf(i + 1) < 0); });
      return B.wait(CK.ENTER);
    };
    N.flash = async function (q) { await N.highlight(q, true); await B.wait(CK.FLASH); await N.highlight(q, false); };
    return N;
  };

  /* ---------------------------------------------------------------- the column board */
  function parts(s) { var p = String(s).split('.'); return { w: p[0] === '' ? '' : p[0], d: p[1] || '' }; }
  function calc(a, b, op, D) { var sc = Math.pow(10, D), x = Math.round(parseFloat(a || '0') * sc), y = Math.round(parseFloat(b || '0') * sc), r = op === '+' ? x + y : x - y; return (r / sc).toFixed(D); }
  var ANS = '#5E33B2';      // the answer row: the violet of the decimal and its line, no place colour   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  var DOT = '#5E33B2';      // the decimal: violet base wherever it appears   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  CK.ANS = ANS; CK.DOT = DOT;
  CK.sum = function (B, o) {
    o = Object.assign({ op: '+', a: '4.6', b: '1.85', ans: null, cx: 462, ya: 215, cw: 84, rh: 84, fs: 52, plain: false }, o || {});
    var A = parts(o.a), Bp = parts(o.b);
    var D = Math.max(A.d.length, Bp.d.length, parts(o.ans || '0').d.length, 1);
    if (o.ans == null) o.ans = calc(o.a, o.b, o.op, D);
    var R = parts(o.ans), Wd = Math.max(A.w.length, Bp.w.length, R.w.length, 1);
    var S = { B: B, o: o, cols: [], byKey: {}, cells: {}, top: {}, sh: {}, carryv: {}, pend: {}, ansEl: {}, rings: {}, hits: [], staged: {}, tiles: {}, names: {} };
    var cw = o.cw, dw = cw * .4, rh = o.rh, total = (Wd + D) * cw + dw, x = o.cx - total / 2;
    for (var i = Wd; i >= 1; i--) { S.cols.push({ key: 'w' + i, kind: 'whole', idx: i, x: x + cw / 2, color: pcol('whole', i), name: NAMES_W[i] || '' }); x += cw; }
    S.cols.push({ key: 'dot', kind: 'dot', x: x + dw / 2 }); x += dw;
    for (var j = 1; j <= D; j++) { S.cols.push({ key: 'd' + j, kind: 'dec', idx: j, x: x + cw / 2, color: pcol('dec', j), name: NAMES_D[j] || '' }); x += cw; }
    S.cols.forEach(function (c) { S.byKey[c.key] = c; });
    S.x0 = o.cx - total / 2; S.x1 = o.cx + total / 2;
    var ya = o.ya;
    S.y = { head: ya - rh * 1.55, carry: ya - rh * .75, a: ya, b: ya + rh, rule: ya + rh * 1.52, ans: ya + rh * 2.04, work: ya + rh * 2.99 };
    S.colour = function (c, row) { var tl = S.tiles[row + ':' + c.key]; if (tl) return PLACES[tl.place].deep; if (o.plain) return c.kind === 'dot' ? DOT : INK; if (c.kind === 'dot') return DOT; return row === 'ans' ? ANS : c.color; };
    S.digit = function (str, key) { var p = parts(str); if (key[0] === 'w') { var n = +key.slice(1); return p.w[p.w.length - n] || ''; } if (key[0] === 'd') { return p.d[+key.slice(1) - 1] || ''; } return ''; };
    S.left = function (key) { var i = S.cols.findIndex(function (c) { return c.key === key; }); for (var k = i - 1; k >= 0; k--) if (S.cols[k].kind !== 'dot') return S.cols[k].key; return null; };
    S.right = function (key) { var i = S.cols.findIndex(function (c) { return c.key === key; }); for (var k = i + 1; k < S.cols.length; k++) if (S.cols[k].kind !== 'dot') return S.cols[k].key; return null; };
    S.digitKeys = function () { return S.cols.filter(function (c) { return c.kind !== 'dot'; }).map(function (c) { return c.key; }); };
    S.xy = function (row, key) { return { x: S.byKey[key].x, y: S.y[row] }; };
    S.put = function (row, key, text, op) {
      op = op || {}; var c = S.byKey[key];
      var e = B.mk('ck-d ' + (op.cls || ''), text, c.x, op.y != null ? op.y : S.y[row], { fs: o.fs * (op.size || 1), color: op.color != null ? op.color : S.colour(c, row), still: op.still });
      S.cells[row + ':' + key] = e; S.land(row, key, [e]); return e;
    };
    S.land = function (row, key, els) {   // a digit is in this place: its tile rests in default (also while its column is being worked)
      var t = S.tiles[row + ':' + key]; if (!t) return;
      t.set('default'); els.forEach(function (e) { e.style.color = t.ink(); }); t.hold(els[els.length - 1]);
    };
    /* carry tile: the tile over a place for a carried 1, or for the new digit of a lent place. As wide as the place's tile, shorter,
     * muted (grey), with the tile states. It is not there until it is needed. On a stack it is narrower, as the digits under it have no tile.
     * A table made without {carry: true} has no row for it. */
    S.carryRow = function () { return !S.tableMode || !!S.carryH; };
    var place = function (key) { return o.plain ? 'plain' : placeOf(S.byKey[key]); };
    S.carryTile = function (key) {
      var id = 'carry:' + key, c = S.byKey[key];
      if (!S.carryRow()) return null;
      if (!S.tiles[id]) { S.tiles[id] = CK.tile(B, { x: c.x, y: S.y.carry, w: S.carryH ? cw - 8 : Math.round(cw * .72), h: S.carryH || Math.min(o.fs * .8, rh * .8 - 16), place: 'muted', state: 'empty', carry: true }); }
      return S.tiles[id];
    };
    S.tileOf = function (el) { for (var k in S.tiles) if (S.cells[k] === el) return S.tiles[k]; return null; };
    S.hl = function (el, on) {   // a digit on a tile lights by its tile; a digit on a stack gets a gold chip behind it
      var t = S.tileOf(el); if (t) { t.highlight(on); return; }
      for (var k in S.cells) if (S.cells[k] === el) { S.chip(k, on); return; }
    };
    /* chip: the gold behind a digit on a stack. Every chip on a board is one size, so a column of them lines up, and it also covers a borrowed 1. id = 'a:d1'. */
    S.chips = {};
    var chipBox = function () { return { w: cw - 12, h: Math.min(rh - 12, o.fs * 1.25) }; };
    S.chip = function (id, on) {
      var old = S.chips[id], k = id.split(':'), c = S.byKey[k[1]], z = chipBox(), els = [S.cells[id], S.ones1 && S.ones1[id]].filter(Boolean);
      if (on === false) { if (old) { B.rm(old); delete S.chips[id]; old._els.forEach(function (e) { e.style.color = e._ink || ''; }); } return; }
      if (old || !S.cells[id]) return;
      S.chips[id] = B.mk('ck-chip', '', c.x, S.y[k[0]], z); S.chips[id]._els = els;   // the digits it colours, so the same ones get their colour back
      els.forEach(function (e) { e._ink = e.style.color; if (c.kind !== 'dot') e.style.color = CK.GOLD.ink; });
    };
    /* highlight: gold on a digit, a place, a row or any group, all together as one motion; S.highlight(which, false) takes it off.
     * which = a row 'a' | 'b' | 'ans' | 'carry'; a place by key 'w1', 'd1' or by name 'ones', 'tenths' (its digits and its name); or a list of cells [['a','d1'], ['b','d1']].
     * Works on a table (its tiles) and on a plain stack (gold behind the digit). Only digits light: an empty place is S.ring. */
    S.group = function (q) {
      var cells = [], names = [];
      if (Array.isArray(q)) cells = q;
      else if (q === 'a' || q === 'b' || q === 'ans' || q === 'carry') cells = S.digitKeys().map(function (k) { return [q, k]; });
      else {
        var k = S.byKey[q] ? q : S.digitKeys().filter(function (x) { return S.byKey[x].name === q; })[0];
        if (!k) throw new Error('unknown highlight: ' + q);
        cells = (S.carryRow() ? ['carry'] : []).concat(['a', 'b', 'ans']).map(function (r) { return [r, k]; }); if (S.names[k]) names = [S.names[k]];
      }
      return names.concat(cells.map(function (c) {
        var id = c[0] + ':' + c[1], t = S.tiles[id], e = S.cells[id];
        if (t) return t.els.length ? t : null;
        return e ? { highlight: function (on) { S.chip(id, on); } } : null;
      }).filter(Boolean));
    };
    S.highlight = function (q, on) { var g = S.group(q); g.forEach(function (t) { t.highlight(on !== false); }); if (on !== false && g.length) B.sfx('hint'); return B.wait(CK.ENTER); };
    S.flash = async function (q) { await S.highlight(q, true); await B.wait(CK.FLASH); await S.highlight(q, false); };   // gold once, then gone
    S.nameTiles = function (y, w2, h2, max) {
      var ks = S.digitKeys(), fs = o.hfs || CK.fitName(ks.map(function (k) { return S.byKey[k].name; }), w2, max);
      ks.forEach(function (k) { var c = S.byKey[k]; S.names[k] = CK.tile(B, { x: c.x, y: y, w: w2, h: h2, place: o.plain ? 'plain' : placeOf(c), state: 'name', text: c.name, fs: fs }); });
    };
    S.heads = function (y) {   // place value headers on top of the stack; carries and borrow marks sit in the small row between them and the top number
      S.nameTiles(y != null ? y : S.y.head, cw - 6, rh * .5, 16);
      S.headsOn = true; if (y != null) S.y.head = y;
      S.y.carry = (S.y.head + rh * .25 + S.y.a - chipBox().h / 2) / 2;   // carries sit midway between the names and the top number
      if (S.guideEl) drawGuide();   // the line was there first: it now reaches up to the names
    };
    S.writeNum = function (row, str, op) {
      var p = parts(str), skip = false;   // a number below one keeps its 0 ones: it is a real digit; only a 0 left of the first digit is never written
      for (var i = 0; i < p.w.length; i++) if (!skip) S.put(row, 'w' + (p.w.length - i), p.w[i]);
      if (str.indexOf('.') >= 0) S.put(row, 'dot', '.', { cls: 'ck-dot' });
      for (var j = 0; j < p.d.length; j++) S.put(row, 'd' + (j + 1), p.d[j]);
      if (row === 'a') S.initTop();
      return B.wait(CK.ENTER);
    };
    S.writeDigits = async function (row, str) {   // the digits only, left to right, one at a time (the decimal is there already)
      var ks = S.digitKeys();
      for (var i = 0; i < ks.length; i++) { var ch = S.digit(str, ks[i]); if (ch !== '') { S.put(row, ks[i], ch); await B.wait(CK.DIGIT); } }
      if (row === 'a') S.initTop();
    };
    S.initTop = function () { S.digitKeys().forEach(function (k) { S.top[k] = +S.digit(o.a, k) || 0; }); };
    S.initTop();
    S.sign = function () { var f = S.cols[0]; S.signEl = B.mk('ck-d', o.op, f.x - cw, S.y.b, { fs: o.fs, color: INK }); return B.wait(CK.ENTER); };
    S.rule = function () { var w2 = S.x1 - S.x0 + cw * 1.1; S.ruleEl = B.mk('ck-rule', '', (S.x0 + S.x1) / 2 - cw * .45, S.y.rule, { w: w2 }); return B.wait(CK.ENTER); };
    S.lineAt = function (top, bot) {   // the line at the decimal, even about every row's decimal
      var dots = function () { return ['a', 'b', 'ans'].map(function (r) { return S.cells[r + ':dot']; }); };
      return { x: S.byKey.dot.x, top: top, bottom: bot, dots: dots, anchor: S.y.a + o.fs * (B.dotInk().cy - .5), pitch: rh };
    };
    var drawGuide = function () {   // from the top of the place names (as in a table), or from the top number where there are no names, to below the answer
      if (S.guideEl) { var old = S.line; B.lines = B.lines.filter(function (l) { return l !== old; }); S.guideEl.remove(); }
      S.line = CK.decimalLine(B, S.lineAt(S.headsOn ? S.y.head - rh * .25 : S.y.a - rh * .45, S.y.ans + rh * .45)); S.guideEl = S.line.el;
    };
    S.dotGuide = function () { drawGuide(); return B.wait(CK.ENTER); };
    S.table = function (rows, to) {
      to = to || {};   // {carry: true} leaves a carry row between the heads and the top number (for boards that carry)
      // the place value table: place name tiles, a tile per place, a line at the decimal
      var tw = cw - 8, th = rh - 8, hh = rh * .56, hy = to.carry ? S.y.a - rh * 1.45 : S.y.a - rh / 2 - hh / 2 - 8;
      if (to.carry) { var cTop = hy + hh / 2 + 8, cBot = S.y.a - th / 2 - 8; S.carryH = cBot - cTop; S.y.carry = (cTop + cBot) / 2; }   // the carry row fills the space between the names and the top number, with the same gap of 8
      S.nameTiles(hy, tw, hh, 18);
      S.digitKeys().forEach(function (k) {
        var c = S.byKey[k];
        rows.forEach(function (r) { S.tiles[r + ':' + k] = CK.tile(B, { x: c.x, y: S.y[r], w: tw, h: th, place: o.plain ? 'plain' : (r === 'ans' ? 'answer' : placeOf(c)), state: 'empty' }); });
      });
      S.y.head = hy; S.headsOn = true;
      var top = hy - hh / 2, bot = S.y[rows[rows.length - 1]] + th / 2;
      S.line = CK.decimalLine(B, S.lineAt(top, bot));
      S.tableMode = true;
    };
    var bandBox = function () { if (!S.tableMode) { var t0 = S.headsOn ? S.y.head - rh * .25 : S.y.carry - rh * .45, b0 = S.y.ans + rh * .5; return { cy: (t0 + b0) / 2, h: b0 - t0 }; }
      var top = (S.headsOn ? S.y.head - rh * .35 : S.y.carry - rh * .45), bot = S.y.ans + rh * .5; return { cy: (top + bot) / 2, h: bot - top }; };
    S.bandTo = async function (key) {   // the highlight rises from the place's header (in its own colour), then covers the whole column
      if (S.bandEl && S.bandKey === key) return;
      var c = S.byKey[key], bb = bandBox();
      if (S.bandEl) { B.rm(S.bandEl); S.bandEl = null; S.bandKey = null; await B.wait(CK.ENTER); }
      var hy = S.headsOn ? S.y.head : bb.cy, hh = S.headsOn ? rh * .5 : bb.h * .15, col = c.color || PC.whole;
      var card = !S.tableMode, e = S.bandEl = B.mk(card ? 'ck-colcard' : 'ck-band', '', c.x, hy, { w: card ? cw - 6 : cw + 2, h: card ? hh : hh + 10 }); S.bandKey = key;
      if (card) hue(e, c.kind === 'dot' ? 'plain' : place(key)); else e.style.background = col + '33';   // on a stack: a card that drops out of the place name
      B.sfx('tick'); await B.wait(CK.ENTER);
      e.style.top = px(bb.cy); e.style.height = px(bb.h); await B.wait(CK.MORPH);
    };
    S.unband = function () { if (S.bandEl) { B.rm(S.bandEl); S.bandEl = null; S.bandKey = null; } };
    /* ring an empty place: the whole cell is outlined and filled, so it is clear which cell is meant; it is left empty */
    S.mkRing = function (row, key) {   // on a tile the ring is the tile's 'input' look
      var t = row === 'carry' ? S.carryTile(key) : S.tiles[row + ':' + key], z = t ? { w: parseFloat(t.el.style.width), h: parseFloat(t.el.style.height) } : chipBox(), r = hue(B.mk('ck-ring', '', S.byKey[key].x, S.y[row], z), t ? t.place : row === 'ans' && !o.plain ? 'answer' : place(key));
      return (S.rings[row + ':' + key] = r);
    };
    S.ring = function (row, key, on) {
      var k = row + ':' + key;
      if (on === false) { B.rm(S.rings[k]); delete S.rings[k]; return B.wait(CK.ENTER); }
      S.mkRing(row, key); B.sfx('hint'); return B.wait(CK.ENTER);
    };
    /* fill the 0: the whole cell is highlighted, the tap finger taps it, then the 0 appears (no shade of its own); only right of the decimal */
    S.tap = async function (row, key) {   // the Canvas's own tap finger (ContentCanvas.tapHint) rests on the lit cell, then lifts
      var tg = S.rings[row + ':' + key], h = null;
      try { if (tg && w.ContentCanvas && w.ContentCanvas.tapHint) h = w.ContentCanvas.tapHint(tg); } catch (e) { h = null; }
      var loop = parseFloat(getComputedStyle(B.root).getPropertyValue('--cc-hint-loop')) || 1200;
      await B.wait(Math.max(loop, 900)); if (h) h.stop(); B.sfx('click');
    };
    S.fillZero = function (row, key) {
      if (S.byKey[key].kind !== 'dec') throw new Error('a 0 is filled only to the right of the decimal');
      var c = S.byKey[key], y = S.y[row], e = B.mk('ck-d', '0', c.x, y - 28, { fs: o.fs, color: S.colour(c, row) });
      e.style.top = px(y); S.cells[row + ':' + key] = e; S.land(row, key, [e]); B.sfx('drop');
      var h = S.hits.filter(function (q) { return q.row === row && q.key === key; })[0];
      if (h) { h.btn.remove(); S.hits.splice(S.hits.indexOf(h), 1); }
      var r = S.rings[row + ':' + key]; if (r) { B.rm(r); delete S.rings[row + ':' + key]; }
      return B.wait(CK.MORPH);
    };
    S.fillZeros = async function (list) {   // all the empty cells light first, then one tap and one 0 at a time
      list.forEach(function (p) { S.mkRing(p[0], p[1]); });
      B.sfx('hint'); await B.wait(CK.ENTER + 200);
      for (var i = 0; i < list.length; i++) { await S.tap(list[i][0], list[i][1]); await S.fillZero(list[i][0], list[i][1]); await B.wait(200); }
    };
    S.tapHoles = function (list, cb) {   // the learner's version: the cells are lit and each tap drops a 0 in
      list.forEach(function (p) {
        var c = S.byKey[p[1]], y = S.y[p[0]];
        S.mkRing(p[0], p[1]);
        var btn = document.createElement('button'); btn.className = 'ck-hit'; btn.style.left = px(c.x); btn.style.top = px(y); btn.style.width = px(Math.max(56, cw)); btn.style.height = px(Math.max(56, rh * .8));
        btn.setAttribute('aria-label', 'Empty ' + (c.name || '') + ' place');
        btn.addEventListener('click', function () { S.fillZero(p[0], p[1]).then(function () { if (cb) cb(p); }).catch(function () {}); });
        B.root.appendChild(btn); S.hits.push({ row: p[0], key: p[1], btn: btn });
      });
    };
    /* slide into the table: the numbers sit on the left, big; a copy pops out of each and flies into the table, one number at a time */
    S.stageNum = function (row, str, at) {   // one normal number: ink digits, violet decimal
      at = Object.assign({ x: 230, fs: 70 }, at || {});
      var N = CK.number(B, { str: str, x: at.x, y: S.y[row], fs: at.fs }); S.staged[row] = { str: str, num: N, els: N.chars, fs: at.fs }; return N.chars;
    };
    S.copyInto = async function (row) {
      var st = S.staged[row], chars = st.str.split(''), di = st.str.indexOf('.'), wl = di < 0 ? chars.length : di, copies = [], keys = [], list = [];
      chars.forEach(function (ch, i) { copies.push(B.clone(st.num.chars[i])); });
      chars.forEach(function (ch, i) {
        var key = ch === '.' ? 'dot' : (i < wl ? 'w' + (wl - i) : 'd' + (i - di)), c = S.byKey[key], e = copies[i]; keys.push(key);
        S.cells[row + ':' + key] = e; list.push({ el: e, from: e._from, x: c.x, y: S.y[row], fs: o.fs, color: S.colour(c, row), lift: 30 });
      });
      delete S.staged[row]; if (row === 'a') S.initTop();
      await B.fly(list, { sfx: 'whoosh', vol: .5 });
      keys.forEach(function (k, i) { S.land(row, k, [copies[i]]); });   // landed: every tile of the row takes its colour at once
      if (Object.keys(S.tiles).length) await B.wait(CK.ENTER);
    };
    /* add (or subtract) a column. Every column starts the same way: the column for the place is highlighted - a highlight rises from that
     * place's header (in the place's own colour) and then covers the whole column. Then:
     *   'primary' (the default): the working is a small sum on the RIGHT of the board ("0 + 5 = 5", "12 - 5 = 7"); its result comes down into the answer row.
     *   'secondary': no sum on the right; each digit in the column lights in turn, from the top down (the carry place, the top number, the bottom number), then the answer appears in the answer row and lights.
     * Ten or more (6 + 8 = 14): the whole "14" sits in the answer place, gives a small jerk, the 4 stays and the 1 lifts away and goes up as the carry. */
    S._col = async function (key, mode) {
      mode = (mode === 'secondary' || mode === 'light') ? 'secondary' : 'primary';
      await S.bandTo(key);
      var c = S.byKey[key], add = o.op === '+', vb = +S.digit(o.b, key) || 0, ci = S.carryv[key] || 0, va = add ? (+S.digit(o.a, key) || 0) : S.top[key];
      var tot = add ? va + vb + ci : va - vb; if (tot < 0) throw new Error('borrow first at ' + key);
      var terms = [];
      var ce = S.cells['carry:' + key], ae = !add && ce && ce.classList.contains('ck-new') ? ce : S.cells['a:' + key];   // a place that lent is read from its new digit, not from the crossed one
      if (ae && (!add || S.digit(o.a, key) !== '')) terms.push({ el: ae, txt: String(va) });
      var be = S.cells['b:' + key]; if (be && S.digit(o.b, key) !== '') terms.push({ el: be, txt: String(vb) });
      if (add && ce && ci > 0) terms.push({ el: ce, txt: String(ci) });
      var hideZero = tot === 0 && S.digit(o.ans, key) === '', nk = S.left(key), dx = o.fs * .3, pair = null;
      if (mode === 'secondary') {
        var down = terms.slice().sort(function (x, y) { return parseFloat(x.el.style.top) - parseFloat(y.el.style.top); });   // always from the top: the carry place, the top number, the bottom number; then the answer
        for (var i = 0; i < down.length; i++) { S.hl(down[i].el, true); B.sfx('tick'); await B.wait(CK.ENTER); }
        if (!hideZero) {
          if (tot < 10) { S.ansEl[key] = S.put('ans', key, String(tot)); S.hl(S.ansEl[key], true); B.sfx('pop'); await B.wait(CK.ENTER + CK.FLASH); S.hl(S.ansEl[key], false); }   // the answer digit lights with the digits it comes from; they all go together
          else {
            pair = [S.put('ans', key, String(Math.floor(tot / 10))), S.put('ans', key, String(tot % 10))];
            pair[0].style.left = px(c.x - dx); pair[1].style.left = px(c.x + dx); S.cells['ans:' + key] = pair[1]; B.sfx('pop'); await B.wait(CK.ENTER);
          }
        }
        terms.forEach(function (t) { S.hl(t.el, false); });   // the whole group goes together, the carry with it
      } else {
        var fs0 = o.fs * .65, avail = 924 - S.x1 - 44, wy = (S.y.a + S.y.b) / 2, fs, pitch, gap, items, res, tw, xx;
        var lay = function (f) {
          fs = f; pitch = f * .58; gap = f * .25; items = [];
          terms.forEach(function (t, k) { if (k) items.push({ txt: add ? '+' : '-', op: true }); items.push({ txt: t.txt, t: t }); });
          items.push({ txt: '=', op: true }); res = { txt: String(tot), res: true }; items.push(res);
          var wid = function (it) { return it.op ? f * 1.1 : it.txt.length * pitch; };
          tw = items.reduce(function (a, it) { return a + wid(it) + gap; }, -gap); xx = S.x1 + 22 + avail / 2 - tw / 2;
          items.forEach(function (it) { it.x = xx + wid(it) / 2; xx += wid(it) + gap; });
        };
        lay(fs0); if (tw > avail) lay(fs0 * avail / tw);
        var made = [];
        var list = [];
        terms.forEach(function (t) {   // each digit is cloned on its source; a borrowed 1 and its digit (12) are two clones that become one number
          var it = items.filter(function (q) { return q.t === t; })[0], one = t.txt.length === 2 && S.ones1 && S.ones1[t.el === ce ? 'carry:' + key : 'a:' + key], srcs = one ? [one, t.el] : [t.el];
          srcs.forEach(function (s, k) { var e = B.clone(s); made.push(e); list.push({ el: e, from: e._from, x: it.x + (one ? (k - .5) * pitch : 0), y: wy, fs: fs, color: c.color, lift: 22 }); });
        });
        await B.fly(list, { sfx: 'whoosh', vol: .5 });
        items.forEach(function (it) { if (it.op) { it.el = B.mk('ck-d', it.txt, it.x, wy, { fs: fs, color: INK }); made.push(it.el); } });
        await B.wait(CK.ENTER);
        var rE = [];
        if (tot < 10) { rE = [B.mk('ck-d', res.txt, res.x, wy, { fs: fs, color: ANS })]; }
        else { rE = [B.mk('ck-d', res.txt[0], res.x - pitch / 2, wy, { fs: fs, color: ANS }), B.mk('ck-d', res.txt[1], res.x + pitch / 2, wy, { fs: fs, color: ANS })]; }
        B.sfx('pop'); await B.wait(CK.ENTER);
        if (hideZero) { rE.forEach(function (e) { made.push(e); }); }
        else {
          // the result comes down into the answer row; the 14 sits whole in the answer place
          if (tot < 10) { S.ansEl[key] = rE[0]; S.cells['ans:' + key] = rE[0]; } else { pair = rE; S.cells['ans:' + key] = rE[1]; }
          await B.fly(rE.map(function (e, k) { return { el: e, x: c.x + (tot < 10 ? 0 : (k - .5) * 2 * dx), y: S.y.ans, fs: o.fs, color: S.tiles['ans:' + key] ? PLACES.answer.deep : ANS, lift: -26, drop: true }; }), { sfx: 'whip' });   // it drops first and then sweeps across, so it never crosses the sum
          S.land('ans', key, rE);
        }
        made.forEach(function (e) { B.rm(e); });
        if (!hideZero && !pair) await S.lightAns(key); else await B.wait(CK.ENTER);
      }
      if (pair) { await S._split(key, pair, Math.floor(tot / 10), nk); await S.lightAns(key); }   // a 14: the 4 that stays is the answer digit
      return tot;
    };
    /* the answer digit of a column turns gold once it is final, then rests */
    S.lightAns = async function (key) { var e = S.cells['ans:' + key]; S.hl(e, true); B.sfx('tick'); await B.wait(CK.ENTER + CK.FLASH); S.hl(e, false); await B.wait(CK.ENTER); };
    /* the whole 14 sits in the answer place and gives a small jerk; then the 4 stays and the 1 lifts away to sit above the next column */
    S._split = async function (key, pair, t, nk) {
      var c = S.byKey[key], tens = pair[0], ones = pair[1];
      pair.forEach(function (e) { e.classList.add('ck-jerk'); }); B.sfx('lift'); await B.wait(CK.ENTER);
      pair.forEach(function (e) { e.classList.remove('ck-jerk'); });
      if (!nk) throw new Error('no column to carry into');
      var tg = S.xy('carry', nk);
      var at = S.tiles['ans:' + key]; if (at) at.els = at.els.filter(function (q) { return q !== tens; });   // the 1 leaves its tile
      var here = B.spot(tens); tens.classList.add('ck-carry'); S.cells['carry:' + nk] = tens;
      var ct = S.carryTile(nk), to = ct ? ct.ink() : getComputedStyle(tens).color;   // the empty carry tile opens as the 1 leaves
      S.ansEl[key] = ones; S.carryv[nk] = (S.carryv[nk] || 0) + t;
      await B.fly([{ el: tens, from: here, x: tg.x, y: tg.y, fs: o.fs * .56, color: to, lift: c.kind === 'dec' && S.byKey[nk].kind === 'whole' ? 70 : 40 }], { sfx: 'whip', onGo: function () { ones.style.left = px(c.x); } });
      if (ct) { ct.hold(tens); S.land('carry', nk, [tens]); }   // landed: a plain grey digit. It lights only when its own column is read from the top down
      tens.style.color = ct ? ct.ink() : PLACES.muted.base; S.mark(tens, nk); await B.wait(CK.ENTER);
    };
    S.marks = [];   // the carries waiting for their column. A carry is not lit while it waits: it lights in its column's top-down reading (the secondary way)
    S.mark = function (el, until) { S.marks.push({ el: el, until: until }); };
    S.column = async function (key, mode) {
      var r = await S._col(key, mode);
      S.marks = S.marks.filter(function (m) { if (m.until === key) { S.hl(m.el, false); return false; } return true; });
      return r;
    };
    /* strike: one diagonal stroke through a number, in the number's own colour. A 10 (a small 1 and its 0) is crossed as one number. */
    S.strike = function (row, key) {
      var e = S.cells[row + ':' + key], one = S.ones1 && S.ones1[row + ':' + key], q = S.xy(row, key), t = S.tiles[row + ':' + key];
      if (t) { t.struck = true; t.set('default'); }   // a crossed digit's tile rests
      var h = o.fs * .9, x0 = one ? q.x - cw * .29 - o.fs * .2 : q.x - o.fs * .4, x1 = q.x + o.fs * .4, y0 = q.y + h / 2;
      var st = B.mk('ck-strike', '', x0, y0 - 2, { w: Math.hypot(x1 - x0, h), bg: t ? t.ink() : e ? e.style.color : INK });
      st.style.rotate = -Math.atan2(h, x1 - x0) + 'rad'; B.sfx('scratch', .25); return B.wait(CK.ENTER);
    };
    /* borrow, in four steps: 1 the number is crossed out, 2 a copy of it goes up to the borrow box, 3 the box turns gold as the number splits into "{n-1} + 1",
     * 4 the 1 goes to the next place on the right (beside its digit, in that digit's colour, or beside the new digit in its borrow box) while the {n-1} moves to the middle and rests, grey, with no box. */
    S.borrow = async function (from, to) {
      var f = S.xy('a', from), one0 = S.ones1 && S.ones1['a:' + from], src = S.cells['a:' + from], grey = PLACES.muted.base, n1 = S.top[from] - 1, fit = cw - 8;
      if (n1 < 0) throw new Error('nothing to borrow from at ' + from);
      await S.strike('a', from);
      var bt = S.carryTile(from), bw = bt ? parseFloat(bt.el.style.width) : fit, z = o.fs * .62, up = (one0 ? [one0, src] : [src]).map(function (e) { return B.clone(e); });   // the empty box opens as the copy leaves
      await B.fly(up.map(function (e, k) { return { el: e, from: e._from, x: f.x + (one0 ? (k - .5) * o.fs * .34 : 0), y: S.y.carry, fs: z, color: grey, lift: 0 }; }), { sfx: 'whoosh', vol: .5 });
      S.top[from] = n1;
      // the split: the box turns gold and the number opens into "{n-1} + 1", together
      var s = Math.min(z, (fit - 12) / 1.89), d = s * .66, mk = function (cls, txt) { return B.mk('ck-d ' + cls, txt, f.x, S.y.carry, { fs: s, color: bt ? CK.GOLD.ink : grey }); };
      var nv = mk('ck-new', String(n1)), plus = mk('', '+'), one = mk('ck-ten', '1');
      up.forEach(function (e) { B.rm(e); }); S.cells['carry:' + from] = nv;
      if (bt) { bt.set('default'); bt.highlight(true); bt.el.style.width = px(fit); bt.hold(nv); }
      nv.style.left = px(f.x - d); one.style.left = px(f.x + d); B.sfx('pop');
      await B.wait(CK.MORPH + 300);
      // the 1 goes to the place on the right; the {n-1} rests
      return S._give(one, to, z, function () {
        B.rm(plus); nv.style.left = px(f.x); nv.style.fontSize = px(z);
        if (bt) { bt.highlight(false); bt.el.style.width = px(bw); } else nv.style.color = '';
      });
    };
    S._give = async function (one, to, z, onGo) {   // the borrowed 1 goes beside the digit of the next place on the right
      var t = S.xy('a', to), grey = PLACES.muted.base, nvEl = S.cells['carry:' + to], lent = !!nvEl && nvEl.classList.contains('ck-new');   // a place that has already lent receives its 1 before the new digit written above: 13, not 14
      var id = (lent ? 'carry:' : 'a:') + to, ty = lent ? S.y.carry : t.y, ot = S.tiles[id], col = lent ? grey : ot ? ot.ink() : S.colour(S.byKey[to], 'a'); one._muted = lent;   // beside its number it takes that number's colour; in a borrow box it is grey, like the new digit there
      (S.ones1 = S.ones1 || {})[id] = one;
      await B.fly([{ el: one, x: t.x - (lent ? o.fs * .17 : cw * .29), y: ty, fs: o.fs * (lent ? .62 : .46), color: col, lift: lent ? 8 : (ty - S.y.carry) * .2 }], { sfx: 'whip', onGo: function () {
        onGo();
        if (lent) nvEl.style.left = px(t.x + o.fs * .17);   // 13 sits centred in its box
      } });
      if (ot) ot.hold(one);   // it follows its tile, as the digit does
      S.sh[to] = true; S.top[to] += 10; B.sfx('tick'); await B.wait(CK.ENTER); return one;
    };
    S.borrowChain = async function (to) {   // nearest non-zero place on the left lends; each zero on the way becomes a 9
      var from = S.left(to), path = [to];
      while (from && S.top[from] === 0) { path.unshift(from); from = S.left(from); }
      if (!from) throw new Error('nothing to borrow from');
      path.unshift(from);
      for (var i = 0; i < path.length - 1; i++) await S.borrow(path[i], path[i + 1]);
    };
    /* bring down the decimal: every decimal in the stack scales up, the scaled one comes down into the answer, then all go back to size */
    S.bringDown = async function () {
      if (S.cells['ans:dot']) return;   // it is there already
      if (!S.guideEl && !S.tableMode) await S.dotGuide();   // a table has its line already
      var c = S.byKey.dot, dots = ['a', 'b'].map(function (r) { return S.cells[r + ':dot']; }).filter(Boolean);
      dots.forEach(function (d) { d.style.transformOrigin = '0 ' + px((inkOf(d).cy - .5) * o.fs); d.style.scale = '2.4'; });   // each grows about its own centre, so it stays where it is   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
      B.sfx('hint'); await B.wait(CK.ENTER);
      await B.wait(CK.MORPH - CK.ENTER);   // fully grown first: that is the anticipation here
      var e = B.mk('ck-d ck-dot', '.', c.x, S.y.b, { fs: o.fs, color: o.plain ? INK : DOT, still: true }); S.cells['ans:dot'] = e;
      await B.fly([{ el: e, grown: 2.4, x: c.x, y: S.y.ans, fs: o.fs, lift: 0 }], { grow: false, sfx: 'sweep', vol: .5 });   // from the grown decimal, down the line, back to size on the way
      dots.forEach(function (d) { d.style.scale = '1'; }); await B.wait(CK.ENTER);   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
    };
    /* reveal: the sum or difference plays column by column from the right, each column the primary or the secondary way (mode), borrowing when needed */
    S.reveal = async function (ans, mode, hook) {   // hook(col) runs after each column (the MCQ board plays its detailed form there)
      var order = S.cols.slice().reverse();
      for (var i = 0; i < order.length; i++) {
        var c = order[i];
        if (c.kind === 'dot') { await S.bringDown(); continue; }
        if (o.op === '-' && S.top[c.key] < (+S.digit(o.b, c.key) || 0)) { await S.bandTo(c.key); await S.borrowChain(c.key); }
        await S.column(c.key, mode); if (hook) await hook(c); await B.wait(300);
      }
      S.unband(); B.sfx('solved'); await B.wait(CK.ENTER); S.revealed = true;
    };
    S.revealButton = function (ans, mode) {   // before it is tapped the Reveal button covers the whole answer area under the line, across all the columns
      var b = document.createElement('button'); b.className = 'ck-btn'; b.type = 'button'; b.textContent = 'Reveal';
      b.style.left = px((S.x0 + S.x1) / 2); b.style.top = px(S.y.ans); b.style.width = px(S.x1 - S.x0 + 16); b.style.height = px(rh * .9);
      b.addEventListener('click', function (ev) { if (S.revealStarted || (talking && ev.isTrusted)) return; S.revealStarted = true; b.remove(); B.run(function () { return S.reveal(ans, mode); }); });   // disabled stops the learner; the tutor's own b.click() still works
      B.root.appendChild(b); btns.push(b); paintBtn(b); S.revealBtn = b; return b;
    };
    return S;
  };

  /* ---------------------------------------------------------------- 12 drag into the table (learner) */
  /* Two numbers sit above the table, each on its own surface: a pill for each digit, the decimal as plain text between them. The learner drags one pill at
   * a time onto its place (or focuses it: Enter picks it up, the arrows step place to place, Enter drops it, Escape puts it back). While it is moved a
   * pill takes its 'ghost' look; at rest and as it drops it is 'default'. Nothing stays in its place on the surface.
   *   on its place    the pill fills the place, pill and place turn 'correct' (no mark)                              onDigit(info)
   *   on another one  the pill and that place turn 'wrong' (no mark), the pill shakes and goes home, default again   onWrong(info)
   *   on no place     it goes home, unmarked
   * When the last digit of a number is in: its decimal goes to the table, its places settle into their own colours, its surface leaves: onRight(info); after the last number: onDone.
   * info = {ok, row, str, index, k (which digit), digit}; onWrong adds {reason: 'align' | 'row', side, places, at: 'a:d1'}. */
  CK.PILL_STATES = ['default', 'ghost', 'correct', 'wrong'];
  CK.SHAKE = 768;
  CK.DIGIT = 420;   // from one written digit to the next
  CK.dragIn = function (S, o) {
    var B = S.B, cw = S.o.cw, dw = cw * .4, rh = S.o.rh, g = B.gen;
    o = Object.assign({ items: [], fs: S.o.fs, onDigit: null, onRight: null, onWrong: null, onDone: null }, o || {});
    var D = { items: [], placed: 0, slots: [] }, dotX = S.byKey.dot.x, keys = S.digitKeys(), rows = [];
    var pw = cw - 8, ph = rh - 8, gap = 8,   // a pill is the size of a tile
      dotW = o.fs * .3, pad = 14;
    function add(a, b) { return a + b; }
    function state(p, st) { p.state = CK.look(p.el, st); }
    function setPos(p, x, y) { p.x = x; p.y = y; p.el.style.left = px(x); p.el.style.top = px(y); }
    function size(p, w2, h2) { p.el.style.width = px(w2); p.el.style.height = px(h2); }
    function base(p) { return { row: p.it.row, str: p.it.str, index: p.it.i, k: p.k, digit: p.ch }; }
    function pause(ms) { return CK.reduced() && !B.quiet ? new Promise(function (res, rej) { setTimeout(function () { if (g === B.gen) res(); else rej(CANCEL); }, 500); }) : B.wait(ms); }   // a judged colour is seen even with reduced motion
    function slotAt(x, y) { return D.slots.filter(function (s) { return !s.full && !s.held && Math.abs(s.x - x) <= cw / 2 && Math.abs(s.y - y) <= rh / 2; })[0] || null; }
    function light(s) { D.slots.forEach(function (q) { if (q.tile) q.tile.el.toggleAttribute('data-lit', q === s); }); }
    function free(p) { return g === B.gen && !p.placed && !p.busy; }
    function toHome(p) { p.el.classList.remove('ck-dragging', 'ck-lifted', 'ck-snap'); p.kb = null; light(null); if (p.state === 'ghost') state(p, 'default'); size(p, pw, ph); setPos(p, p.home.x, p.home.y); }
    function drop(p) {   // judged at once; the board shows it in p.done
      if (!free(p)) return { ok: false, reason: 'placed' };
      var s = slotAt(p.x, p.y), it = p.it;
      if (!s) { p.busy = true; toHome(p); p.done = B.wait(CK.MORPH).then(function () { p.busy = false; }); p.done.catch(function () {}); return Object.assign(base(p), { ok: false, reason: 'off' }); }
      var ok = s.row === it.row && s.key === p.key; p.busy = true; s.held = true; light(null); p.kb = null;
      var info = Object.assign(base(p), { ok: ok, at: s.row + ':' + s.key });
      if (!ok) { var d = keys.indexOf(s.key) - keys.indexOf(p.key); Object.assign(info, d ? { reason: 'align', side: d > 0 ? 'right' : 'left', places: Math.abs(d) } : { reason: 'row' }); }
      else { p.placed = true; s.full = true; it.left--; }
      p.el.classList.remove('ck-dragging', 'ck-lifted'); p.el.classList.add('ck-snap'); state(p, 'default');
      if (s.tile) size(p, parseFloat(s.tile.el.style.width), parseFloat(s.tile.el.style.height));
      setPos(p, s.x, s.y); B.sfx('drop');
      p.done = (ok ? seat : refuse)(p, s, info); p.done.catch(function () {});
      return info;
    }
    async function seat(p, s, info) {
      var last = p.it.left === 0;
      await B.wait(CK.ENTER);
      state(p, 'correct'); if (s.tile) s.tile.set('correct');
      await pause(CK.ENTER);
      var had = document.activeElement === p.el;
      S.put(s.row, s.key, p.ch, { still: true }); if (s.tile) s.tile.set('correct');
      p.el.remove(); s.held = false;
      if (had) { var nx = all().filter(free)[0]; if (nx) nx.el.focus(); }
      if (o.onDigit) o.onDigit(info);
      if (last) await finish(p.it);
    }
    async function refuse(p, s, info) {
      await B.wait(CK.ENTER);
      state(p, 'wrong'); if (s.tile) s.tile.set('wrong'); B.sfx('blocked'); if (o.onWrong) o.onWrong(info);
      p.el.classList.add('ck-pshake');
      await pause(CK.SHAKE + 200);
      p.el.classList.remove('ck-pshake'); toHome(p);
      if (s.tile) s.tile.set('empty'); s.held = false;
      await B.wait(CK.MORPH);
      state(p, 'default'); p.busy = false;
    }
    async function finish(it) {   // the number is in: its decimal follows, its places settle, its surface leaves
      await pause(CK.FLASH);
      if (it.dot) { var e = S.put(it.row, 'dot', '.', { cls: 'ck-dot', still: true }), f = B.spot(it.dot); it.dot.remove(); await B.fly([{ el: e, from: f, x: dotX, y: S.y[it.row], fs: S.o.fs, color: e.style.color, lift: 0 }]); }
      keys.forEach(function (k) { var t = S.tiles[it.row + ':' + k]; if (t && S.cells[it.row + ':' + k]) t.set('default'); });
      B.rm(it.el);
      if (it.row === 'a') S.initTop();
      D.placed++; it.placed = true;
      if (o.onRight) o.onRight({ ok: true, row: it.row, str: it.str, index: it.i });
      if (D.placed === D.items.length) {
        if (o.onDone) o.onDone(D);
      }
    }
    function all() { return D.items.reduce(function (a, it) { return a.concat(it.pills); }, []); }
    o.items.forEach(function (it) { if (rows.indexOf(it.row) < 0) rows.push(it.row); });
    rows.forEach(function (r) { keys.forEach(function (k) { var t = S.tiles[r + ':' + k]; if (t) t.set('empty'); D.slots.push({ row: r, key: k, x: S.byKey[k].x, y: S.y[r], tile: t }); }); });
    o.items.forEach(function (it, i) {
      var chars = it.str.split(''), di = it.str.indexOf('.'), wl = di < 0 ? chars.length : di, ws = chars.map(function (ch) { return ch === '.' ? dw : cw; }), tot = ws.reduce(add, 0);
      var wide = chars.map(function (ch) { return ch === '.' ? dotW : pw; }), W2 = wide.reduce(add, 0) + gap * (chars.length - 1), x = it.x - W2 / 2, k = 0;
      it.i = i; it.home = { x: it.x, y: it.y }; it.placed = false; it.pills = []; it.dot = null;
      it.dotOff = di < 0 ? tot / 2 : ws.slice(0, di).reduce(add, 0) + dw / 2 - tot / 2;
      it.el = B.mk('ck-surf', '', it.x, it.y, { w: W2 + pad * 2, h: ph + pad * 2 });
      chars.forEach(function (ch, c) {
        var cx = x + wide[c] / 2; x += wide[c] + gap;
        if (ch === '.') { it.dot = B.mk('ck-d ck-dot', '.', cx, it.y, { fs: o.fs, color: DOT }); return; }
        var p = { it: it, k: k++, ch: ch, key: c < wl ? 'w' + (wl - c) : 'd' + (c - di), x: cx, y: it.y, home: { x: cx, y: it.y }, off: ws.slice(0, c).reduce(add, 0) + ws[c] / 2 - tot / 2, placed: false, busy: false, kb: null };
        var el = p.el = B.mk('ck-pill', ch, cx, it.y, { w: pw, h: ph, fs: o.fs }); state(p, 'default');
        el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', ch + ', digit ' + (p.k + 1) + ' of ' + it.str + '. Enter picks it up, the arrow keys move it, Enter drops it.');
        wire(p); it.pills.push(p);
      });
      it.left = it.pills.length; D.items.push(it);
    });
    function at(ev) { var r = B.root.getBoundingClientRect(), s = r.width / 924; return { x: (ev.clientX - r.left) / s, y: (ev.clientY - r.top) / s }; }
    function wire(p) {
      var el = p.el;
      el.addEventListener('pointerdown', function (ev) {
        if (!free(p) || ev.button > 0) return; ev.preventDefault(); try { el.setPointerCapture(ev.pointerId); } catch (e) { /* synthetic events */ }
        var q = at(ev); p.grab = { dx: q.x - p.x, dy: q.y - p.y }; p.kb = null; el.classList.add('ck-dragging', 'ck-ptr'); state(p, 'ghost'); el.focus({ preventScroll: true });
      });
      el.addEventListener('pointermove', function (ev) { if (!p.grab) return; var q = at(ev); setPos(p, q.x - p.grab.dx, q.y - p.grab.dy); light(slotAt(p.x, p.y)); });
      function up(ev) { if (!p.grab) return; p.grab = null; if (g !== B.gen) return; void el.offsetWidth; if (ev.type === 'pointercancel') toHome(p); else drop(p); }
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      function to(r, c) { p.kb = { r: r, c: c }; var s = D.slots[r * keys.length + c]; el.classList.add('ck-lifted'); state(p, 'ghost'); setPos(p, s.x, s.y); light(slotAt(s.x, s.y)); }
      el.addEventListener('keydown', function (ev) {
        el.classList.remove('ck-ptr');
        if (!free(p)) return; var k = ev.key, q = p.kb, n = keys.length - 1, m = rows.length - 1;
        if (k === 'Enter' || k === ' ') { if (q) drop(p); else to(0, 0); }
        else if (!q) return;
        else if (k === 'ArrowLeft') to(q.r, Math.max(0, q.c - 1)); else if (k === 'ArrowRight') to(q.r, Math.min(n, q.c + 1));
        else if (k === 'ArrowUp') to(Math.max(0, q.r - 1), q.c); else if (k === 'ArrowDown') to(Math.min(m, q.r + 1), q.c);
        else if (k === 'Escape') toHome(p); else return;
        ev.preventDefault();
      });
      el.addEventListener('blur', function () { el.classList.remove('ck-ptr'); if (p.kb && free(p)) toHome(p); });
    }
    /* for the tutor's hand (and the demo): one pill. D.move(0, 1, 'd1') carries digit 1 of number 0 over a place (its own row, or the row given); await D.release(0, 1) drops it. */
    D.move = function (i, k, key, row) { var p = D.items[i].pills[k]; if (!free(p)) return Promise.resolve(); p.el.classList.add('ck-lifted'); state(p, 'ghost'); setPos(p, S.byKey[key].x, S.y[row || p.it.row]); return B.wait(CK.MORPH).then(function () { light(slotAt(p.x, p.y)); }); };
    D.release = async function (i, k) { var p = D.items[i].pills[k], info = drop(p); await p.done; return info; };
    /* the earlier calls, for a whole number: all its pills move together, and drop judges each one */
    D.alignedX = function (i) { return dotX - D.items[i].dotOff; };
    D.glide = function (i, x, y) { D.items[i].pills.forEach(function (p) { if (free(p)) { p.el.classList.add('ck-lifted'); state(p, 'ghost'); setPos(p, x + p.off, y); } }); return B.wait(CK.MORPH); };
    D.drop = function (i) { var it = D.items[i], l = it.pills.filter(free).map(drop), bad = l.filter(function (q) { return !q.ok; })[0]; return bad || { ok: l.length > 0, row: it.row, str: it.str, index: i }; };
    return D;
  };

  /* ---------------------------------------------------------------- 13 written working, place by place (subtopic 1's form, no pictures) */
  /* steps: {text, lit:[atom], gap, rule} writes one line; {strike:{line, atoms}} strikes atoms of an earlier line; {light:{line, atoms}} lights them.
   * `line` is the index in steps; atoms count numbers only (a mixed number is one atom: its fraction is what lights). Text: "5 4/10 + 3 74/100". */
  CK.working = function (host, steps, o) {
    var B = host && host.root ? host : CK.board(host);
    o = Object.assign({ x: 14, y: 14, w: 340, fs: 30, pitch: 48, gap: 14, pad: 12, title: 'written working' }, o || {});
    var W = { B: B, i: 0, steps: steps, lines: {} }, ys = {}, y = o.y + o.pad + 30, first = true;
    steps.forEach(function (s, k) { if (s.text == null) return; if (!first) y += o.pitch + (s.gap || s.rule ? o.gap : 0); else y += o.pitch / 2; first = false; ys[k] = y; });
    var H = y + o.pitch / 2 + o.pad - o.y, cx = o.x + o.w / 2;
    B.mk('ck-wpanel', '', cx, o.y + H / 2, { w: o.w, h: H }); B.mk('ck-wtitle', o.title, cx, o.y + o.pad + 12);
    function colFor(f) { var d = f.split('/')[1]; return d === '10' ? PC.t : d === '100' ? PC.h : d === '1000' ? PC.th : INK; }
    function fr(f) { var p = f.split('/'), e = document.createElement('span'); e.className = 'ck-fr'; e.innerHTML = '<i>' + p[0] + '</i><i>' + p[1] + '</i>'; e.style.color = colFor(f); return e; }
    function atom(cls, minw) { var a = document.createElement('span'); a.className = 'ck-wa ' + cls; a.style.minWidth = px(minw); return a; }
    function build(text) {
      var re = /(\d+)\s+(\d+\/\d+)|(\d+\/\d+)|(\d+)|([+\-=()])/g, m, out = [], idx = 0;
      while ((m = re.exec(text))) {
        var a;
        if (m[1] !== undefined) { a = atom('ck-wm', 96); var wh = document.createElement('span'); wh.textContent = m[1]; wh.style.color = PC.whole; a.appendChild(wh); a.lit = fr(m[2]); a.appendChild(a.lit); a.idx = idx++; }
        else if (m[3]) { a = atom('ck-wf', 54); a.lit = fr(m[3]); a.appendChild(a.lit); a.idx = idx++; }
        else if (m[4]) { a = atom('ck-wi', 30); a.textContent = m[4]; a.style.color = PC.whole; a.lit = a; a.idx = idx++; }
        else { a = atom('ck-wop', m[5] === '(' || m[5] === ')' ? 14 : 24); a.textContent = m[5]; }
        out.push(a);
      }
      return out;
    }
    function atomsOf(k, list) { var L = W.lines[k]; return L ? L.atoms.filter(function (a) { return a.idx != null && list.indexOf(a.idx) >= 0; }) : []; }
    W.next = async function () {
      if (W.i >= steps.length) return false;
      var k = W.i++, s = steps[k];
      if (s.text != null) {
        if (s.rule) B.mk('ck-rule', '', cx, ys[k] - o.pitch / 2 - o.gap / 2 + 4, { w: o.w - 2 * o.pad });
        var row = B.mk('ck-wline', '', o.x + o.pad, ys[k], { fs: o.fs }), at = build(s.text);
        at.forEach(function (a) { row.appendChild(a); }); W.lines[k] = { el: row, atoms: at };
        (s.lit || []).forEach(function (i) { at.forEach(function (a) { if (a.idx === i) a.lit.classList.add('ck-wlit'); }); });
        B.sfx('pop'); await B.wait(CK.ENTER);
      } else if (s.strike) {
        atomsOf(s.strike.line, s.strike.atoms).forEach(function (a) { var sk = document.createElement('span'); sk.className = 'ck-wsk'; a.appendChild(sk); a.classList.add('ck-wdim'); void sk.offsetWidth; sk.classList.add('ck-on'); });
        B.sfx('scratch', .25); await B.wait(CK.MORPH);
      } else if (s.light) {
        if (s.light.atoms) atomsOf(s.light.line, s.light.atoms).forEach(function (a) { a.lit.classList.add('ck-wlit'); }); else W.light(s.light.line, true);
        B.sfx('hint'); await B.wait(CK.ENTER);
      }
      return true;
    };
    W.light = function (i, on) { var L = W.lines[i]; if (L) L.el.classList.toggle('ck-wrowlit', on !== false); return B.wait(CK.ENTER); };
    W.all = async function () { while (await W.next()) await B.wait(500); };
    W.done = function () { return W.i >= steps.length; };
    return W;
  };

  /* ---------------------------------------------------------------- 14 MCQ practice board (detailed form beside the compact form) */
  /* The detailed form: each row as digit x place value per column, each column totalled, ten of a place written as one of the next, the result row.
   * D.build() draws the two number rows; D.column(key) plays one column. The compact form is the column board S beside it. Addition only. */
  CK.detailed = function (B, S, o) {
    o = Object.assign({ x: 14, cdw: 104, fs: 22 }, o || {});
    var Y = { title: 168, names: 204, carry: 240, a: 278, b: 318, r1: 343, tot: 369, r2: 394, res: 421 };
    var keys = S.digitKeys(), D = { xs: {}, carry: {}, ct: {}, band: null, Y: Y }, nW = keys.filter(function (k) { return k[0] === 'w'; }).length, W = keys.length * o.cdw;
    keys.forEach(function (k, i) { D.xs[k] = o.x + (i + .5) * o.cdw; });
    function pv(k) { var c = S.byKey[k]; return c.kind === 'whole' ? String(Math.pow(10, c.idx - 1)) : '<span class="ck-fr"><i>1</i><i>' + Math.pow(10, c.idx) + '</i></span>'; }
    function term(n, k, x, y, fs) { var c = S.byKey[k]; return B.mk('ck-dt', '<span style="color:' + c.color + '">' + n + '</span><span class="ck-xv"> x ' + pv(k) + '</span>', x, y, { html: true, fs: fs || o.fs }); }
    function dg(str, k) { var d = S.digit(str, k); return d === '' ? (S.byKey[k].kind === 'whole' ? null : '0') : d; }
    D.build = async function () {
      B.mk('ck-wlabel', 'detailed form', o.x + W / 2, Y.title);
      var nfs = CK.fitName(keys.map(function (k) { return S.byKey[k].name; }), o.cdw - 8, 15);
      keys.forEach(function (k) { var c = S.byKey[k]; CK.tile(B, { x: D.xs[k], y: Y.names, w: o.cdw - 8, h: 28, place: placeOf(c), state: 'name', text: c.name, fs: nfs }); });
      await B.wait(CK.ENTER + 400);   // the place names, then the decimal line, then each number one digit at a time
      CK.decimalLine(B, { x: o.x + nW * o.cdw, top: Y.names - 16, bottom: Y.res + 24 }); await B.wait(CK.ENTER + 300);
      for (var r = 0; r < 2; r++) {
        for (var i = 0; i < keys.length; i++) { var n = dg(r ? S.o.b : S.o.a, keys[i]); if (n != null) { term(n, keys[i], D.xs[keys[i]], r ? Y.b : Y.a); await B.wait(CK.DIGIT); } }
        await B.wait(300);
      }
      B.mk('ck-rule', '', o.x + W / 2, Y.r1, { w: W - 12 }); B.mk('ck-rule', '', o.x + W / 2, Y.r2, { w: W - 12 });
      return B.wait(CK.ENTER);
    };
    D.column = async function (key) {
      var c = S.byKey[key], i = keys.indexOf(key), next = keys[i - 1] || null;
      var va = +dg(S.o.a, key) || 0, vb = +dg(S.o.b, key) || 0, ci = D.carry[key] || 0, tot = va + vb, bh;
      D.unband();
      bh = Y.res + 28 - (Y.names - 14);
      D.band = hue(B.mk('ck-colcard', '', D.xs[key], Y.names - 14 + bh / 2, { w: o.cdw - 8, h: bh }), placeOf(c)); D.key = key;
      B.sfx('tick'); await B.wait(CK.ENTER);
      var te = term(tot, key, D.xs[key], Y.tot); B.sfx('pop'); await B.wait(CK.ENTER);   // the column's own total (the carry in is not part of it)
      var all = tot + ci, res = all % 10;
      if (all >= 10) {   // ten of this place is one of the next: a small digit in the carry row, as in the compact form
        if (!next) throw new Error('no column to carry into');
        var src = te.firstChild, sp0 = B.spot(src, tot >= 10 ? 0 : null), ce = tot >= 10 ? B.clone(src, 0) : B.mk('ck-d', String(Math.floor(all / 10)), sp0.x, sp0.y, { fs: sp0.fs, color: sp0.color, still: true });   // from the 1 of 15 itself
        if (ce._from) sp0 = ce._from;
        var ct = D.ct[next] = CK.tile(B, { x: D.xs[next], y: Y.carry, w: 46, h: 28, place: 'muted', state: 'empty', carry: true }); D.carry[next] = Math.floor(all / 10);
        await B.fly([{ el: ce, from: sp0, x: D.xs[next], y: Y.carry, fs: o.fs * .85, color: ct.ink(), lift: 36 }], { sfx: 'lift' }); ct.hold(ce); ct.set('default'); await B.wait(CK.ENTER);   // a plain grey digit, not lit
      }
      var re = term(res, key, D.xs[key], Y.res), num = re.firstChild; num.style.color = CK.GOLD.ink; num.style.transition = 'color ' + CK.ENTER + 'ms';
      var chip = B.mk('ck-chip', '', D.xs[key], Y.res, { w: Math.min(o.cdw - 10, re.offsetWidth + 14), h: re.offsetHeight + 4 }); chip.style.borderRadius = '9px'; B.sfx('pop');   // the answer lights here too   // canvas-check: allow the kit's own sizes (approved look, 14 Dec handoff)
      await B.wait(CK.ENTER + CK.FLASH); B.rm(chip); num.style.color = c.color; await B.wait(CK.ENTER);
    };
    D.unband = function () { if (D.band) { B.rm(D.band); D.band = null; if (D.ct[D.key]) D.ct[D.key].highlight(false); } };
    return D;
  };

  /* an option's look is its data-state: 'default' | 'selected' | 'correct' | 'wrong' | 'disabled' | 'attention' (the Canvas answer option, with data-mark="none": no tick, no cross).
   * A tap is judged at once. Wrong: red, it shakes, and it stays red until the question is solved. Right: green, and every other option is disabled. */
  CK.OPTION_STATES = ['default', 'selected', 'correct', 'wrong', 'disabled', 'attention'];
  CK.mcq = function (B, o) {
    o = Object.assign({ question: '', options: [], a: null, b: null, op: '+', detailed: false, onRight: null, onWrong: null }, o || {});
    var M = { B: B, opts: [], state: 'asking', S: null, D: null, worked: null }, n = o.options.length, w = 200, gap = 14, x0 = 462 - (n * w + (n - 1) * gap) / 2 + w / 2;
    M.q = B.mk('ck-q', o.question, 462, 38, { fs: 30 });
    o.options.forEach(function (op, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ck-opt'; b.textContent = op.text; CK.look(b, 'default'); b.dataset.mark = 'none';
      b.style.left = px(x0 + i * (w + gap)); b.style.top = px(100); b.style.width = px(w); b.style.height = px(64);
      b.addEventListener('click', function () { M.pick(i); });
      b.addEventListener('keydown', function (ev) { var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (d && M.opts[i + d]) { ev.preventDefault(); M.opts[i + d].focus(); } });
      B.root.appendChild(b); M.opts.push(b);
    });
    M.set = function (i, st) {   // the tutor can also set a look: M.set(1, 'attention')
      if (CK.OPTION_STATES.indexOf(st) < 0) throw new Error('unknown option state: ' + st);
      var b = M.opts[i], off = st !== 'default' && st !== 'selected' && st !== 'attention';
      CK.look(b, st); if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    };
    M.pick = function (i) {
      var op = o.options[i], b = M.opts[i]; if (M.state !== 'asking' || b.getAttribute('aria-disabled')) return;
      if (!op.right) { M.set(i, 'wrong'); b.classList.add('ck-pshake'); setTimeout(function () { b.classList.remove('ck-pshake'); }, CK.SHAKE); if (o.onWrong) o.onWrong(op); return; }   // the mark is a look only: the gate plays any sound
      M.state = 'worked'; M.opts.forEach(function (x, k) { M.set(k, x === b ? 'correct' : 'disabled'); });
      if (o.onRight) o.onRight(op);
      M.worked = B.run(function () { return M.work(op); });
    };
    M.work = async function (op) {   // the worked answer: the compact column board below, secondary way, column by column (and the detailed form beside it)
      var det = (o.detailed || op.detailed) && o.op === '+', D = Math.max((o.a.split('.')[1] || '').length, (o.b.split('.')[1] || '').length, 1);
      var af = o.a.indexOf('.') < 0 ? o.a + '.' : o.a, bf = o.b.indexOf('.') < 0 ? o.b + '.' : o.b;
      var full = function (s) { var p = s.split('.'); return p[0] + '.' + ((p[1] || '') + '000000').slice(0, D); };
      var S = M.S = CK.sum(B, det ? { op: o.op, a: full(o.a), b: full(o.b), cx: 720, ya: 300, rh: 56, cw: 80, fs: 40, hfs: 11 } : { op: o.op, a: full(o.a), b: full(o.b), cx: 462, ya: 300, rh: 64, fs: 46 });
      if (det) B.mk('ck-wlabel', 'compact form', 720, 168);
      S.heads(); await B.wait(CK.ENTER + 400);                                                   // 1: the place names
      S.dotGuide(); await B.wait(CK.ENTER); ['a', 'b'].forEach(function (r) { S.put(r, 'dot', '.', { cls: 'ck-dot' }); }); await B.wait(CK.ENTER + 300);   // 2: the decimal line, then the decimals on it
      await S.writeDigits('a', af); await B.wait(300);                                           // 3: the first number, one digit at a time
      await S.writeDigits('b', bf); S.sign(); S.rule(); await B.wait(CK.MORPH);                  // 4: the second number, one digit at a time, then its sign and the line under it
      var holes = []; [['a', af], ['b', bf]].forEach(function (r) { var have = (r[1].split('.')[1] || '').length; for (var j = have + 1; j <= D; j++) holes.push([r[0], 'd' + j]); });
      for (var h = 0; h < holes.length; h++) await S.fillZeros([holes[h]]);                     // 5: the hint and its 0, one place at a time
      var Dt = null; if (det) { Dt = M.D = CK.detailed(B, S); await Dt.build(); await B.wait(300); }
      // 6: solved one digit at a time, from the right
      await S.reveal(op.text, 'secondary', Dt ? function (c) { return c.kind === 'dot' ? null : Dt.column(c.key); } : null);
      if (Dt) Dt.unband();
    };
    return M;
  };

  /* ---------------------------------------------------------------- step card */
  CK.stepCard = function (B, kind, o) {
    o = Object.assign({ x: 770, y: 250, w: 300 }, o || {});
    var steps = ['Line up the decimals.', 'Fill empty places with 0.', kind === 'sub' ? 'Subtract from the right, borrowing when needed.' : 'Add from the right, carrying when needed.', 'Bring down the decimal.'];
    var C = { rows: [], lit: -1 };
    C.el = B.mk('ck-stepcard', '', o.x, o.y, { w: o.w });
    steps.forEach(function (s, i) { var r = document.createElement('div'); r.className = 'ck-step'; r.innerHTML = '<b>' + (i + 1) + '</b><span></span>'; r.lastChild.textContent = s; C.el.appendChild(r); C.rows.push(r); });
    C.light = function (n) { C.rows.forEach(function (r, i) { r.classList.toggle('ck-lit', i === n - 1); }); C.lit = n; B.sfx('tick'); return B.wait(CK.ENTER); };
    C.unlight = function () { C.rows.forEach(function (r) { r.classList.remove('ck-lit'); }); C.lit = -1; return B.wait(CK.ENTER); };
    return C;
  };

  /* ---------------------------------------------------------------- the number pad and its input (Content Canvas control:numpad, with no tail) */
  /* input: the box the pad writes in. CK.input(B, {x, y, w, h, fs, digits, text, carry, label, answer}) -> F. Its look is its data-state, and it never draws a tick or a cross:
   *   'default' (white, light violet border; also the box being typed in) | 'disabled' (tint, no border) | 'attention' (the gold ring) |
   *   'correct' | 'wrong' (green or red; F.set('wrong', true) also shakes it) | 'written' (the digits alone, no box)
   * carry: true is the small grey one, for a carry or the new digit of a borrow.
   * On a pad with the decimal key, a box (not a carry box) also takes one '.'; digits counts the digits only. answer may hold a decimal ('2.7').
   * answer: '27' judges it as it is typed on a pad: once it holds as many digits as the answer (or ✓ puts in fewer), it is green, or red and shaking;
   *   the next digit typed takes the place of a red one. Without answer it is never judged by itself (F.set('correct') does it). */
  CK.INPUT_STATES = ['default', 'disabled', 'attention', 'correct', 'wrong', 'written'];   // 0.24.2: no 'emphasis' (an old call to it gets 'default')
  CK.input = function (B, o) {
    o = Object.assign({ x: 462, y: 260, w: 70, h: 64, fs: 44, digits: 1, text: '', carry: false, label: 'Answer', onTap: null, answer: null }, o || {});
    var e = B.mk('ck-box' + (o.carry ? ' ck-box-carry' : ''), o.text, o.x, o.y, { w: o.w, h: o.h, fs: o.fs }), F = { el: e, o: o, value: String(o.text), state: 'default' };
    e.setAttribute('role', 'button'); e.setAttribute('aria-label', o.label); CK.look(e, 'default'); e.dataset.mark = 'none'; e.tabIndex = 0;
    F.text = function (v) { F.value = String(v); e.textContent = F.value; e.setAttribute('aria-label', o.label + (F.value ? ' ' + F.value : ', empty')); return F; };
    F.set = function (st, shake) {
      if (st === 'emphasis') st = 'default'; if (CK.INPUT_STATES.indexOf(st) < 0) throw new Error('unknown input state: ' + st);
      F.state = CK.look(e, st);
      var off = st === 'disabled' || st === 'written' || st === 'correct'; e.tabIndex = off ? -1 : 0; if (off) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled');
      if (shake) F.shake(); return F;
    };
    F.live = function () { return !e.hasAttribute('aria-disabled'); };
    F.shake = function () { e.classList.remove('ck-pshake'); void e.offsetWidth; e.classList.add('ck-pshake'); setTimeout(function () { e.classList.remove('ck-pshake'); }, CK.SHAKE); };
    F.tap = function () { if (F.live() && !talking && o.onTap) o.onTap(F); };
    e.addEventListener('click', function () { F.tap(); });
    F.text(F.value); return F;
  };
  /* numpad: CK.numpad(B, {x, y, key, cols, dot, onKey}) -> P. Anywhere on a board, always open, no tail. cols 3 (1-9, then remove, 0, put in) or 6 (two rows, the Canvas order).
   * dot: true adds the decimal key '.': cols 3 is 1-9, then decimal, 0, remove, and put in as a wide key under them; cols 6 is 1-6, then 7, 8, 9, 0, decimal, remove,
   *   and the wide put-in key. It is disabled while the input cannot take a decimal (it has one, or it is a carry box). Off by default: the pad is as before.
   * onKey(k): '0' to '9', 'del', 'ok'. P.press(k) is the tutor's own press. P.set(k, state): 'default' | 'disabled'. P.enable(false): every key disabled.
   * P.into(F, {onPut}) lets it write in an input (several may share one pad: a tap chooses), P.focus(F) chooses one.
   * × and ✓ are disabled while the input is empty (or none is chosen), and default once it holds a digit.
   * While the tutor speaks, or after P.enable(false), every key and the pad's surface are disabled (grey). */
  CK.KEY_STATES = ['default', 'disabled'];   // 0.24.0: no 'emphasis' (an old call to it gets 'default')
  CK.numpad = function (B, o) {
    o = Object.assign({ x: 790, y: 270, key: 64, cols: 3, dot: false, onKey: null }, o || {}); o.key = Math.max(44, o.key);   // never smaller than a finger can hit
    var list = o.dot ? (o.cols === 6 ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', 'del', 'ok'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del', 'ok'])
      : o.cols === 6 ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'del', 'ok'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'], rows = o.dot ? 12 / o.cols + 1 : 12 / o.cols;
    var w0 = o.cols * o.key + (o.cols - 1) * 8 + 16, h0 = rows * o.key + (rows - 1) * 8 + 16 + 5;
    var el = B.mk('ck-padbox', '', o.x, o.y, { w: w0, h: h0 }), P = { el: el, keys: {}, on: true, w: w0, h: h0 }, want = {}, cur = null;
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Number pad'); el.style.gridTemplateColumns = 'repeat(' + o.cols + ',' + px(o.key) + ')';
    list.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ck-key' + (k === 'del' ? ' ck-kback' : k === 'ok' ? ' ck-ktick' : ''); b.dataset.key = k;
      b.textContent = k === 'del' ? '×' : k === 'ok' ? '✓' : k; if (k === 'del') b.setAttribute('aria-label', 'Delete'); if (k === 'ok') b.setAttribute('aria-label', 'Check'); if (k === '.') { b.setAttribute('aria-label', 'Decimal'); b.classList.add('ck-kdot'); }   // canvas-check: allow the number pad's put-in key (a tick), approved in the 14 Dec handoff
      b.style.width = b.style.height = px(o.key); if (o.dot && k === 'ok') { b.style.width = 'auto'; b.style.gridColumn = '1 / -1'; }   // with the decimal key, put in is one wide key under the rest b.style.fontSize = px(Math.max(24, Math.round(o.key * (k === '.' ? .62 : .48))));   // the decimal is drawn a bit larger, so it reads as a key
      b.addEventListener('click', function (ev) { if (ev.isTrusted && CK.stateOf(b) === 'disabled') return; P.press(k); });   // disabled stops the learner; the tutor's own click still works
      want[k] = 'default'; el.appendChild(b); P.keys[k] = b;
    });
    P.paint = function () { var all = talking || !P.on; CK.look(el, all ? 'disabled' : 'default'); if (all) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
      list.forEach(function (k) { var b = P.keys[k], st = all ? 'disabled' : want[k]; CK.look(b, st); if (st === 'disabled') b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }); };
    P.set = function (k, st) { if (st === 'emphasis') st = 'default'; if (CK.KEY_STATES.indexOf(st) < 0) throw new Error('unknown key state: ' + st); want[k] = st; P.paint(); return P; };
    P.enable = function (on) { P.on = on !== false; P.paint(); return P; };
    P.press = function (k) {
      if (o.onKey) return o.onKey(k);
      if (!cur) { B.sfx('blocked'); return false; }
      var v = cur.value, f = cur;
      var want0 = f.o.answer == null ? null : String(f.o.answer);
      if (k === 'ok') { if (v === '') { B.sfx('blocked'); return false; } B.sfx('select'); if (want0 != null) return judge(f); f.set('default'); cur = null; edits(); if (f._put) f._put(v); return true; }
      if (k === 'del') { if (v === '') { B.sfx('blocked'); return false; } B.sfx('deselect'); f.text(v.slice(0, -1)); f._fresh = false; if (f.state === 'wrong') f.set('default'); edits(); return true; }
      if (k === '.') { if (!dotOK(f)) { B.sfx('blocked'); f.shake(); return false; } if (f._fresh) v = ''; }
      else if (f._fresh) v = ''; else if (v.replace('.', '').length >= f.o.digits) { B.sfx('blocked'); f.shake(); return false; }
      B.sfx('select'); f.text(v + k); f._fresh = false; if (f.state === 'wrong') f.set('default');
      if (want0 != null && f.value.length >= want0.length) return judge(f);   // an answer is judged as soon as it is all there
      edits(); return true;
    };
    function judge(f) {   // looks only: the kit plays no right or wrong sound
      var v = f.value;
      if (v === String(f.o.answer)) { f.set('correct'); cur = null; edits(); if (f._put) f._put(v, true); return true; }
      f.set('wrong', true); f._fresh = true; edits(); if (f._put) f._put(v, false); return true;   // it waits in red; the next digit takes its place
    }
    function dotOK(f) { return !f.o.carry && (f._fresh || f.value.indexOf('.') < 0); }   // one decimal in a box; none in a carry box
    function edits() { var on = !!cur && cur.value !== ''; want.del = want.ok = on ? 'default' : 'disabled'; if (o.dot) want['.'] = cur && dotOK(cur) ? 'default' : 'disabled'; P.paint(); }   // × and ✓ are disabled on an empty input
    P.held = function () {};   // the boxes look the same while the tutor speaks; only the keys go disabled
    P.focus = function (f) { if (cur && cur !== f && cur.state !== 'wrong') cur.set('default'); cur = f; f._fresh = true; if (f.state !== 'wrong') f.set('default'); edits(); return P; };   // the first digit typed takes the place of what was there
    P.into = function (f, q) { f._put = q && q.onPut; f.o.onTap = function () { P.focus(f); }; P.type(f.el); return P; };
    P.type = function (e) {   // a real keyboard, while this element (the pad, or a box it fills) has the focus
      e.addEventListener('keydown', function (ev) {
        var k = /^[0-9]$/.test(ev.key) ? ev.key : ev.key === 'Backspace' || ev.key === 'Delete' ? 'del' : ev.key === 'Enter' ? 'ok' : (ev.key === '.' || ev.key === ',') && P.keys['.'] ? '.' : null;
        if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return; ev.preventDefault(); if (CK.stateOf(P.keys[k]) !== 'disabled') P.press(k);
      });
    };
    P.type(el); if (o.onKey) P.paint(); else edits(); pads.push(P); return P;
  };

  /* ---------------------------------------------------------------- digit-by-digit entry */
  /* CK.entry(S, {padX, padY, pad, onChange, onCheck, work, onWork}) -> E. One input per place in the answer row, filled from the right with the number pad.
   * work: true also asks for each carry (over the next place) and each borrow (over the place that lends), one at a time, when its column is reached.
   *   A borrow is a pair of boxes side by side: first the new digit (the number less 1), then the 1 it gives. Both come when the borrow's turn comes.
   *   A work digit is judged as it is typed: wrong is red and shakes, and the next digit typed takes its place; right is green. A carry then rests as the kit's
   *   own carry; a borrow rests when both its boxes are right (the new digit stays, the 1 goes to the next place).
   *   onWork({kind, part, key, value, right}): kind 'carry' or 'borrow'; part 'new' or 'one' for a borrow. E.settled() waits for that motion.
   * live: true judges each answer digit as it is typed too, the same way (green, or red and shaking until the next digit takes its place); Check is ready
   *   only when every digit is right. Without it the answer is judged only by E.judge(): green and red boxes; a red one is typed over.
   * dot: true (0.25.0) gives the pad its decimal key and makes the answer's decimal a box too: it is asked after the decimal places (and their carry), before the
   *   ones, and wants '.'. Its id is 'dot'. Without it the decimal is written by itself, as before.
   * × is disabled while there is nothing to remove, ✓ while the answer is not ready. E.write(): the boxes go and the digits stay. E.set(id, state), id 'd1' or 'carry:d1'. */
  CK.entry = function (S, o) {
    var B = S.B; o = Object.assign({ padX: 790, padY: 270, pad: null, onChange: null, onCheck: null, work: false, onWork: null, live: false, dot: false }, o || {});
    var E = { vals: {}, boxes: {}, fields: {} }, keys = S.digitKeys().reverse(), cw = S.o.cw, rh = S.o.rh, add = S.o.op === '+', cur = null, busy = Promise.resolve(), moving = 0, off = false, done = {};
    function field(id, q) { var f = E.fields[id] = CK.input(B, q); f.id = id; E.boxes[id] = f.el; f.o.onTap = function () { tapped(id); }; return f; }
    keys.forEach(function (k) { var t = S.tiles['ans:' + k]; field(k, { x: S.byKey[k].x, y: S.y.ans, w: t ? cw - 8 : cw - 10, h: t ? rh - 8 : rh * .84, fs: S.o.fs, label: (S.byKey[k].name || '') + ' digit' }); });
    var dotBox = o.dot && !!S.byKey.dot && !S.cells['ans:dot'], ans = keys.concat(dotBox ? ['dot'] : []);   // the boxes of the answer row
    if (dotBox) field('dot', { x: S.byKey.dot.x, y: S.y.ans, w: Math.round(cw * .4), h: S.tiles['ans:' + keys[0]] ? rh - 8 : rh * .84, fs: S.o.fs, label: 'decimal' });
    else if (S.byKey.dot && !S.cells['ans:dot']) S.put('ans', 'dot', '.', { cls: 'ck-dot' });
    var wantOf = function (id) { return id === 'dot' ? '.' : String(+S.digit(S.o.ans, id) || 0); };
    // the order the places are asked in, and what each work place should hold
    var order = [], top = {}, c1 = 0, info = {};
    keys.forEach(function (k) { top[k] = +S.digit(S.o.a, k) || 0; });
    keys.forEach(function (k) {
      var vb = +S.digit(S.o.b, k) || 0; if (dotBox && k === 'w1') order.push('dot');   // the decimal comes down before the ones are worked
      if (add) { var tot = top[k] + vb + c1, nk = S.left(k); order.push(k); c1 = Math.floor(tot / 10); if (o.work && c1 && nk) { order.push('carry:' + nk); info['carry:' + nk] = { kind: 'carry', key: nk, from: k, want: String(c1) }; } }
      else {
        if (top[k] < vb) {
          var path = [k], f = S.left(k); while (f && top[f] === 0) { path.unshift(f); f = S.left(f); } if (f) path.unshift(f);
          for (var i = 0; i < path.length - 1; i++) { top[path[i]] -= 1; top[path[i + 1]] += 10; if (o.work) { order.push('carry:' + path[i], 'one:' + path[i]); info['carry:' + path[i]] = { kind: 'borrow', part: 'new', key: path[i], to: path[i + 1], want: String(top[path[i]]) }; info['one:' + path[i]] = { kind: 'borrow', part: 'one', key: path[i], to: path[i + 1], want: '1' }; } }
        }
        order.push(k);
      }
    });
    E.order = order;
    var val = function (id) { return E.vals[id]; }, next = function () { for (var i = 0; i < order.length; i++) if (val(order[i]) == null || E.fields[order[i]].state === 'wrong') return order[i]; return null; };
    var pairW = Math.round((cw - 12) / 2), pairX = pairW / 2 + 2;   // a borrow pair: two boxes, 4 apart, as wide together as a carry box and a bit more
    function open(id) {   // a work box is there only when its turn comes; a borrow brings its pair
      if (E.fields[id]) return; var q = info[id], x = S.byKey[q.key].x, h = S.carryH || Math.min(S.o.fs * .86, rh * .8 - 14), name = S.byKey[q.key].name || '';
      if (q.kind === 'carry') { field(id, { x: x, y: S.y.carry, w: Math.round(cw * .72), h: h, fs: S.o.fs * .6, carry: true, label: name + ' carry' }); P.type(E.fields[id].el); return; }
      S.strike('a', q.key);
      [['carry:', -1, ' new digit'], ['one:', 1, ' 1 to give']].forEach(function (p) { var fid = p[0] + q.key; field(fid, { x: x + p[1] * pairX, y: S.y.carry, w: pairW, h: h, fs: S.o.fs * .6, carry: true, label: name + p[2] }); P.type(E.fields[fid].el); });
    }
    function sync(to) {
      cur = to || next(); if (cur) open(cur);
      order.forEach(function (id) { var f = E.fields[id]; if (!f || done[id] || f.state === 'wrong' && id !== cur) return; if (f.state !== 'disabled' || !off) f.set(off ? 'disabled' : id === cur && f.state === 'wrong' ? 'wrong' : 'default'); });
      edits();
    }
    function edits() { P.set('ok', E.ready() ? 'default' : 'disabled'); P.set('del', backTo() ? 'default' : 'disabled'); if (P.keys['.']) P.set('.', cur ? 'default' : 'disabled'); }   // the decimal key is live in every box: a decimal in a digit box is wrong, as a digit in the decimal box is   // × and ✓ are disabled while they would do nothing
    function tapped(id) { if (moving) return; if (val(id) != null || id === next()) { sync(id); } else B.sfx('blocked'); }
    function filled() { return ans.filter(function (k) { return E.vals[k] != null; }).length; }
    function fire(ev, more) { if (o.onChange) o.onChange(Object.assign({ event: ev, filled: filled(), ready: E.ready(), value: E.value() }, more || {})); }
    E.ready = function () { return filled() === ans.length && !moving && order.every(function (id) { return val(id) != null && (!o.live || done[id]); }); };
    E.digit = function (d) {
      if (moving) { B.sfx('blocked'); return false; }
      if (!cur) { B.sfx('blocked'); E.fields[order[order.length - 1]].shake(); return false; }
      var id = cur, f = E.fields[id]; d = String(d); B.sfx('select');
      if (info[id]) return typedWork(id, f, d);
      if (o.live) {   // judged as it is typed
        var ok = d === wantOf(id); E.vals[id] = d; f.text(d);
        if (!ok) { f.set('wrong', true); edits(); fire('digit', { key: id, right: false }); return true; }   // it waits in red; the next digit takes its place
        done[id] = true; f.set('correct'); unmark(id); sync(); fire('digit', { key: id, right: true }); return true;
      }
      E.vals[id] = d; f.text(d); if (f.state === 'wrong') f.set('default'); unmark(id); sync(); fire('digit'); return true;
    };
    function unmark(key) { S.marks = S.marks.filter(function (m) { if (m.until === key) { S.hl(m.el, false); return false; } return true; }); }   // a carry rests once its column has its answer
    function typedWork(id, f, d) {
      var q = info[id], right = d === q.want; f.text(d);
      if (o.onWork) o.onWork(Object.assign({ kind: q.kind, key: q.key, value: d, right: right }, q.part ? { part: q.part } : {}));
      if (!right) { f.set('wrong', true); edits(); fire('work'); return true; }   // it waits in red; the next digit takes its place
      E.vals[id] = d; done[id] = true; f.set('correct');
      if (q.part === 'new') { sync(); fire('work'); return true; }   // the new digit stays green; the 1 beside it is next
      moving++; P.enable(false); cur = null;
      busy = B.run(async function () { await B.wait(CK.ENTER + CK.FLASH); await (q.kind === 'carry' ? restCarry(q, f) : restBorrow(info['carry:' + q.key], E.fields['carry:' + q.key], f)); moving--; P.enable(!off); sync(); fire('work'); });
      return true;
    }
    async function restCarry(q, f) {   // the box goes, the carry stays: a plain grey digit
      var e = S.put('carry', q.key, q.want, { cls: 'ck-carry', size: .6, still: true }), t = S.carryTile(q.key); e.style.color = PLACES.muted.base;
      if (t) { t.hold(e); S.land('carry', q.key, [e]); }
      f.set('written'); B.rm(f.el); S.carryv[q.key] = +q.want; S.mark(e, q.key); await B.wait(CK.ENTER);
    }
    async function restBorrow(q, f, g) {   // the boxes go, the new digit stays (it moves to the middle of its place), and the 1 goes to the next place on the right
      var z = S.o.fs * .62, x = S.byKey[q.key].x, grey = PLACES.muted.base, nv = B.mk('ck-d ck-new', q.want, x - pairX, S.y.carry, { fs: z, color: grey, still: true }), one = B.mk('ck-d ck-ten', '1', x + pairX, S.y.carry, { fs: z, color: grey, still: true }), t = S.carryTile(q.key);
      S.cells['carry:' + q.key] = nv; S.top[q.key] -= 1; if (t) { t.set('default'); t.hold(nv); }
      f.set('written'); B.rm(f.el); g.set('written'); B.rm(g.el); await S._give(one, q.to, z, function () { nv.style.left = px(x); });
    }
    E.settled = function () { return busy; };
    function backTo() {   // the box × would empty: this one if it holds a digit, else the last one before it that is not settled
      if (moving || off) return null;
      var at = cur ? order.indexOf(cur) : order.length, f = cur && E.fields[cur], id = null;
      if (f && f.value !== '' && !done[cur]) id = cur; else for (var i = at - 1; i >= 0 && !id; i--) if (val(order[i]) != null && !done[order[i]]) id = order[i];
      return id;
    }
    E.back = function () {
      var id = backTo();
      if (!id) { B.sfx('blocked'); return false; }
      E.fields[id].text('').set('default'); delete E.vals[id]; B.sfx('deselect'); sync(id); fire('back'); return true;
    };
    E.value = function () { return S.cols.map(function (c) { return c.kind === 'dot' && !dotBox ? '.' : (E.vals[c.key] != null ? E.vals[c.key] : '_'); }).join(''); };
    E.check = function () { if (!E.ready()) { B.sfx('blocked'); return false; } B.sfx('select'); if (o.onCheck) o.onCheck(E.value()); fire('check'); return true; };
    E.judge = function () {   // looks only: the gate plays any sound. A right digit stays; a wrong one is typed over
      var wrong = ans.filter(function (k) { var r = E.vals[k] != null && String(E.vals[k]) === wantOf(k); done[k] = r; E.fields[k].set(r ? 'correct' : 'wrong', !r); return !r; });
      cur = wrong[0] || null; edits(); return { right: !wrong.length, wrong: wrong };
    };
    E.write = function () { ans.forEach(function (k) { var f = E.fields[k]; if (f.state === 'written') return; if (E.vals[k] != null) { if (k === 'dot') S.put('ans', 'dot', '.', { cls: 'ck-dot', still: true }); else S.ansEl[k] = S.put('ans', k, E.vals[k], { still: true }); } f.set('written'); done[k] = true; B.rm(f.el); }); P.enable(false); cur = null; off = true; };
    E.set = function (id, st) { E.fields[id].set(st); return E; };
    E.enable = function (on) { off = on === false; P.enable(!off && !moving); sync(cur); return E; };
    E.fill = async function (str) {   // the tutor's move: digits typed from the right, one place at a time (and each work digit in its turn)
      order.forEach(function (id) { if (!done[id] && E.fields[id] && E.vals[id] != null) { E.fields[id].text(''); E.fields[id].set('default'); delete E.vals[id]; } }); sync();
      for (var i = 0; i < order.length; i++) {
        var id = order[i]; if (done[id]) continue; if (cur !== id) sync(id);
        var dg = info[id] ? info[id].want : id === 'dot' ? '.' : S.digit(str, id); E.digit(dg === '' ? 0 : dg); await B.wait(CK.ENTER); await busy;
      }
    };
    var P = E.pad = o.pad || CK.numpad(B, { x: o.padX, y: o.padY, key: 64, dot: o.dot });
    var press = function (k) { return k === 'del' ? E.back() : k === 'ok' ? E.check() : E.digit(k); }; P.press = press; P.held = function () { sync(cur); };
    ans.forEach(function (k) { P.type(E.fields[k].el); });
    sync(); return E;
  };

})(window);

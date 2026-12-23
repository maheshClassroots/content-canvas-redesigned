/* sums-kit.js 0.19.2 (2026-12-08: the smoke follows the train's speed - soft puffs while it runs, none as it comes to rest and none at rest. 0.19.1, same day: the smoke puffs are bigger, outlined and live longer, so they show while the train moves. 0.19.0, same day: smoke puffs rise from the engine's chimney while the train moves (coming in, moving off). 0.18.0, same day: on the train the working column stands right of the middle, so its card no longer covers a take-away label under the first carriages (2.1s); SK.train takes colX and colY. 0.17.0, same day: the train comes in with its own minimal sound - soft chuffs that slow as it brakes, one gentle toot as it stops (was a rumble and a rattle). 0.16.0, same day: every number card takes the Content Canvas surface and its states - rest, tappable, emphasis (picked), disabled (the rest after a pick); the look is in sums-kit.css. 0.15.2, same day: opens from disk too - with vendor/rive-files.js loaded, rive.wasm and the .riv files come from it, not a fetch (a file:// page was refused them: CORS). 0.15.1, same day: the monkey sits a little lower on the trunk and turns left with the .riv's own turn once it has settled. 0.15.0, same day: at the end the monkey sits beside the bunch looking left at it (no banana in hand); the add labels sit on one line; while a column stands everything else is muted, not blurred; the river takes every place, size and file as an option; unused art removed. 0.14.3, same day: the river's column stands a little right of the middle, at the top. 0.14.2, same day: the tray is solid blue; stone numbers white (dark on a gold stone); the river's column stands in the sky above the stones. 0.14.1, same day: a stone's ripples when the monkey lands spread about a quarter less (a soft mask on the stone's canvas). 0.14.0, 2026-12-07: the river is Jeevan's painting (river-bg.png, the banana plant in it) with his Rive stones (stone.riv) in two rows across the water; a stone dips and ripples as the monkey lands on it; the monkey ends on the painted plant. 0.13.0, same day: carriages engine red with white numbers; every arc and change label violet (Spark's too), labels with no surface; comparing two carriages lights them in the yellow theme. 0.12.1, same day: label pills have no border. 0.12.0, same day: the train - engine redrawn facing forward; the track first, the train slides in from the right with its sound, each carriage lights with its number (empty ones become muted ? carriages), the question top right with no box, then the steps; moving off goes forward; an arc's arrowhead rides the curve as it is drawn. 0.11.0, same day: text cards white, the step being read lit light purple with no border; a borrowed 12 or a carried 1 lights in its column's top-down reading (its box was under the column band). 0.10.0, same day: runs on column kit 0.25.0 - tens, hundreds and thousands take the tenths, hundredths and thousandths colours. 0.9.0, same day: a highlighted stone is solid yellow, no zoom; the two numbers go into the column one by one. 0.8.0, same day: every hop DOWN now plays the jump - the trigger waits until the jump before is over (it was dropped); a hop DOWN to a lower stone drops most of the way early in the jump, so the monkey barely rises and drops onto the stone. 0.7.0, same day: the monkey is the Rive animation vendor/jumping_monkey.riv - each hop fires its jump and the kit glides it across while it is in the air; faceLeft as V.face; needs vendor/rive/rive.js, else the SVG monkey. 0.6.0, same day: the monkey is in front of everything as it jumps; at the end it sits on the banana plant and eats a banana, monkey-eat.svg. 0.5.0, same day: the river scene in perspective, river-scene.svg - it narrows toward mountains; the banana plant redrawn and set higher on the bank, the monkey ends on its trunk at the bunch. 0.4.0, same day: the river's cast is a monkey and a banana tree, was a caterpillar and a butterfly. 0.3.1, 2026-12-04: runs on column kit 0.24.2, its look and colours; columns 76 px wide; the card grows from the place name; the panel holds the rule, no border. 0.2.0 was 2026-12-02, G07P1C03ST4J3, spine v3; 0.1.0 was 2026-12-01 as ST4J4, spine v1: no number line, no scale) - board moves for "reasoning with sums".
 * Looked at in the catalogue first (applet-canvas-12): see KIT-NOTES.md. Built ON the ST4J1 column kit's board (ColumnKit.board, 924 x 520,
 * Content Canvas 2.4.0 tokens, ContentCanvas.sfx) so ColumnKit.sum works on the same board as the run row. Needs, in this order:
 * vendor/canvas.js, vendor/column-kit.js, (for the vault) vendor/tropes.js and vendor/target-kit.js, (for the Rive monkey, 0.7.0) vendor/rive/rive.js, then this file.
 *
 * House rules kept: one motion at a time (a move with parts awaits each part; a group that glides together is one motion), nothing
 * moves before it is called, objects enter sharp (a short fade, no blur), short phrases, "decimal" never "point", hyphens only.
 * Reduced motion (prefers-reduced-motion, or SumsKit.forceReduced(true)): every transition off, every wait 0, every move jumps to
 * its end state and its promise still resolves. B.clear() cancels every pending wait.
 *
 *   B = SumsKit.board(host)                              a ColumnKit board plus a layer for arcs
 *   M1  R = SumsKit.run(B, {terms, slots, y, fs})        R.arc(i[, label, {spark}]) -> A; A.say(text); R.fill(i, v); R.shadePair(i); R.unshade(); R.toDecimal()
 *   M2  P = SumsKit.pairColumn(B, R, {i, arc})           await P.run()   (copies pop out, travel into the column, it works, the change goes up onto the arc, the column leaves)
 *       P = SumsKit.addColumn(B, R, {last, arc, slot})   await P.run()   (the last term and the change go in, the answer travels into the slot)
 *   M3  A.strike(); A.replace(text)                      Spark's label struck through and replaced by the worked one
 *   M4  Bt = SumsKit.between(B, {num, lo, hi, y});  Bt.show([from]); Bt.lo(); Bt.hi();   L = SumsKit.lines(B, {y0}); L.line([{from}, '+', {from}, '=', {t}])
 *   M5  S = SumsKit.lands(B, {lo, mid, hi, outside});  S.mid({from}); S.lo({from}); S.hi({from}); S.signs();  S.outside()
 *   M6  Sl = SumsKit.slip(B, {parts, y});  Sl.show();   ("Is this right?", the statement, and its working in a small column)  Sl.tok.a / op / b / eq / res   (elements a between row can take its number from)
 *   M7  V = SumsKit.vault(tkBoard, 'change' | 'between');  await V.run({per, hold})     (TargetKit board)
 *   R2  SumsKit.welcome(B).show();  V.compare(i, 'more'|'less'); V.uncompare(); V.change(i, text, {spark}); V.put(gap, v, {spark}); V.sparkLay(v, gap); V.liftSpark(); A.own();
 *       SumsKit.sumColumn(B, {a, b, to:{el}}).run();  S.reserve('mid'); S.replaceMid(t);  Bt.replace(num);  SumsKit.snap(B, o);  SumsKit.vaultCard(B, def).run();  SumsKit.wipe(B);  SumsKit.hush(B)
 *   M8  V = SumsKit.river(B, {terms, gaps});  V.change(i, 'add 0.9'); V.loose(values); V.onTap = fn(value, gapIndex, stone); V.place(stone, gap); V.refuse(stone); V.advance(2, 2); V.walk()
 */
(function (w) {
  'use strict';
  var SK = w.SumsKit = {}, CK = w.ColumnKit, TK = w.TargetKit, NS = 'http://www.w3.org/2000/svg', uid = 0;
  var CANCEL = CK.CANCEL;
  SK.reduced = function () { return CK.reduced(); };
  SK.forceReduced = function (v) { CK.forceReduced(v); if (TK) TK.forceReduced(v); };
  SK.sfxLog = [];
  SK.sfx = function (n, a) { SK.sfxLog.push(n); try { var C = w.ContentCanvas; if (C && C.sfx && C.sfx.play) C.sfx.play(n, a); } catch (e) { /* a sound never breaks a move */ } };
  SK.artBase = 'vendor/';
  /* 0.17.0: the train's own minimal sound as it comes in - soft "chuff" beats that slow as it brakes, then one gentle two-note toot as it stops.
   * Web Audio, its own small context (the Canvas sound library keeps its context private). Silent when the Canvas sounds are off
   * (ContentCanvas.sfx.on false, or __MAX_MUTED__). SK.TRAIN holds the numbers: chuffs (how many), first and last gap (s), volume, toot notes (Hz). */
  var TRAIN = { chuffs: 9, gap0: .13, gap1: .34, vol: .5, toot: [523, 659], tootDur: .32 };
  SK.TRAIN = TRAIN;
  var tAC = null, tNoise = null;
  function trainCtx() {
    var C = w.ContentCanvas; if ((C && C.sfx && C.sfx.on === false) || w.__MAX_MUTED__) return null;
    var A = w.AudioContext || w.webkitAudioContext; if (!A) return null;
    if (!tAC) { tAC = new A(); var n = tAC.sampleRate, b = tAC.createBuffer(1, n, n), d = b.getChannelData(0), r = 7; for (var i = 0; i < n; i++) { r = (r * 1664525 + 1013904223) >>> 0; d[i] = r / 2147483648 - 1; } tNoise = b; }
    if (tAC.state === 'suspended') tAC.resume(); return tAC;
  }
  function chuff(c, t, g) {   // one breath of steam: band-passed noise, quick attack, soft fall
    var s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = tNoise; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .9;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + .11);
    s.connect(f); f.connect(v); v.connect(c.destination); s.start(t, Math.random() * .5); s.stop(t + .13);
  }
  function toot(c, t) {   // two soft notes together, a little vibrato, round start and end
    var v = c.createGain(), d = TRAIN.tootDur; v.connect(c.destination);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.09 * TRAIN.vol, t + .05); v.gain.setValueAtTime(.09 * TRAIN.vol, t + d - .1); v.gain.linearRampToValueAtTime(0, t + d);
    TRAIN.toot.forEach(function (hz) {
      var o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain();
      o.type = 'triangle'; o.frequency.value = hz; l.frequency.value = 5.5; lg.gain.value = hz * .006; l.connect(lg); lg.connect(o.frequency);
      o.connect(v); o.start(t); l.start(t); o.stop(t + d + .02); l.stop(t + d + .02);
    });
  }
  SK.trainSound = function (dur, opt) {   // dur: seconds of the slide (0: only the toot); opt.toot false: no toot
    SK.sfxLog.push('train');
    try {
      var c = trainCtx(); if (!c) return; var t0 = c.currentTime + .02, n = TRAIN.chuffs, t = t0;
      if (dur > 0) for (var i = 0; i < n; i++) {   // the gaps grow as the train slows; each chuff a little softer
        var k = i / (n - 1); chuff(c, t, .22 * TRAIN.vol * (1 - .55 * k) * (i % 2 ? .75 : 1));
        t += TRAIN.gap0 + (TRAIN.gap1 - TRAIN.gap0) * k * k; if (t - t0 > dur * .9) break;
      }
      if (!opt || opt.toot !== false) toot(c, dur > 0 ? t0 + Math.max(dur * .82, t - t0) : t0);
    } catch (e) { /* a sound never breaks a move */ }
  };
  var ENTER = CK.ENTER, MORPH = CK.MORPH, SPARK = '#c2255c';   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  var px = function (n) { return n + 'px'; };
  function quiet(e) { if (e && (e === CANCEL || e.cancelled)) return; try { console.error(e); } catch (x) { /* ignore */ } }
  function guardAll(o) {   // every promise a kit call returns is marked handled: a cancelled wait (Reset, replay) is swallowed here, any other error is logged
    Object.keys(o).forEach(function (k) {
      var f = o[k]; if (typeof f !== 'function' || f.__sk) return;
      o[k] = function () { var r = f.apply(this, arguments); if (r && typeof r.catch === 'function') r.catch(quiet); return r; }; o[k].__sk = 1;
    });
    return o;
  }
  w.addEventListener('unhandledrejection', function (e) { if (e.reason && (e.reason === CANCEL || e.reason.cancelled)) { e.preventDefault(); e.stopImmediatePropagation(); } });   // safety net

  /* ------------------------------------------------------------ numbers as text: decimals, fractions, mixed numbers */
  function frac(n, d) { return '<span class="ck-fr"><i>' + n + '</i><i>' + d + '</i></span>'; }
  SK.html = function (s) {   // "4 3/10" -> a mixed number with a stacked fraction; "+3/10" keeps its sign; "6.4" stays text
    s = String(s); var sign = '', m;
    if ((m = /^(add|take away) (.+)$/.exec(s))) return m[1] + ' ' + SK.html(m[2]);
    if (/^[+-]/.test(s)) { sign = s[0]; s = s.slice(1); }
    if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(s))) return sign + '<span class="ck-mixed">' + m[1] + frac(m[2], m[3]) + '</span>';
    if ((m = /^(\d+)\/(\d+)$/.exec(s))) return sign + '<span class="ck-mixed">' + frac(m[1], m[2]) + '</span>';
    return sign + s;
  };
  SK.isFrac = function (s) { return /\d+\/\d+/.test(String(s)); };
  SK.value = function (s) {
    s = String(s); var sign = 1; if (/^[+-]/.test(s)) { if (s[0] === '-') sign = -1; s = s.slice(1); }
    var m = /^(\d+) (\d+)\/(\d+)$/.exec(s); if (m) return sign * (+m[1] + m[2] / m[3]);
    m = /^(\d+)\/(\d+)$/.exec(s); if (m) return sign * (m[1] / m[2]);
    return sign * parseFloat(s);
  };
  SK.norm = function (s) { var v = Math.round(parseFloat(s) * 1e6) / 1e6; return String(v); };   // "0.90" -> "0.9"
  SK.toDecimal = function (s) { s = String(s); if (!SK.isFrac(s)) return s; var wm = /^(add|take away) (.+)$/.exec(s); if (wm) return wm[1] + ' ' + SK.toDecimal(wm[2]); var sg = /^[+-]/.test(s) ? s[0] : ''; return sg + SK.norm(Math.abs(SK.value(s))); };
  function textW(str, fs) { var t = 0; String(str).split('').forEach(function (c) { t += (c === '.' ? .32 : c === ' ' ? .3 : /[+\-=<]/.test(c) ? .7 : .62) * fs; }); return t; }
  function dp(s) { var p = String(s).split('.'); return p[1] ? p[1].length : 0; }

  /* ------------------------------------------------------------ the board (a ColumnKit board plus an arc layer) */
  SK.board = function (host) {
    var B = CK.board(host);
    B.root.classList.add('sk-board');
    B.svg = function () {
      var s = B.root.querySelector('svg.sk-svg');
      if (!s) { s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'sk-svg'); s.setAttribute('viewBox', '0 0 924 520'); s.setAttribute('width', '924'); s.setAttribute('height', '520'); B.root.appendChild(s); }
      return s;
    };
    return B;
  };
  var still = function (B) { return B.quiet || CK.reduced(); };
  function pos(from) {   // where a source stands on the board: an element of B, or {x, y, fs, color}
    if (from && from.style) return { x: parseFloat(from.style.left), y: parseFloat(from.style.top), fs: parseFloat(from.style.fontSize) || parseFloat(getComputedStyle(from).fontSize) || 30, color: from.style.color || '' };
    return Object.assign({ fs: 30, color: '' }, from);
  }
  function pop(B, e) {   // a short pop of one element
    if (still(B) || !e.animate) return;
    e.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: ENTER, easing: 'ease-out' });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
  }
  function shake(B, e) {
    if (still(B) || !e.animate) return;
    e.animate([{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 320, easing: 'ease-in-out' });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
  }
  function copyAt(B, from, text, o) {   // an exact copy of a source, placed with no fade, ready to travel
    var p = pos(from), e;
    B.instant(function () { e = B.mk('sk-tok ' + ((o && o.cls) || ''), text != null ? text : (from.textContent || p.t), p.x, p.y, { fs: p.fs, color: (o && o.color) || p.color || '', html: !!(o && o.html), z: 6 }); });
    e.dataset.keep = '1'; return e;
  }
  function removeNow(B, e) { if (e && e.parentNode) e.remove(); }

  /* ------------------------------------------------------------ M1 the run row, its arcs and labels */
  SK.run = function (B, o) {
    o = Object.assign({ terms: [], slots: 0, cx: 462, y: 110, fs: 30, maxPerRow: 9, rowGap: 150, lift: 34, span: 844 }, o || {});
    var R = { B: B, o: o, items: [], arcs: [] };
    var tot = o.terms.length + o.slots, rows = Math.max(1, Math.ceil(tot / o.maxPerRow)), per = Math.ceil(tot / rows);
    var step = Math.min(112, o.span / per), cw = o.layout ? o.cw : Math.min(98, step - (o.gapW || 12)), ch = o.layout ? o.ch : (o.cardH || Math.round(o.fs * 1.75));
    if (!o.layout) o.y = Math.max(o.y, Math.ceil(ch / 2 + o.lift + 44));   // room above the row so every arc label is whole, on every board
    R.cw = cw; R.ch = ch;
    function face(i, v) { var t = o.tags && o.tags[i]; return t ? '<span class="sk-tg sk-tg-' + t + '">' + t + '</span><span>' + SK.html(v) + '</span>' : SK.html(v); }   // a card may carry a small day / night chip above its number
    function tagged(i) { return (o.tags && o.tags[i] ? ' sk-col' : '') + (o.car ? ' sk-car' : ''); }
    R.slotFace = function (i) { return (o.tags && o.tags[i] ? '<span class="sk-tg sk-tg-' + o.tags[i] + '">' + o.tags[i] + '</span>' : '') + '<span>?</span>'; };
    R.face = face; R.tagged = tagged;
    for (var i = 0; i < tot; i++) {
      var r = Math.floor(i / per), k = i - r * per, cnt = Math.min(per, tot - r * per), x = o.cx - (cnt - 1) * step / 2 + k * step, y = o.y + r * o.rowGap;
      if (o.layout) { x = o.layout[i].x; y = o.layout[i].y; }
      var slot = i >= o.terms.length, it = { i: i, v: slot ? null : String(o.terms[i]), slot: slot, x: x, y: y, row: r };
      it.el = o.layout ? null : slot ? B.mk('sk-slot' + tagged(i), R.slotFace(i), x, y, { w: cw, h: ch, fs: o.fs * .8, html: true }) : B.mk('sk-card' + tagged(i), face(i, it.v), x, y, { w: cw, h: ch, fs: o.fs, html: true });
      R.items.push(it);
    }
    R.item = function (i) { return R.items[i]; };

    /* the arc between neighbours i and i+1 (same row), in the jump-trail look: a dashed arc, its label appearing on its own call */
    R.arc = async function (i, label, a) {
      a = Object.assign({ labCls: o.labCls, labDy: o.labDy }, a || {});
      var p = R.items[i], q = R.items[i + 1]; if (!q || p.row !== q.row) throw new Error('an arc joins two neighbours on one row');
      var below = a.dir ? a.dir === 'below' : /^take away/.test(String(label || '')), sg = below ? 1 : -1;   // "add" sits ABOVE the row, "take away" BELOW it
      var x1 = p.x, x2 = q.x, y0 = p.y + sg * (ch / 2 + 4 + (below ? (o.padBelow || 0) : 0)), lift = o.lift, cy = y0 + sg * 2 * lift, cxm = (x1 + x2) / 2;
      var y2 = y0, lx = cxm, ly = y0 + sg * (lift + 17 + (a.labDy || 0));
      if (a.pts) { x1 = a.pts.x1; y0 = a.pts.y1; x2 = a.pts.x2; y2 = a.pts.y2; cxm = a.pts.cx; cy = a.pts.cy; lx = a.pts.lx; ly = a.pts.ly; }
      var d = 'M' + x1 + ' ' + y0 + ' Q' + cxm + ' ' + cy + ' ' + x2 + ' ' + y2;
      /* 0.12.0: the arrowhead is its own shape (tip at 0 0, pointing along +x) that rides the curve as the dashes are drawn, turning with it */
      var svg = B.svg(), id = 'skm' + (++uid), g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'sk-arcg' + (a.spark ? ' sk-sp' : ''));
      g.innerHTML = '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="924" height="520"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="30" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1"/></mask></defs>' +   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
        '<g mask="url(#' + id + ')"><path class="sk-arc" d="' + d + '"/></g><path class="sk-chev" d="M-9.1 6.1 L0 0 L-9.1 -6.1"/>';
      svg.appendChild(g);
      var mp = g.querySelector('mask path'), chev = g.querySelector('.sk-chev'), A = { R: R, i: i, g: g, x: lx, y: ly, below: below, cls: a.labCls ? ' ' + a.labCls : '', text: null, spark: !!a.spark, lab: null, bar: null };
      var bez = function (t) { var u = 1 - t; return { x: u * u * x1 + 2 * u * t * cxm + t * t * x2, y: u * u * y0 + 2 * u * t * cy + t * t * y2 }; };
      var arcLen = (function () { var s = 0, p = bez(0); for (var k = 1; k <= 60; k++) { var q2 = bez(k / 60); s += Math.hypot(q2.x - p.x, q2.y - p.y); p = q2; } return s; })();
      var tAt = function (f) {   // the curve's own t for a fraction f of its length (the mask draws by length)
        var want = f * arcLen, s = 0, p = bez(0); for (var k = 1; k <= 60; k++) { var q2 = bez(k / 60), l2 = Math.hypot(q2.x - p.x, q2.y - p.y); if (s + l2 >= want) return (k - 1 + (l2 ? (want - s) / l2 : 0)) / 60; s += l2; p = q2; } return 1;
      };
      var headAt = function (f) {   // the arrowhead at fraction f of the way, pointing along the curve
        var t = tAt(f), p = bez(t), dx = 2 * (1 - t) * (cxm - x1) + 2 * t * (x2 - cxm), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y2 - cy);
        chev.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2) + ')');
        mp.setAttribute('stroke-dashoffset', String(1 - f));
      };
      var ease = function (x) {   // cubic-bezier(.65,0,.35,1), the kit's move easing
        var bx = function (s) { return 3 * (1 - s) * (1 - s) * s * .65 + 3 * (1 - s) * s * s * .35 + s * s * s; }, s = x;
        for (var n = 0; n < 8; n++) { var dxs = 3 * (1 - s) * (1 - s) * .65 + 6 * (1 - s) * s * (.35 - .65) + 3 * s * s * (1 - .35); if (!dxs) break; s -= (bx(s) - x) / dxs; s = Math.min(1, Math.max(0, s)); }
        return 3 * (1 - s) * s * s + s * s * s;
      };
      if (still(B) || !w.requestAnimationFrame) headAt(1);
      else {
        headAt(0); chev.style.opacity = 0; B.sfx('whoosh', .4);   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
        await new Promise(function (done) {
          var t0 = null, over = false, finish = function () { if (over) return; over = true; headAt(1); chev.style.opacity = ''; done(); };   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
          function step(now) { if (over) return; if (t0 === null) t0 = now; var f = Math.min(1, (now - t0) / MORPH); chev.style.opacity = Math.min(1, f * 8); headAt(ease(f)); if (f < 1 && g.isConnected) w.requestAnimationFrame(step); else finish(); }   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
          w.requestAnimationFrame(step); setTimeout(finish, MORPH + 250);   // a hidden page runs no frames: the arc still ends
        });
      }
      A.say = async function (text, la) {   // the label, on its own call (appears above the arc; the same look as the jump trail's signed size)
        la = la || {}; A.text = String(text); if (la.spark != null) A.spark = !!la.spark;
        g.classList.toggle('sk-sp', A.spark);
        A.lab = B.mk('sk-lab' + A.cls + (A.spark ? ' sk-sp' : ''), SK.html(text), A.x, A.y, { html: true }); A.lab.dataset.keep = '1';
        B.sfx('tick'); await B.wait(ENTER); return A;
      };
      A.strike = async function () {   // a line through the label (Spark's), drawn
        var lw = A.lab.offsetWidth + 10; A.bar = B.mk('ck-strike sk-bar', '', A.x - lw / 2, A.y, { w: lw }); A.bar.style.transform = 'translate(0,-50%)'; A.bar.dataset.keep = '1';
        B.sfx('scratch', .25); await B.wait(ENTER);
      };
      A.replace = async function (text) {   // the struck label leaves, the worked one takes its place; the arc leaves Spark's colour
        var old = A.lab, bar = A.bar; A.bar = null; A.spark = false; g.classList.remove('sk-sp');
        A.lab = B.mk('sk-lab', SK.html(text), A.x, A.y, { html: true }); A.lab.dataset.keep = '1'; A.text = String(text);
        B.rm(old); B.rm(bar); B.sfx('pop'); await B.wait(ENTER);
      };
      A.own = function () { A.spark = false; g.classList.remove('sk-sp'); if (A.lab) A.lab.classList.remove('sk-sp'); };   // an arc leaves Spark's colour for the journey's own
      A.setNow = function (text) { A.text = String(text); A.lab = B.mk('sk-lab' + (A.spark ? ' sk-sp' : ''), SK.html(text), A.x, A.y, { html: true }); A.lab.dataset.keep = '1'; return A; };
      A.swapText = async function (text) {   // one label turns into another in place (fractions to decimals)
        var e = A.lab; A.text = String(text); if (still(B)) { e.innerHTML = SK.html(text); return; }
        e.classList.add('sk-swapout'); await B.wait(ENTER); e.innerHTML = SK.html(text); e.classList.remove('sk-swapout'); await B.wait(ENTER);
      };
      guardAll(A); R.arcs.push(A);
      if (label != null) await A.say(label);
      return A;
    };

    /* a slot becomes a term */
    R.fill = async function (i, v, fo) {
      var it = R.items[i]; it.v = String(v); it.slot = false; var e = it.el;
      e.className = 'ck-o sk-card' + tagged(i) + (fo && fo.spark ? ' sk-spkc' : ''); e.innerHTML = face(i, v); e.style.fontSize = px(o.fs); e.style.color = ''; it.spark = !!(fo && fo.spark);
      if (fo && fo.instant) return;
      pop(B, e); B.sfx('pop'); await B.wait(ENTER);
    };

    /* two neighbours lifted, a shaded area behind them (gr8: promote the two, do not blur the others) */
    R.shadePair = async function (i) {
      if (R.band) await R.unshade();
      var a = R.items[i], b = R.items[i + 1];
      R.band = B.mk('sk-pairband', '', (a.x + b.x) / 2, a.y, { w: (b.x - a.x) + cw + 30, h: ch + 30 });
      R.lifted = [a.el, b.el]; a.el.classList.add('sk-lift'); b.el.classList.add('sk-lift'); B.sfx('tick'); await B.wait(ENTER);
    };
    R.unshade = async function () {
      if (!R.band) return;
      R.lifted.forEach(function (e) { e.classList.remove('sk-lift'); }); B.rm(R.band); R.band = null; R.lifted = []; await B.wait(ENTER);
    };

    /* fractions become decimals, one card at a time (then each arc label, one at a time) */
    async function swapCard(it) {
      var e = it.el, dec = SK.toDecimal(it.v); it.v = dec;
      if (still(B)) { e.innerHTML = SK.html(dec); return; }
      e.classList.add('sk-swapout'); B.sfx('tick'); await B.wait(ENTER); e.innerHTML = SK.html(dec); e.classList.remove('sk-swapout'); await B.wait(ENTER);
    }
    R.toDecimal = async function (to) {
      to = Object.assign({ labels: true }, to || {});
      for (var i = 0; i < R.items.length; i++) { var it = R.items[i]; if (!it.slot && SK.isFrac(it.v)) await swapCard(it); }
      if (to.labels) for (var j = 0; j < R.arcs.length; j++) { var A = R.arcs[j]; if (A.text != null && SK.isFrac(A.text)) await A.swapText(SK.toDecimal(A.text)); }
    };
    return guardAll(R);
  };

  /* ------------------------------------------------------------ M2 a pair (or a sum) goes into the ST4J1 column and comes back as a label */
  function digitsKeys(str) {   // the first and last digit columns of a written number
    var s = String(str), di = s.indexOf('.'), wl = di < 0 ? s.length : di, dl = di < 0 ? 0 : s.length - di - 1;
    return { first: wl > 0 ? 'w' + wl : 'd1', last: dl > 0 ? 'd' + dl : 'w1' };
  }
  function padTo(str, D) {   // equal decimal places: add the missing 0s as cells to fill (a '.' is shown so the 0s have a place)
    var miss = [], s = String(str), have = dp(s);
    if (have < D) { if (s.indexOf('.') < 0) s += '.'; for (var k = have + 1; k <= D; k++) miss.push('d' + k); }
    return { str: s, miss: miss };
  }
  function frameScale(B) { var f = B.root.parentElement; return (f.getBoundingClientRect().width / 924) || 1; }
  function glyphs(B, el, text) {   // where each character of a number really stands inside its source (card or label), in board px
    var s = frameScale(B), fr = B.root.getBoundingClientRect(), w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), all = [], tn, out = [];
    while ((tn = w2.nextNode())) for (var k = 0; k < tn.length; k++) all.push([tn, k]);
    var base = all.length - text.length;
    for (var i = 0; i < text.length; i++) {
      var r = document.createRange(), at = all[base + i]; r.setStart(at[0], at[1]); r.setEnd(at[0], at[1] + 1); var q = r.getBoundingClientRect();
      out.push({ ch: text[i], x: (q.left + q.width / 2 - fr.left) / s, y: (q.top + q.height / 2 - fr.top) / s });
    }
    return out;
  }
  function charEls(B, from, text) {   // one element per character, exactly over the source's own characters, ready to glide and stay
    var cs0 = getComputedStyle(from), fs = parseFloat(cs0.fontSize) || 30, col = cs0.color, els = [];
    B.instant(function () { glyphs(B, from, text).forEach(function (g) { var e = B.mk('ck-d', g.ch, g.x, g.y, { fs: fs, color: col, z: 6 }); e.dataset.keep = '1'; els.push(e); }); });
    return els;
  }
  function labelHtml(word, txt) { return '<span class="sk-w">' + word + '</span> ' + txt.split('').map(function (c) { return '<span class="sk-c">' + c + '</span>'; }).join(''); }
  function column(B, R, o) {
    /* o: {op, srcs: [{el, text}, {el, text}] (a = the first, b = the second), to: {arc} or {slot}, word ('add ' / 'take away '), cx, ya} */
    var P = { B: B, R: R, o: o }, before = new Set(Array.prototype.slice.call(B.root.children));
    var cx = o.cx || (R && R.colCx) || 462, ya = o.ya || (R && R.colYa) || 268, sz = (R && R.colSize) || o.size || { cw: 76, rh: 60, fs: 42 };
    var D = Math.max(dp(o.srcs[0].text), dp(o.srcs[1].text)), pa = padTo(o.srcs[0].text, D), pb = padTo(o.srcs[1].text, D);
    var S = P.S = CK.sum(B, { op: o.op, a: pa.str, b: pb.str, cx: cx, ya: ya, cw: sz.cw, rh: sz.rh, fs: sz.fs });
    P.copies = [];
    P.popOne = async function (n) {   // 0.9.0: one number pops out as its own characters, exactly over its source; the original stays, faded
      var s = o.srcs[n], els = charEls(B, s.el, s.text); P.copies[n] = els; els.forEach(function (e) { e.classList.add('sk-cp'); pop(B, e); }); s.el.classList.add('sk-dim');
      B.sfx('pop'); await B.wait(ENTER);
    };
    P.pop = async function () { await P.popOne(0); await P.popOne(1); };   // both (older calls)
    P.frame = async function () {
      if (o.hush) {   // everything else on the board steps back (it returns when the column leaves); the copies stay
        P.restore = SK.hush(B, function (e) { return e.classList.contains('sk-cp') || e.classList.contains('sk-scene') || e.classList.contains('sk-keepvis') || o.srcs.some(function (s) { return s.el === e; }); });   // the two sources stay sharp (faded): the second still has to pop
        if (o.panel) {   // the surface holds the whole column: the sign and the rule reach further left than the digits (column kit 0.24.2: rule from x0 - cw to x1 + .1 cw)
          var top = S.y.head - 34, bot = S.y.ans + 46, l = S.x0 - sz.cw - 30, r = S.x1 + sz.cw * .1 + 30;
          B.mk('sk-panel sk-colpanel', '', (l + r) / 2, (top + bot) / 2, { w: r - l, h: bot - top, z: 1 });
        }
      }
      S.heads(); S.sign(); S.rule(); S.dotGuide(); B.sfx('whoosh', .4); await B.wait(ENTER);
    };
    P.travelOne = async function (n) {   // 0.9.0: one number's characters glide into their place-value cells and STAY: they are the column's digits
      var rows = ['a', 'b'], s = o.srcs[n], str = s.text, di = str.indexOf('.'), wl = di < 0 ? str.length : di;
      P.copies[n].forEach(function (e, i) {
        var ch = str[i], key = ch === '.' ? 'dot' : (i < wl ? 'w' + (wl - i) : 'd' + (i - di)), c = S.byKey[key];
        e.style.left = px(c.x); e.style.top = px(S.y[rows[n]]); e.style.fontSize = px(S.o.fs); e.style.color = S.colour(c, rows[n]);
        S.cells[rows[n] + ':' + key] = e;
        if (ch === '.') e.classList.add('ck-dot');
      });
      B.sfx('whoosh', .5); await B.wait(MORPH);
      P.copies[n].forEach(function (e) { delete e.dataset.keep; });   // they are the column's digits now: the column takes them away when it leaves
    };
    P.travel = async function () {   // the second number (the first is in), then the missing decimal and 0s
      if (!P.copies[0]) { await P.popOne(0); await P.travelOne(0); }
      if (!P.copies[1]) await P.popOne(1);
      await P.travelOne(1);
      [['a', pa, o.srcs[0].text], ['b', pb, o.srcs[1].text]].forEach(function (q) { if (q[1].str !== q[2] && q[2].indexOf('.') < 0 && q[1].str.indexOf('.') >= 0) S.put(q[0], 'dot', '.', { cls: 'ck-dot' }); });
      var list = pa.miss.map(function (k) { return ['a', k]; }).concat(pb.miss.map(function (k) { return ['b', k]; }));
      if (list.length) { await B.wait(200); await S.fillZeros(list); }
    };
    P.work = async function () {   // the ST4J1 column: borrow chains and carries, the decimal brought down in its place
      var cols = S.cols.slice().reverse();
      for (var i = 0; i < cols.length; i++) {
        var c = cols[i]; if (c.kind === 'dot') { await S.bringDown(); continue; }
        await S.bandTo(c.key); await B.wait(200);
        if (o.op === '-' && S.top[c.key] < (+S.digit(S.o.b, c.key) || 0)) { await S.borrowChain(c.key); await B.wait(200); }
        await S.column(c.key, 'light'); if (S.pend[c.key]) await S.carry(c.key);
        await B.wait(250);
      }
      S.unband();
    };
    P.answerUp = async function () {   // the answer's own digits glide up and stay as the label (or the slot's number)
      var txt = SK.norm(S.o.ans), to = o.to, els = S.cols.map(function (c) { return S.cells['ans:' + c.key]; }).filter(Boolean), keep = els.slice(0, txt.length), extra = els.slice(txt.length), tgt, fin, fs2, col2, lab = null;
      els.forEach(function (e) { e.dataset.keep = '1'; e.style.zIndex = 6; });
      if (to.arc) {   // the label is laid out hidden first, so each digit knows the exact place it will have
        lab = B.mk('sk-lab sk-hide' + to.arc.cls + (to.arc.spark ? ' sk-sp' : ''), '', to.arc.x, to.arc.y, { html: true }); lab.innerHTML = labelHtml(o.word.trim(), txt); lab.dataset.keep = '1';
        var lw = lab.offsetWidth, lh = lab.offsetHeight, cs = Array.prototype.slice.call(lab.querySelectorAll('.sk-c'));
        tgt = cs.map(function (sp) { return { x: to.arc.x - lw / 2 + sp.offsetLeft + sp.offsetWidth / 2, y: to.arc.y - lh / 2 + sp.offsetTop + sp.offsetHeight / 2 }; });
        lab.querySelector('.sk-w').style.opacity = 0; fs2 = parseFloat(getComputedStyle(lab).fontSize) || 20; col2 = 'var(--cc-text,#5a3fb0)';   /* 0.13.0: every change label is violet, Spark's too */   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
        fin = function () { lab.classList.remove('sk-hide'); to.arc.lab = lab; to.arc.text = o.word + txt; };
      } else if (to.el) {   // a token already standing on the board, its colour hidden until the digits arrive
        var te = to.el; te.style.color = 'transparent'; te.innerHTML = txt.split('').map(function (c) { return '<span>' + c + '</span>'; }).join('');
        var tw = te.offsetWidth; tgt = Array.prototype.slice.call(te.querySelectorAll('span')).map(function (sp) { return { x: parseFloat(te.style.left) - tw / 2 + sp.offsetLeft + sp.offsetWidth / 2, y: parseFloat(te.style.top) }; });
        fs2 = parseFloat(te.style.fontSize) || 40; col2 = 'var(--cc-ink,#212529)';
        fin = function () { te.style.transition = 'none'; te.style.color = ''; void te.offsetWidth; te.style.transition = ''; };
      } else {
        var it = R.items[to.slot], card = it.el; card.className = 'ck-o sk-card'; card.style.color = 'transparent'; card.style.fontSize = px(R.o.fs); card.innerHTML = txt.split('').map(function (c) { return '<span>' + c + '</span>'; }).join('');
        var cw0 = card.offsetWidth, bw = card.clientLeft;
        tgt = Array.prototype.slice.call(card.querySelectorAll('span')).map(function (sp) { return { x: it.x - cw0 / 2 + bw + sp.offsetLeft + sp.offsetWidth / 2, y: it.y }; });
        it.v = txt; it.slot = false; fs2 = R.o.fs; col2 = 'var(--cc-ink,#212529)';
        fin = function () { card.style.transition = 'none'; card.style.color = ''; void card.offsetWidth; card.style.transition = ''; };
      }
      keep.forEach(function (e, i) { e.style.left = px(tgt[i].x); e.style.top = px(tgt[i].y); e.style.fontSize = px(fs2); e.style.color = col2; });
      extra.forEach(function (e) { B.rm(e); });
      B.sfx('whoosh', .5); await B.wait(MORPH);
      keep.forEach(function (e) { e.remove(); }); fin();
      if (lab) { var w0 = lab.querySelector('.sk-w'); w0.style.transition = 'opacity ' + (CK.reduced() ? 0 : ENTER) + 'ms'; void w0.offsetWidth; w0.style.opacity = 1; B.sfx('pop'); await B.wait(ENTER); } else B.sfx('pop');   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
    };
    P.leave = async function () {   // the column leaves: everything the working put on the board, in one fade
      if (P.restore) { P.restore(); P.restore = null; }
      var gone = Array.prototype.slice.call(B.root.children).filter(function (e) { return !before.has(e) && !e.dataset.keep && !(e.classList && e.classList.contains('sk-svg')); });
      gone.forEach(function (e) { B.rm(e); }); await B.wait(ENTER);
      o.srcs.forEach(function (s) { s.el.classList.remove('sk-dim'); });
    };
    P.run = async function () { await P.popOne(0); await B.wait(200); await P.frame(); await P.travelOne(0); await B.wait(300); await P.popOne(1); await B.wait(200); await P.travel(); await B.wait(300);   /* 0.9.0: one number, then the other */ await P.work(); await B.wait(300); await P.answerUp(); await B.wait(400); await P.leave(); };
    return guardAll(P);
  }
  SK.pairColumn = function (B, R, o) {   // a subtraction between neighbours i and i+1: the bigger on top; the label takes the direction
    var p = R.items[o.i], q = R.items[o.i + 1], up = SK.value(q.v) >= SK.value(p.v);
    var hi = up ? q : p, lo = up ? p : q;
    var P = column(B, R, { op: '-', srcs: [{ el: hi.el, text: hi.v }, { el: lo.el, text: lo.v }], to: { arc: o.arc }, word: up ? 'add ' : 'take away ', cx: o.cx, ya: o.ya, hush: R.hush, panel: R.hush });
    return P;
  };
  SK.addColumn = function (B, R, o) {   // the last term and the change (the arc's label, without its sign) go in; the answer goes into the slot
    var last = R.items[o.last], ch = String(o.arc.text).replace(/^(add|take away) /, '');
    return column(B, R, { op: '+', srcs: [{ el: last.el, text: last.v }, { el: o.arc.lab, text: ch }], to: { slot: o.slot }, word: 'add ', cx: o.cx, ya: o.ya, hush: R.hush, panel: R.hush });
  };
  SK.sumColumn = function (B, o) {   // two numbers standing on the board (elements) go into the column; the answer travels into a token that is waiting (to.el)
    return column(B, null, { op: o.op || '+', srcs: [o.a, o.b], to: o.to, word: '', cx: o.cx, ya: o.ya, hush: o.hush !== false, panel: !!o.panel });
  };

  /* ------------------------------------------------------------ R2 shared: everything else steps back while a working column stands; a wipe; cards in the vault card's look */
  SK.hush = function (B, keep) {   // everything on the board stays in place in its MUTED state behind the column (except what keep() names); the returned function brings it back
    /* 0.15.0 (Jeevan): muted, not blurred - class sk-muted: desaturated and faded, no blur. The look is CSS: --sk-mute-filter, --sk-mute-opacity on .sk-board */
    var list = [];
    Array.prototype.slice.call(B.root.children).forEach(function (e) {
      if (keep && keep(e)) return;
      if (e.namespaceURI === NS) e.style.transition = 'filter ' + (still(B) ? 0 : ENTER) + 'ms, opacity ' + (still(B) ? 0 : ENTER) + 'ms';
      e.classList.add('sk-muted'); list.push(e);
    });
    return function () { list.forEach(function (e) { e.classList.remove('sk-muted'); }); };
  };
  SK.wipe = async function (B) {   // the whole board leaves, ready for the next case
    Array.prototype.slice.call(B.root.children).forEach(function (e) { if (e.namespaceURI === NS) { e.innerHTML = ''; } else B.rm(e); });
    await B.wait(ENTER);
  };
  SK.pool = function (B, nums, o) {   // a row of cards to choose from: pick(i) lifts and lights a card (soft yellow); once two are picked the rest fade
    o = Object.assign({ cx: 462, y: 50, fs: 28, cw: 104, ch: 50, step: 124, need: 2 }, o || {});
    var P = { B: B, o: o, nums: nums.map(String), cards: [], picked: [] }, n = nums.length;
    nums.forEach(function (v, i) { P.cards.push(B.mk('sk-card sk-pooled', String(v), o.cx - (n - 1) * o.step / 2 + i * o.step, o.y, { w: o.cw, h: o.ch, fs: o.fs })); });
    P.card = function (i) { return P.cards[i]; };
    P.index = function (v) { return P.nums.indexOf(String(v)); };
    function light(i) { P.picked.push(i); P.cards[i].classList.add('sk-picked'); if (P.picked.length >= o.need) P.cards.forEach(function (c, k) { if (P.picked.indexOf(k) < 0) c.classList.add('sk-faded'); }); }
    P.pick = async function (i) { light(i); B.sfx('pop'); await B.wait(ENTER); };
    P.pickNow = function (list) { list.forEach(light); };   // the end state at once (setup, Reset)
    return guardAll(P);
  };
  SK.snap = function (B, o) {   // a snapshot card in the vault card's look: one conclusive sentence and the statement it ends on
    o = Object.assign({ cx: 462, y: 380, w: 600, sentence: '', statement: '' }, o || {});
    var C = { B: B, o: o };
    C.show = async function () {
      C.el = B.mk('tk-vault sk-snapcard', '<p class="sk-sn1"></p><p class="sk-sn2"></p>', o.cx, o.y, { html: true, w: o.w });
      C.el.querySelector('.sk-sn1').textContent = o.sentence; C.el.querySelector('.sk-sn2').textContent = o.statement; C.el.dataset.keep = '1';
      B.sfx('snap'); await B.wait(ENTER);
    };
    return guardAll(C);
  };
  SK.stepsCard = function (B, def, o) {   // a steps card in the snapshot look: show() puts all the lines up at once; run() lights them one at a time
    o = Object.assign({ cx: 462, y: 360, w: 560 }, o || {});
    var C = { B: B, steps: [] };
    C.show = async function () {
      C.el = B.mk('tk-vault sk-snapcard sk-stepscard' + (o.compact ? ' sk-compact' : ''), '', o.cx, o.y, { w: o.w }); C.el.dataset.keep = '1';
      var h = document.createElement('h3'); h.textContent = def.title; C.el.appendChild(h);
      def.steps.forEach(function (t, i) { var st = document.createElement('div'); st.className = 'tk-step'; st.innerHTML = '<b>' + (i + 1) + '</b><span></span>'; st.lastChild.textContent = t; C.el.appendChild(st); C.steps.push(st); });
      B.sfx('snap'); await B.wait(ENTER);
    };
    C.light = function (i) { C.steps.forEach(function (st, j) { st.classList.toggle('tk-lit', j === i - 1); }); if (i) B.sfx('tick'); return B.wait(ENTER); };
    C.run = async function (r) { r = Object.assign({ per: 1300 }, r || {}); await C.show(); await B.wait(400); for (var i = 1; i <= C.steps.length; i++) { await C.light(i); await B.wait(r.per); } await C.light(0); };
    return guardAll(C);
  };
  SK.vaultCard = function (B, def, o) {   // the vault card on this board (no trope here: the trope plays on the applet's stage)
    o = Object.assign({ cx: 462, y: 250, w: 660 }, o || {});
    var V = { B: B, steps: [], locked: false };
    V.el = B.mk('tk-vault sk-vaultcard', '', o.cx, o.y, { w: o.w }); V.el.dataset.keep = '1';
    var h = document.createElement('h3'); h.textContent = def.title; V.el.appendChild(h);
    def.steps.forEach(function (t, i) { var st = document.createElement('div'); st.className = 'tk-step'; st.innerHTML = '<b>' + (i + 1) + '</b><span></span>'; st.lastChild.textContent = t; V.el.appendChild(st); V.steps.push(st); });
    V.light = function (i) { V.steps.forEach(function (st, j) { st.classList.toggle('tk-lit', j === i - 1); }); if (i) B.sfx('tick'); return B.wait(ENTER); };
    V.lock = async function () { V.light(0); V.el.classList.add('tk-locked'); V.locked = true; B.sfx('snap'); await B.wait(ENTER); };
    V.run = async function (r) { r = Object.assign({ per: 1800, hold: 1200 }, r || {}); for (var i = 1; i <= V.steps.length; i++) { await V.light(i); await B.wait(r.per); } V.light(0); await B.wait(r.hold); await V.lock(); };
    return guardAll(V);
  };

  /* ------------------------------------------------------------ M4 between: a number card with its two whole numbers, then lines built from the chips */
  SK.between = function (B, o) {
    o = Object.assign({ cx: 462, y: 110, fs: 44, num: '25.936', lo: '25', hi: '26' }, o || {});
    var Bt = { B: B, o: o }, cw = textW(o.num, o.fs) + 44, chh = Math.round(o.fs * 1.5), cf = Math.round(o.fs * .82);
    Bt.cw = cw;
    Bt.show = async function (from) {   // the card appears, or takes the number from a source (a copy travels)
      var e;
      if (from) { e = copyAt(B, from, o.num); e.style.zIndex = 3; B.sfx('whoosh', .5); e.style.left = px(o.cx); e.style.top = px(o.y); e.style.fontSize = px(o.fs); await B.wait(MORPH);
        e.className = 'ck-o sk-card sk-big'; e.style.color = ''; e.style.width = px(cw); e.style.height = px(chh); }   // the number that travelled is the number that stays; it gains its face
      else e = B.mk('sk-card sk-big', o.num, o.cx, o.y, { w: cw, h: chh, fs: o.fs });
      Bt.card = e; Bt.card.dataset.keep = '1';
      if (!from) await B.wait(ENTER);
    };
    function sidePos(dir, text) { var w2 = textW(text, cf) + 6, sx = o.cx + dir * (cw / 2 + 16); return { sx: sx, cxn: sx + dir * (14 + w2 / 2) }; }
    function side(dir, text) {
      var q = sidePos(dir, text), sep = B.mk('sk-sep', '', q.sx, o.y, { h: chh }), chip = B.mk('sk-chip', text, q.cxn, o.y, { fs: cf });
      return { sep: sep, chip: chip };
    }
    Bt.lo = async function () { var s = side(-1, o.lo); Bt.loEl = s.chip; Bt.loSep = s.sep; B.sfx('pop'); await B.wait(ENTER); };
    Bt.hi = async function () { var s = side(1, o.hi); Bt.hiEl = s.chip; Bt.hiSep = s.sep; B.sfx('pop'); await B.wait(ENTER); };
    Bt.replace = async function (num) {   // a longer number takes the card's place; the whole numbers on its sides stay and make room
      var e = Bt.card; o.num = String(num); cw = textW(o.num, o.fs) + 44; Bt.cw = cw;
      if (!still(B)) { e.classList.add('sk-swapout'); B.sfx('tick'); await B.wait(ENTER); }
      e.textContent = o.num; e.style.width = px(cw); e.classList.remove('sk-swapout');
      [['lo', -1, o.lo], ['hi', 1, o.hi]].forEach(function (a) { var chip = Bt[a[0] + 'El'], sep = Bt[a[0] + 'Sep']; if (!chip) return; var q = sidePos(a[1], a[2]); chip.style.left = px(q.cxn); sep.style.left = px(q.sx); });
      B.sfx('whoosh', .4); await B.wait(MORPH);
    };
    return guardAll(Bt);
  };

  /* lines of working built FROM chips: tokens travel from where they stand (the working look: every line born from where its numbers were found) */
  SK.lines = function (B, o) {
    o = Object.assign({ cx: 462, y0: 290, gap: 66, fs: 42 }, o || {});
    var L = { B: B, o: o, n: 0, rows: [] };
    function layout(parts, y, cxl) {
      var fs = o.fs, items = parts.map(function (p) { var t = typeof p === 'string' ? p : p.t; return { p: p, t: t, op: typeof p === 'string', w: typeof p === 'string' ? fs * .9 : textW(t, fs) }; });
      var gap = fs * .32, tot = items.reduce(function (a, it) { return a + it.w + gap; }, -gap), x = (cxl != null ? cxl : o.cx) - tot / 2;
      items.forEach(function (it) { it.x = x + it.w / 2; it.y = y; x += it.w + gap; });
      return items;
    }
    L.set = function (parts) {   // a finished line at once (setup, Reset)
      var y = o.y0 + L.n * o.gap, items = layout(parts, y); L.n++;
      var row = { y: y, els: [], result: null };
      items.forEach(function (it) { var e = B.mk('sk-tok' + (it.op ? ' sk-op' : ''), it.t, it.x, y, { fs: o.fs }); e.dataset.keep = '1'; row.els.push(e); if (!it.op) row.result = e; });
      L.rows.push(row); return row;
    };
    L.line = async function (parts, lo) {   // lo: {cx, y} puts the line under chosen chips; without it the lines stack
      lo = lo || {}; var y = lo.y != null ? lo.y : o.y0 + L.n * o.gap, items = layout(parts, y, lo.cx); L.n++;
      var row = { y: y, els: [], result: null }; L.rows.push(row);
      var trav = items.filter(function (it) { return it.p.from; });
      trav.forEach(function (it) { it.el = copyAt(B, it.p.from, it.t); });
      if (trav.length) { void B.root.offsetWidth; B.sfx('whoosh', .5); trav.forEach(function (it) { it.el.style.left = px(it.x); it.el.style.top = px(it.y); it.el.style.fontSize = px(o.fs); it.el.style.color = ''; }); await B.wait(MORPH); }
      trav.forEach(function (it) { row.els.push(it.el); });
      var ops = items.filter(function (it) { return it.op; });
      if (ops.length) { ops.forEach(function (it) { it.el = B.mk('sk-tok sk-op', it.t, it.x, y, { fs: o.fs }); it.el.dataset.keep = '1'; row.els.push(it.el); }); B.sfx('tick'); await B.wait(ENTER); }
      var fresh = items.filter(function (it) { return !it.op && !it.p.from; });
      if (fresh.length) { fresh.forEach(function (it) { it.el = B.mk('sk-tok', it.t, it.x, y, { fs: o.fs }); it.el.dataset.keep = '1'; row.els.push(it.el); row.result = it.el; }); B.sfx('pop'); await B.wait(ENTER); }
      return row;
    };
    return guardAll(L);
  };

  /* ------------------------------------------------------------ M5 where a result lands (placement only: the kit never judges) */
  SK.lands = function (B, o) {
    o = Object.assign({ cx: 462, y: 440, fs: 44, lo: '33', mid: '34.138', hi: '35', outside: false }, o || {});
    var S = { B: B, o: o }, fs = o.fs, wl = textW(o.lo, fs), wm = textW(o.midMax || o.mid, fs), wh = textW(o.hi, fs), g = fs * 1.1, x;
    if (!o.outside) {
      var tot = wl + wm + wh + 4 * g + 2 * fs * .7, cur = o.cx - tot / 2; S.pos = {};
      S.pos.lo = cur + wl / 2; cur += wl + g; S.pos.s1 = cur + fs * .35; cur += fs * .7 + g; S.pos.mid = cur + wm / 2; cur += wm + g; S.pos.s2 = cur + fs * .35; cur += fs * .7 + g; S.pos.hi = cur + wh / 2;
    } else {   // the outside case: the result stands to the LEFT of "lo ... hi", no sign between them
      var wd = fs * 1.2, tot2 = wm + 3 * g + wl + wd + wh + 2 * g * .4; x = o.cx - tot2 / 2; var cur2 = x;
      S.pos = {}; S.pos.mid = cur2 + wm / 2; cur2 += wm + 3 * g; S.pos.lo = cur2 + wl / 2; cur2 += wl + g * .4; S.pos.dots = cur2 + wd / 2; cur2 += wd + g * .4; S.pos.hi = cur2 + wh / 2;
    }
    function put(key, text, src, cls, sfx) {
      var e;
      if (src && src.from) { e = copyAt(B, src.from, text); e.style.zIndex = 6; void B.root.offsetWidth; e.style.left = px(S.pos[key]); e.style.top = px(o.y); e.style.fontSize = px(fs); e.style.color = ''; e.classList.add('sk-keepvis'); S[key + 'El'] = e; B.sfx('whoosh', .5); return B.wait(MORPH); }
      e = B.mk('sk-tok sk-keepvis ' + (cls || ''), text, S.pos[key], o.y, { fs: fs }); e.dataset.keep = '1'; S[key + 'El'] = e; B.sfx(sfx || 'pop'); return B.wait(ENTER);
    }
    S.mid = function (src) { return put('mid', o.mid, src); };
    S.reserveAt = function (key, x, y, text, visible) {   // the middle token held off to one side (its colour hidden until a column's answer arrives, or shown at once)
      var e = B.mk('sk-tok sk-keepvis', text || o[key], x, y, { fs: fs, color: visible ? '' : 'transparent' }); e.dataset.keep = '1'; S[key + 'El'] = e; return e;
    };
    S.moveMid = async function () { var e = S.midEl; B.sfx('whoosh', .5); e.style.left = px(S.pos.mid); e.style.top = px(o.y); await B.wait(MORPH); };
    S.reserve = function (key) {   // the token's place held, its colour hidden, for a column's answer to travel into
      var e = B.mk('sk-tok sk-keepvis', o[key], S.pos[key], o.y, { fs: fs, color: 'transparent' }); e.dataset.keep = '1'; S[key + 'El'] = e; return e;
    };
    S.replaceMid = async function (t) { var e = S.midEl; o.mid = String(t); if (!still(B)) { e.classList.add('sk-swapout'); B.sfx('tick'); await B.wait(ENTER); } e.textContent = o.mid; e.classList.remove('sk-swapout'); await B.wait(ENTER); };
    S.lo = function (src) { return put('lo', o.lo, src); };
    S.hi = function (src) { return put('hi', o.hi, src); };
    S.signs = async function () {
      if (o.outside) throw new Error('the outside case carries no sign');
      ['s1', 's2'].forEach(function (k) { var e = B.mk('sk-tok sk-op', '<', S.pos[k], o.y, { fs: fs }); e.dataset.keep = '1'; S[k + 'El'] = e; }); B.sfx('tick'); await B.wait(ENTER);
    };
    S.outside = async function () {   // the dots between the two ends: a result that stands outside them, no sign
      var e = B.mk('sk-tok sk-dots', '...', S.pos.dots, o.y + 6, { fs: fs * .8 }); e.dataset.keep = '1'; S.dotsEl = e; B.sfx('tick'); await B.wait(ENTER);
    };
    return guardAll(S);
  };

  /* ------------------------------------------------------------ M6 the slip card: a worked statement the other moves run on */
  SK.slip = function (B, o) {
    o = Object.assign({ cx: 462, y: 62, fs: 30, parts: ['12.3', '+', '4.75', '=', '5.98'] }, o || {});
    var Sl = { B: B, o: o, tok: {} }, names = ['a', 'op', 'b', 'eq', 'res'], fs = o.fs, gap = fs * .4;
    var ws = o.parts.map(function (t) { return /^[+\-=]$/.test(t) ? fs * .8 : textW(t, fs); }), tot = ws.reduce(function (a, v) { return a + v + gap; }, -gap);
    var cw = 660, chh = 118, left = o.cx - cw / 2, top = o.y - chh / 2, x = left + 40;
    Sl.card = null;
    Sl.show = async function () {   // a worked answer to check: the heading, the statement, and the working in a small column (last digits lined up, so the slip shows)
      Sl.card = B.mk('sk-card sk-slipcard', '', o.cx, o.y, { w: cw, h: chh }); Sl.card.dataset.keep = '1';
      var hd = B.mk('sk-head', 'Is this right?', left + 40 + 60, top + 20, {}); hd.dataset.keep = '1';
      var xx = x; o.parts.forEach(function (t, i) { var e = B.mk('sk-tok' + (/^[+\-=]$/.test(t) ? ' sk-op' : ''), t, xx + ws[i] / 2, o.y + 14, { fs: fs, z: 4 }); e.dataset.keep = '1'; Sl.tok[names[i]] = e; xx += ws[i] + gap; });
      var xr = o.cx + 270, f2 = 20, rows = [['4.75', top + 24], ['12.3', top + 48], ['5.98', top + 92]];   // 12.3 under 4.75, last digits lined up
      rows.forEach(function (r) { var e = B.mk('sk-tok', r[0], xr - textW(r[0], f2) / 2, r[1], { fs: f2, z: 4 }); e.dataset.keep = '1'; });
      var pl = B.mk('sk-tok sk-op', '+', xr - textW('12.3', f2) - 14, top + 48, { fs: f2, z: 4 }); pl.dataset.keep = '1';
      var ru = B.mk('sk-rule', '', xr - 36, top + 70, { w: 84 }); ru.dataset.keep = '1';
      B.sfx('pop'); await B.wait(ENTER);
    };
    return guardAll(Sl);
  };

  /* ------------------------------------------------------------ M7 the vault (TargetKit.vault with two cards of our own) */
  SK.VAULTS = {
    change: { title: 'The steps', steps: ['Compare each number with the one before it.', 'Find the change between the two: add or take away, and how much.', 'Find the change for every pair; the changes that repeat are the pattern.', 'Repeat the changes in the same order to find what comes next.'] },
    between: { title: 'Between two whole numbers', steps: ['Every decimal sits between its own whole number and the next one.', 'So the answer sits between what those whole numbers give.', 'Sum: it is smallest when each number is at its least (its own whole number) and biggest when each is at its most (the next one).', 'Difference: it is smallest when we take the most away from the least, and biggest when we take the least away from the most.'] }
  };
  SK.vault = function (tkBoard, which, o) {
    if (!TK) throw new Error('the vault needs TargetKit');
    Object.assign(TK.VAULTS, SK.VAULTS);
    var V = TK.vault(tkBoard, which, o), run = V.run;
    var sweep = function () { Array.prototype.slice.call(tkBoard.wrap.querySelectorAll('.trope-overlay')).forEach(function (e) { e.remove(); }); };   // the trope's full-screen layer is not left behind
    if (tkBoard.cleanups) tkBoard.cleanups.push(sweep);
    V.run = async function (r) { await run(r); await tkBoard.wait(1500); sweep(); };
    return guardAll(V);
  };


  /* ------------------------------------------------------------ R2 the train: an engine, then carriages in one row, a plain rail under them. The change sits on the coupling (a pill: "add" above, "take away" below). No scale of any kind. */
  /* 0.12.0: the engine faces forward (left, away from its carriages): cowcatcher, lamp, chimney and boiler in front, the cab at the back by the coupler */
  var ENGINE_SVG = '<svg viewBox="0 0 84 76" width="72" height="65" aria-hidden="true"><g stroke="#2b2f3a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<path d="M3 64 L11 48 L16 48 L16 64 Z" fill="#8f3b36"/>' +                                   // cowcatcher   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<rect x="8" y="27" width="44" height="27" rx="10" fill="#c2554d"/>' +                        // boiler   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<path d="M20 31 L20 50 M34 31 L34 50" fill="none" stroke="#a9443d" stroke-width="2"/>' +   // boiler bands   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<rect x="14" y="13" width="10" height="15" rx="2" fill="#495057"/><rect x="10" y="9" width="18" height="6" rx="3" fill="#495057"/>' +   // chimney   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<rect x="32" y="20" width="10" height="8" rx="4" fill="#e9a23b"/>' +                          // dome   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<circle cx="7" cy="37" r="4" fill="#ffd43b"/>' +                                              // lamp   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<rect x="46" y="14" width="32" height="40" rx="5" fill="#d9625a"/><rect x="42" y="8" width="40" height="7" rx="3" fill="#8f3b36"/>' +   // cab, roof   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<rect x="55" y="20" width="15" height="12" rx="3" fill="#fff"/>' +                            // cab window   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<circle cx="26" cy="58" r="10" fill="#495057"/><circle cx="62" cy="58" r="12" fill="#495057"/>' +   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<path d="M26 58 L62 58" fill="none" stroke="#adb5bd" stroke-width="3"/>' +                    // rod   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
    '<circle cx="26" cy="58" r="3.5" fill="#adb5bd"/><circle cx="62" cy="58" r="4" fill="#adb5bd"/></g></svg>';   // canvas-check: allow the kit's own colours (approved look, 14 Dec handoff)
  /* 0.19.0: smoke from the engine's chimney while the train moves. 0.19.2: it follows the speed - puffs only while the engine runs fast
   * (above `fast` of its top speed in this run), fewer and fainter as it slows, none in the slow last part; once it is nearly still the
   * last puffs fade out in `clear` ms, so at rest there is no smoke. Puffs are soft (blurred, no edge). They leave the chimney top
   * (engine middle - 19.7, - 24.8), swell, rise and slip back along the train. None with reduced motion or while a state is built.
   * SK.SMOKE: every (ms between puffs at full speed), life (ms), size, rise, back (px), opacity, fast, clear. */
  var SMOKE = { every: 120, life: 800, size: 24, rise: 46, back: 60, opacity: .75, fast: .35, clear: 220, dx: -19.7, dy: -24.8 };
  SK.SMOKE = SMOKE;
  function smokeWhile(B, eng, ms) {   // watches the engine for up to ms; runs on its own, frame by frame
    if (still(B) || !eng || !(ms > 0)) return;
    var t0 = w.performance.now(), puffs = [], last = -1e9, prev = null, top = 0, ending = 0;
    function engAt() { var cs = w.getComputedStyle(eng); return { x: parseFloat(cs.left) + SMOKE.dx, y: parseFloat(cs.top) + SMOKE.dy - 2 }; }
    (function frame(now) {
      if (!eng.isConnected) { puffs.forEach(function (p) { p.e.remove(); }); return; }
      var t = now - t0, c = engAt(), v = prev && now > prev.t ? Math.abs(c.x - prev.x) / (now - prev.t) : 0; prev = { x: c.x, t: now };
      top = Math.max(top, v); var f = top > 0 ? v / top : 0;   // this frame's speed as a share of the top speed so far
      if (!ending && top > .05 && (f < .12 || t > ms)) ending = now;   // nearly still: no more puffs, the last ones clear
      if (!ending && f > SMOKE.fast && now - last >= SMOKE.every / Math.max(f, .4)) {
        last = now; var e = B.mk('sk-smoke', '', c.x, c.y, { w: SMOKE.size, h: SMOKE.size, still: true }); puffs.push({ e: e, t: now, r: Math.random(), a: Math.min(1, f + .15) });
      }
      var gone = ending ? Math.min(1, (now - ending) / SMOKE.clear) : 0;
      puffs = puffs.filter(function (p) {
        var life = SMOKE.life * (.85 + p.r * .3), k = (now - p.t) / life;
        if (k >= 1 || gone >= 1) { p.e.remove(); return false; }
        var ease = 1 - Math.pow(1 - k, 2);
        p.e.style.left = px(c.x + SMOKE.back * (.6 + p.r * .6) * ease); p.e.style.top = px(c.y - SMOKE.rise * (.85 + p.r * .3) * ease);
        p.e.style.opacity = String(SMOKE.opacity * p.a * (k < .15 ? k / .15 : 1 - (k - .15) / .85) * (1 - gone));   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
        p.e.style.scale = String(.5 + (1.3 + p.r * .5) * ease);   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
        return true;
      });
      if (!ending || puffs.length) w.requestAnimationFrame(frame);
    })(t0);
  }
  SK.smoke = smokeWhile;
  SK.train = function (B, o) {
    o = Object.assign({ terms: [], slots: 0, y: 140, fs: 24, cardH: 64, trayY: 392, colX: 600, colY: 335 }, o || {});   // 0.18.0: colX, colY place the working column (its middle and its top row)
    var T = { B: B, o: o, parts: [] }, ENG = ENGINE_SVG;
    var n = o.terms.length + o.slots, step = 90, cx0 = 125 + (n - 1) * step / 2;
    T.R = SK.run(B, { terms: o.terms, slots: o.slots, y: o.y, fs: o.fs, cardH: o.cardH, cx: cx0, span: n * step, gapW: 8, car: true, padBelow: 22, labCls: 'sk-pill', labDy: 6, maxPerRow: 12 }); var R = T.R; R.hush = true; R.colYa = o.colY; R.colCx = o.colX; R.colSize = { cw: 76, rh: 52, fs: 38 };   // 0.18.0: the column stands right of the middle (its card x 365-767), clear of a take-away arc and label under the first carriages (x 205-315)
    var y = R.items[0].y, bottom = y + R.ch / 2 + 8;
    T.rail = B.mk('sk-rail', '', 462, bottom + 3, { w: 880, h: 4, z: 1 }); T.rail.dataset.keep = '1'; T.parts.push(T.rail);
    T.engine = B.mk('sk-engine', ENG, 42, bottom - 26.5, { html: true, z: 3 }); T.engine.dataset.keep = '1'; T.parts.push(T.engine);
    for (var i = -1; i < n - 1; i++) {   // a short coupler between every two vehicles, engine included
      var ax = i < 0 ? 78 : R.items[i].x + R.cw / 2, bx = R.items[i + 1].x - R.cw / 2, c = B.mk('sk-coupler', '', (ax + bx) / 2, y + 20, { w: Math.max(8, bx - ax + 6), h: 5, z: 2 }); c.dataset.keep = '1'; T.parts.push(c);
    }
    R.items.forEach(function (it) { T.parts.push(it.el); });
    T.all = function () { return T.parts.concat(R.items.map(function (it) { return it.el; }), R.arcs.map(function (A) { return A.lab; })).filter(function (e, k, a) { return e && a.indexOf(e) === k; }); };
    /* 0.12.0: how the train comes in. The track is there first; the train (engine first, it faces left) slides in from the right edge with its
     * sound and stops; then each carriage lights in turn as its number comes in, and each empty one becomes a muted "?" carriage. */
    var SLIDE = 2000, moving = function () { return T.parts.filter(function (e) { return e !== T.rail; }); };
    T.offstage = function () {   // build it inside B.instant: no track yet, the train off the right edge, every carriage blank
      T.rail.style.opacity = 0;   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      moving().forEach(function (e) { e.style.left = px(parseFloat(e.style.left) + 940); });
      R.items.forEach(function (it) { it.el.className = 'ck-o sk-card sk-car sk-blank'; it.el.innerHTML = ''; });
      T.waiting = true;
    };
    T.track = async function () {   // the rail is drawn from the left
      var r = T.rail; r.style.opacity = '';   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      if (still(B) || !r.animate) return;
      r.style.transformOrigin = '0 50%'; r.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: MORPH, easing: 'cubic-bezier(.65,0,.35,1)' });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
      B.sfx('sweep', .5); await B.wait(MORPH);
    };
    T.enter = async function () {   // the train slides in from the right, slowing to a stop (soft chuffs, a toot as it stops: SK.trainSound)
      if (T.rail.style.opacity === '0') await T.track();   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      var ms = moving(); void B.root.offsetWidth;
      if (!still(B)) ms.forEach(function (e) { e.style.transition = 'left ' + SLIDE + 'ms cubic-bezier(.22,.7,.3,1)'; });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
      ms.forEach(function (e) { e.style.left = px(parseFloat(e.style.left) - 940); });
      if (!B.quiet) SK.trainSound(still(B) ? 0 : SLIDE / 1000);   // 0.17.0: its own minimal sound (was the Canvas rumble and rattle)
      smokeWhile(B, T.engine, SLIDE);   // 0.19.0: smoke from the chimney while it moves (0.19.2: only while it runs fast)
      await B.wait(still(B) ? 0 : SLIDE + 100); ms.forEach(function (e) { e.style.transition = ''; });
    };
    T.light = async function (i) {   // one carriage lights; its number comes in (or it becomes a muted "?" carriage); then it rests
      var it = R.items[i], e = it.el;
      e.classList.add('sk-carlit'); B.sfx('tick'); await B.wait(still(B) ? 0 : 200);
      if (it.slot) { e.className = 'ck-o sk-slot sk-car sk-carlit'; e.innerHTML = R.slotFace(i); e.style.fontSize = px(o.fs * .8); }
      else { e.className = 'ck-o sk-card sk-car sk-carlit'; e.innerHTML = R.face(i, it.v); e.style.fontSize = px(o.fs); pop(B, e); B.sfx('pop'); }
      await B.wait(still(B) ? 0 : ENTER + 250); e.classList.remove('sk-carlit'); await B.wait(still(B) ? 0 : 120);
    };
    T.arrive = async function () {   // all of it, in order: track, train, then the carriages one by one
      await T.track(); await B.wait(200); await T.enter(); await B.wait(300);
      for (var k = 0; k < R.items.length; k++) await T.light(k);
      T.waiting = false;
    };
    T.ask = async function (text) {   // the question, top right over the train: its own words and colour, no box
      var e = B.mk('sk-ask sk-asktop', '', o.askX || 900, o.askY || 44, {}); e.textContent = text; e.dataset.keep = '1'; T.question = e;
      B.sfx('snap'); await B.wait(ENTER);
    };
    T.moveOff = async function (dx) {   // a toot, then the whole train (engine, carriages, labels, rail) moves off a short way: one motion
      dx = dx || -36; B.sfx('solved');   /* 0.12.0: forward, the way the engine faces (was to the right) */ await B.wait(ENTER);
      T.all().forEach(function (e) { e.style.left = px(parseFloat(e.style.left) + dx); });
      smokeWhile(B, T.engine, MORPH);   // 0.19.0
      R.arcs.forEach(function (A) { A.g.style.transition = SK.reduced() ? 'none' : 'transform ' + MORPH + 'ms cubic-bezier(.65,0,.35,1)'; A.g.style.transform = 'translate(' + dx + 'px,0)'; });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
      await B.wait(MORPH + 200);
    };
    T.change = function (i, text, ao) { return R.arc(i, text, ao); };
    T.compare = async function (i, word) {   // the two neighbours lift (shaded behind them) and a short word stands above them
      await R.shadePair(i); var a = R.items[i], b = R.items[i + 1];
      T.word = B.mk('sk-more', word, (a.x + b.x) / 2, a.y - R.ch / 2 - 30, {}); B.sfx('pop'); await B.wait(ENTER);
    };
    T.uncompare = async function () { if (T.word) { B.rm(T.word); T.word = null; } await R.unshade(); };
    T.loose = function (values) {   // the learner's cards on a strip below the train, each a real button
      var m = values.length, st = 76, cx = 462; T.tray = [];
      T.strip = B.mk('sk-strip sk-wallstrip', '', cx, o.trayY, { w: m * st + 24, h: 62, z: 1 });
      values.forEach(function (v, i) {
        var x = cx - (m - 1) * st / 2 + i * st, e = document.createElement('button'); e.type = 'button'; e.className = 'ck-o sk-traycard'; e.style.left = px(x); e.style.top = px(o.trayY); e.style.fontSize = '21px'; e.textContent = v; e.setAttribute('aria-label', 'carriage ' + v);   // canvas-check: allow the kit's own sizes (approved look, 14 Dec handoff)
        var t = { el: e, v: String(v), x: x, placed: false }; e.addEventListener('click', function () { if (!t.placed && T.onTap) T.onTap(t.v, T.nextSlot(), t); }); B.add(e); T.tray.push(t);
      });
      return T.tray;
    };
    T.onTap = null;
    T.nextSlot = function () { for (var i = 0; i < R.items.length; i++) if (R.items[i].slot) return i; return -1; };
    T.place = async function (t, i) {   // the tapped card rolls up into the empty carriage and becomes one of the train
      var it = R.items[i]; if (!it || !it.slot) throw new Error('that carriage is already filled');
      t.placed = true; t.el.tabIndex = -1; t.el.style.pointerEvents = 'none'; B.sfx('whoosh', .5); t.el.style.left = px(it.x); t.el.style.top = px(it.y); await B.wait(MORPH);
      t.el.remove(); await R.fill(i, t.v);
    };
    T.refuse = async function (t) { shake(B, t.el); B.sfx('blocked'); await B.wait(340); };
    T.sparkFill = async function (v, i) { await R.fill(i, v, { spark: true }); };
    T.liftSpark = async function () {   // Spark's carriages uncouple and roll off to the right as one group; his labels go with them; his first change takes the journey's own colour
      var items = R.items.filter(function (it) { return it.spark; }), sp = R.arcs.filter(function (A) { return A.spark && A.i >= 4; }), first = R.arcs.filter(function (A) { return A.spark && A.i < 4; });
      items.forEach(function (it) { var old = it.el; old.style.left = px(it.x + 260); old.classList.add('ck-out'); old.dataset.gone = '1'; T.parts = T.parts.filter(function (e) { return e !== old; }); it.spark = false; it.slot = true; it.v = null; it.el = B.mk('sk-slot' + R.tagged(it.i), R.slotFace(it.i), it.x, it.y, { w: R.cw, h: R.ch, fs: o.fs * .8, html: true }); T.parts.push(it.el); });
      sp.forEach(function (A) { if (A.lab) { A.lab.style.left = px(parseFloat(A.lab.style.left) + 260); A.lab.classList.add('ck-out'); } A.g.style.transition = 'opacity ' + (SK.reduced() ? 0 : ENTER) + 'ms'; A.g.style.opacity = 0; });   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      first.forEach(function (A) { A.own(); });
      B.sfx('whoosh', .5); await B.wait(MORPH);
      R.arcs = R.arcs.filter(function (A) { return sp.indexOf(A) < 0; });
      sp.forEach(function (A) { A.g.remove(); if (A.lab) A.lab.remove(); });
      Array.prototype.slice.call(B.root.querySelectorAll('[data-gone]')).forEach(function (e) { e.remove(); });
    };
    return guardAll(T);
  };
  SK.methodList = function (B, o) {   // a short numbered list on a card: the card, then one line at a time, then the question card
    o = Object.assign({ x: 462, y: 335, w: 440, lines: [], question: '', qy: 465 }, o || {});
    var M = { B: B, o: o, n: 0 }, rowH = o.rowH || 46, h = o.lines.length * rowH + 24;
    M.card = async function () { M.panel = B.mk('sk-panel', '', o.x, o.y, { w: o.w, h: h, z: 1 }); M.panel.dataset.keep = '1'; B.sfx('pop'); await B.wait(ENTER); };
    M.line = async function () {
      var i = M.n++, y = o.y - h / 2 + 12 + rowH / 2 + i * rowH, e = B.mk('sk-mline', '<b>' + o.lines[i].num + '</b><span></span>', o.x, y, { html: true, w: o.w - 40, z: 2 });
      e.lastChild.textContent = o.lines[i].text; e.dataset.keep = '1'; B.sfx('tick'); await B.wait(ENTER);
    };
    M.ask = async function () { var e = B.mk('sk-ask' + (o.askW ? ' sk-askwrap' : ''), '', o.x, o.qy, { z: 2, w: o.askW }); e.textContent = o.question; e.dataset.keep = '1'; B.sfx('snap'); await B.wait(ENTER); };
    return guardAll(M);
  };

  /* ------------------------------------------------------------ R2 0.0 the welcome: the river scene comes in, the monkey on the left bank, the banana tree on the right (watch-only) */
  SK.welcome = function (B, o) {
    o = Object.assign({ scene: SCENE.scene, startFoot: SCENE.foot }, o || {});   // 0.15.0: the same scene and start place options as SK.river
    var X = { B: B };
    X.show = async function () {
      var scene = sceneAt(B, o.scene); scene.dataset.keep = '1'; B.sfx('whoosh', .4); await B.wait(MORPH);
      var c = castAt(o);
      var mk = monkeyAt(B, c.foot.x, c.foot.y); B.sfx('pop'); await B.wait(ENTER);
      X.monkey = X.cat = mk; X.tree = X.bfly = null;   // 0.14.0: the banana plant is in the painting (cat / bfly: the 0.3 names)
    };
    X.face = function (dir) { return X.monkey ? turnTo(B, X.monkey, dir) : Promise.resolve(); };   // 'left' or 'right' (the Rive monkey's faceLeft)
    X.jump = function () { return X.monkey ? jumpTo(B, X.monkey) : Promise.resolve(); };   // one jump on the spot
    return guardAll(X);
  };
  /* the cast of the river: a monkey crosses on the stones to the banana plant on the right bank (0.4.0; was a caterpillar and a butterfly).
   * 0.14.0: the scene is a painting (river-bg.png, 1672 x 941 drawn at the board's 924 x 520) with the banana plants painted in, so the cast
   * has fixed places on it. SCENE holds the defaults; SK.river and SK.welcome take each as an option (scene, startFoot, seatFoot, endFace).
   * 0.15.0 (Jeevan): at the end the monkey sits on the trunk just right of the bunch (seatFoot), turned LEFT to look at the bananas, no banana
   * in its hand. 0.15.1: a little lower, at the leaf joint (seatFoot y 240); it turns with the .riv's faceLeft once the landing has settled. Measured on the painting: bunch about (789, 195-255), trunk x about 822, crown about (817, 172). */
  var CAST = { mW: 64, mH: 70 };
  var SCENE = { scene: 'river-bg.png', foot: { x: 100, y: 398 }, seatFoot: { x: 824, y: 240 }, endFace: 'left', bunch: { x: 789, y: 222 } };
  SK.SCENE = SCENE; SK.CAST = CAST;
  function sceneAt(B, src) {   // the river scene, the whole board, behind everything
    var scene = B.mk('sk-scene', '', 462, 260, { w: 924, h: 520, z: 0 }), img = document.createElement('img');
    img.src = SK.artBase + (src || SCENE.scene); img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = 'position:absolute;left:0;top:0;width:924px;height:520px;display:block';
    scene.appendChild(img); return scene;
  }
  function castAt(o) {
    o = o || {};
    var c = { foot: o.startFoot || SCENE.foot, seatFoot: o.seatFoot || SCENE.seatFoot, bunch: SCENE.bunch };
    c.start = { x: c.foot.x, y: c.foot.y - CAST.mH / 2 }; c.seat = { x: c.seatFoot.x, y: c.seatFoot.y - CAST.mH * .45 };
    return c;
  }
  var Z_MONKEY = 8;   // the monkey in front of everything on the river (stones 3, change labels 6)
  function noRive() { quiet(new Error('sums-kit: the river needs vendor/rive/rive.js loaded before sums-kit.js (the monkey and the stones are Rive)')); }

  /* the monkey (0.7.0) is Jeevan's Rive animation, vendor/jumping_monkey.riv: artboard and state machine "Monkey", view model "Monkey"
   * with faceLeft (boolean; it sits facing right) and jump (trigger). A jump plays ON THE SPOT, measured: crouch 0-200 ms, in the air
   * 200-790 ms (it rises about 117 of the artboard's 500 px), lands and settles by about 1050 ms. So the kit moves it across only while it
   * is in the air, in one straight glide (the rise is the animation's own, so the kit adds no arc). The monkey stands in the middle of the
   * artboard with its feet at about y 410. Needs vendor/rive/rive.js (@rive-app/canvas 2.57.1) before this file, and rive.wasm beside it.
   * 0.15.0: the SVG monkey fallback is gone (its art had already left vendor/); without window.rive the kit logs an error and the monkey is empty. */
  var RIV = { src: 'jumping_monkey.riv', wasm: 'rive/rive.wasm', box: 160, foot: 51, dx: -2.5, crouch: 200, air: 590, land: 260, cycle: 1250, settle: 220, retry: 150, dropPow: 1.6, turn: 320, live: [] };   // turn: the faceLeft turn (measured about 200 ms) and a beat
  SK.RIV = RIV;
  SK.riveOn = function () { return !!(w.rive && w.rive.Rive); };
  /* 0.15.2: a page opened from disk (file://) may not fetch files, so rive.wasm and the .riv files were refused (CORS). vendor/rive-files.js
   * (optional) carries them as text: window.SK_RIVE_FILES = { 'rive/rive.wasm': base64, 'stone.riv': base64, 'jumping_monkey.riv': base64 }.
   * When it is loaded the kit takes each file from it (wasm as a blob URL, a .riv as a buffer); a file not in it is fetched from SK.artBase as before. */
  var EMB = {};
  function embedded(name) {
    var F = w.SK_RIVE_FILES; if (!F || !F[name]) return null;
    if (!EMB[name]) { var b = w.atob(F[name]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); EMB[name] = u.buffer; }
    return EMB[name];
  }
  function rivFrom(name) { var b = embedded(name); return b ? { buffer: b.slice(0) } : { src: SK.artBase + name }; }
  function wasmOnce() {
    if (RIV.wasmSet) return; RIV.wasmSet = true;
    var b = embedded(RIV.wasm), url = b ? w.URL.createObjectURL(new w.Blob([b], { type: 'application/wasm' })) : SK.artBase + RIV.wasm;
    try { w.rive.RuntimeLoader.setWasmUrl(url); } catch (x) { /* the runtime's default */ }
  }
  function monkeyAt(B, fx, fy) {   // the monkey with its feet at (fx, fy); e.at(x, y) gives the centre for feet at (x, y)
    if (!SK.riveOn()) {
      noRive(); var s = B.mk('sk-actor', '', fx, fy - CAST.mH / 2, { w: CAST.mW, h: CAST.mH }); s.style.zIndex = Z_MONKEY; s.dataset.keep = '1';
      s.at = function (x, y) { return { x: x, y: y - CAST.mH / 2 }; }; s.rv = null; return s;
    }
    RIV.live = RIV.live.filter(function (m) { if (m.el.isConnected) return true; try { m.inst.cleanup(); } catch (x) { /* already gone */ } return false; });   // monkeys left behind by a Reset or a wipe are freed
    wasmOnce();
    var sc = RIV.box / 500, at = function (x, y) { return { x: x - RIV.dx, y: y - RIV.foot }; }, p = at(fx, fy);
    var e = B.mk('sk-actor sk-rive', '', p.x, p.y, { w: RIV.box, h: RIV.box }); e.style.zIndex = Z_MONKEY; e.dataset.keep = '1'; e.at = at;
    var cv = document.createElement('canvas'), q = Math.max(2, Math.ceil(w.devicePixelRatio || 1)); cv.width = cv.height = RIV.box * q;
    cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'width:100%;height:100%;display:block'; e.appendChild(cv);
    var M = e.rv = { el: e, ready: false, vmi: null, todo: [], sc: sc, lastFire: -1e9, lastEvt: -1e9, states: 0 };
    M.now = function (f) { if (M.ready) { try { f(); } catch (x) { quiet(x); } } else M.todo.push(f); };
    M.inst = new w.rive.Rive(Object.assign(rivFrom(RIV.src), { canvas: cv, artboard: 'Monkey', stateMachines: 'Monkey', autoplay: true, autoBind: true,
      onLoad: function () {
        M.ready = true; M.vmi = M.inst.viewModelInstance; try { M.inst.resizeDrawingSurfaceToCanvas(); } catch (x) { /* fixed size */ }
        try { M.inst.on(w.rive.EventType.StateChange, function () { M.states++; M.lastEvt = w.performance.now(); }); } catch (x) { /* no state events: the wait alone */ }
        var t = M.todo; M.todo = []; t.forEach(M.now);
      },
      onLoadError: function (er) { quiet(er); } }));
    RIV.live.push(M); return e;
  }
  function faceTo(e, dir) {   // 'left' or 'right'
    var left = dir === 'left';
    if (e.rv) e.rv.now(function () { var b = e.rv.vmi && e.rv.vmi.boolean('faceLeft'); if (b) b.value = left; });
  }
  function glide(x0, y0, x1, y1) {   // the path of a jump (0.8.0): across in an ease in and out; DOWN to a lower stone, most of the drop comes early,
    // so the animation's own rise is mostly cancelled and the monkey drops onto the stone (up, or level: the same easing as across)
    var down = y1 > y0 + 4, k = [], n = 10;
    function io(t) { return t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); }
    function early(t) { return 1 - Math.pow(1 - t, RIV.dropPow); }
    for (var i = 0; i <= n; i++) { var t = i / n; k.push({ offset: t, left: px(x0 + (x1 - x0) * io(t)), top: px(y0 + (y1 - y0) * (down ? early(t) : io(t))) }); }
    return k;
  }
  async function jumpTo(B, e, fx, fy, landSfx) {   // one jump: the animation and the glide at the same time. No target: a jump on the spot
    var onLand = null; if (landSfx && typeof landSfx === 'object') { onLand = landSfx.onLand; landSfx = landSfx.sfx; }   // 0.14.0: {sfx, onLand} - onLand runs as the feet touch down
    var land = function () { if (landSfx) B.sfx(landSfx); if (onLand) onLand(); };
    var p = fx == null ? { x: parseFloat(e.style.left), y: parseFloat(e.style.top) } : e.at(fx, fy);
    if (!e.rv) { e.style.left = px(p.x); e.style.top = px(p.y); land(); return; }   // no Rive runtime: there at once
    if (still(B)) { e.style.left = px(p.x); e.style.top = px(p.y); land(); return; }   // reduced motion: there at once, no jump
    var M = e.rv, now0 = w.performance.now(), gap = Math.max(M.lastFire + RIV.cycle - now0, M.lastEvt + RIV.settle - now0);
    if (gap > 0) await B.wait(gap);   // and the state machine at rest for RIV.settle ms (measured in Chrome: a trigger 105-135 ms after the jump ended was still dropped)   // 0.8.0: the last jump must be over. A trigger while the state machine is on its way back to rest is dropped:
                                      // in 0.7 every hop DOWN (the 2nd, 4th ...) fired about 40 ms after the jump before had ended, and got no jump
    M.now(function () {
      function fire() { var t = M.vmi && M.vmi.trigger('jump'); if (t) t.trigger(); }
      var n0 = M.states; fire(); M.lastFire = w.performance.now();
      setTimeout(function () { if (M.states === n0 && M.el.isConnected) { fire(); M.lastFire = w.performance.now(); } }, RIV.retry);   // not taken: once more
    });
    await B.wait(RIV.crouch);   // it crouches where it stands
    var fx0 = parseFloat(e.style.left), fy0 = parseFloat(e.style.top);
    e.style.left = px(p.x); e.style.top = px(p.y);
    if (e.animate) e.animate(glide(fx0, fy0, p.x, p.y), { duration: RIV.air, easing: 'linear' });   // across while it is in the air   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
    await B.wait(RIV.air);
    land();
    await B.wait(RIV.land);   // it lands and settles
  }
  async function turnTo(B, e, dir) {   // 0.15.1: the .riv's own turn (faceLeft): it squeezes across and opens the other way in about 200 ms.
    // Wait until the last jump has settled, so the turn plays as its own move, then give it time to finish
    if (!e.rv) { faceTo(e, dir); return; }
    var M = e.rv, now0 = w.performance.now(), gap = Math.max(M.lastFire + RIV.cycle - now0, M.lastEvt + RIV.settle - now0);
    if (gap > 0 && !still(B)) await B.wait(gap);
    faceTo(e, dir); await B.wait(still(B) ? 0 : RIV.turn);
  }
  SK.monkeyAt = monkeyAt; SK.jumpTo = jumpTo; SK.faceTo = faceTo; SK.turnTo = turnTo;

  /* 0.14.0: a stone is Jeevan's Rive stone, vendor/stone.riv: artboard "Stones on the Water" (640 x 360), state machine "Stone", view model "Stone"
   * with one trigger, press: the stone dips (about 19 of the artboard's px by 140 ms), bobs up and settles by about 600 ms, with ripples; the
   * state machine is back at rest by about 940 ms. Measured: the stone's body is 224 x 77 with its middle at (319.5, 187); the ripples reach
   * x 170-482, y 148-249. The canvas is laid over the stone's box so the body fills its width, and draws outside it (the ripples).
   * A highlighted (gold) or Spark (pink) stone is tinted with a CSS filter. 0.15.0: stone.svg / stone-gold.svg (the fallback) are gone.
   * Another stone file can be given (SK.river option stoneSrc) if it has the same artboard, state machine and press trigger; if its stone
   * body is not 224 wide with its middle at (319.5, 187), set SK.STONE.bw / cx / cy to match. */
  var STONE = { src: 'stone.riv', ab: 'Stones on the Water', sm: 'Stone', aw: 640, ah: 360, bw: 224, cx: 319.5, cy: 187, live: [] };
  SK.STONE = STONE;
  function stoneArt(e, w2, h2, src) {
    if (!SK.riveOn()) { noRive(); return; }
    STONE.live = STONE.live.filter(function (m) { if (m.el.isConnected) return true; try { m.inst.cleanup(); } catch (x) { /* already gone */ } return false; });   // stones left behind by a Reset are freed
    wasmOnce();
    var k = w2 / STONE.bw, cv = document.createElement('canvas'), q = Math.max(2, Math.ceil(w.devicePixelRatio || 1));
    cv.width = Math.round(STONE.aw * k * q); cv.height = Math.round(STONE.ah * k * q); cv.className = 'sk-stonecv'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:' + px(w2 / 2 - STONE.cx * k) + ';top:' + px(h2 / 2 - STONE.cy * k) + ';width:' + px(STONE.aw * k) + ';height:' + px(STONE.ah * k) + ';pointer-events:none';
    e.insertBefore(cv, e.firstChild);
    var S = e.rs = { el: e, ready: false, vmi: null, todo: [] };
    S.now = function (f) { if (S.ready) { try { f(); } catch (x) { quiet(x); } } else S.todo.push(f); };
    S.inst = new w.rive.Rive(Object.assign(rivFrom(src || STONE.src), { canvas: cv, artboard: STONE.ab, stateMachines: STONE.sm, autoplay: true, autoBind: true,
      onLoad: function () { S.ready = true; S.vmi = S.inst.viewModelInstance; var t = S.todo; S.todo = []; t.forEach(S.now); },
      onLoadError: function (er) { quiet(er); } }));
    STONE.live.push(S);
  }
  function pressStone(B, e) {   // the stone under the monkey's feet dips and ripples
    if (!e || !e.rs || still(B)) return;
    e.rs.now(function () { var t = e.rs.vmi && e.rs.vmi.trigger('press'); if (t) t.trigger(); });
  }
  SK.pressStone = pressStone;

  /* ------------------------------------------------------------ M8 the river: a zigzag path of stones already laid, a tray strip, place, refuse, advance, the walk */
  SK.river = function (B, o) {
    /* options (0.15.0: each one can be set; the defaults fit river-bg.png). See KIT-NOTES "Customize the river".
     *   terms, gaps        the numbers on the path, then how many empty places follow
     *   scene              the painting behind the board (file in vendor/, drawn at 924 x 520)
     *   stoneSrc           the Rive stone (vendor/); stoneW, stoneH: the near row's stone box; stoneFs: its number size; back: the far row's scale
     *   xL, xR             the first and last stone's middle (x); stones are spaced evenly between
     *   nearY, farY        [left, right] y of the near row (even stones) and the far row (odd stones); each row slopes evenly between
     *   labelY             the one line every add label sits on (null: just above the highest arc); labelYBelow: the same for take away (null: each under its own arc)
     *   trayY              the middle of the tray of loose stones
     *   colX, colY         where the working column stands (its middle; the top number's row)
     *   startFoot, seatFoot, endFace  the monkey's feet at the start, where it sits at the end, which way it looks then ('left' / 'right') */
    o = Object.assign({ terms: [], gaps: 2, scene: SCENE.scene, stoneSrc: STONE.src, stoneW: 100, stoneH: 36, stoneFs: 25, back: .86, xL: 196, xR: 714,
      nearY: [402, 412], farY: [343, 365], labelY: null, labelYBelow: null, trayY: 478, colX: 562, colY: 140,
      startFoot: SCENE.foot, seatFoot: SCENE.seatFoot, endFace: SCENE.endFace }, o || {});
    var W = 924, H = 520, wv = W * 1.12, k = wv / 900, aw = 1600 * k, ah = 900 * k, near = W / 2 - wv / 2 + 160 * k, far = W / 2 + wv / 2 - 165 * k;   // as ST1J4's river, at this board's width
    var V = { B: B, o: o, near: near, far: far, at: -1, tray: [] };
    sceneAt(B, o.scene);
    /* 0.14.0: the path zigzags across the painted river in two rows: the near row (even stones, full size) and the far row (odd stones, smaller:
     * o.back). Measured on river-bg.png at board size, the water is clear from about x 230 to 700 at the far row (y 343-365) and from x 140 to
     * 830 at the near row (y 402-412); both rows run a little lower to the right, where the water is wider. */
    var n = o.terms.length + o.gaps, x0 = o.xL, step = n > 1 ? (o.xR - o.xL) / (n - 1) : 0;
    function sc(idx) { return idx % 2 ? o.back : 1; }
    function at(idx) { var x = x0 + idx * step, f = Math.max(0, Math.min(1, (x - o.xL) / ((o.xR - o.xL) || 1))); var r = idx % 2 ? o.farY : o.nearY; return { x: x, y: r[0] + (r[1] - r[0]) * f }; }
    V.sc = sc;
    var pts = []; for (var i = 0; i < n; i++) pts.push(at(i));
    V.step = step;
    function edgeOf(i, sg) { var p = pts[i], q = pts[i + 1], y1 = p.y + sg * (o.stoneH * sc(i) / 2 + 4), y2 = q.y + sg * (o.stoneH * sc(i + 1) / 2 + 4); return { y1: y1, y2: y2, edge: sg < 0 ? Math.min(y1, y2) : Math.max(y1, y2) }; }
    if (o.labelY == null) { var top0 = Infinity; for (var j0 = 0; j0 < n - 1; j0++) top0 = Math.min(top0, edgeOf(j0, -1).edge - 52); o.labelY = isFinite(top0) ? top0 : 272; }   // 0.15.0: every add label on one line, just above the highest arc
    V.labelY = o.labelY;
    V.R = SK.run(B, { terms: o.terms, slots: o.gaps, layout: pts, cw: o.stoneW, ch: o.stoneH, lift: 22 });
    function stone(v, x, y, tag, s) {   // a stone is built at the near row's size; a far-row stone is the same stone scaled (s), so it can glide between rows
      var e = document.createElement(tag || 'div'); if (tag === 'button') e.type = 'button';
      e.className = 'ck-o sk-stone'; e.style.left = px(x); e.style.top = px(y); e.style.width = px(o.stoneW); e.style.height = px(o.stoneH); e.style.fontSize = px(o.stoneFs); e.style.zIndex = 3;
      if (s && s !== 1) e.style.scale = String(s);   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
      e.innerHTML = '<span class="sk-sn">' + SK.html(v) + '</span>'; stoneArt(e, o.stoneW, o.stoneH, o.stoneSrc); return e;
    }
    function gap(it) { it.el = B.mk('sk-gap', '', it.x, it.y, { w: o.stoneW, h: o.stoneH, z: 2 }); var s = sc(it.i); if (s !== 1) it.el.style.scale = String(s); }   // an empty stone outline in the water   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
    V.R.items.forEach(function (it) { if (it.slot) gap(it); else { it.el = stone(it.v, it.x, it.y, null, sc(it.i)); B.add(it.el); } });
    V.strip = B.mk('sk-strip', '', (near + far) / 2, o.trayY, { w: far - near - 24, h: o.stoneH + 34, z: 1 });   // the tray's own strip at the foot of the river
    var cast = V.cast = castAt(o);
    V.monkey = V.cat = monkeyAt(B, cast.foot.x, cast.foot.y);   // on the left bank, level with the first stone, facing the river; in front of everything
    V.tree = V.bfly = null;   // 0.14.0: the banana plant is part of the painting (V.cat / V.bfly: the 0.3 names, kept so older calls still work)
    V.onTap = null;                                                   // fn(value, gapIndex, stone): the applet judges, never the kit
    V.nextGap = function () { for (var i = 0; i < V.R.items.length; i++) if (V.R.items[i].slot) return i; return -1; };
    V.change = function (i, text, ao) {   // a change on its arc over (add) or under (take away) the two stones; its label is a pill clear of the stroke. {spark:true} draws it in Spark's colour
      ao = ao || {}; var p = V.R.items[i], q = V.R.items[i + 1], below = ao.dir ? ao.dir === 'below' : /^take away/.test(String(text || '')), sg = below ? 1 : -1;
      var y1 = p.y + sg * (o.stoneH * sc(i) / 2 + 4), y2 = q.y + sg * (o.stoneH * sc(i + 1) / 2 + 4), edge = sg < 0 ? Math.min(y1, y2) : Math.max(y1, y2), mx = (p.x + q.x) / 2;
      var ly = below ? (o.labelYBelow != null ? o.labelYBelow : edge + 52) : o.labelY;   // 0.15.0: the add labels all on one line (o.labelY); the arc keeps its own height
      return V.R.arc(i, text, Object.assign({ labCls: 'sk-pill', dir: below ? 'below' : 'above', pts: { x1: p.x, y1: y1, x2: q.x, y2: y2, cx: mx, cy: edge + sg * 52, lx: mx, ly: ly } }, ao));
    };
    V.R.hush = true; V.R.colYa = o.colY; V.R.colCx = o.colX; V.R.colSize = { cw: 76, rh: 52, fs: 38 };   // a column on this board hides the water's other parts while it stands. 0.14.2: it stands in the sky (panel y 25-292), clear of both rows of stones (was 330: over them); 0.14.3: 100 px right of the middle (colCx 562)
    function goldStone(e, on) { e.classList.toggle('sk-stonehl', on); }   // a highlighted stone is tinted gold, its number dark (CSS: .sk-stonehl); no zoom, no glow
    V.gold = goldStone;
    V.press = function (i) { pressStone(B, V.R.items[i] && V.R.items[i].el); };   // 0.14.0: a stone dips and ripples (the Rive stone's press)
    V.compare = async function (i, word) {   // the two neighbours turn solid yellow and a short word ("more" or "less") stands between them: one motion
      var p = V.R.items[i], q = V.R.items[i + 1];
      goldStone(p.el, true); goldStone(q.el, true); V.lifted = [p.el, q.el];
      V.word = B.mk('sk-more', word, (p.x + q.x) / 2, Math.min(p.y, q.y) - o.stoneH / 2 - 30, {}); B.sfx('tick'); await B.wait(ENTER);
    };
    V.uncompare = async function () {
      if (!V.lifted) return;
      V.lifted.forEach(function (e) { goldStone(e, false); }); B.rm(V.word); V.lifted = null; V.word = null; await B.wait(ENTER);
    };
    V.put = function (gapIdx, v, po) {   // a stone in a gap at once (setup, Reset), in Spark's colour with {spark:true}
      var it = V.R.items[gapIdx], e = stone(v, it.x, it.y, null, sc(gapIdx)); if (po && po.spark) e.classList.add('sk-spk');
      if (it.el && it.el.parentNode) it.el.remove(); B.add(e); it.el = e; it.v = String(v); it.slot = false; it.spark = !!(po && po.spark); return e;
    };
    V.sparkLay = async function (v, gapIdx) {   // one of Spark's stones comes down into its gap, in his colour
      var it = V.R.items[gapIdx], e = stone(v, it.x, it.y - 70, null, sc(gapIdx)); e.classList.add('sk-spk'); B.add(e); B.sfx('whoosh', .5);
      e.style.top = px(it.y); await B.wait(MORPH);
      if (it.el && it.el.parentNode) it.el.remove(); it.el = e; it.v = String(v); it.slot = false; it.spark = true; B.sfx('tick'); await B.wait(120);
    };
    V.liftSpark = async function () {   // Spark's stones and his labels lift off as one group; his first change stays and takes the journey's own colour
      var items = V.R.items.filter(function (it) { return it.spark; }), sp = V.R.arcs.filter(function (A) { return A.spark && A.i >= 4; }), first = V.R.arcs.filter(function (A) { return A.spark && A.i < 4; });
      items.forEach(function (it) { var old = it.el; old.style.top = px(it.y - 70); old.classList.add('ck-out'); it.spark = false; it.slot = true; it.v = null; gap(it); });
      sp.forEach(function (A) { if (A.lab) A.lab.classList.add('ck-out'); A.g.style.transition = 'opacity ' + (SK.reduced() ? 0 : ENTER) + 'ms'; A.g.style.opacity = 0; });   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      first.forEach(function (A) { A.own(); });
      B.sfx('whoosh', .5); await B.wait(MORPH);
      items.forEach(function (it) { });
      V.R.arcs = V.R.arcs.filter(function (A) { return sp.indexOf(A) < 0; });
      sp.forEach(function (A) { A.g.remove(); if (A.lab) A.lab.remove(); });
      Array.prototype.slice.call(B.root.querySelectorAll('.sk-stone.ck-out')).forEach(function (e) { e.remove(); });
    };
    V.loose = function (values) {   // the tray: loose stones on the strip, the size of the path's stones, each a real button (Tab, Enter, Space)
      var m = values.length, st = Math.min(o.stoneW + 28, (far - near - 60) / m), cx = (near + far) / 2;
      values.forEach(function (v, i) {
        var x = cx - (m - 1) * st / 2 + i * st, e = stone(v, x, o.trayY, 'button'); e.setAttribute('aria-label', 'stone ' + v);
        var s = { el: e, v: String(v), x: x, y: o.trayY, placed: false };
        e.addEventListener('click', function () { if (!s.placed && V.onTap) V.onTap(s.v, V.nextGap(), s); });
        B.add(e); V.tray.push(s);
      });
      return V.tray;
    };
    V.clearTray = async function () { V.tray.forEach(function (s) { if (!s.placed) B.rm(s.el); }); V.tray = []; await B.wait(ENTER); };
    V.place = async function (s, gapIdx) {   // the tapped stone glides up into the gap and becomes part of the path
      var it = V.R.items[gapIdx]; if (!it || !it.slot) throw new Error('that place is already laid');
      s.placed = true; s.el.tabIndex = -1; s.el.setAttribute('aria-disabled', 'true'); s.el.style.pointerEvents = 'none';
      B.sfx('whoosh', .5); s.el.style.left = px(it.x); s.el.style.top = px(it.y); s.el.style.scale = String(sc(gapIdx)); await B.wait(MORPH);   // into the far row it shrinks as it goes   // canvas-check: allow the kit's own scale moves (approved look, 14 Dec handoff)
      if (it.el && it.el.parentNode) it.el.remove(); it.el = s.el; it.v = s.v; it.slot = false; B.sfx('tick'); await B.wait(120);
    };
    V.refuse = async function (s) { shake(B, s.el); B.sfx('blocked'); await B.wait(340); };   // a small shake, back in the tray
    V.advance = async function (kk, newGaps) {   // the path scrolls on by an even number of stones: the first leave, the rest glide left, new gaps appear
      if (kk % 2) throw new Error('advance by an even number of stones');
      var R = V.R, items = R.items, gone = items.slice(0, kk), arcs = R.arcs.filter(function (A) { return A.i < kk; }), dx = kk * step;
      gone.forEach(function (it) { B.rm(it.el); });
      arcs.forEach(function (A) { if (A.lab) B.rm(A.lab); A.g.style.transition = 'opacity ' + (SK.reduced() ? 0 : ENTER) + 'ms'; A.g.style.opacity = 0; setTimeout(function () { A.g.remove(); }, SK.reduced() ? 0 : ENTER); });   // canvas-check: allow the kit's own fades (approved look, 14 Dec handoff)
      await B.wait(ENTER);
      items.splice(0, kk); R.arcs = R.arcs.filter(function (A) { return A.i >= kk; });
      var dys = items.map(function (it, j) { var y2 = at(j).y, d = y2 - it.y; it.i = j; it.x -= dx; it.y = y2; it.el.style.left = px(it.x); it.el.style.top = px(it.y); return d; });   // 0.14.0: the rows slope, so a stone's height follows its new place
      R.arcs.forEach(function (A) { A.i -= kk; var dy = ((dys[A.i] || 0) + (dys[A.i + 1] || 0)) / 2; A.x -= dx; if (A.lab) { A.lab.style.left = px(A.x); if (dy) A.lab.style.top = px(parseFloat(A.lab.style.top) + dy); } A.g.style.transition = SK.reduced() ? 'none' : 'transform ' + MORPH + 'ms cubic-bezier(.65,0,.35,1)'; A.g.style.transform = 'translate(' + (-dx) + 'px,' + dy + 'px)'; });   // canvas-check: allow the kit's own timing (approved look, 14 Dec handoff)
      B.sfx('whoosh', .5); await B.wait(MORPH);
      for (var j = 0; j < newGaps; j++) { var idx = items.length, pt = at(idx), it = { i: idx, v: null, slot: true, x: pt.x, y: pt.y, row: 0 }; gap(it); items.push(it); }
      B.sfx('pop'); await B.wait(ENTER); V.at = -1;
    };
    V.hop = async function (i) {   // one short clean arc onto stone i (one motion per call)
      var it = V.R.items[i]; B.sfx('whoosh', .5);
      await jumpTo(B, V.monkey, it.x - 4, it.y - o.stoneH * sc(i) * .4, { sfx: 'tick', onLand: function () { pressStone(B, it.el); } });   /* its feet land on the stone's top; the stone dips as it lands (0.14.0) */ V.at = i; await B.wait(120);
    };
    V.arrive = async function () {   // up onto the plant: 0.15.0 it sits on the trunk beside the bunch and turns to look at the bananas (o.seatFoot, o.endFace)
      B.sfx('whoosh', .5); await jumpTo(B, V.monkey, cast.seatFoot.x, cast.seatFoot.y);
      if (o.endFace) await turnTo(B, V.monkey, o.endFace);   // 0.15.1: once it has settled on the trunk, the .riv's own turn
      V.at = V.R.items.length; B.sfx('solved'); await B.wait(ENTER);
    };
    V.face = function (dir) { return turnTo(B, V.monkey, dir); };   // 'left' or 'right' (the Rive monkey's faceLeft)
    V.jump = function () { return jumpTo(B, V.monkey); };   // one jump on the spot
    V.walk = async function () {   // once the path is whole: stone by stone, then up to the bananas
      if (V.nextGap() >= 0) throw new Error('the path has a gap');
      for (var i = V.at + 1; i < V.R.items.length; i++) await V.hop(i);
      await V.arrive();
    };
    return guardAll(V);
  };
})(window);

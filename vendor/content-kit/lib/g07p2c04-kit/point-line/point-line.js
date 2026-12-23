/* point-line.js - B1 and B7 of the G07P2C04 chapter kit: the point hops (kit-needs.v1, kit-stages.v1 B1, kit-study.v1).
   Copy law: hyphens only. v0.2 (DJ's review, kit.comments k1-k4, k6, 2026-11-27).

   The one method (D211) for multiplying or dividing by 10, 100, 1000, 10000; for changing units; for clearing a
   decimal divisor (both numbers hop together); and for backwards questions (a missing divisor or number).

   How it moves (k1, k4, k6):
   - the digits never move: each sits in its own slot, planned at the final size, so nothing reflows;
   - the point travels below the digits, along a dotted path drawn with an arrowhead (left to divide, right to
     multiply), one hop per zero, each hop numbered under its path in step with the zero counted above it;
   - while it hops the point is faint (not settled yet); a 0 comes in, faint, in each empty slot it passes;
   - on landing it rises into place and pops, and the faint zeros (and the 0 before the point, if needed) turn solid;
   - zeros and a point that do nothing then leave.

   Built on Content Canvas 2.4.0: .cc-work-token, .cc-work-badge, stage moves typeIn, appear, leave, mute, draw,
   answerFrame, arrowDefs, svgNode (v0.3: the landing pop is the dot's own scale, no focusFrame); timing and easing from tokens (--cc-enter, --cc-ease-move, --cc-rest).
   One kit move: the hop below the digits (Content Canvas's hop lifts above and moves its neighbours).

   v1.0 (design pass, 2026-12-02, Content Canvas 2.5.0 with the Playbook look):
   - the places travel with the point (setting `places`): under the digits, a strip of place columns (1000, 100, 10, 1,
     1/10 ...) in Canvas's place-value hues (ContentCanvas.placeValueHues, the place-value chart's own colours), anchored
     to the point; each hop carries the strip one column with the point, so every digit is seen to move into a place ten
     times smaller (or larger). The digits still never move. This is why the hop works, not only how to do it;
   - the point is the Concept (violet) everywhere it is written: the problem, the working, its hops and their counts;
   - zero k and hop k are tied: the zero being counted takes the gold highlight while its hop runs, then lets go (one
     highlight at a time, Canvas's Explain with highlights);
   - a zero the point brings in enters faint through Canvas's bringIn({faint}) and comes to full strength when the point
     lands (it was the kit's own opacity); the point no longer fades while it travels (it is the thing to watch);
   - the landing is Canvas 2.5's Bounce (G7Kit.bounce: translate only), replacing the 2.2x scale pop, since nothing scales
     unless its size is the mathematics. */
(function (w) {
  'use strict';
  var K = w.G7Kit, N = K.num;
  var UNIT = { km: ['length', 3], m: ['length', 0], cm: ['length', -2], mm: ['length', -3],
    kg: ['mass', 3], g: ['mass', 0], l: ['capacity', 0], ml: ['capacity', -3] };
  var POW = { 1: '10', 2: '100', 3: '1000', 4: '10000' };
  /* Content Canvas's place-value hues by power of ten (the place-value chart's own), a place right of the point taking
     its partner's hue on the lighter decimal-side face */
  var PV_HUE = { 4: 'teal', 3: 'grape', 2: 'orange', 1: 'azure', 0: 'pink', '-1': 'azure', '-2': 'orange', '-3': 'grape' };

  var params = {
    mode: { type: 'enum', values: ['divide', 'multiply', 'units', 'clear-divisor', 'missing-divisor', 'missing-number'], default: 'divide', label: 'what it shows' },
    number: { type: 'decimal', default: '12', label: 'the number', when: function (v) { return v.mode !== 'missing-number'; } },
    power: { type: 'integer', min: 1, max: 4, default: 3, label: 'zeros in 10, 100, 1000, 10000',
      when: function (v) { return v.mode === 'divide' || v.mode === 'multiply' || v.mode === 'missing-number'; } },
    fromUnit: { type: 'enum', values: Object.keys(UNIT), default: 'km', label: 'from unit', when: function (v) { return v.mode === 'units'; } },
    toUnit: { type: 'enum', values: Object.keys(UNIT), default: 'm', label: 'to unit', when: function (v) { return v.mode === 'units'; } },
    askFirst: { type: 'bool', default: true, label: 'ask "more or fewer?" first', when: function (v) { return v.mode === 'units'; } },
    divisor: { type: 'decimal', default: '1.3', positive: true, label: 'the divisor', when: function (v) { return v.mode === 'clear-divisor'; } },
    result: { type: 'decimal', default: '0.025', positive: true, label: 'the answer shown',
      when: function (v) { return v.mode === 'missing-divisor' || v.mode === 'missing-number'; } },
    operation: { type: 'enum', values: ['divide', 'multiply'], default: 'divide', label: 'the operation',
      when: function (v) { return v.mode === 'missing-divisor' || v.mode === 'missing-number'; } },
    pointIn: { type: 'bool', default: true, label: 'show the hidden point of a whole number first',
      when: function (v) { return v.mode === 'divide' || v.mode === 'multiply'; } }
  };

  function same(a, b) { return N.show(N.parse(a).digits, N.parse(a).point) === N.show(N.parse(b).digits, N.parse(b).point); }
  /* how many places the point moved from a to b (negative: left), or 0 if no power of ten up to 10000 joins them */
  function hopsBetween(a, b) {
    for (var k = 1; k <= 4; k += 1) { if (same(N.shift(a, -k), b)) return -k; if (same(N.shift(a, k), b)) return k; }
    return 0;
  }
  function validate(v) {
    if (v.mode === 'units') {
      var a = UNIT[v.fromUnit], b = UNIT[v.toUnit];
      if (a[0] !== b[0]) throw Error('point-line: ' + v.fromUnit + ' and ' + v.toUnit + ' measure different things');
      if (a[1] === b[1]) throw Error('point-line: from and to are the same unit');
    }
    if (v.mode === 'clear-divisor' && !N.places(v.divisor)) throw Error('point-line: the divisor has no point to clear');
    if (v.mode === 'missing-divisor') {
      var k = hopsBetween(v.number, v.result);
      if (!k || (v.operation === 'divide') !== (k < 0)) throw Error('point-line: ' + v.number + (v.operation === 'divide' ? ' ÷ ' : ' × ') + '10, 100, 1000 or 10000 never gives ' + v.result);
    }
  }

  /* ---- the point row: the kit's one hop, shared (v0.4, k37, k38, DJ 2026-11-27: "Why are we recreating it here? Isn't
     that the point of this kit?"). Everything below, up to create(), is the point line's own drawing, unchanged; it is
     exported as G7Kit.pointRow so lines-of-working and word-problem hop the point with this very code. A row can sit at
     a line index (this piece) or at a measured y and x (under a Content Canvas working's line). */
  function rowKit(host, api) {
    var CC = api.CC, tok = api.tok;
    var root = el('div', 'g7k-pl', host), ov = el('div', 'g7k-ov', host);
    var svg = CC.svgNode('svg', { class: 'g7k-pl-paths', width: 924, height: 520, viewBox: '0 0 924 520' }); ov.appendChild(svg);
    var arrow = CC.arrowDefs(svg), stages = [], badges = [];
    var Y = function (i) { return tok(host, '--cc-work-y') + i * tok(host, '--cc-work-pitch'); };
    var X0 = tok(host, '--cc-work-x'), SIZE = tok(host, '--cc-work-size'), PITCH = Math.round(SIZE * 0.85), LINE_H = Math.round(SIZE * 1.2);   // room for the point between two digits

    function el(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
    function line(i) { var l = el('div', 'g7k-line', root); l.style.top = Y(i) + 'px'; return l; }
    function tokn(parent, text, kind) { var t = el('span', 'cc-work-token', parent, text); t.dataset.kind = kind || 'num'; K.held(t); return t; }
    function op(parent, text) { return tokn(parent, text, 'op'); }
    function write(list) { return CC.typeIn(list.filter(function (s) { return s && !s.dataset.hidden; })); }
    /* a number in a flowing statement line (no hops here): one span per digit, the point its own span */
    function numGroup(parent, s, hiddenPoint) {
      var g = el('span', 'g7k-num', parent), n = N.parse(s), spans = [], pt = null;
      n.digits.forEach(function (d, i) { if (i === n.point) { pt = tokn(g, '.'); spans.push(pt); } spans.push(tokn(g, d)); });
      if (!pt && hiddenPoint !== 'none') { pt = tokn(g, '.'); spans.push(pt); if (hiddenPoint) pt.dataset.hidden = '1'; }
      if (pt) { pt.dataset.role = 'concept'; pt.classList.add('g7k-pt-mark'); }
      return { g: g, spans: spans, pt: pt, digitsAfterPoint: pt ? spans.slice(spans.indexOf(pt) + 1) : [] };
    }
    function shown(group) { return group.spans.filter(function (s) { return !s.dataset.hidden; }); }

    /* ---- the slot row: digits fixed in planned slots, the point between them ---- */
    function slotRow(lineIdx, s, left, right, x0) {
      var n = N.parse(s), y = typeof lineIdx === 'number' ? Y(lineIdx) : lineIdx.y, r = { y: y, x0: x0, slots: [], b: left + n.point, lead: left, marks: [] };
      var total = left + n.digits.length + right;
      for (var i = 0; i < total; i += 1) {
        var d = i >= left && i < left + n.digits.length ? n.digits[i - left] : '';
        var t = el('span', 'cc-work-token g7k-slot', root, d); t.dataset.kind = 'num'; K.held(t);
        t.style.left = (x0 + i * PITCH) + 'px'; t.style.top = y + 'px'; t.style.width = PITCH + 'px';
        r.slots.push(t);
      }
      r.pt = el('span', 'cc-work-token g7k-slot g7k-pt g7k-pt-mark', root, '.'); r.pt.dataset.kind = 'num'; r.pt.dataset.role = 'concept'; K.held(r.pt);
      place(r, r.b);
      r.width = total * PITCH;
      return r;
    }
    function bx(r, b) { return r.x0 + b * PITCH; }                       // a boundary's x: the left edge of slot b
    function place(r, b) { r.pt.style.left = (bx(r, b) - PITCH / 4) + 'px'; r.pt.style.top = r.y + 'px'; r.pt.style.width = (PITCH / 2) + 'px'; }
    function filled(r) { return r.slots.filter(function (t) { return t.textContent; }); }

    /* ---- the places (v1.0): a strip of place columns under the row, anchored to the point ----
       Column k (10 to the power k) sits under the slot just left of the point when k is 0, one slot further left for each
       power up, one right for each power down, so the strip says what every digit is worth now. It is laid wider than
       the row and seen through a window the row's width, so a hop never shows its end. */
    var STRIP_LAB = Math.round(SIZE * 0.72), STRIP_PAD = 6;
    function placeLabel(parent, k) {
      var lab = el('span', 'g7k-place-lab', parent);
      if (k >= 0) { lab.textContent = String(Math.pow(10, k)); return lab; }
      lab.classList.add('g7k-frac'); el('span', 'g7k-frac-n', lab, '1'); el('span', 'g7k-frac-d', lab, String(Math.pow(10, -k)));
      return lab;
    }
    function strip(r) {
      var box = el('div', 'g7k-strip', null), track = el('div', 'g7k-strip-track', box), b0 = r.b;
      root.insertBefore(box, root.firstChild);                              // behind the digits
      box.dataset.ccHues = 'place-value'; box.setAttribute('aria-hidden', 'true');
      box.style.left = r.x0 + 'px'; box.style.top = (r.y - STRIP_LAB) + 'px';
      box.style.width = r.width + 'px'; box.style.height = (STRIP_LAB + Math.round(LINE_H * 0.86)) + 'px';
      for (var i = -STRIP_PAD; i < r.slots.length + STRIP_PAD; i += 1) {
        var k = b0 - 1 - i, col = el('div', 'g7k-place', track);
        col.style.left = (i * PITCH) + 'px'; col.style.width = PITCH + 'px';
        col.dataset.side = k < 0 ? 'dec' : 'int';
        if (PV_HUE[k]) col.dataset.hue = PV_HUE[k];
        placeLabel(col, k);
      }
      K.held(box);
      r.strip = { box: box, track: track, off: 0 };
      return CC.fadeIn([box]);
    }

    /* the kit move: the point hops along the digits' own baseline, a short dotted arrow tucked just under the digits
       (k8, DJ 2026-11-27: "they should be literally along with the numbers, but the arrow should not overlap") */
    function hopBelow(r, dir, k) {
      var b = r.b, nb = b + dir, x1 = bx(r, b), x2 = bx(r, nb), yb = r.y + LINE_H * 0.9, mid = (x1 + x2) / 2;
      var passed = r.slots[dir < 0 ? nb : b], ready = [];
      /* the path and its count, both kept to the end (k8, k10) */
      var path = CC.svgNode('path', { class: 'g7k-hop-path', d: 'M' + (x1 + (dir < 0 ? -4 : 4)) + ' ' + yb + ' Q' + mid + ' ' + (yb + 22) + ' ' + (x2 + (dir < 0 ? 6 : -6)) + ' ' + (yb + 1), hidden: '' });
      svg.appendChild(path);
      var cnt = el('span', 'cc-work-badge g7k-hopcount', ov, String(k));
      cnt.style.left = (mid - 12) + 'px'; cnt.style.top = (yb + 14) + 'px'; K.held(cnt);
      r.marks.push(path, cnt);
      /* v1.0: the point stays at full strength (it is what to watch); a 0 it passes enters faint, offered, not settled */
      if (passed && !passed.textContent) { passed.textContent = '0'; K.release(passed); passed.setAttribute('hidden', ''); r.zeros = (r.zeros || []).concat([passed]); ready.push(passed); }
      var d = tok(host, '--cc-enter') * 1.3, moves = [K.drawArrow(path, arrow), travel(r.pt, 0, 0, x2 - x1, 0, d, true)];
      /* the places travel with the point, in the same time on the same easing: one column per hop */
      if (r.strip) { var S0 = r.strip.off * PITCH; r.strip.off += dir; moves.push(travel(r.strip.track, S0, 0, r.strip.off * PITCH, 0, d, false)); }
      api.snd('tick');
      return Promise.all(moves).then(function () {
        r.b = nb; place(r, nb); r.pt.style.translate = '';
        return Promise.all([CC.appear([cnt])].concat(ready.map(function (z) { return CC.bringIn(z, { faint: true }); })));
      });
    }
    /* move an element by translate from (ax, ay) to (bx2, by2), the travel taking d ms; dip: a hop along a shallow
       curve below (--cc-hop-lift). v4 round 9: the kit's motion (G7Kit.motion): a light back-step first, the travel
       on --cc-ease-move, a small overshoot that settles */
    function travel(e, ax, ay, bx2, by2, d, dip) {
      if (api.still() || !d) { e.style.translate = bx2 + 'px ' + by2 + 'px'; return Promise.resolve(); }
      var m = K.motion(e, ax, ay, bx2, by2, { duration: d, light: true, lift: dip ? -(tok(host, '--cc-hop-lift') || 8) : 0 });
      // canvas-check: allow linear playback of frames already sampled from Canvas's --cc-ease-move curve (G7Kit.motion)
      var a = e.animate(m.frames, { duration: m.duration, easing: 'linear', fill: 'forwards' });
      return a.finished.then(function () { e.style.translate = bx2 + 'px ' + by2 + 'px'; a.cancel(); }, function () {});
    }
    /* landing: the point turns solid and pops (it grows and settles back, the dot itself, no frame: k9); faint zeros,
       and a 0 before the point if needed, turn solid */
    function land(r) {
      var news = [];
      if (r.b === 0 || (r.b > 0 && !r.slots[r.b - 1].textContent)) {
        var lead = r.slots[r.b - 1];
        if (lead && !lead.textContent) { lead.textContent = '0'; news.push(lead); }
      }
      /* the zeros it brought come to full strength as it settles; then the point lands with Canvas 2.5's Bounce */
      return Promise.all((r.zeros || []).map(function (z) { return CC.bringIn(z); }).concat(news.length ? [CC.appear(news)] : [])).then(function () {
        api.snd('pop');
        return K.bounce(r.pt);
      }).then(function () { return api.wait(tok(host, '--cc-beat')); });
    }
    /* zeros and a point that do nothing leave; the digits stay where they are */
    function tidy(r) {
      var out = [], s = r.slots, i, first = -1, last = -1;
      for (i = 0; i < s.length; i += 1) if (s[i].textContent) { if (first < 0) first = i; last = i; }
      if (r.b >= last + 1) out.push(r.pt);                                    // a point with nothing after it
      for (i = last; i >= r.b && s[i].textContent === '0'; i -= 1) out.push(s[i]);   // zeros at the end after the point
      for (i = first; i < r.b - 1 && s[i].textContent === '0'; i += 1) out.push(s[i]); // zeros in front of the first digit, one kept before the point
      return out.length ? CC.leave(out) : Promise.resolve();
    }
    function count(over, n) {
      /* measured from the overlay it sits in (v1.0: the piece may be placed off the host's corner) */
      var b = el('div', 'cc-work-badge', ov, String(n)), r = over.getBoundingClientRect(), h = ov.getBoundingClientRect(), sc = host.getBoundingClientRect().width / host.offsetWidth || 1;
      b.style.left = ((r.left - h.left) / sc + r.width / sc / 2 - 12) + 'px'; b.style.top = ((r.top - h.top) / sc - 28) + 'px'; K.held(b);
      badges.push(b); api.snd('tick'); return CC.appear([b]);
    }
    /* k8, k10 (DJ, 2026-11-27): the arrows, the hop counts and the counts over the zeros all stay to the end, so the
       answer is read off what just happened. The result line waits a beat after the last mark instead of clearing. */
    function marksStay() { return api.wait(tok(host, '--cc-beat')); }
    function resultLine(i, parts) { var l = line(i); l.style.top = (Y(i) + SIZE * 0.4) + 'px';   // clear of the hop counts kept above (k10)
      var toks = parts.map(function (p) { return tokn(l, p[0], p[1]); }); return { toks: toks, ans: toks[toks.length - 1] }; }
    function zerosOf(spans) { return spans.filter(function (s) { return s.textContent === '0'; }); }
    /* the slots a number needs to the left and right so every hop has a place, planned up front (nothing reflows) */
    function room(s, dir, hops) {
      var n = N.parse(s), I = n.point, F = n.digits.length - n.point;
      return dir < 0 ? { left: hops >= I ? hops - I + 1 : 0, right: 0 } : { left: 0, right: Math.max(0, hops - F) };
    }
    /* the row's answer framed by Content Canvas's answerFrame, over a held box that spans the digits still standing */
    function frame(r) {
      var on = filled(r).filter(function (t) { return t.isConnected && !('leaving' in t.dataset); });
      if (r.pt.isConnected && !('leaving' in r.pt.dataset) && r.pt.style.opacity !== '0') on.push(r.pt);
      var x1 = Math.min.apply(null, on.map(function (t) { return t.offsetLeft; })), x2 = Math.max.apply(null, on.map(function (t) { return t.offsetLeft + t.offsetWidth; }));
      var box = el('span', 'cc-work-token g7k-frame-box', root, '');
      box.style.left = x1 + 'px'; box.style.top = r.y + 'px'; box.style.width = (x2 - x1) + 'px'; box.style.height = on[0].offsetHeight + 'px'; K.held(box);
      r.box = box;
      return CC.answerFrame(box).then(function (f) { r.frameEl = f; return f; });
    }
    /* a reason beside the row, in the kit's reason language (G7Kit.reason): small, muted, in brackets (k29) */
    function reasonAt(r, text) {
      var t = el('span', 'cc-work-token', root, '(' + text + ')'); t.dataset.kind = 'label';
      t.style.left = (r.x0 + (r.slots.length + 1) * PITCH) + 'px'; t.style.top = (r.y + SIZE * 0.35) + 'px'; K.held(t);
      r.marks.push(t);
      return CC.appear([t]);
    }
    /* the row and its marks leave (a working that writes its answer on a line of its own) */
    function clearRow(r) {
      var all = r.slots.concat([r.pt]).concat(r.marks).concat(r.frameEl ? [r.frameEl] : []).filter(function (e) { return e && e.isConnected; });
      return CC.leave(all).then(function () { all.forEach(function (e) { e.remove(); }); if (r.box) r.box.remove(); });
    }
    return { root: root, ov: ov, Y: Y, X0: X0, SIZE: SIZE, PITCH: PITCH, el: el, line: line, tokn: tokn, op: op, write: write,
      numGroup: numGroup, shown: shown, slotRow: slotRow, strip: strip, placeLabel: placeLabel, travel: travel, LINE_H: LINE_H, filled: filled, hopBelow: hopBelow, land: land, tidy: tidy, count: count,
      marksStay: marksStay, resultLine: resultLine, zerosOf: zerosOf, room: room, frame: frame, reasonAt: reasonAt, clearRow: clearRow };
  }
  K.pointRow = rowKit;

  /* workingRow (k37, k38): the point line's hop on the next line of a Content Canvas working. Canvas writes the digits
     and the point on its next line first (so the working glides and spaces it as it does any line); the point line's slot
     row is then laid exactly over them and takes over: the digits stay in their slots, the point travels below them on
     the dotted path, faint zeros come in where it passes an empty place, it lands with its pop, idle zeros leave, the
     answer is framed. `cmp` is the working's component; `id` a step id; `digits` the whole-number answer; `P` the
     places the point hops back (left). Returns the stage actions: rowIn, hop(k), land, tidy, frame, clear. */
  /* v0.4.1 (DJ, 2026-11-27: round-1 feedback "cropping in again"): Canvas no longer writes the digits first. It wrote
     them at its own spacing and the slot row then laid them out at the slot spacing, so the digits jumped sideways (k6,
     "the number itself is moving to the right"). Now Canvas only reserves the line with an invisible token (a zero-width
     space: nothing is seen), so the working still glides and spaces as for any line; the digits are typed straight into
     the point line's slots, exactly as the point line's own copy-down writes them, and never move. If Canvas later moves
     the working (a new line below, a glide), follow() keeps the row and its marks on their line. */
  var ZW = '​';
  K.workingRow = function (host, api, cmp, id, digits, P, why) {
    var T = null, R = null, S = String(digits), anchor = null, y0 = 0;
    function follow() {
      if (!anchor || !T) return;
      var dy = anchor.offsetTop - y0;
      // canvas-check: allow the row follows its line when Content Canvas glides the working (the line is Canvas's, the row is the point line's)
      T.root.style.translate = dy ? '0 ' + dy + 'px' : ''; T.ov.style.translate = dy ? '0 ' + dy + 'px' : '';
    }
    return {
      rowIn: function () {
        return Promise.resolve(cmp.interact('step', { id: id, ops: [['newline', id + 'z=' + ZW]] })).then(function () {
          anchor = [].slice.call(host.querySelectorAll('.cc-work .cc-work-token')).filter(function (e) { return e.textContent === ZW && e.dataset.state !== 'muted'; }).pop();
          T = rowKit(host, api);
          var rm = T.room(S, -1, P), x0 = anchor.offsetLeft - rm.left * T.PITCH;
          y0 = anchor.offsetTop;
          R = T.slotRow({ y: y0 }, S, rm.left, rm.right, x0);
          return T.write(T.filled(R).concat([R.pt]));                 // typed into the slots, as the point line's copy-down
        }).then(function () { return why ? T.reasonAt(R, why) : null; });
      },
      hop: function (k) { return T.hopBelow(R, -1, k); },
      land: function () { return T.land(R); },
      tidy: function () { return T.tidy(R); },
      frame: function () { return T.marksStay().then(function () { return T.frame(R); }); },
      follow: follow,
      clear: function () { return R ? T.clearRow(R) : Promise.resolve(); }
    };
  };
  K.workingRow.blank = ZW;   // an invisible Canvas token: a spacer line under a row, so its counts are never written over (k10)

  /* ---- the piece (v1.1, Mahesh's review pointers 1-8, 2026-12-02; REVIEW-POINTERS.md beside the kit) ----
     The board is the problem line, (for units) the unit card, and one working row under it.
     - point-in: the whole number and its new point flash together (pointer 1).
     - copy-down: a live copy of the number lifts off the problem line and arcs down into the working row; the problem
       line stays (pointer 2). For units the problem line first becomes "5.5 km = 5.5 x 1000 m", its right side
       highlighted, and the copy comes from that right side (pointer 6).
     - the working row sits under the 1000, its point under the gap between the 1 and the first 0 (dividing) or after
       the last 0 (multiplying, the mirror); the point never moves; each counted zero moves the digits one place, right
       to divide, left to multiply (pointer 3). The row sits on a surface tinted by the operation while it works
       (pointer 7): orange to divide, pink to multiply. The places strip stays with the point; the digits walk through it.
     - result: no new line. The answer forms in the problem line itself, from what is there and the derived answer
       arcing up from the working row (pointers 4, 8); the found term keeps the result frame (Action).
     - units: the unit fact is a reference card, smaller, on a surface (pointer 5); it stays to the end.
     The shared hop (G7Kit.pointRow / workingRow, used by lines-of-working and word-problem) is not changed by this. */
  function create(host, v, api) {
    var CC = api.CC, tok = api.tok, T = rowKit(host, api), stages = [];
    var root = T.root, ov = T.ov, Y = T.Y, X0 = T.X0, PITCH = T.PITCH, SIZE = T.SIZE, LINE_H = T.LINE_H;
    var el = T.el, line = T.line, tokn = T.tokn, op = T.op, write = T.write;
    var STRIP_LAB = Math.round(SIZE * 0.72), PAD = 12, FOOT = Math.round(LINE_H * 0.9) + 30, GAP = 24, HEAD = 28;   // round 11: the hop counts above the digits (HEAD), the arrows below (FOOT)   // GAP: the working's surface clear of the line above (round 2: no strip, no extra room needed)
    var svg = CC.svgNode('svg', { class: 'g7k-pl-paths', width: 924, height: 520, viewBox: '0 0 924 520' }); ov.appendChild(svg);
    var arrow = CC.arrowDefs(svg);
    function add(id, name, run, pause) { stages.push({ id: id, name: name, run: run, pause: !!pause }); }
    function beat() { return api.wait(tok(host, '--cc-beat')); }
    function showEl(e, on) { e.style.display = on ? '' : 'none'; }

    /* where an element is, in the piece's own coordinates (the piece may be placed off the host's corner) */
    function posIn(e) {
      var r = e.getBoundingClientRect(), R = root.getBoundingClientRect(), sc = host.getBoundingClientRect().width / host.offsetWidth || 1;
      return { x: (r.left - R.left) / sc, y: (r.top - R.top) / sc, w: r.width / sc, h: r.height / sc };
    }

    /* a number written on a line, one digit per slot-wide box, the point between them taking no width: so a number on
       the problem line and its copy in the working row have the same spacing, and a copy lands digit on digit */
    function ptTok(parent) { var t = tokn(parent, '.'); t.dataset.role = 'concept'; t.classList.add('g7k-pt-mark', 'g7k-ptw'); return t; }
    function numSlots(parent, s, pointMode) {
      var g = el('span', 'g7k-num g7k-snum cc-num', parent), n = N.parse(s), all = [], digits = [], pt = null;
      n.digits.forEach(function (d, i) {
        if (i === n.point) { pt = ptTok(g); all.push(pt); }
        var t = tokn(g, d); t.classList.add('g7k-sw', 'cc-digit'); t.style.width = PITCH + 'px'; digits.push(t); all.push(t);
      });
      var tz = null;
      if (!pt && pointMode !== 'none') {
        pt = ptTok(g); all.push(pt);
        if (pointMode === 'hidden') {
          /* round 10: a point is never bare: the hidden point comes in with a 0 after it ("12.0"), off the line until then */
          pt.dataset.hidden = '1';
          tz = tokn(g, '0'); tz.classList.add('g7k-sw', 'cc-digit'); tz.style.width = PITCH + 'px'; tz.dataset.hidden = '1'; all.push(tz);
        }
      }
      return { g: g, all: all, digits: digits, pt: pt, tz: tz, s: s };
    }
    function shown(group) { return group.all.filter(function (t) { return !t.dataset.hidden; }); }
    /* round 7: every "?" on a problem line sits in a white box (the surface fill, no border or edge): the place an answer
       will go */
    function qBox(t) { t.classList.add('g7k-qbox'); return t; }
    /* the x of a number's point: the left edge of its first digit after the point, or the right edge of its last digit */
    function boundaryX(group) {
      var n = N.parse(group.s);
      return n.point < group.digits.length ? posIn(group.digits[n.point]).x : posIn(group.digits[group.digits.length - 1]).x + PITCH;
    }

    /* ---- the working row (round 4: the point hops along the digits, the number stays; round 2's re-centring is gone) ----
       The row's parts live in one box: its digits on slots counted from where the number's point first stood (xP), the
       point at boundary b among them, its arrows, counts and zeros. Each move is two beats: the point hops one place
       (left to divide) under its dotted arrow, counted; then the whole box glides one place the other way, so the point
       is back at xP, under the 1000. The point is never anywhere else at rest; the number ends under the zeros. */
    function slotX(r, i) { return r.xP + i * PITCH; }                     // in the box's own coordinates
    function slotTok(r, i, d) {
      var t = el('span', 'cc-work-token g7k-slot', r.box, d); t.dataset.kind = 'num'; K.held(t);
      t.style.left = slotX(r, i) + 'px'; t.style.top = r.y + 'px'; t.style.width = PITCH + 'px'; return t;
    }
    function placePt(r) { r.pt.style.left = (slotX(r, r.b) - PITCH / 4) + 'px'; }
    function mkRow(y, xP, s, move, steps) {
      /* round 4: the number stays where it lands; the point ends at bf (left of where it started to divide). The row
         spans its digits, the places the point passes (where zeros come in) and a 0 before the point */
      var n = N.parse(s), I = n.point, L = n.digits.length, bf = -move * steps;
      var r = { y: y, xP: xP, move: move, s: s, els: [], marks: [], ptShown: false, b: 0, off: 0,
        lo: Math.min(-I, bf - 1, -1), hi: Math.max(L - I, bf, 1) };   // round 10: room for a 0 either side of the point
      r.box = el('div', 'g7k-rowbox', root);
      r.svg = CC.svgNode('svg', { class: 'g7k-pl-paths', width: 924, height: 520, viewBox: '0 0 924 520' }); r.box.appendChild(r.svg);
      r.arrow = CC.arrowDefs(r.svg);
      n.digits.forEach(function (d, j) { r.els.push({ e: slotTok(r, j - I, d), i: j - I }); });
      r.pt = el('span', 'cc-work-token g7k-slot g7k-pt g7k-pt-mark', r.box, '.'); r.pt.dataset.kind = 'num'; r.pt.dataset.role = 'concept'; K.held(r.pt);
      r.pt.style.top = y + 'px'; r.pt.style.width = (PITCH / 2) + 'px'; placePt(r);
      return r;
    }
    function live(r) { return r.els.filter(function (o) { return !o.gone; }).sort(function (a, b) { return a.i - b.i; }); }
    function at(r, i) { return live(r).some(function (o) { return o.i === i; }); }
    function zeroAt(r, i) { var t = slotTok(r, i, '0'); K.release(t); t.setAttribute('hidden', ''); r.els.push({ e: t, i: i, z: true }); return t; }
    function showPoint(r) { if (r.ptShown) return Promise.resolve(); r.ptShown = true; return CC.appear([r.pt]); }

    /* pointer 7: while the row works it sits on a surface tinted by the operation (orange: divide, pink: multiply; teal is reserved for facts); it
       spans every place the row will use, before and after it re-centres */
    function surfaceFor(r) {
      var s = el('div', 'g7k-op', null); root.insertBefore(s, root.firstChild); s.setAttribute('aria-hidden', 'true');
      s.dataset.hue = 'violet'; s.dataset.op = r.move > 0 ? 'divide' : 'multiply';   // round 16: one lightest violet surface (the op kept on the element)
      var top = r.y - HEAD - PAD;   // round 11: room for the counts above the digits
      s.style.left = (slotX(r, r.lo) - PAD) + 'px'; s.style.top = top + 'px';
      s.style.width = ((r.hi - r.lo) * PITCH + 2 * PAD) + 'px'; s.style.height = (r.y + FOOT - top) + 'px';
      K.held(s); return CC.fadeIn([s]);
    }
    /* one move: the point hops (as before: a short dotted arrow tucked under the digits, its count below it, a 0 where it
       passes an empty place, faint until it settles), then the row glides back so the point is under the 1000 again */
    /* round 10: a point is never bare: with nothing before it a 0 comes in before it, with nothing after it a 0 after it
       (faint, as a zero the point passes; full strength when the number settles; one that does nothing leaves at tidy) */
    function guard(r) {
      var L = live(r), news = [];
      if (!L.some(function (o) { return o.i < r.b; })) news.push(zeroAt(r, r.b - 1));
      if (!L.some(function (o) { return o.i >= r.b; })) news.push(zeroAt(r, r.b));
      return Promise.all(news.map(function (z) { return CC.bringIn(z, { faint: true }); }));
    }
    function shift(r, k, o) {
      o = o || {};
      var dir = -r.move, b = r.b, nb = b + dir, x1 = slotX(r, b), x2 = slotX(r, nb), yb = r.y + LINE_H * 0.9, mid = (x1 + x2) / 2;
      var path = CC.svgNode('path', { class: 'g7k-hop-path', d: 'M' + (x1 + (dir < 0 ? -4 : 4)) + ' ' + yb + ' Q' + mid + ' ' + (yb + 22) + ' ' + (x2 + (dir < 0 ? 6 : -6)) + ' ' + (yb + 1), hidden: '' });
      r.svg.appendChild(path);
      var cnt = o.noCount ? null : el('span', 'cc-work-badge g7k-hopcount', r.box, String(k));
      /* round 11: the hop's count sits above the digits it counts past, its arrow stays below */
      if (cnt) { cnt.style.left = (mid - 12) + 'px'; cnt.style.top = (r.y - HEAD) + 'px'; K.held(cnt); }
      r.marks.push(path); if (cnt) r.marks.push(cnt);
      var passed = dir < 0 ? nb : b, news = [];
      if (!at(r, passed)) news.push(zeroAt(r, passed));
      api.snd('tick');
      return Promise.all([K.drawArrow(path, r.arrow), T.travel(r.pt, 0, 0, x2 - x1, 0, tok(host, '--cc-enter') * 1.3, true)]).then(function () {
        r.b = nb; placePt(r); r.pt.style.translate = '';
        return Promise.all((cnt ? [CC.appear([cnt])] : []).concat(news.map(function (z) { return CC.bringIn(z, { faint: true }); })));
      }).then(function () { return guard(r); });   // round 4: only the point moves; the number stays where it was copied down
    }
    /* the number settles: a 0 before the point if nothing is left of it, the faint zeros to full, the point's Bounce */
    function settle(r) {
      var news = [];
      if (!live(r).some(function (o) { return o.i < r.b; })) { var t = slotTok(r, r.b - 1, '0'); r.els.push({ e: t, i: r.b - 1 }); news.push(t); }
      var zs = live(r).filter(function (o) { return o.z; }).map(function (o) { return CC.bringIn(o.e); });
      return Promise.all(zs.concat(news.length ? [CC.appear(news)] : []).concat([showPoint(r)])).then(function () {
        api.snd('pop'); return K.bounce(r.pt);
      }).then(beat);
    }
    /* zeros and a point that do nothing leave; one 0 is kept before the point */
    function tidyRow(r) {
      var L = live(r), out = [], j, b = r.b;
      for (j = L.length - 1; j >= 0 && L[j].i >= b && L[j].e.textContent === '0'; j -= 1) out.push(L[j]);
      for (j = 0; j < L.length && L[j].i < b - 1 && L[j].e.textContent === '0' && out.indexOf(L[j]) < 0; j += 1) out.push(L[j]);
      out.forEach(function (o) { o.gone = true; });
      var els = out.map(function (o) { return o.e; });
      if (!live(r).some(function (o) { return o.i >= b; })) els.push(r.pt);
      return els.length ? CC.leave(els) : Promise.resolve();
    }

    /* ---- copy-and-move (pointers 2, 4, 6, 8): a live copy lifts off what is written and arcs (Canvas's arc) to where it
       is used; the original stays. ---- */
    function ghostOf(src) {
      var g = src.cloneNode(true), p = posIn(src);
      g.classList.add('g7k-ghost'); g.setAttribute('aria-hidden', 'true');
      [g].concat([].slice.call(g.querySelectorAll('*'))).forEach(function (e) {
        if (e.dataset && e.dataset.hidden) { e.remove(); return; }
        // canvas-check: allow clears, never sets: a live copy starts exactly as the copied token looks at rest
        e.style.opacity = ''; e.removeAttribute('data-state'); e.removeAttribute('data-hue'); e.removeAttribute('data-rest');
        if (e.dataset && e.dataset.role === 'action') e.removeAttribute('data-role');
      });
      g.style.display = ''; g.style.left = p.x + 'px'; g.style.top = p.y + 'px';
      root.appendChild(g); return g;
    }
    /* the number on the problem line, copied down into the row (its first digit onto the row's first digit) */
    function copyDown(src, r, withPoint) {
      var g = ghostOf(src.g), f = src.digits[0], ox = posIn(f).x - posIn(src.g).x, oy = posIn(f).y - posIn(src.g).y, i0 = live(r)[0].i;
      return K.move([g], function () { g.style.left = (slotX(r, i0) - ox) + 'px'; g.style.top = (r.y - oy) + 'px'; }).then(function () {
        live(r).forEach(function (o) { K.release(o.e); });
        g.remove();
        if (!withPoint) return null;
        K.release(r.pt); r.ptShown = true;
        /* round 10: the problem line's "12.0" lands with its 0, which the row keeps until tidy */
        if (src.tz && !src.tz.dataset.hidden) { var n = N.parse(src.s), z = zeroAt(r, n.digits.length - n.point); z.removeAttribute('hidden'); }
        return guard(r);
      });
    }
    /* the derived answer in the row, copied up into its place on the problem line (point onto point) */
    function copyUp(r, A) {
      var g = ghostOf(A.g), to = posIn(A.g), bo = boundaryX(A) - to.x, oy = posIn(A.all[0]).y - to.y;
      g.style.left = (slotX(r, r.b) - bo) + 'px'; g.style.top = (r.y - oy) + 'px';   // from where the point ended
      return K.move([g], function () { g.style.left = to.x + 'px'; g.style.top = to.y + 'px'; }).then(function () {
        A.all.forEach(function (t) { K.release(t); }); g.remove();
      });
    }
    /* one thing on the problem line gives way to another in its place; what follows it glides to make room */
    function swap(outEls, inGroup, after) {
      /* a count over a token that glides goes with it */
      /* round 12: the counts hang from their digits, so they glide with them on their own */
      return CC.leave(outEls).then(function () {
        return CC.glide(after, function () {
          outEls.forEach(function (e) { showEl(e, false); }); showEl(inGroup.g, true);
        });
      });
    }
    var counted = [];   // {over, badge}: each count made over a token on the problem line
    function asResult(A) { A.all.forEach(function (t) { if (t.dataset.role !== 'concept') t.dataset.role = 'action'; }); }
    /* zero (or place) k and its move are one moment: it takes the gold highlight and its count, the point hops, it lets go */
    function countedShift(over, k, rows) {
      /* round 5 timing, one after the other: the digit lights, its count pill appears, the point hops, the hop's pill
         appears (inside shift). The pill is placed where the digit rests, so it lines up when the digit is released */
      var lit = over ? (function () {
        var b = countAt(over, k);
        return digitLight(over, true).then(function () { api.snd('tick'); return CC.appear([b]); });
      })() : Promise.resolve();
      return lit.then(function () { return Promise.all(rows.map(function (r) { return showPoint(r).then(function () { return guard(r); }).then(function () { return shift(r, k); }); })); })
        .then(function () { return over ? digitLight(over, false) : null; });
    }
    function surfaces(rows) { return Promise.all(rows.map(surfaceFor)); }
    /* round 5: a row's span in slots (its digits, the places its point passes, the 0 before the point) */
    function span(str, move, steps) {
      var n = N.parse(str), I = n.point, L = n.digits.length, bf = -move * steps;
      return { lo: Math.min(-I, bf - 1, -1), hi: Math.max(L - I, bf, 1) };
    }
    /* round 5: the left edge that centres a block this wide under the problem statement (its written tokens) */
    function underStatement(tokens, w) {
      var xs = tokens.map(function (t) { var p = posIn(t); return [p.x, p.x + p.w]; });
      var c = (Math.min.apply(null, xs.map(function (a) { return a[0]; })) + Math.max.apply(null, xs.map(function (a) { return a[1]; }))) / 2;
      return c - w / 2;
    }
    /* round 5: a count pill placed over a digit where it rests (before the digit highlight nudges it), shown later */
    function countAt(over, k) {
      var b = el('div', 'cc-work-badge', ov, String(k)); K.held(b);
      anchor(b, over, 'above'); counted.push({ over: over, badge: b }); return b;
    }
    /* round 12 (Mahesh: "count pill's position needs to be anchored to the digits"): a count pill hangs from its digit,
       centred over it (or under it), and follows it every frame: the digit highlight's give-way, a glide, a close-up.
       A pill that travels is let go first (anchor(pill, null)); a digit off the board leaves its pill where it was. */
    var anchored = [];
    function anchorPlace(a) {
      var p = posIn(a.to); if (!p.w && !p.h) return;
      a.pill.style.left = (p.x + p.w / 2 - 12) + 'px'; a.pill.style.top = (a.side === 'below' ? p.y + p.h + 2 : p.y - 28) + 'px';
    }
    function anchor(pill, to, side) {
      anchored = anchored.filter(function (a) { return a.pill !== pill; });
      if (to) { var a = { pill: pill, to: to, side: side || 'above' }; anchored.push(a); anchorPlace(a); }
    }
    (function follow() {
      if (!root.isConnected) return;                              // the board was redrawn: this piece is gone
      anchored.forEach(anchorPlace);
      if (w.requestAnimationFrame) w.requestAnimationFrame(follow);
    })();
    /* a fact flash's states are the contract's own (default, emphasis, muted); set through setState where Canvas allows it */
    function factState(e, st) {
      // canvas-check: allow setState first; the data-state fallback only where Canvas refuses the fact flash's own state
      try { CC.setState(e, st || 'default'); } catch (x) { if (st) e.dataset.state = st; else delete e.dataset.state; }
    }
    /* a fact flash enters with a Flash (Canvas 2.5's primitive, not yet a runtime move): it comes in, holds the stronger
       emphasis for one beat, and settles to its own tint */
    function flashIn(e) {
      return CC.fadeIn([e]).then(function () { factState(e, 'emphasis'); return beat(); }).then(function () { factState(e, null); });
    }
    /* Canvas 12-02 digit highlight (.cc-num > .cc-digit[data-hl]): the digit being counted is lit gold inside its number,
       its neighbours giving way a small gap (Displace, then Highlight); releasing closes the gap */
    function digitLight(d, on) {
      if (on) d.dataset.hl = ''; else delete d.dataset.hl;
      return api.wait(tok(host, '--cc-enter'));
    }
    /* round 2: the zeros of 10, 100 ... in the order they are counted: right to left when dividing (the point hops
       left), left to right when multiplying */
    function zerosInOrder(group, move) { var z = group.digits.slice(1); return move > 0 ? z.reverse() : z; }

    var fin = {}, L0 = line(0), rows = [], card = null, widths = [], extents = [], lefts = [], bottoms = [], tops = [], statement;

    if (v.mode === 'divide' || v.mode === 'multiply' || v.mode === 'units') {
      var units = v.mode === 'units', move, power;
      if (units) { var e = UNIT[v.fromUnit][1] - UNIT[v.toUnit][1]; move = e > 0 ? -1 : 1; power = Math.abs(e); }
      else { move = v.mode === 'multiply' ? -1 : 1; power = v.power; }
      var sign = move < 0 ? '×' : '÷', answer = N.shift(v.number, -move * power), whole = !N.places(v.number);
      var nG, dv, A, G = null, g5, gx, gd, q, toU, note = null, eq, cardD = [], cg, L1, eq1, toU1, cardToks;
      if (units) {
        /* round 3: the problem line stays "5.5 km = ? m"; the reference card sits to its right; the expression forms on
           the line below, its "=" under the problem's "=": "= 5.5 x 1000 m", and the answer forms there ("= 5500 m") */
        nG = numSlots(L0, v.number, 'none');
        var fromU = tokn(L0, v.fromUnit, 'unit'), eq0 = op(L0, '='); q = qBox(tokn(L0, '?'));
        toU = tokn(L0, v.toUnit, 'unit');
        statement = shown(nG).concat([fromU, eq0, q, toU]);
        L1 = line(1);
        eq1 = op(L1, '=');
        G = { g: el('span', 'g7k-num g7k-rhs', L1) }; g5 = numSlots(G.g, v.number, 'none'); gx = op(G.g, sign); gd = numSlots(G.g, POW[power], 'none');   // x to multiply (more of the smaller unit), / to divide
        G.all = g5.all.concat([gx]).concat(gd.all);
        A = numSlots(L1, answer, 'none'); showEl(A.g, false);
        toU1 = tokn(L1, v.toUnit, 'unit');
        /* round 7: the expression line is centred under the problem statement */
        L1.style.left = underStatement(statement, L1.offsetWidth) + 'px';
        /* round 3: one reference card, the unit fact and (asked first) the more-or-fewer reason, right of the problem */
        var big = move < 0 ? v.fromUnit : v.toUnit, small = move < 0 ? v.toUnit : v.fromUnit;
        /* Canvas 12-02: a fact a line needs is a fact flash (content · fact: the fact tint, teal reserved for facts, a
           dotted border, entering with a Flash), never a card of our own (applet-canvas-07). Two stacked: the unit fact,
           and under it the more-or-fewer reason */
        card = el('div', 'g7k-card-ref', root);
        var fact = el('span', 'cc-fact g7k-fact', card); K.held(fact);
        el('span', null, fact, '1 ' + big + ' ='); cg = el('span', 'g7k-fact-num', fact, POW[power]); el('span', null, fact, small);
        cardToks = [fact];
        if (v.askFirst) { note = el('span', 'cc-fact g7k-fact', card, move < 0 ? 'more ' + v.toUnit + ' than ' + v.fromUnit + ': multiply' : 'fewer ' + v.toUnit + ' than ' + v.fromUnit + ': divide'); K.held(note); }
        card.style.left = (X0 + L0.offsetWidth + 40) + 'px';
        card.style.top = (Y(0) + (LINE_H - card.offsetHeight) / 2) + 'px';
      } else {
        nG = numSlots(L0, v.number, 'hidden');
        var o0 = op(L0, sign); dv = numSlots(L0, POW[power], 'none');
        eq = op(L0, '='); A = numSlots(L0, answer, 'none');
        statement = shown(nG).concat([o0]).concat(dv.all);
        if (nG.tz && !(whole && v.pointIn)) { nG.tz.remove(); nG.all.splice(nG.all.indexOf(nG.tz), 1); nG.tz = null; }
      }
      asResult(A);
      /* the row: under the 1000, its point under the gap after the 1 (dividing) or after the last 0 (multiplying) */
      var under = units ? gd : dv, sp1 = span(v.number, move, power);
      /* round 5: the row is centred under the problem statement (no longer placed by the 1000) */
      var xP = underStatement(statement, (sp1.hi - sp1.lo) * PITCH) - sp1.lo * PITCH;
      widths.push(L0.offsetWidth);
      if (units) { extents.push(posIn(card).x + card.offsetWidth, posIn(L1).x + L1.offsetWidth); }
      var R1 = mkRow((units ? Y(2) : Y(1)) + GAP, xP, v.number, move, power); rows.push(R1);
      if (nG.tz) showEl(nG.tz, false);   // round 10: planned with its 0 (widths, centring), off the line until point-in

      add('state', 'the problem appears', function () { return write(statement); });
      if (units) {
        /* the card comes in with what is asked first (the reason), then the fact is written on it */
        if (note) add('predict', 'more of them, or fewer?', function () { return flashIn(note); }, true);
        add('unit-step', 'the unit fact, a fact flash', function () { return flashIn(fact); });
      }
      if (whole && !units && v.pointIn) {
        add('point-in', 'the hidden point appears at the end', function () {
          delete nG.pt.dataset.hidden; delete nG.tz.dataset.hidden;
          /* round 10: "12" becomes "12.0": what follows makes room, the point and its 0 come in together */
          return CC.glide([o0].concat(dv.all, [eq], A.all), function () { showEl(nG.tz, true); })
            .then(function () { return CC.appear([nG.pt, nG.tz]); }).then(function () { return CC.tint([nG.g], 'gold'); })   // pointer 1: the whole "12.0" flashes, one surface
            .then(beat).then(function () { return CC.tint([nG.g], null); });
        }, true);
      }
      add('copy-down', units ? 'the expression is formed, and its number copied down under the 1000' : 'the number is copied down under the 1000', function () {
        var src = nG, ready = Promise.resolve();
        if (units) {
          src = g5;
          /* pointer 6: "5.5 km = ? m" becomes "5.5 km = 5.5 x 1000 m": 5.5 copied from the left, the 1000 from the card */
          /* round 3: "= 5.5 x 1000 m" forms on the line below: the =, then 5.5 copied from the problem, the x, the 1000
             copied from the card, the unit */
          ready = write([eq1]).then(function () {
            var g = ghostOf(nG.g), to = posIn(g5.g);
            return K.move([g], function () { g.style.left = to.x + 'px'; g.style.top = to.y + 'px'; }).then(function () { g5.all.forEach(function (t) { K.release(t); }); g.remove(); });
          }).then(function () { return write([gx]); }).then(function () {
            /* the card's 1000 is smaller: its copy travels at card size and hands over where it lands (the copy fades out,
               then the full-size 1000 comes in), so nothing is ever scaled */
            var g = ghostOf(cg); g.classList.add('g7k-ghost-card');
            var to = posIn(gd.g), gh = posIn(g);
            /* the fact it comes from takes the fact flash's emphasis while its 1000 is in use */
            factState(fact, 'emphasis');
            return K.move([g], function () { g.style.left = (to.x + (to.w - gh.w) / 2) + 'px'; g.style.top = (to.y + (to.h - gh.h) / 2) + 'px'; })
              .then(function () { return CC.leave([g]); }).then(function () { g.remove(); factState(fact, null); return CC.fadeIn(gd.all); });
          }).then(function () { return write([toU1]); })
            .then(function () { return CC.tint([G.g], 'gold'); }).then(beat);   // the right side highlighted, one surface
        }
        return ready.then(function () {
          CC.mute(statement);
          return copyDown(src, R1, !(whole && units));
        }).then(function () {
          return units ? CC.tint([G.g], null) : null;
        });
      });
      var runsOut = move > 0 ? N.parse(v.number).point + 1 : N.places(v.number) + 1;
      for (var h = 1; h <= power; h += 1) {
        (function (h) {
          add('hop-' + h, 'zero ' + h + ' counted, the point hops 1 place ' + (move > 0 ? 'left' : 'right'), function () {
            return (h === 1 ? surfaces([R1]) : Promise.resolve()).then(function () { return countedShift(zerosInOrder(under, move)[h - 1], h, [R1]); });
          }, h + 1 === runsOut && h < power);
        })(h);
      }
      if (runsOut === 1) stages[stages.length - power - 1].pause = true;
      add('land', 'the number settles: its zeros are written', function () { return settle(R1); });
      add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(R1); });
      add('result', units ? 'the answer forms on the expression line' : 'the answer forms in the problem line', function () {
        return T.marksStay().then(function () {
          CC.unmute(statement);
          if (units) {
            /* pointer 8: "5.5 x 1000" gives way to the 5500 that comes up from the row */
            /* the counts over the 1000's zeros go with it */
            var counts = [].slice.call(ov.querySelectorAll('.cc-work-badge:not(.g7k-hopcount)'));
            return CC.leave(G.all.concat(counts)).then(function () {
              return CC.glide([toU1], function () { showEl(G.g, false); showEl(A.g, true); });
            }).then(function () { return copyUp(R1, A); });
          }
          /* pointer 4 and the ruling: "12. / 1000" becomes "12 / 1000 = 0.012"; a whole number's helper point leaves */
          if (whole && nG.tz && !nG.tz.dataset.hidden) {
            /* round 10: the helper point leaves with its 0, and what follows closes up (the counts over the 1000 with it) */
            return swap([nG.pt, nG.tz], nG, [o0].concat(dv.all, [eq], A.all)).then(function () { return write([eq]); }).then(function () { return copyUp(R1, A); });
          }
          return Promise.all([whole && nG.pt && !nG.pt.dataset.hidden ? CC.leave([nG.pt]) : null, write([eq])]).then(function () { return copyUp(R1, A); });
        }).then(function () { fin.el = A.g; });
      });
    }

    if (v.mode === 'clear-divisor') {
      var places = N.places(v.divisor), Aa = N.shift(v.number, places), Bb = N.shift(v.divisor, places);
      var a0 = numSlots(L0, v.number, 'none'), mo = op(L0, '÷'), b0 = numSlots(L0, v.divisor, 'none');
      var ceq = op(L0, '='), CA = numSlots(L0, Aa, 'none'), cop = op(L0, '÷'), CB = numSlots(L0, Bb, 'none');
      asResult(CA); asResult(CB);
      var cst = shown(a0).concat([mo]).concat(shown(b0)); widths.push(L0.offsetWidth);
      /* round 5: both rows on one line, side by side, the pair centred under the problem line as one block */
      var spa = span(v.number, -1, places), spb = span(v.divisor, -1, places), Wa = (spa.hi - spa.lo) * PITCH, Wb = (spb.hi - spb.lo) * PITCH, GX = 2 * PITCH;
      var leftC = underStatement(cst, Wa + GX + Wb);
      var Ra = mkRow(Y(1) + GAP, leftC - spa.lo * PITCH, v.number, -1, places), Rb = mkRow(Y(1) + GAP, leftC + Wa + GX - spb.lo * PITCH, v.divisor, -1, places); rows.push(Ra, Rb);
      add('state', 'the division appears', function () { return write(cst); });
      add('copy-down', 'both numbers are copied down, each under itself', function () {
        CC.mute(cst);
        return Promise.all([copyDown(a0, Ra, !!N.places(v.number)), copyDown(b0, Rb, true)]);
      }, true);   // before the divisor's places are counted (ST3J3 m7)
      var after = b0.digits.slice(N.parse(v.divisor).point);
      for (var k = 1; k <= places; k += 1) {
        (function (k) {
          add('hop-both-' + k, 'place ' + k + ' of the divisor counted, both points hop 1 place right', function () {
            return (k === 1 ? surfaces([Ra, Rb]) : Promise.resolve()).then(function () { return countedShift(after[k - 1], k, [Ra, Rb]); });
          });
        })(k);
      }
      add('land', 'both numbers settle', function () { return Promise.all([settle(Ra), settle(Rb)]); });
      add('tidy', 'zeros and points that do nothing leave', function () { return Promise.all([tidyRow(Ra), tidyRow(Rb)]); });
      add('result', 'the new division forms in the problem line', function () {
        return T.marksStay().then(function () {
          CC.unmute(cst);
          return write([ceq]).then(function () { return copyUp(Ra, CA); }).then(function () { return write([cop]); }).then(function () { return copyUp(Rb, CB); });
        }).then(function () { fin.el = [CA.g, CB.g]; });
      });
    }

    if (v.mode === 'missing-divisor') {
      var kk = hopsBetween(v.number, v.result), n = Math.abs(kk), mv = kk < 0 ? 1 : -1, sg = v.operation === 'divide' ? '÷' : '×';
      var x0 = numSlots(L0, v.number, 'none'), xo = op(L0, sg), blank = qBox(tokn(L0, '?')), MA = numSlots(L0, POW[n], 'none');
      var meq = op(L0, '='), res = numSlots(L0, v.result, 'none');
      asResult(MA); showEl(MA.g, false);
      var q0 = shown(x0).concat([xo, blank, meq]).concat(res.all);
      /* round 5: after the copy, the "?" opens into a blank box (white fill, the surface: filled by the board, not typed
         in), exactly as wide as the divisor that will go in it */
      showEl(MA.g, true); var maW = MA.g.offsetWidth; showEl(MA.g, false);
      var box = el('span', 'g7k-blankbox', null); L0.insertBefore(box, MA.g); box.style.width = maW + 'px'; box.style.height = Math.round(SIZE * 1.05) + 'px'; showEl(box, false); K.held(box);
      widths.push(L0.offsetWidth); showEl(blank, false); showEl(MA.g, true); widths.push(L0.offsetWidth); showEl(MA.g, false); showEl(blank, true);
      /* round 5: the row, and beside it the divisor it builds (1 and a 0 per move), centred as one block under the line */
      var spx = span(v.number, mv, n), Wx = (spx.hi - spx.lo) * PITCH, GB = PITCH + PAD, WB = (n + 1) * PITCH;
      var leftX = underStatement(q0, Wx + GB + WB);
      var X1 = mkRow(Y(1) + GAP, leftX - spx.lo * PITCH, v.number, mv, n); rows.push(X1);
      var BL = el('div', 'g7k-line g7k-built', root); BL.style.left = (leftX + Wx + GB) + 'px'; BL.style.top = X1.y + 'px';
      var B = { g: el('span', 'g7k-num g7k-snum cc-num', BL), all: [], digits: [], s: '' };
      extents.push(leftX + Wx + GB + WB);
      function buildDigit(d) { var t = tokn(B.g, d); t.classList.add('g7k-sw', 'cc-digit'); t.style.width = PITCH + 'px'; B.digits.push(t); B.all.push(t); B.s += d; return t; }
      add('state', 'the problem, with a blank', function () { return write(q0); });
      add('copy-down', 'the number is copied down; the blank opens', function () {
        CC.mute(q0);
        return copyDown(x0, X1, !!N.places(v.number)).then(function () {
          return CC.leave([blank]).then(function () {
            return CC.glide([meq].concat(res.all), function () { showEl(blank, false); showEl(box, true); });
          }).then(function () { return CC.fadeIn([box]); });
        });
      });
      for (var m = 1; m <= n; m += 1) {
        (function (m) { add('hop-' + m, 'move ' + m + ', counted under its arrow; the divisor grows a 0', function () {
          return (m === 1 ? surfaces([X1]) : Promise.resolve()).then(function () { return countedShift(null, m, [X1]); })
            .then(function () { return write(m === 1 ? [buildDigit('1'), buildDigit('0')] : [buildDigit('0')]); });
        }, m === n); })(m);
      }
      add('land', 'the number settles: it matches the answer', function () {
        return settle(X1).then(function () { return CC.tint([res.g], 'gold'); });   // the right-hand side it now matches, one surface
      });
      add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(X1); });
      add('result', 'the divisor built goes into the blank', function () {
        return T.marksStay().then(function () {
          CC.unmute(q0);
          /* round 6: the divisor built beside the row moves itself into the blank (no copy is left behind) */
          var to = posIn(box), from = posIn(B.g), bl = posIn(BL);
          return K.move([B.g], function () {
            BL.style.left = (to.x - (from.x - bl.x)) + 'px'; BL.style.top = (to.y + (to.h - from.h) / 2 - (from.y - bl.y)) + 'px';
          }).then(function () {
            showEl(box, false); showEl(MA.g, true); MA.all.forEach(function (t) { K.release(t); }); BL.remove();
            /* the whole expression, now true, under one highlight surface; the answer's own highlight gives way to it */
            return CC.tint([res.g], null).then(function () { return CC.tint([L0], 'gold'); }).then(beat).then(function () { return CC.tint([L0], null); });
          });
        }).then(function () { fin.el = MA.g; });
      });
    }

    if (v.mode === 'missing-number') {
      var undo = v.operation === 'divide' ? -1 : 1, sg2 = v.operation === 'divide' ? '÷' : '×', back = N.shift(v.result, -undo * v.power);
      var qb = qBox(tokn(L0, '?')), NA = numSlots(L0, back, 'none'), qo = op(L0, sg2), qz = numSlots(L0, POW[v.power], 'none');
      var neq = op(L0, '='), nres = numSlots(L0, v.result, 'none');
      asResult(NA); showEl(NA.g, false);
      var qs = [qb, qo].concat(qz.all).concat([neq]).concat(nres.all);
      widths.push(L0.offsetWidth); showEl(qb, false); showEl(NA.g, true); widths.push(L0.offsetWidth); showEl(NA.g, false); showEl(qb, true);
      var spy = span(v.result, undo, v.power);
      var Y1 = mkRow(Y(1) + GAP, underStatement(qs, (spy.hi - spy.lo) * PITCH) - spy.lo * PITCH, v.result, undo, v.power); rows.push(Y1);
      add('state', 'the answer is shown, the number hidden', function () { return write(qs); });
      add('copy-down', 'the answer is copied down to undo it', function () {
        CC.mute(qs); return copyDown(nres, Y1, true);
      }, true);   // before the zeros are counted (ST1J1 m10)
      for (var u = 1; u <= v.power; u += 1) {
        (function (u) {
          add('hop-' + u, 'zero ' + u + ' counted, undo: the point hops 1 place ' + (undo > 0 ? 'left' : 'right'), function () {
            return (u === 1 ? surfaces([Y1]) : Promise.resolve()).then(function () { return countedShift(zerosInOrder(qz, undo)[u - 1], u, [Y1]); });
          });
        })(u);
      }
      add('land', 'the number settles', function () { return settle(Y1); });
      add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(Y1); });
      add('result', 'the hidden number forms in the problem line', function () {
        return T.marksStay().then(function () {
          CC.unmute(qs);
          return swap([qb], NA, [qo].concat(qz.all).concat([neq]).concat(nres.all)).then(function () { return copyUp(Y1, NA); });
        }).then(function () { fin.el = NA.g; });
      });
    }

    /* ---- count places (lines-of-working's count-places route, Mahesh's redesign sketch, 2026-12-04) ----
       "0.4 x 0.03 = ?": 1. the digits are copied down without their points onto the operation's surface and multiplied
       there, "4 x 3 = 12"; 2. only the product stays, centred; 3. the decimal places are counted on the problem line, a
       pill over each digit after a point, right to left across both numbers; 4. the pills come down over the product,
       the point comes in after it with its 0 ("12.0") and hops one place left per pill, each pill lit as its hop runs;
       the answer goes up into the "?". Not a mode of this piece's own (lines-of-working plays it through K.pieces). */
    if (v.mode === 'count-places') {
      var fa = v.first, fb = v.second, pa = N.places(fa), pb = N.places(fb), PP = pa + pb;
      var wA = String(BigInt(fa.replace('.', ''))), wB = String(BigInt(fb.replace('.', ''))), prod = K.dec.mul(wA, wB), cans = K.dec.mul(fa, fb);
      var ga = numSlots(L0, fa, 'none'), gxo = op(L0, '×'), gb = numSlots(L0, fb, 'none'), geq = op(L0, '='), gq = qBox(tokn(L0, '?'));
      var GA = numSlots(L0, cans, 'none'); asResult(GA); showEl(GA.g, false);
      var gst = shown(ga).concat([gxo]).concat(shown(gb)).concat([geq, gq]);
      widths.push(L0.offsetWidth); showEl(gq, false); showEl(GA.g, true); widths.push(L0.offsetWidth); showEl(GA.g, false); showEl(gq, true);
      /* the working line and the row share one line, clear of the pills over the problem line and over the row */
      var yW = Y(1) + 36, W1 = line(1), GX0 = Math.round(SIZE * 0.5); W1.style.top = yW + 'px';
      var wa = numSlots(W1, wA, 'none'), wxo = op(W1, '×'), wb = numSlots(W1, wB, 'none'), weq = op(W1, '='), wp = numSlots(W1, prod, 'none');
      var w1Left = underStatement(gst, W1.offsetWidth); W1.style.left = w1Left + 'px';
      var spc = span(prod, 1, PP);
      var RC = mkRow(yW, underStatement(gst, (spc.hi - spc.lo) * PITCH) - spc.lo * PITCH, prod, 1, PP); rows.push(RC);
      var sL = Math.min(w1Left, slotX(RC, RC.lo)) - PAD, sR = Math.max(w1Left + W1.offsetWidth, slotX(RC, RC.hi)) + PAD;
      lefts.push(sL); extents.push(sR);
      /* the digits each number gives its whole number: from its first non-zero digit (0.03 gives 3, 5.8 gives 58) */
      function sig(g, w) { return g.digits.slice(g.digits.length - w.length); }
      function after(g) { return g.digits.slice(N.parse(g.s).point); }
      /* the digits travel down (each a copy, the problem line stays), landing on their own slots on the working line */
      function digitsDown(from, to) {
        var gs = from.map(function (d) { return ghostOf(d); }), at = to.map(function (d) { return posIn(d); });
        return K.move(gs, function () { gs.forEach(function (g, i) { g.style.left = at[i].x + 'px'; g.style.top = at[i].y + 'px'; }); })
          .then(function () { to.forEach(function (d) { K.release(d); }); gs.forEach(function (g) { g.remove(); }); });
      }
      var pills = [];
      add('write', 'the multiplication is written: ' + fa + ' × ' + fb + ' = ?', function () { return write(gst); });
      add('whole-numbers', 'the digits come down without the points and are multiplied: ' + wA + ' × ' + wB + ' = ' + prod, function () {
        var sf = el('div', 'g7k-op', null); root.insertBefore(sf, root.firstChild); sf.setAttribute('aria-hidden', 'true');
        sf.dataset.hue = 'violet'; sf.dataset.op = 'multiply';
        var top = yW - 28 - PAD;
        sf.style.left = sL + 'px'; sf.style.top = top + 'px'; sf.style.width = (sR - sL) + 'px'; sf.style.height = (yW + FOOT - top) + 'px';
        K.held(sf);
        return CC.fadeIn([sf]).then(function () { return digitsDown(sig(ga, wA), wa.digits); })
          .then(function () { return write([wxo]); }).then(function () { return digitsDown(sig(gb, wB), wb.digits); })
          .then(function () { return write([weq]); }).then(function () { return write(wp.all); });
      });
      add('keep', 'only the product stays: ' + prod, function () {
        return CC.leave(wa.all.concat([wxo]).concat(wb.all).concat([weq])).then(function () {
          /* the product moves itself (no copy is left) to the middle of the surface, onto the row's slots: round 14, a
             plain straight glide on --cc-ease-move, no back-step, no run-on */
          var g = ghostOf(wp.g), f = wp.digits[0], ox = posIn(f).x - posIn(wp.g).x, oy = posIn(f).y - posIn(wp.g).y, i0 = live(RC)[0].i;
          wp.g.style.visibility = 'hidden';
          return K.move([g], function () { g.style.left = (slotX(RC, i0) - ox) + 'px'; g.style.top = (RC.y - oy) + 'px'; }, { lift: 0, calm: true, sound: false })
            .then(function () { live(RC).forEach(function (o) { K.release(o.e); }); g.remove(); W1.remove(); });
        });
      });
      /* round 14, the variant (lines-of-working "count places variant"): each number's places counted on their own, the sum
         a text pill right of the problem line ("1 + 2 = 3"); its 3 travels down and becomes "3 hops" beside the row; the
         point hops with each hop's count above it */
      var VAR = !!v.variant, sumChip = null, sumN = null, hopChip = null, hopN = null;
      if (VAR) {
        /* round 15: the sum pill sits on the light gold surface and forms as the counting happens: its first number when
           the first number's places are counted, "+ 2" with the second's, "= 3" at the end */
        sumChip = el('span', 'cc-chip g7k-verdict g7k-gold-chip', root);
        var sA = el('span', null, sumChip, String(pa)), sP = el('span', null, sumChip, ' + '), sB = el('span', null, sumChip, String(pb)), sE = el('span', null, sumChip, ' = ');
        sumN = el('span', null, sumChip, String(PP)); [sA, sP, sB, sE, sumN].forEach(function (x) { x.style.whiteSpace = 'pre'; K.held(x); });
        /* round 16: the sum pill sits above the problem line, centred over the two numbers, clear of their count pills */
        var nL = posIn(ga.g).x, nR = posIn(gb.g).x + posIn(gb.g).w, sTop = Y(0) - 28 - 10 - sumChip.offsetHeight;
        sumChip.style.left = ((nL + nR) / 2 - sumChip.offsetWidth / 2) + 'px'; sumChip.style.top = sTop + 'px'; K.held(sumChip); tops.push(sTop - 8);
        hopChip = el('span', 'cc-chip g7k-verdict g7k-gold-chip', root); hopN = el('span', null, hopChip, String(PP)); el('span', null, hopChip, PP === 1 ? ' hop' : ' hops');
        hopChip.style.left = (sR + GX0) + 'px'; hopChip.style.top = (yW + (LINE_H - hopChip.offsetHeight) / 2) + 'px'; K.held(hopChip);
        extents.push(sR + GX0 + hopChip.offsetWidth);
      }
      /* round 16: a copy of a number's last count travels from its pill into its place in the sum pill */
      function countInto(pill, slot) {
        var g = el('span', 'g7k-ghost g7k-chip-num', root, slot.textContent.trim()), p = posIn(pill), to = posIn(slot);
        g.style.left = (p.x + p.w / 2 - g.offsetWidth / 2) + 'px'; g.style.top = (p.y + p.h / 2 - g.offsetHeight / 2) + 'px';
        return K.move([g], function () { g.style.left = (to.x + (to.w - g.offsetWidth) / 2) + 'px'; g.style.top = (to.y + (to.h - g.offsetHeight) / 2) + 'px'; }, { lift: 0 })
          .then(function () { K.release(slot); g.remove(); });
      }
      add('count-places', VAR ? 'the places of each number are counted on their own: ' + pa + ' + ' + pb + ' = ' + PP : 'the digits after each point are counted, right to left: ' + pa + ' + ' + pb + ' = ' + PP, function () {
        var list = VAR ? after(ga).reverse().map(function (d, j) { return [d, j + 1]; }).concat(after(gb).reverse().map(function (d, j) { return [d, j + 1]; }))
          : after(gb).reverse().concat(after(ga).reverse()).map(function (d, j) { return [d, j + 1]; });
        var chain = VAR ? CC.fadeIn([sumChip]) : Promise.resolve();
        list.forEach(function (it, n) {
          chain = chain.then(function () {
            var d = it[0], b = countAt(d, it[1]); pills.push(b);
            return digitLight(d, true).then(function () { api.snd('tick'); return CC.appear([b]); }).then(function () { return digitLight(d, false); });
          });
          if (VAR && n === pa - 1) chain = chain.then(function () { return countInto(pills[pills.length - 1], sA); });   // 0.4 counted: a copy of its count goes into the pill
        });
        if (!VAR) return chain;
        if (!pa) chain = chain.then(function () { return write([sA]); });
        return chain.then(function () { return write([sP]); })
          .then(function () { return pb ? countInto(pills[pills.length - 1], sB) : write([sB]); })
          .then(function () { return write([sE, sumN]); });
      }, true);
      add('point-in', VAR ? 'the sum comes down as ' + PP + (PP === 1 ? ' hop' : ' hops') + '; the point comes in with a 0: ' + prod + '.0' : 'the pills come down over the product; its point comes in with a 0: ' + prod + '.0', function () {
        var ready;
        if (VAR) {
          /* the sum's number travels down to the row and becomes the count of hops: "3 hops" */
          var g = sumN.cloneNode(true), p = posIn(sumN), to = posIn(hopN); g.className = 'g7k-ghost g7k-chip-num'; g.style.left = p.x + 'px'; g.style.top = p.y + 'px'; root.appendChild(g);
          ready = K.move([g], function () { g.style.left = to.x + 'px'; g.style.top = to.y + 'px'; })
            .then(function () { return CC.fadeIn([hopChip]); }).then(function () { g.remove(); });
        } else {
          /* pill k over the place hop k passes: the digits it counts past, right to left, then the place its 0 comes into */
          pills.forEach(function (b) { anchor(b, null); });
          ready = K.move(pills, function () {
            pills.forEach(function (b, j) { b.style.left = (slotX(RC, -(j + 1)) + PITCH / 2 - 12) + 'px'; b.style.top = (RC.y - 28) + 'px'; });
          });
        }
        return ready.then(function () {
          var z = zeroAt(RC, 0); RC.ptShown = true;
          return CC.appear([RC.pt, z]);
        }).then(function () { api.snd('pop'); return K.bounce(RC.pt); });
      }, true);
      for (var hk = 1; hk <= PP; hk += 1) {
        (function (k) {
          add('hop-' + k, VAR ? 'hop ' + k + ': the point hops one place left, its count above' : 'hop ' + k + ': its pill lit, the point hops one place left', function () {
            if (VAR) return guard(RC).then(function () { return shift(RC, k); });
            var b = pills[k - 1];
            return CC.tint([b], 'gold').then(function () { return guard(RC); }).then(function () { return shift(RC, k, { noCount: true }); })
              .then(function () { return CC.tint([b], null); });
          });
        })(hk);
      }
      add('land', 'the point lands', function () { return settle(RC); });
      add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(RC); });
      add('answer', 'the answer goes up into the problem line: ' + cans, function () {
        return T.marksStay().then(function () { return swap([gq], GA, []); }).then(function () { return copyUp(RC, GA); })
          .then(function () { fin.el = GA.g; });
      });
    }

    /* ---- the fraction route (lines-of-working's fraction route, Mahesh's redesign sketch 2, 2026-12-04) ----
       "0.4 x 0.03 = ?": 1. the fraction form is built on the surface, the tops copied down, each bottom's 0 typed with
       the decimal digit it stands for lit on the problem line; 2. the two bars join into one, the x between them goes
       and one types into the top and one into the bottom; 3. both multiply: 12/1000; 4. "=" and the box on the right,
       the 12 copied into it, "12.0"; the zeros of 1000 counted, a pill under each, right to left; 5. the pills move as
       one set over 12.0 and the point hops one place per pill; the answer goes up into the "?". */
    if (v.mode === 'fraction-route') {
      var ra = v.first, rb = v.second, qa = N.places(ra), qb = N.places(rb), QP = qa + qb;
      var tA = String(BigInt(ra.replace('.', ''))), tB = String(BigInt(rb.replace('.', ''))), bA = POW[qa] || '1' + '0'.repeat(qa), bB = qb ? (POW[qb] || '1' + '0'.repeat(qb)) : null;
      var rprod = K.dec.mul(tA, tB), rden = '1' + '0'.repeat(QP), rans = K.dec.mul(ra, rb);
      var ha = numSlots(L0, ra, 'none'), hxo = op(L0, '×'), hb = numSlots(L0, rb, 'none'), heq = op(L0, '='), hq = qBox(tokn(L0, '?'));
      var HA = numSlots(L0, rans, 'none'); asResult(HA); showEl(HA.g, false);
      var hst = shown(ha).concat([hxo]).concat(shown(hb)).concat([heq, hq]);
      widths.push(L0.offsetWidth); showEl(hq, false); showEl(HA.g, true); widths.push(L0.offsetWidth); showEl(HA.g, false); showEl(hq, true);
      var fy = Y(1) + 36, barY = fy + LINE_H + 2, by = barY + 8, GAPX = Math.round(SIZE * 0.5), mid = underStatement(hst, 0);
      /* a piece of the board at (x, y): a number or a sign on a line of its own, so each can travel on its own */
      function at(x, y) { var l = el('div', 'g7k-line g7k-fpart', root); l.style.left = x + 'px'; l.style.top = y + 'px'; return l; }
      function num(sv, x, y) { var l = at(x, y); var g = numSlots(l, sv, 'none'); g.line = l; return g; }
      function sgn(t, x, y) { var l = at(x, y); var o = op(l, t); o.line = l; return o; }
      function bar(x, w) { var b = el('div', 'g7k-fbar', root); b.style.left = x + 'px'; b.style.top = barY + 'px'; b.style.width = w + 'px'; K.held(b); return b; }
      function wOf(g) { return g.line.offsetWidth; }
      function put(g, x, y) { g.line.style.left = x + 'px'; if (y != null) g.line.style.top = y + 'px'; }
      /* step 1: two fractions (or a fraction and a whole number), centred under the problem line */
      /* review: either number may be whole (it stands at the bar's height, no fraction of its own); not both */
      var T1 = num(tA, 0, qa ? fy : barY - LINE_H / 2), B1 = qa ? num(bA, 0, by) : null, T2 = num(tB, 0, bB ? fy : barY - LINE_H / 2), B2 = bB ? num(bB, 0, by) : null;
      var X1 = sgn('×', 0, barY - LINE_H / 2);
      var w1 = B1 ? Math.max(wOf(T1), wOf(B1)) + 8 : wOf(T1), w2 = B2 ? Math.max(wOf(T2), wOf(B2)) + 8 : wOf(T2), wx = X1.line.offsetWidth;
      var left1 = mid - (w1 + GAPX + wx + GAPX + w2) / 2;
      put(T1, left1 + (w1 - wOf(T1)) / 2); if (B1) put(B1, left1 + (w1 - wOf(B1)) / 2);
      X1.line.style.left = (left1 + w1 + GAPX) + 'px';
      var x2 = left1 + w1 + GAPX + wx + GAPX; put(T2, x2 + (w2 - wOf(T2)) / 2); if (B2) put(B2, x2 + (w2 - wOf(B2)) / 2);
      var bar1 = B1 ? bar(left1, w1) : null, bar2 = B2 ? bar(x2, w2) : null;
      /* step 2: one fraction: (tA x tB) / (bA x bB) */
      var tx = sgn('×', 0, fy), bx2 = B1 && B2 ? sgn('×', 0, by) : null, Bs = [B1, B2].filter(Boolean);
      var topW = wOf(T1) + 2 * GAPX + tx.line.offsetWidth + wOf(T2), botW = bx2 ? wOf(B1) + 2 * GAPX + bx2.line.offsetWidth + wOf(B2) : wOf(Bs[0]);
      var w3 = Math.max(topW, botW) + 8, left3 = mid - w3 / 2;
      var plan2 = {
        T1: left3 + (w3 - topW) / 2, tx: left3 + (w3 - topW) / 2 + wOf(T1) + GAPX, T2: left3 + (w3 + topW) / 2 - wOf(T2),
        B1: left3 + (w3 - botW) / 2, bx: bx2 ? left3 + (w3 - botW) / 2 + wOf(B1) + GAPX : 0, B2: bx2 ? left3 + (w3 + botW) / 2 - wOf(B2) : left3 + (w3 - botW) / 2
      };
      tx.line.style.left = plan2.tx + 'px'; if (bx2) bx2.line.style.left = plan2.bx + 'px';
      var bar3 = bar(left3, w3);
      /* step 3: 12 / 1000 on the same bar, re-fitted */
      var TP = num(rprod, 0, fy), BD = num(rden, 0, by), w4 = Math.max(wOf(TP), wOf(BD)) + 8;
      /* step 4: the fraction moves left to make room; "=" and the box with the row on the right, the block centred */
      var yRow = barY - Math.round(LINE_H / 2), spr = span(rprod, 1, QP), rowW = (spr.hi - spr.lo) * PITCH;
      var eqR = sgn('=', 0, barY - LINE_H / 2), weq = eqR.line.offsetWidth;
      var blockW = w4 + GAPX + weq + GAPX + PAD + rowW + PAD, left4 = mid - blockW / 2;
      put(TP, mid - wOf(TP) / 2); put(BD, mid - wOf(BD) / 2);   // step 3 sits centred; step 4 moves it to left4
      eqR.line.style.left = (left4 + w4 + GAPX) + 'px';
      var RF = mkRow(yRow, left4 + w4 + GAPX + weq + GAPX + PAD - spr.lo * PITCH, rprod, 1, QP); rows.push(RF);
      var surf1L = Math.min(left1, left3) - PAD, surf1R = Math.max(left1 + w1 + GAPX + wx + GAPX + w2, left3 + w3) + PAD;
      lefts.push(surf1L, left4 - PAD); extents.push(surf1R, slotX(RF, RF.hi) + PAD); bottoms.push(by + LINE_H + 32);
      function surfaceAt(l, t, w, h) {
        var sf = el('div', 'g7k-op', null); root.insertBefore(sf, root.firstChild); sf.setAttribute('aria-hidden', 'true');
        sf.dataset.hue = 'violet'; sf.dataset.op = 'multiply';
        sf.style.left = l + 'px'; sf.style.top = t + 'px'; sf.style.width = w + 'px'; sf.style.height = h + 'px'; K.held(sf); return sf;
      }
      /* a bar is drawn from its middle out (a line growing; nothing scales) */
      function drawBar(b) {
        K.release(b);
        if (api.still() || !b.animate) return Promise.resolve();
        return b.animate([{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: tok(host, '--cc-enter'), easing: getComputedStyle(host).getPropertyValue('--cc-ease-out').trim() || 'ease-out' }).finished.then(function () {}, function () {});
      }
      function after2(g) { return g.digits.slice(N.parse(g.s).point); }
      var sf1 = null, sf2 = null, rpills = [];
      add('write', 'the multiplication is written: ' + ra + ' × ' + rb + ' = ?', function () { return write(hst); });
      add('as-fractions', 'each decimal as one fraction: ' + (qa ? tA + '/' + bA : tA) + ' × ' + (bB ? tB + '/' + bB : tB), function () {
        var top = fy - PAD; sf1 = surfaceAt(surf1L, top, surf1R - surf1L, by + LINE_H + PAD - top);
        /* the tops come down from the problem line (copies; the problem line stays) */
        function down(from, to) {
          var gs = from.map(function (d) { return ghostOf(d); }), pts = to.map(function (d) { return posIn(d); });
          return K.move(gs, function () { gs.forEach(function (g, i) { g.style.left = pts[i].x + 'px'; g.style.top = pts[i].y + 'px'; }); })
            .then(function () { to.forEach(function (d) { K.release(d); }); gs.forEach(function (g) { g.remove(); }); });
        }
        function sigOf(g, w) { return g.digits.slice(g.digits.length - w.length); }
        /* a bottom is typed: its 1, then each 0 with the decimal digit it stands for lit on the problem line */
        function bottom(B, g) {
          var lit = after2(g), chain = write([B.digits[0]]);
          B.digits.slice(1).forEach(function (z, j) {
            chain = chain.then(function () { return digitLight(lit[j], true); }).then(function () { return write([z]); }).then(beat).then(function () { return digitLight(lit[j], false); });
          });
          return chain;
        }
        return CC.fadeIn([sf1]).then(function () { return down(sigOf(ha, tA), T1.digits); })
          .then(function () { return B1 ? drawBar(bar1).then(function () { return bottom(B1, ha); }) : null; })
          .then(function () { return write([X1]); })
          .then(function () { return down(sigOf(hb, tB), T2.digits); })
          .then(function () { return B2 ? drawBar(bar2).then(function () { return bottom(B2, hb); }) : null; });
      }, true);
      add('tops-and-bottoms', 'one fraction: tops together, bottoms together', function () {
        /* the x between them goes; the numbers make room; the two bars give way to one; an x types into each line */
        return CC.leave([X1]).then(function () {
          var moving = [T1.line, T2.line].concat(Bs.map(function (b) { return b.line; }));
          return K.move(moving, function () {
            put(T1, plan2.T1, fy); put(T2, plan2.T2, fy); if (B1) put(B1, plan2.B1); if (B2) put(B2, plan2.B2);
          }, { lift: 0 });
        }).then(function () {
          return Promise.all([CC.leave([bar1, bar2].filter(Boolean)), drawBar(bar3)]);
        }).then(function () { return write([tx].concat(bx2 ? [bx2] : [])); });
      }, true);
      add('multiply', 'tops multiply, bottoms multiply: ' + rprod + '/' + rden, function () {
        var topOut = T1.all.concat([tx]).concat(T2.all), botOut = (B1 ? B1.all : []).concat(bx2 ? [bx2] : []).concat(B2 ? B2.all : []);
        return CC.leave(topOut).then(function () { return write(TP.all); })
          .then(function () { return CC.leave(botOut); }).then(function () { return write(BD.all); })
          .then(function () {
            /* the bar re-fits the new fraction (its length, eased) */
            var from = { l: left3, w: w3 }, to = { l: mid - w4 / 2, w: w4 };
            bar3.style.left = to.l + 'px'; bar3.style.width = to.w + 'px';
            if (api.still() || !bar3.animate) return null;
            return bar3.animate([{ left: from.l + 'px', width: from.w + 'px' }, { left: to.l + 'px', width: to.w + 'px' }], { duration: tok(host, '--cc-enter'), easing: getComputedStyle(host).getPropertyValue('--cc-ease-move').trim() || 'ease' }).finished.then(function () {}, function () {});
          });
      });
      add('point-in', 'the right-hand side: ' + rprod + ' copied into the box, its point with a 0: ' + rprod + '.0', function () {
        /* the fraction moves left to make room (its bar with it); the surface moves to the box on the right */
        var dx = left4 - (mid - w4 / 2);
        return Promise.all([CC.leave([sf1]), K.move([TP.line, BD.line, bar3], function () {
          put(TP, parseFloat(TP.line.style.left) + dx); put(BD, parseFloat(BD.line.style.left) + dx); bar3.style.left = (parseFloat(bar3.style.left) + dx) + 'px';
        }, { lift: 0 })]).then(function () {
          var top = yRow - 28 - PAD; sf2 = surfaceAt(slotX(RF, RF.lo) - PAD, top, rowW + 2 * PAD, yRow + FOOT - top);
          return write([eqR]).then(function () { return CC.fadeIn([sf2]); });
        }).then(function () { return copyDown(TP, RF, false); })
          .then(function () { var z = zeroAt(RF, 0); RF.ptShown = true; return CC.appear([RF.pt, z]); })
          .then(function () { api.snd('pop'); return K.bounce(RF.pt); });
      }, true);
      add('count-zeros', 'the zeros of ' + rden + ' are counted, right to left: ' + QP, function () {
        var zs = BD.digits.slice(1).reverse(), chain = Promise.resolve();
        zs.forEach(function (d, j) {
          chain = chain.then(function () {
            var b = el('div', 'cc-work-badge', ov, String(j + 1)); K.held(b); anchor(b, d, 'below'); rpills.push(b);
            return digitLight(d, true).then(function () { api.snd('tick'); return CC.appear([b]); }).then(function () { return digitLight(d, false); });
          });
        });
        return chain;
      }, true);
      for (var rk = 1; rk <= QP; rk += 1) {
        (function (k) {
          add('hop-' + k, k === 1 ? 'the counted pills move over ' + rprod + '.0; hop 1: its pill lit, the point hops one place left' : 'hop ' + k + ': its pill lit, the point hops one place left', function () {
            if (k === 1) rpills.forEach(function (b) { anchor(b, null); });
            var first = k === 1 ? K.move(rpills, function () {
              rpills.forEach(function (b, j) { b.style.left = (slotX(RF, -(j + 1)) + PITCH / 2 - 12) + 'px'; b.style.top = (RF.y - 28) + 'px'; });
            }) : Promise.resolve();
            var b = rpills[k - 1];
            return first.then(function () { return CC.tint([b], 'gold'); }).then(function () { return guard(RF); })
              .then(function () { return shift(RF, k, { noCount: true }); }).then(function () { return CC.tint([b], null); });
          });
        })(rk);
      }
      add('land', 'the point lands', function () { return settle(RF); });
      add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(RF); });
      add('answer', 'the answer goes up into the problem line: ' + rans, function () {
        return T.marksStay().then(function () { return swap([hq], HA, []); }).then(function () { return copyUp(RF, HA); })
          .then(function () { fin.el = HA.g; });
      });
    }

    /* ---- pair 2s and 5s (lines-of-working's 2s-and-5s route; Mahesh's redesigns 3 and 4, 2026-12-04) ----
       Line 1 "7/20 = ?". Line 2, the working: the fraction copied down, its bottom expanded into primes, the primes
       paired on group surfaces (a missing partner a blank box in its group), the verdict pill; the required 5 brought in
       to the bottom's blank and the top together, both in orange. Line 3: line 2 copied down whole and evaluated where
       it stands (each group closes into 10, the top into 35, then 100); "=" and the box on its right: 35 copied in as
       "35.0", the zeros of 100 counted, the point hops; the answer goes up into the "?". A prime other than 2 or 5
       shakes and the pill says it never ends (no line 3). */
    if (v.mode === 'pair-25') {
      var pn = v.numerator, pd = v.denominator, pps = [], pq = 2, pr = pd;
      while (pr > 1) { while (pr % pq === 0) { pps.push(pq); pr /= pq; } pq += 1; }
      var ptw = pps.filter(function (x) { return x === 2; }).length, pfv = pps.filter(function (x) { return x === 5; }).length;
      var poth = pps.filter(function (x) { return x !== 2 && x !== 5; }), pk = Math.min(ptw, pfv), pend = !poth.length;
      var pextra = Math.abs(ptw - pfv), ppart = ptw > pfv ? 5 : 2, pleft = ptw > pfv ? 2 : 5, pm = Math.max(ptw, pfv);
      var ptop = String(pn * Math.pow(ppart, pextra)), pden = '1' + '0'.repeat(pm), pdec = pend ? K.dec.div(String(pn), String(pd)) : null;
      /* the bottom's units in order: pairs, then each left-over prime (a group with a blank when it ends), then others */
      var punits = [], pi;
      for (pi = 0; pi < pk; pi += 1) punits.push({ t: 'pair', a: 2, b: 5 });
      for (pi = 0; pi < pextra; pi += 1) punits.push(pend ? { t: 'left', a: pleft, b: ppart } : { t: 'plain', a: pleft });
      poth.forEach(function (x) { punits.push({ t: 'plain', a: x }); });
      var porder = []; punits.forEach(function (u) { porder.push(u.a); if (u.t === 'pair') porder.push(u.b); });
      var cxP = X0 + 260, GX = Math.round(SIZE * 0.4), RISE = getComputedStyle(host).getPropertyValue('--cc-ease-move').trim() || 'ease';
      function at2(x, y) { var l = el('div', 'g7k-line g7k-fpart', root); l.style.left = x + 'px'; l.style.top = y + 'px'; return l; }
      function barAt(y) { var b = el('div', 'g7k-fbar', root); b.style.top = y + 'px'; K.held(b); return b; }
      function drawLine(b) {
        K.release(b);
        if (api.still() || !b.animate) return Promise.resolve();
        return b.animate([{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: tok(host, '--cc-enter'), easing: getComputedStyle(host).getPropertyValue('--cc-ease-out').trim() || 'ease-out' }).finished.then(function () {}, function () {});
      }
      function centreLine(l) { l.style.left = (cxP - l.offsetWidth / 2) + 'px'; }
      function toks(l) { return [].slice.call(l.querySelectorAll('.cc-work-token, .g7k-blankbox')).filter(function (t) { return t.offsetParent; }); }
      function shake(list) {
        if (api.still()) return Promise.resolve();
        var k = tok(host, '--cc-shake') || 3;
        // canvas-check: allow Canvas 2.5's Shake, named in its docs but not exported by its runtime (F50)
        return Promise.all(list.map(function (t) { return t.animate([{ translate: '0 0' }, { translate: -k + 'px 0' }, { translate: k + 'px 0' }, { translate: -k + 'px 0' }, { translate: k + 'px 0' }, { translate: '0 0' }], { duration: tok(host, '--cc-morph'), easing: 'ease-in-out', composite: 'add' }).finished.then(function () {}, function () {}); }));
      }
      function all(list) { return [].concat.apply([], list); }
      /* one fraction line: its top, its bottom (the copied number, the units, the 10s, the multiplied bottom), its bar and
         its "=", every part on the board from the start and shown as the stages need it */
      function fracLine(y) {
        var F = { y: y, barY: y + LINE_H + 2, TL: at2(0, y), BL: at2(0, y + LINE_H + 10), units: [], tAdd: [] };
        F.tn = numSlots(F.TL, String(pn), 'none');
        for (var j = 0; j < (pend ? pextra : 0); j += 1) { var x = op(F.TL, '×'), g = numSlots(F.TL, String(ppart), 'none'); F.tAdd.push({ x: x, g: g }); showEl(x, false); showEl(g.g, false); }
        F.tP = numSlots(F.TL, ptop, 'none'); showEl(F.tP.g, false);
        F.dG = numSlots(F.BL, String(pd), 'none');
        punits.forEach(function (u, j) {
          var o = { t: u.t, sep: j ? op(F.BL, '×') : null };
          if (u.t === 'plain') { o.ga = numSlots(F.BL, String(u.a), 'none'); o.parts = [o.ga.g]; }
          else {
            o.grp = el('span', 'g7k-group', F.BL); o.grp.dataset.hue = 'violet';
            o.ga = numSlots(o.grp, String(u.a), 'none'); o.m = op(o.grp, '×');
            if (u.t === 'left') { showEl(o.m, false); o.blank = el('span', 'g7k-blankbox', o.grp); o.blank.style.width = PITCH + 'px'; o.blank.style.height = Math.round(SIZE * 1.05) + 'px'; K.held(o.blank); showEl(o.blank, false); }
            o.gb = numSlots(o.grp, String(u.b), 'none'); if (u.t === 'left') showEl(o.gb.g, false);
            o.ten = numSlots(F.BL, '10', 'none'); showEl(o.ten.g, false);
            o.parts = [o.grp];
          }
          if (o.sep) showEl(o.sep, false); o.parts.forEach(function (p) { showEl(p, false); });
          F.units.push(o);
        });
        F.dP = numSlots(F.BL, pden, 'none'); showEl(F.dP.g, false);
        F.bar = barAt(F.barY);
        F.eq = at2(0, F.barY - Math.round(LINE_H / 2)); F.eqT = op(F.eq, '=');
        return F;
      }
      function fw(F) { return Math.max(F.TL.offsetWidth, F.BL.offsetWidth) + 8; }
      function eqX(F, w) { return cxP - w / 2 - GX - F.eq.offsetWidth; }
      function fit(F, animate) {
        var w = fw(F), to = { l: cxP - w / 2, w: w }, from = { l: parseFloat(F.bar.style.left) || to.l, w: parseFloat(F.bar.style.width) || to.w };
        F.bar.style.left = to.l + 'px'; F.bar.style.width = to.w + 'px';
        var x = eqX(F, w), was = parseFloat(F.eq.style.left) || x;
        if (!animate || api.still()) { F.eq.style.left = x + 'px'; return Promise.resolve(); }
        return Promise.all([
          F.bar.animate ? F.bar.animate([{ left: from.l + 'px', width: from.w + 'px' }, { left: to.l + 'px', width: to.w + 'px' }], { duration: tok(host, '--cc-enter'), easing: RISE }).finished.then(function () {}, function () {}) : null,
          Math.abs(x - was) < 1 ? null : CC.glide([F.eqT], function () { F.eq.style.left = x + 'px'; })
        ]);
      }
      /* a line changes where it stands: what stays glides to its new place as the line re-centres */
      function reflow(l, mutate) { return CC.glide(toks(l), function () { mutate(); centreLine(l); }); }
      function showUnits(F, on) { showEl(F.dG.g, !on); F.units.forEach(function (o) { if (o.sep) showEl(o.sep, on); o.parts.forEach(function (p) { showEl(p, on); }); }); }
      function showBlanks(F) { F.units.forEach(function (o) { if (o.grp) o.grp.classList.add('g7k-on'); if (o.blank) { showEl(o.m, true); showEl(o.blank, true); } }); }
      function showPartners(F) { F.units.forEach(function (o) { if (o.blank) { showEl(o.blank, false); showEl(o.gb.g, true); } }); F.tAdd.forEach(function (a) { showEl(a.x, true); showEl(a.g.g, true); }); }
      function brought(F) { return all(F.units.filter(function (o) { return o.t === 'left'; }).map(function (o) { return o.gb.all; })).concat(all(F.tAdd.map(function (a) { return a.g.all; }))); }

      /* line 1 */
      var fy1 = Y(0), barY1 = fy1 + LINE_H + 2;
      var T0l = at2(0, fy1), T0 = numSlots(T0l, String(pn), 'none'), B0l = at2(0, barY1 + 8), B0 = numSlots(B0l, String(pd), 'none');
      centreLine(T0l); centreLine(B0l);
      var w0 = Math.max(T0l.offsetWidth, B0l.offsetWidth) + 8, pbar1 = barAt(barY1); pbar1.style.left = (cxP - w0 / 2) + 'px'; pbar1.style.width = w0 + 'px';
      var QL = null, pq0 = null, PA = null, peq1 = null;
      if (pend) {
        QL = at2(cxP + w0 / 2 + GX, barY1 - Math.round(LINE_H / 2)); peq1 = op(QL, '='); pq0 = qBox(tokn(QL, '?'));
        PA = numSlots(QL, pdec, 'none'); asResult(PA); showEl(PA.g, false);
        extents.push(posIn(QL).x + QL.offsetWidth); showEl(pq0, false); showEl(PA.g, true); extents.push(posIn(QL).x + QL.offsetWidth); showEl(PA.g, false); showEl(pq0, true);
      }
      /* line 2 at its first state (20 on the bottom), planned at its widest (every unit, blank and partner shown) */
      var F2 = fracLine(barY1 + 8 + LINE_H + 44);
      showUnits(F2, true); showBlanks(F2); showPartners(F2);
      var wide = fw(F2);
      F2.units.forEach(function (o) { if (o.grp) o.grp.classList.remove('g7k-on'); if (o.blank) { showEl(o.blank, false); showEl(o.m, false); } if (o.t === 'left') showEl(o.gb.g, false); });
      F2.tAdd.forEach(function (a) { showEl(a.x, false); showEl(a.g.g, false); });
      showUnits(F2, false); centreLine(F2.TL); centreLine(F2.BL); fit(F2, false);
      var chip = el('span', 'cc-chip g7k-verdict', root, pend ? 'only 2s and 5s: it ends' : 'a ' + poth[0] + ' never pairs: it never ends');
      chip.style.left = (cxP + wide / 2 + GX * 2) + 'px'; chip.style.top = (F2.barY - chip.offsetHeight / 2) + 'px'; K.held(chip);
      /* review: a long bottom (1/16, 1/80) leaves no room beside it: the pill goes under the line, centred */
      var chipBelow = (cxP + wide / 2 + GX * 2 + chip.offsetWidth) - eqX(F2, wide) > host.offsetWidth - 48;
      if (chipBelow) { chip.style.left = (cxP - chip.offsetWidth / 2) + 'px'; chip.style.top = (F2.BL.offsetTop + LINE_H + 12) + 'px'; }
      var chipRoom = chipBelow ? chip.offsetHeight + 16 : 0;
      lefts.push(eqX(F2, wide)); extents.push(chipBelow ? cxP + wide / 2 : cxP + wide / 2 + GX * 2 + chip.offsetWidth);
      /* line 3 (it ends): line 2's finished form, then evaluated; "=" and the box with the row on its right */
      var F3 = null, RP = null, eqR = null, ppills = [];
      if (pend) {
        F3 = fracLine(F2.barY + 8 + LINE_H + 44 + chipRoom);
        showUnits(F3, true); showBlanks(F3); showPartners(F3); centreLine(F3.TL); centreLine(F3.BL); fit(F3, false);
        lefts.push(eqX(F3, fw(F3)));
        showEl(F3.tn.g, false); F3.tAdd.forEach(function (a) { showEl(a.x, false); showEl(a.g.g, false); }); showEl(F3.tP.g, true);
        F3.units.forEach(function (o) { if (o.sep) showEl(o.sep, false); o.parts.forEach(function (p) { showEl(p, false); }); }); showEl(F3.dP.g, true);
        var w3f = fw(F3);
        showEl(F3.tP.g, false); showEl(F3.tn.g, true); F3.tAdd.forEach(function (a) { showEl(a.x, true); showEl(a.g.g, true); });
        showEl(F3.dP.g, false); F3.units.forEach(function (o) { if (o.sep) showEl(o.sep, true); o.parts.forEach(function (p) { showEl(p, true); }); });
        centreLine(F3.TL); centreLine(F3.BL); fit(F3, false);
        F3.units.forEach(function (o) { if (o.grp) o.grp.classList.remove('g7k-on'); });   // the surfaces come in with the copy
        eqR = at2(cxP + w3f / 2 + GX, F3.barY - Math.round(LINE_H / 2)); var eqRT = op(eqR, '=');
        var spP = span(ptop, 1, pm), yR = F3.barY - Math.round(LINE_H / 2);
        RP = mkRow(yR, cxP + w3f / 2 + GX + eqR.offsetWidth + GX + PAD - spP.lo * PITCH, ptop, 1, pm); rows.push(RP);
        bottoms.push(F3.BL.offsetTop + LINE_H + 32);
      } else bottoms.push(F2.BL.offsetTop + LINE_H + 16 + chipRoom);

      add('write', 'the fraction: ' + pn + '/' + pd + (pend ? ' = ?' : ''), function () {
        return write(T0.all).then(function () { return drawLine(pbar1); }).then(function () { return write(B0.all); })
          .then(function () { return pend ? write([peq1, pq0]) : null; });
      });
      add('primes', 'copied down; the bottom expands into primes: ' + porder.join(' × '), function () {
        function down(src, dst) {
          var g = ghostOf(src.g), to = posIn(dst.g);
          return K.move([g], function () { g.style.left = to.x + 'px'; g.style.top = to.y + 'px'; }).then(function () { dst.all.forEach(function (t) { K.release(t); }); g.remove(); });
        }
        return write([F2.eqT]).then(function () { return Promise.all([down(T0, F2.tn), down(B0, F2.dG)]); })
          .then(function () { return drawLine(F2.bar); })
          .then(function () { return CC.leave(F2.dG.all); })
          .then(function () {
            showUnits(F2, true); centreLine(F2.BL);
            var news = all(F2.units.map(function (o) { return (o.sep ? [o.sep] : []).concat(o.ga.all).concat(o.t === 'pair' ? [o.m].concat(o.gb.all) : []); }));
            return fit(F2, true).then(function () { return write(news); });   // the "=" makes room first, then the primes are written
          });
      }, true);
      if (F2.units.some(function (o) { return o.grp; })) {
        add('pair', 'the bottom is paired: each 2 with a 5' + (pend && pextra ? '; a blank where a ' + ppart + ' is needed' : ''), function () {
          return reflow(F2.BL, function () { showBlanks(F2); })
            .then(function () { return fit(F2, true); })
            .then(function () {
              var lf = F2.units.filter(function (o) { return o.blank; });
              return lf.length ? write(lf.map(function (o) { return o.m; })).then(function () { return CC.fadeIn(lf.map(function (o) { return o.blank; })); }) : null;
            });
        });
      }
      add('verdict', pend ? 'only 2s and 5s: it ends' : 'a ' + poth[0] + ' never pairs into a 10: it never ends', function () {
        var others = F2.units.filter(function (o) { return o.t === 'plain' && o.ga.s !== '2' && o.ga.s !== '5'; });
        return (others.length ? shake(all(others.map(function (o) { return o.ga.all; }))) : Promise.resolve())
          .then(function () { return CC.appear([chip]); });
      }, !pend);
      if (pend && pextra) {
        add('complete', 'the required ' + ppart + ' comes in, to the bottom and the top together', function () {
          /* the blank gives way to its 5 (same width: nothing moves on the bottom); the top makes room for its x 5 */
          F2.units.forEach(function (o) { if (o.blank) { showEl(o.blank, false); showEl(o.gb.g, true); } });
          return Promise.all([
            reflow(F2.TL, function () { F2.tAdd.forEach(function (a) { showEl(a.x, true); showEl(a.g.g, true); }); }).then(function () { return fit(F2, true); }),
            CC.tint(brought(F2), 'orange')
          ]).then(function () {
            return write(all(F2.units.filter(function (o) { return o.t === 'left'; }).map(function (o) { return o.gb.all; })).concat(all(F2.tAdd.map(function (a) { return [a.x].concat(a.g.all); }))));
          }).then(beat);
        }, true);
      }
      if (pend) {
        add('copy', 'the form is copied down to work on', function () {
          /* round 17: one plain move-down of a copy of all of line 2 (its "=", top, bar and bottom with its groups and
             orange 5s); nothing of line 3 is built before the copy lands, then line 3's own parts take over */
          function clone(node) {
            var g = node.cloneNode(true), p = posIn(node); g.classList.add('g7k-ghost'); g.setAttribute('aria-hidden', 'true');
            // canvas-check: allow clears, never sets: the copy starts as its source looks at rest, placed once
            g.style.left = p.x + 'px'; g.style.top = p.y + 'px'; g.style.opacity = ''; root.appendChild(g); return g;
          }
          var src = [F2.eq, F2.TL, F2.bar, F2.BL], dst = [F3.eq, F3.TL, F3.bar, F3.BL];
          var gs = src.map(clone), to = dst.map(function (n) { return posIn(n); });
          return K.move(gs, function () { gs.forEach(function (g, i) { g.style.left = to[i].x + 'px'; g.style.top = to[i].y + 'px'; }); }, { lift: 0 })
            .then(function () {
              F3.units.forEach(function (o) { if (o.grp) o.grp.classList.add('g7k-on'); });
              return CC.tint(brought(F3), 'orange');
            }).then(function () {
              toks(F3.TL).concat(toks(F3.BL)).concat([F3.eqT, F3.bar]).forEach(function (t) { K.release(t); });
              gs.forEach(function (g) { g.remove(); });
            });
        });
        add('tens', 'each pair closes into 10; the top multiplies: ' + ptop, function () {
          var grs = F3.units.filter(function (o) { return o.grp; });
          var out = all(grs.map(function (o) { return toks(o.grp); }));
          var topOut = pextra ? toks(F3.TL) : [];
          return CC.leave(out.concat(topOut)).then(function () {
            grs.forEach(function (o) { o.grp.classList.remove('g7k-on'); });
            return Promise.all([
              reflow(F3.BL, function () { grs.forEach(function (o) { showEl(o.grp, false); showEl(o.ten.g, true); }); }),
              pextra ? reflow(F3.TL, function () { showEl(F3.tn.g, false); F3.tAdd.forEach(function (a) { showEl(a.x, false); showEl(a.g.g, false); }); showEl(F3.tP.g, true); }) : null
            ]);
          }).then(function () { return fit(F3, true); })
            .then(function () { return write(all(grs.map(function (o) { return o.ten.all; })).concat(pextra ? F3.tP.all : [])); });
        }, true);
        add('as-tenths', 'the bottom multiplies: ' + ptop + '/' + pden, function () {
          var out = toks(F3.BL);
          return CC.leave(out).then(function () {
            return reflow(F3.BL, function () {
              out.forEach(function (t) { t.style.display = 'none'; });
              F3.units.forEach(function (o) { if (o.sep) showEl(o.sep, false); showEl(o.ten ? o.ten.g : o.ga.g, false); });
              showEl(F3.dP.g, true);
            });
          }).then(function () { return write(F3.dP.all); }).then(function () { return fit(F3, true); });
        });
        add('point-in', '"=" and the box: ' + ptop + ' copied in, its point with a 0: ' + ptop + '.0', function () {
          var sf = el('div', 'g7k-op', null); root.insertBefore(sf, root.firstChild); sf.setAttribute('aria-hidden', 'true');
          sf.dataset.hue = 'violet'; sf.dataset.op = 'divide';
          var top = RP.y - 28 - PAD; sf.style.left = (slotX(RP, RP.lo) - PAD) + 'px'; sf.style.top = top + 'px';
          sf.style.width = ((RP.hi - RP.lo) * PITCH + 2 * PAD) + 'px'; sf.style.height = (RP.y + FOOT - top) + 'px'; K.held(sf);
          if (!pextra) { showEl(F3.tn.g, false); showEl(F3.tP.g, true); F3.tP.all.forEach(function (t) { K.release(t); }); }
          return write([eqRT]).then(function () { return CC.fadeIn([sf]); })
            .then(function () { return copyDown(F3.tP, RP, false); })
            .then(function () { var z = zeroAt(RP, 0); RP.ptShown = true; return CC.appear([RP.pt, z]); })
            .then(function () { api.snd('pop'); return K.bounce(RP.pt); });
        }, true);
        add('count-zeros', 'the zeros of ' + pden + ' are counted, right to left: ' + pm, function () {
          var zs = F3.dP.digits.slice(1).reverse(), chain = Promise.resolve();
          zs.forEach(function (d, j) {
            chain = chain.then(function () {
              var b = el('div', 'cc-work-badge', ov, String(j + 1)); K.held(b); anchor(b, d, 'below'); ppills.push(b);
              return digitLight(d, true).then(function () { api.snd('tick'); return CC.appear([b]); }).then(function () { return digitLight(d, false); });
            });
          });
          return chain;
        }, true);
        for (var pk2 = 1; pk2 <= pm; pk2 += 1) {
          (function (k) {
            add('hop-' + k, (k === 1 ? 'the counted pills move over ' + ptop + '.0; ' : '') + 'hop ' + k + ': its pill lit, the point hops one place left', function () {
              if (k === 1) ppills.forEach(function (b) { anchor(b, null); });
              var first = k === 1 ? K.move(ppills, function () {
                ppills.forEach(function (b, j) { b.style.left = (slotX(RP, -(j + 1)) + PITCH / 2 - 12) + 'px'; b.style.top = (RP.y - 28) + 'px'; });
              }) : Promise.resolve();
              var b = ppills[k - 1];
              return first.then(function () { return CC.tint([b], 'gold'); }).then(function () { return guard(RP); })
                .then(function () { return shift(RP, k, { noCount: true }); }).then(function () { return CC.tint([b], null); });
            });
          })(pk2);
        }
        add('land', 'the point lands', function () { return settle(RP); });
        add('tidy', 'zeros and a point that do nothing leave', function () { return tidyRow(RP); });
        add('decimal', 'the decimal goes up into the problem line: ' + pdec, function () {
          return T.marksStay().then(function () { return swap([pq0], PA, []); }).then(function () { return copyUp(RP, PA); })
            .then(function () { fin.el = PA.g; });
        });
      }
      if (!pend) fin.none = true;
    }

    /* the found term keeps the result frame (Action), on the problem line */
    if (!fin.none) add('frame', 'the answer is framed', function () {
      api.snd('solved');
      return Promise.all([].concat(fin.el).map(function (e) { return CC.answerFrame(e); }));
    });

    /* the first frame opens centred and nothing glides after (Canvas 2.5, Layout of a growing board): the whole end
       state is planned now (the problem line at its widest, the card, every row with its surface and counts) */
    (function centre() {
      var left = X0, right = X0 + Math.max.apply(null, widths.concat([0])), top = Y(0) - 32, bottom = Y(0) + LINE_H;
      extents.forEach(function (x) { right = Math.max(right, x); });
      lefts.forEach(function (x) { left = Math.min(left, x); });
      bottoms.forEach(function (y) { bottom = Math.max(bottom, y); });
      tops.forEach(function (y) { top = Math.min(top, y); });
      rows.forEach(function (r) {
        left = Math.min(left, slotX(r, r.lo) - PAD); right = Math.max(right, slotX(r, r.hi) + PAD); bottom = Math.max(bottom, r.y + FOOT);
      });
      var dx = Math.round(host.offsetWidth / 2 - (left + right) / 2), dy = Math.round(host.offsetHeight / 2 - (top + bottom) / 2);
      if (left + dx < 8) dx = 8 - left;
      // canvas-check: allow placed once before the first frame (no motion): the piece's block centred on the board
      root.style.translate = dx + 'px ' + dy + 'px'; ov.style.translate = dx + 'px ' + dy + 'px';
    })();
    return { stages: stages };
  }

  K.define('point-line', {
    title: 'Point line: the point hops',
    what: 'One move per zero; the digits stay, the point hops: left to divide, right to multiply. The number is copied down from the problem line and centred under it, on a surface tinted by the operation; each counted zero lights and takes its count, the point hops one place under a dotted arrow (a light back-step, an eased hop, a small overshoot) and the hop takes its count; zeros come in faint where a place opens, the number settles with a small bounce, and the answer is copied up into the problem line itself, framed.',
    params: params,
    validate: validate,
    presets: [
      { label: 'ST1J1 m8: 12 ÷ 1000', values: { mode: 'divide', number: '12', power: 3 } },
      { label: 'ST1J1 m6: 123 ÷ 10', values: { mode: 'divide', number: '123', power: 1 } },
      { label: 'ST1J1 m8: 4.7 ÷ 1000', values: { mode: 'divide', number: '4.7', power: 3 } },
      { label: '12 ÷ 10000', values: { mode: 'divide', number: '12', power: 4 } },
      { label: 'ST2J3 m2: 4.56 × 100', values: { mode: 'multiply', number: '4.56', power: 2 } },
      { label: 'ST2J3 m4: 2.4 × 1000', values: { mode: 'multiply', number: '2.4', power: 3 } },
      { label: 'ST5J1 m2: 0.2422 × 100', values: { mode: 'multiply', number: '0.2422', power: 2 } },
      { label: 'ST2J3 m6: 5.5 km to m', values: { mode: 'units', number: '5.5', fromUnit: 'km', toUnit: 'm' } },
      { label: 'ST2J3 m6: 68 g to kg', values: { mode: 'units', number: '68', fromUnit: 'g', toUnit: 'kg' } },
      { label: 'ST2J3 m7: 125.5 ml to l', values: { mode: 'units', number: '125.5', fromUnit: 'ml', toUnit: 'l' } },
      { label: 'ST3J3 m7: 4.68 ÷ 0.13', values: { mode: 'clear-divisor', number: '4.68', divisor: '0.13' } },
      { label: 'ST1J1 m11: 25 ÷ ? = 0.025', values: { mode: 'missing-divisor', number: '25', result: '0.025', operation: 'divide' } },
      { label: 'ST1J1 m10: ? ÷ 100 = 2.146', values: { mode: 'missing-number', result: '2.146', power: 2, operation: 'divide' } }
    ],
    create: create
  });
})(window);

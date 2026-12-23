/* long-division-approach-2.js - "Long division approach 2" (Mahesh, 2026-12-08, from Frame 84 and its storyboard 2). Copy law: hyphens only.

   The written division on the left is the long-division board's (4.6.1-local), copied unchanged: the same grid, the
   same column surface, golden surfaces, dotted arrows and answer boxes. The right half is drawn another way:
   - the dividend written out by place over the groups, "1 Thousand + 3 Hundreds + 2 Tens + 5 Ones", in place colours;
   - the place in play gets its surface; with something to share, a pill appears under it, "13 hundreds", and the
     term (and what was carried) collapses into it, the term going grey (storyboard 2, round 3);
   - the pill's counters in a line under it are dealt into a band in each group, the pill counting down as they go;
     what is left stays in the pill, which turns into the next place ("1 hundred" is "10 tens") and rises to stack
     under the next term: "2 Tens + 10 Tens";
   - each group's share is then named in its band, "3 Hundreds", one band per place down the group.
   One line always (finished places shrink); no answer boxes; the sample dialogue along the bottom (round 3).
   Counters only when they are dealt; no tray, no place-name column. Canvas tokens, moves and place colours only. */
(function (w) {
  'use strict';
  var C = w.ContentCanvas, NS = 'http://www.w3.org/2000/svg';
  // place colours, mirrored about the ones, as Frame 77 draws them (Mahesh's review 2026-12-07, round 3; replaces round 1):
  // thousands blue (Canvas blue = #1374c4, Mahesh's anchor #1374C3, round 4), hundreds and hundredths orange, tens and tenths teal, ones pink
  var PV_HUE = { 4: 'grape', 3: 'blue', 2: 'orange', 1: 'teal', 0: 'pink', '-1': 'teal', '-2': 'orange', '-3': 'blue' };  // places past these: plain ink (Canvas has no hue for them)
  var NAME = { 4: 'ten-thousands', 3: 'thousands', 2: 'hundreds', 1: 'tens', 0: 'ones', '-1': 'tenths', '-2': 'hundredths',
    '-3': 'thousandths', '-4': 'ten-thousandths' };
  var MAX_GROUPS = 12, BOARD_W = 924, BOARD_H = 519.75;

  var params = {
    dividend: { type: 'decimal', default: '1325', label: 'the number divided (dividend)' },
    divisor: { type: 'integer', min: 1, max: 999, default: 4, label: 'the divisor (a counting number; clear a decimal divisor first with the point line)' },
    view: { type: 'enum', values: ['sharing', 'remainders', 'written only'], default: 'sharing', label: 'the right half shows' },
    stop: { type: 'enum', values: ['end', 'places', 'repeat'], default: 'end', label: 'divide until' },
    places: { type: 'integer', min: 1, max: 8, default: 3, label: 'places after the point', when: function (v) { return v.stop === 'places'; } },
    check: { type: 'bool', default: false, label: 'check by the fraction route at the end (not in the v4 prototype)', when: function (v) { return v.stop === 'end'; } },
    pace: { type: 'enum', values: ['quicker after the first place', 'steady'], default: 'quicker after the first place', label: 'pace: once the first place is understood, the rest can go quicker' },
    pauseEach: { type: 'bool', default: false, label: 'stop after every place' },
    pauseThousandths: { type: 'bool', default: false, label: 'stop when the thousandths begin' },
    dialogue: { type: 'bool', default: true, label: 'the sample dialogue at the bottom of the board (storyboard 2)' },
    state: { type: 'enum', values: ['default', 'emphasis', 'muted', 'disabled'], default: 'default', label: 'the board state, set by the applet (the piece never judges)' }
  };

  var presets = [
    { label: 'ST3J2 m2: 1325 ÷ 4 (Frame 84)', values: { dividend: '1325', divisor: 4, view: 'sharing' } },
    { label: 'ST3J2 m1: 1324 ÷ 4', values: { dividend: '1324', divisor: 4, view: 'sharing' } },
    { label: 'ST3J2 m4: 237 ÷ 8', values: { dividend: '237', divisor: 8, view: 'sharing', pauseThousandths: true } },
    { label: 'ST3J2 m5: 4 ÷ 5', values: { dividend: '4', divisor: 5, view: 'sharing' } },
    { label: 'ST3J3 m2: 9.5 ÷ 4', values: { dividend: '9.5', divisor: 4, view: 'sharing' } },
    { label: 'ST3J3 m3: 0.06 ÷ 5', values: { dividend: '0.06', divisor: 5, view: 'sharing' } },
    { label: 'ST4J1 m2: 10 ÷ 3, to 2 places', values: { dividend: '10', divisor: 3, view: 'sharing', stop: 'places', places: 2 } }
  ];

  function withDefaults(values) {
    var v = {};
    Object.keys(params).forEach(function (k) { v[k] = values && values[k] !== undefined ? values[k] : params[k].default; });
    v.divisor = +v.divisor;
    return v;
  }

  /* the division worked out in full before anything is drawn */
  function plan(v) {
    var s = String(v.dividend).trim(), parts = s.split('.'), a = parts[0].replace(/^0+(?=\d)/, '') || '0', f = parts[1] || '';
    var D = (a + f).split('').map(Number), ip = a.length, d = v.divisor;
    var steps = [], r = 0, started = false, seen = {}, repeat = null, c = 0, CAP = 12;
    for (;;) {
      var place = ip - 1 - c, added = c >= D.length, dig = added ? 0 : D[c], carried = r, working = r * 10 + dig;
      var q = Math.floor(working / d);
      r = working - q * d;
      var write = q > 0 || started || place <= 0;
      if (write) started = true;
      steps.push({ i: steps.length, c: c, place: place, dig: dig, added: added, carried: carried, working: working, q: q, r: r, write: write });
      if (c >= D.length - 1 && place <= 0) {
        if (r === 0) break;
        if (v.stop === 'places' && -place >= v.places) break;
        if (v.stop === 'repeat') { if (seen[r] !== undefined) { repeat = { from: seen[r], to: steps.length - 1 }; break; } seen[r] = steps.length - 1; }
        if (-place >= CAP) break;
      }
      c++;
    }
    var last = steps[steps.length - 1];
    return { a: a, f: f, D: D, ip: ip, d: d, steps: steps, repeat: repeat, last: last, decimals: last.place < 0 || f.length > 0,
      cols: Math.max(D.length, last.c + 1) };
  }

  function node(parent, name, attrs, text) { var n = C.svgNode(name, attrs || {}, text); if (parent) parent.appendChild(n); return n; }
  function hide(el) { el.setAttribute('hidden', ''); return el; }
  function place2name(p) { return NAME[p] || ('place ' + p); }
  function digitsOf(n) { return String(n).split(''); }

  function create(board, values) {
    var v = withDefaults(values), P = plan(v);
    var sharing = v.view === 'sharing' && v.divisor <= MAX_GROUPS;
    var host = board, svg = node(null, 'svg', { viewBox: '0 0 ' + BOARD_W + ' ' + BOARD_H, class: 'cc-figure ld-board', role: 'img',
      'data-cc-kind': 'figure', 'data-cc-hues': 'place-value', 'data-focal': '',
      'aria-label': 'long division ' + v.dividend + ' ÷ ' + v.divisor });
    host.appendChild(svg);
    if (v.state && v.state !== 'default') C.setState(svg, v.state, { sound: false });
    var L = { band: node(svg, 'g'), work: node(svg, 'g', { class: 'ld-work' }), panel: node(svg, 'g', { class: 'ld-panel' }) };

    /* ---------- the written half: a grid planned for the rows it needs (ask 1, U11) ---------- */
    var qSteps = P.steps.filter(function (s) { return s.q > 0; });
    var rowsNeeded = 2 + qSteps.length * 2;
    var left = 36, right = sharing ? 452 : BOARD_W - 300, top = 0;
    var probe = node(svg, 'text', { class: 'ld-t ld-t-title', x: 0, y: -100 }, '1325 ÷ 4');
    var statementH = probe.getBBox().height; probe.remove();
    // a block gap under the question line before the written division and the panel (round 5)
    var gridTop = 24 + statementH + C.token(svg, '--cc-gap-inner') + C.token(svg, '--cc-gap-block');
    // round 3: the sample dialogue sits along the bottom of the board, two lines at most; the work above makes room for it
    var dlgFs = C.token(svg, '--cc-label'), dlgLH = dlgFs * 1.35, DLG = v.dialogue ? 2 * dlgLH + 14 : 0;
    var avail = BOARD_H - DLG - gridTop - C.token(svg, '--cc-gap-block');
    var body = C.token(svg, '--cc-body-size');
    var ladder = [
      { pitch: C.token(svg, '--cc-work-pitch-compact'), size: 'title' },
      { pitch: C.token(svg, '--cc-work-pitch-table'), size: 'body' },
      { pitch: Math.round(body * 1.4), size: 'body' },
      { pitch: Math.round(body * 1.3), size: 'body' }   // round 5: keeps 1325 / 4 whole under the gap below the question
    ];
    var G = ladder[ladder.length - 1], scrolls = true;
    for (var li = 0; li < ladder.length; li++) if (ladder[li].pitch * rowsNeeded <= avail) { G = ladder[li]; scrolls = false; break; }
    var pitch = G.pitch, sizeCls = 'ld-t ld-t-' + G.size;
    var m = node(svg, 'text', { class: sizeCls, x: 0, y: -100 }, '0');
    var cw = m.getBBox().width + 2 * C.token(svg, '--cc-work-tight') + 1.5 * C.token(svg, '--cc-gap-tight'); m.remove();
    var dlen = String(v.divisor).length, base = dlen + 1;
    function colOf(c) { return base + c; }
    var ncols = base + P.cols;
    // round 4 (balance): on the sharing view the written division and the panel stand as one block, centred on the board,
    // a fixed gap between them, so the margins either side match
    var PANW = 440, LGAP = 44, ldW = ncols * cw, compX = left, compW = right - left;
    if (sharing) { compW = ldW + LGAP + PANW; compX = Math.max(24, (BOARD_W - compW) / 2); }
    // round 6 (balance by what is on the board): with no sharing panel (sharing unticked, or the remainders and written
    // only views) the written division is the whole block, centred on the board, its question and answer over it
    else { compW = ldW; compX = Math.max(left, (BOARD_W - ldW) / 2); }
    var PX = Math.min(BOARD_W - 24 - PANW, compX + ldW + LGAP);
    var x0 = compX + cw / 2;
    function cx(col) { return x0 + col * cw; }
    var visibleRows = Math.floor(avail / pitch);
    // round 4: no step is hidden. Rows keep the full pitch while they fit; when they cannot, the earlier steps take a
    // smaller pitch (and a smaller size with it), the current step and the line it works on staying full
    var rowP = {};
    function rp(r) { return rowP[r] || pitch; }
    function rowTop(r) { var y = gridTop; for (var k = 0; k < r; k++) y += rp(k); return y; }
    function ry(row) { return rowTop(row) + rp(row) * 0.72; }
    function rowBottom(r) { return Math.min(gridTop + avail, rowTop(r) + rp(r)); }
    function placeOfCol(col) { return col < base ? null : P.ip - 1 - (col - base); }
    function pointX() { return cx(colOf(P.ip - 1)) + cw / 2; }
    function token(parent, col, row, ch, o) {
      o = o || {};
      var p = o.place !== undefined ? o.place : (/\d/.test(ch) ? placeOfCol(col) : null);
      var a = { class: sizeCls + (o.faint ? ' ld-faint' : ''), x: o.x !== undefined ? o.x : cx(col), y: ry(row), 'text-anchor': 'middle', 'data-cc-kind': 'text' };
      if (p !== null && p !== undefined && PV_HUE[p] && !o.plain) a['data-hue'] = PV_HUE[p];
      var t = node(parent, 'text', a, ch);
      return t;
    }

    // the statement (the question line, pinned: U2)
    var stmt = node(L.work, 'text', { class: 'ld-t ld-t-title', x: left, y: 24 + statementH * 0.8, 'data-cc-kind': 'text' });
    var stmtQ = node(stmt, 'tspan', {}, P.a + (P.f ? '.' + P.f : '') + ' ÷ ' + v.divisor);
    // the question stands at the top, centred over the written division and the panel's names (round 5)
    var QX = compX + compW / 2; stmt.setAttribute('x', QX - stmt.getBBox().width / 2);   // round 4: over the block's centre
    hide(stmt);
    var stmtA = hide(node(L.work, 'text', { class: 'ld-t ld-t-title', y: 24 + statementH * 0.8, 'data-cc-kind': 'text' }));

    // quotient row (row 0) and divisor ) dividend row (row 1): pinned header
    var head = node(L.work, 'g'), rowsG = node(L.work, 'g');
    var dividendCells = [], divisorCells = [], dPoint = null, dZeros = {};
    String(v.divisor).split('').forEach(function (ch, i) { divisorCells.push(hide(token(head, i, 1, ch, { plain: true }))); });
    var bx0 = cx(base - 1);
    var bracket = hide(node(head, 'path', { class: 'ld-rule', d: 'M' + (bx0 - cw * 0.15) + ' ' + (ry(1) + pitch * 0.18) +
      ' Q' + (bx0 + cw * 0.3) + ' ' + (ry(1) - pitch * 0.35) + ' ' + (bx0 - cw * 0.15) + ' ' + (ry(1) - pitch * 0.82) +
      ' L' + (cx(ncols - 1) + cw * 0.5) + ' ' + (ry(1) - pitch * 0.82) }));
    for (var c = 0; c < P.D.length; c++) dividendCells.push(hide(token(head, colOf(c), 1, String(P.D[c]))));
    if (P.decimals) {
      dPoint = hide(token(head, 0, 1, '.', { plain: true, x: pointX() }));
      for (c = P.D.length; c < P.cols; c++) dZeros[c] = hide(token(head, colOf(c), 1, '0'));
    }

    /* ---------- the expanded-form panel (approach 2, Frame 84) ---------- */
    // the dividend written out by place ("1 Thousand + 3 Hundreds + 2 Tens + 5 Ones") over the groups; the place in
    // play gets its surface, what was carried stacks under its digit, the counters come only to be dealt, and each
    // group's share settles as a named band ("3 Hundreds") down the group
    var S = null;
    if (sharing) S = buildPanel();
    function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function termName(n, p) { var nm = cap(place2name(p)); return n === 1 ? nm.replace(/s$/, '') : nm; }
    function textW(str, size) {
      var t = node(svg, 'text', { class: 'ld-t ld-t-label ld-caption', x: 0, y: -100, style: 'font-size:' + size + 'px' }, str);
      var wd = t.getBBox().width; t.remove(); return wd;
    }
    function buildPanel() {
      var px = PX, rightX = PX + PANW, panW = rightX - px, midX = px + panW / 2, gap = C.token(svg, '--cc-gap-tight') * 1.5;
      var label = C.token(svg, '--cc-label');
      var places = []; for (var p = P.ip - 1; p >= P.last.place; p--) places.push(p);
      function digitAt(q) { var k = P.ip - 1 - q; return k >= 0 && k < P.D.length ? P.D[k] : 0; }
      var shownAtStart = function (q) { return q >= -P.f.length; };
      // round 3: one line always; when it cannot hold every term, the finished (grey) places shrink first, then all (layXf)
      var opW = textW('+', label) + C.token(svg, '--cc-gap-tight'), fs = label, split = places.length;
      (function () {
        var ws = places.map(function (q) { return textW(digitAt(q) + ' ' + termName(digitAt(q), q), label); });
        var worst = ws.reduce(function (t, wd, i) { var s2 = i === ws.length - 1 ? 12 : 10; return t + (wd + 12) * s2 / label + (i ? opW * s2 / label : 0); }, 0);
        if (worst > panW) throw new Error('The sharing panel cannot write ' + places.length + ' places in one line; use the written only view');
      })();
      var lh = fs * 1.2, xfY = gridTop + lh + fs * 0.35, rowGap = 2 * lh + fs * 1.35 + 6, rowYs = [xfY, xfY + rowGap];
      var g = node(L.panel, 'g', { class: 'ld-share ld2-panel' });
      var xf = node(g, 'g', { class: 'ld2-xf' });
      var terms = {}, order = [];
      places.forEach(function (q, i) {
        var hueA = function (cls) { var a = { class: 'ld-t ld-t-label ld-caption ' + cls, 'text-anchor': 'middle', y: xfY, style: 'font-size:' + fs + 'px' }; if (PV_HUE[q]) a['data-hue'] = PV_HUE[q]; return a; };
        var plus = i ? hide(node(xf, 'text', { class: 'ld-t ld-t-label ld-caption ld2-op', 'text-anchor': 'middle', y: xfY, style: 'font-size:' + fs + 'px' }, '+')) : null;
        var pill = hide(node(xf, 'rect', { class: 'ld-band ld2-pill', rx: 6 }));
        var pill2 = hide(node(xf, 'rect', { class: 'ld-band ld2-pill', rx: 6 }));   // storyboard 2: the carried amount in its own surface
        if (PV_HUE[q]) { pill.dataset.hue = PV_HUE[q]; pill2.dataset.hue = PV_HUE[q]; }
        var str = digitAt(q) + ' ' + termName(digitAt(q), q);
        var T = { q: q, d: digitAt(q), plus: plus, pill: pill, pill2: pill2, t1: hide(node(xf, 'text', hueA('ld2-t1'), str)), op: hide(node(xf, 'text', hueA('ld2-t1'), '+')),
          t2: hide(node(xf, 'text', hueA('ld2-t1'), '')), w1: textW(str, fs), w2: 0, stacked: false, shown: shownAtStart(q), row: 0 };
        if (T.row) [T.t1, T.op, T.t2].concat(plus ? [plus] : []).forEach(function (e) { e.setAttribute('y', rowYs[1]); });
        terms[q] = T; order.push(T);
      });
      // storyboard 2: the amount in hand is a pill under the term in play ("13 hundreds"), its counters in a line under it;
      // the pill sits under the first line of the written-out form, or under the second line once that line is in use
      var wYs = [rowYs[0] + lh + fs * 0.6 + gap + label, rowYs[0] + lh + fs * 0.6 + gap + label];
      var capY = wYs[0];
      var wRect = hide(node(g, 'rect', { class: 'ld-band ld2-pill ld2-wpill', rx: 6 }));
      var wText = hide(node(g, 'text', { class: 'ld-t ld-t-label ld-caption ld2-t1 ld2-w', x: midX, y: capY, 'text-anchor': 'middle' }, ''));
      // one counter size: the largest pile in at most three lines across the panel, and a share of five in a group's line
      var groups = v.divisor, gc = groups <= 6 ? groups : Math.ceil(groups / 2), gr = Math.ceil(groups / gc);
      var gw = (panW - gap * (gc - 1)) / gc;
      var maxPile = Math.max.apply(null, P.steps.map(function (s) { return s.q > 0 ? s.working : 0; }).concat([1]));
      var maxShare = Math.max.apply(null, P.steps.map(function (s) { return s.q; }).concat([1]));
      // storyboard 2: the pile's lines (three at most) take height from the groups, so the counters are as big as the groups
      // still allow: the largest size, from 7 down, at which the pile and every place's band fit
      var inset = gw >= 80 ? 8 : 6;   // round 4: the bands' side room inside a group, less in narrow groups
      function fit(R, bgap, pad) {
        var step = R * 2.5, maxLines = Math.ceil(maxPile / Math.max(1, Math.floor(panW / step)));
        if (maxLines > 3) return { err: 'The sharing panel cannot show ' + maxPile + ' counters at once; use the written only view' };
        var capMid = capY - label * 0.35;
        var gy = capY + label * 0.4 + gap * 0.5 + maxLines * step + gap * 0.75;
        var gh = (BOARD_H - DLG - 16 - gy - gap * (gr - 1)) / gr;
        // the bands down a group: one per written place; the band being dealt holds its counters, five to a line
        var written = P.steps.filter(function (s) { return s.write; });
        var longest = Math.max.apply(null, written.map(function (s) { return textW(s.q + ' ' + termName(s.q, s.place), label); }).concat([1]));
        var bfs = Math.min(label, label * (gw - 2 * inset - 4) / longest), two = false;
        if (bfs < 11) {   // narrow groups: the count over the place's name
          var longName = Math.max.apply(null, written.map(function (s) { return textW(termName(s.q, s.place), label); }).concat([1]));
          bfs = Math.min(label, label * (gw - 2 * inset - 2) / longName); two = true;
        }
        // the band pitch the group's height allows: names shrink (not below 9px) only when every place cannot fit
        var cst = R * 2.4, k2 = two ? 2.5 : 1.35;
        var lbFit = Infinity;
        written.forEach(function (s, j) {
          var cb = Math.ceil(s.q / 5) * cst + 6, room = gh - 2 * pad - j * bgap;
          lbFit = Math.min(lbFit, j ? (room - cb) / j : room, (room) / (j + 1));
        });
        bfs = Math.min(bfs, lbFit / k2);
        var lb = Math.max(bfs * k2, 2 * R + 6);
        var tooTall = written.some(function (s, j) { return pad + j * (lb + bgap) + Math.max(lb, Math.ceil(s.q / 5) * cst + 6) + pad > gh + 0.5; });
        if (tooTall || bfs < 9) return { err: 'The sharing panel cannot fit ' + written.length + ' places for ' + groups + ' groups; use the written only view' };
        return { R: R, step: step, capMid: capMid, gy: gy, gh: gh, bfs: bfs, two: two, bgap: bgap, pad: pad, cst: cst, lb: lb };
      }
      var F = null, rTop = Math.min(7, (gw - 2 * inset) / (Math.min(5, maxShare) * 2.4));
      // round 3: a comfortable gap between the bands down a group (8), narrower only when the group cannot hold them
      // round 4: 8 above and below the bands inside a group, 6 when the group cannot hold them
      [8, 6].forEach(function (pd) { [8, 6, 4, 3].forEach(function (bg) { for (var tryR = rTop; tryR >= 2.5 && !(F && !F.err); tryR -= 0.25) F = fit(tryR, bg, pd); }); });
      if (!F) F = { err: 'The sharing panel cannot show ' + maxPile + ' counters at once; use the written only view' };
      if (F.err) throw new Error(F.err);
      var R = F.R, step = F.step, capMid = F.capMid, gy = F.gy, gh = F.gh, bfs = F.bfs, two = F.two, bgap = F.bgap, pad = F.pad, cst = F.cst, lb = F.lb;
      var boxes = [], groupRects = [];
      for (var k = 0; k < groups; k++) {
        var bx = px + (k % gc) * (gw + gap), by = gy + Math.floor(k / gc) * (gh + gap);
        boxes.push({ x: bx, y: by });
        groupRects.push(hide(node(g, 'rect', { class: 'ld-group', x: bx, y: by, width: gw, height: gh, rx: C.token(svg, '--cc-r-shape') * 0.6 })));
      }
      return { g: g, R: R, step: step, fs: fs, lh: lh, xfY: xfY, opW: opW, midX: midX, panW: panW, gap: gap, terms: terms, order: order,
        wRect: wRect, wText: wText, wYs: wYs, wX: midX, wRow: 0, label: label, capY: capY, capMid: capMid, boxes: boxes, gw: gw, inset: inset, groupRects: groupRects, lb: lb, bfs: bfs, two: two, bgap: bgap, pad: pad, cst: cst, rowYs: rowYs,
        slot: 0, bands: [], pile: [], layer: node(g, 'g') };
    }
    // the expanded form laid out in one line, centred; when it is too long the finished places shrink, then all (round 3)
    function layXf() {
      var vis = S.order.filter(function (T) { return T.shown; }); if (!vis.length) return;
      var fs = S.fs, y = S.rowYs[0];
      var done = function (T) { return T.t1.classList.contains('ld-grey') && !T.stacked; };
      var wOf = function (T, sz) { return Math.max(T.w1, T.stacked ? T.w2 : 0) * sz / fs + (done(T) ? 4 : 12); };   // a grey term has no surface, so little side room
      var total = function (sd, sa) { var t = 0; vis.forEach(function (T, i) { var sz = done(T) ? sd : sa; t += wOf(T, sz) + (i ? S.opW * sz / fs : 0); }); return t; };
      var sa = fs, sd = fs;
      // finished places to 12px first, then the place in play to 13px, then both down to 10px
      while (sd > 12 && total(sd, sa) > S.panW) sd -= 0.5;
      while (sa > 13 && total(sd, sa) > S.panW) sa -= 0.5;
      while (sd > 10 && total(sd, sa) > S.panW) sd -= 0.5;
      while (sa > 10 && total(sd, sa) > S.panW) { sa -= 0.5; sd = Math.min(sd, sa); }
      var x = S.midX - total(sd, sa) / 2;
      vis.forEach(function (T, i) {
        var sz = done(T) ? sd : sa, k = sz / fs, lh = sz * 1.2, wd = wOf(T, sz);
        if (T.plus && i) { T.plus.style.fontSize = sz + 'px'; T.plus.setAttribute('x', x + S.opW * k / 2); T.plus.setAttribute('y', y); x += S.opW * k; }
        var c = x + wd / 2;
        [T.t1, T.op, T.t2].forEach(function (t) { t.setAttribute('x', c); t.style.fontSize = sz + 'px'; });
        T.t1.setAttribute('y', T.stacked ? y - lh : y); T.op.setAttribute('y', y); T.t2.setAttribute('y', y + lh);
        T.cx = c; T.bot = (T.stacked ? y + lh : y) + sz * 0.4; T.sz = sz;
        // a term stacked with what was carried: each number in its own surface, the "+" between (storyboard 2, frame 8)
        var pw1 = T.stacked ? T.w1 * k + 12 : Math.max(T.w1, T.stacked ? T.w2 : 0) * k + 12, ty1 = T.stacked ? y - lh : y;
        T.pill.setAttribute('x', c - pw1 / 2); T.pill.setAttribute('y', ty1 - sz * 0.95); T.pill.setAttribute('width', pw1); T.pill.setAttribute('height', sz * 1.35);
        T.pill2.setAttribute('x', c - (T.w2 * k + 12) / 2); T.pill2.setAttribute('y', y + lh - sz * 0.95); T.pill2.setAttribute('width', T.w2 * k + 12); T.pill2.setAttribute('height', sz * 1.35);
        x += wd;
      });
    }
    function xfEls() { var out = []; S.order.forEach(function (T) { if (T.plus) out.push(T.plus); out.push(T.pill, T.pill2, T.t1, T.op, T.t2); }); return out; }
    function relayXf() { return C.glide(xfEls().filter(function (e) { return !e.hasAttribute('hidden'); }), layXf); }
    function greyTerm(T) { [T.t1, T.op, T.t2].forEach(function (e) { if (e.hasAttribute('data-hue')) e.removeAttribute('data-hue'); e.classList.add('ld-grey'); }); hide(T.pill); hide(T.pill2); }
    // counters: hollow after the point, as on the first approach
    function counter(p) { var e = node(S.layer, 'circle', { class: 'ld-chip' + (p < 0 ? ' ld-chip-hollow' : ''), cx: 0, cy: 0, r: S.R }); if (PV_HUE[p]) e.dataset.hue = PV_HUE[p]; return hide(e); }
    function chips(n, p) { var out = []; for (var k = 0; k < n; k++) out.push(counter(p)); return out; }
    function moveTo(el, pos) { el.setAttribute('cx', pos.x); el.setAttribute('cy', pos.y); }
    function fmt(n, p) { var nm = place2name(p); if (n === 1) return '1 ' + nm.replace(/s$/, ''); return n + ' ' + nm; }
    /* ---------- storyboard 2: the amount in hand, a pill under the term in play ---------- */
    function clampX(x, wd) { var lo = S.midX - S.panW / 2 + wd / 2, hi = S.midX + S.panW / 2 - wd / 2; return Math.max(lo, Math.min(hi, x)); }
    function wRowNow() { return 0; }   // round 3: one line, so the pill has one height
    // the pill, and its counters in lines under it, centred under the term (inside the panel)
    function layW() {
      var str = S.wText.textContent, wd = textW(str, S.label) + 16, x = clampX(S.wX, wd), y = S.wYs[S.wRow];
      S.wText.setAttribute('x', x); S.wText.setAttribute('y', y);
      S.wRect.setAttribute('x', x - wd / 2); S.wRect.setAttribute('y', y - S.label * 0.95); S.wRect.setAttribute('width', wd); S.wRect.setAttribute('height', S.label * 1.35);
      var n = S.pile.length; if (!n) return;
      var per = Math.max(1, Math.floor(S.panW / S.step)), lines = Math.ceil(n / per);
      S.pile.forEach(function (e, k) {
        var ln = Math.floor(k / per), inLn = Math.min(per, n - ln * per), cx0 = clampX(S.wX, inLn * S.step);
        moveTo(e, { x: cx0 + ((k % per) - (inLn - 1) / 2) * S.step, y: y + S.label * 0.4 + S.gap * 0.75 + S.step / 2 + ln * S.step });
      });
    }
    function wEls() { return [S.wRect, S.wText].concat(S.pile.filter(function (e) { return !e.hasAttribute('hidden'); })); }
    function wShown() { return !S.wText.hasAttribute('hidden'); }
    // the pill's words and colour, at once (the live count while the counters are dealt)
    function wSet(n, p) {
      S.wText.textContent = fmt(n, p);
      [S.wText, S.wRect].forEach(function (e) { if (PV_HUE[p]) e.dataset.hue = PV_HUE[p]; else delete e.dataset.hue; });
      layW();
    }
    function wShow(n, p, T) { S.wX = T.cx; S.wRow = wRowNow(T); wSet(n, p); return C.fadeIn([S.wRect, S.wText]); }
    // the pill turns into another name for the same amount ("1 hundred" becomes "10 tens")
    function wSwap(n, p) { return C.leave([S.wText]).then(function () { wSet(n, p); return Promise.all([hueTint([S.wRect], PV_HUE[p]), C.fadeIn([S.wText])]); }); }
    function wMove(T) { return C.glide(wEls(), function () { if (T) S.wX = T.cx; S.wRow = wRowNow(T); layW(); }); }
    function wHide() { return wShown() ? C.leave([S.wRect, S.wText]) : Promise.resolve(); }
    // round 3: the amount in hand is pointed out by growing it a little and back, twice (not a gold surface);
    // a kit move, as Canvas has none (listed for the Canvas team)
    function grow(els) {
      if (reducedMotion) return Promise.resolve();
      var d = C.token(svg, '--cc-pulse') / 2;
      return Promise.all(els.map(function (e) {
        e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
        return e.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: d, iterations: 2, easing: 'ease-in-out' }).finished.then(function () {}, function () {});
      }));
    }
    // a band down every group for a place; it holds the counters dealt, then the share's name
    function bandsFor(p, n) {
      var y = S.pad + S.slot * (S.lb + S.bgap), h = Math.max(S.lb, Math.ceil(n / 5) * S.cst + 6), set = [];
      S.boxes.forEach(function (b, gi) {
        var r = hide(node(S.g, 'rect', { class: 'ld-band ld2-gband', x: b.x + S.inset, y: b.y + y, width: S.gw - 2 * S.inset, height: h, rx: Math.min(8, S.lb / 2) }));
        if (PV_HUE[p]) r.dataset.hue = PV_HUE[p];
        S.g.insertBefore(r, S.layer);
        set.push({ rect: r, x: b.x, y: b.y + y, gi: gi });
      });
      S.slot += 1; S.bands.push(set);
      return set;
    }
    function slotIn(band, k, n) {
      var col = k % 5, row = Math.floor(k / 5), inRow = Math.min(5, n - row * 5);
      return { x: band.x + S.gw / 2 + (col - (inRow - 1) / 2) * S.cst, y: band.y + 3 + S.cst / 2 + row * S.cst };
    }
    function bandName(set, q, p) {
      return set.map(function (b) {
        var a = { class: 'ld-t ld-t-label ld-caption ld2-gname', x: b.x + S.gw / 2, y: b.y + S.lb / 2 + S.bfs * (S.two ? -0.25 : 0.35), 'text-anchor': 'middle', style: 'font-size:' + S.bfs + 'px' };
        if (PV_HUE[p]) a['data-hue'] = PV_HUE[p];
        var t = hide(node(S.g, 'text', a, S.two ? '' : q + ' ' + termName(q, p)));
        if (S.two) { node(t, 'tspan', { x: a.x }, String(q)); node(t, 'tspan', { x: a.x, dy: S.bfs * 1.15 }, termName(q, p)); }
        return t;
      });
    }

    /* ---------- the tint on the place being dealt, in both halves ---------- */
    var colBand = hide(node(L.band, 'rect', { class: 'ld-band', x: 0, y: gridTop, width: cw, height: 2 * pitch, rx: C.token(svg, '--cc-r-shape') * 0.4 }));
    function later(ms) { return new Promise(function (r) { (w.AppAPI && w.AppAPI.later ? w.AppAPI.later : setTimeout)(r, ms); }); }
    var reducedMotion = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Canvas's tint, but for any Canvas hue: its tint refuses blue, the thousands' colour (round 4)
    function hueTint(els, hue) { els.forEach(function (x) { if (hue) x.dataset.hue = hue; else delete x.dataset.hue; }); return later(reducedMotion ? 0 : C.token(svg, '--cc-enter')); }
    // a ring round the number in hand (a digit or a counter), in its place colour; it goes at the next stage (round 4)
    var rings = [];
    function ring(els, hue) {
      var pad = 3, made = [], runs = [];
      els.filter(function (e) { return e && !e.hasAttribute('hidden'); }).forEach(function (e) {
        if (e.tagName === 'circle') {
          var c = C.svgNode('circle', { class: 'ld-ring', cx: e.getAttribute('cx'), cy: e.getAttribute('cy'), r: +e.getAttribute('r') + pad + 1 });
          e.parentNode.insertBefore(c, e); made.push(hide(c)); return;
        }
        // round 7: digits side by side in one row share one golden surface
        var b = e.getBBox(), run = runs.filter(function (u) { return u.parent === e.parentNode && Math.abs(u.cy - (b.y + b.height / 2)) < 2 &&
          b.x - (u.x + u.w) < cw * 0.75 && u.x - (b.x + b.width) < cw * 0.75; })[0];
        if (run) { var x2 = Math.max(run.x + run.w, b.x + b.width), y2 = Math.max(run.y + run.h, b.y + b.height);
          run.x = Math.min(run.x, b.x); run.y = Math.min(run.y, b.y); run.w = x2 - run.x; run.h = y2 - run.y; run.els.push(e); }
        else runs.push({ parent: e.parentNode, x: b.x, y: b.y, w: b.width, h: b.height, cy: b.y + b.height / 2, els: [e] });
      });
      runs.forEach(function (u) {
        var r = C.svgNode('rect', { class: 'ld-ring', x: u.x - pad, y: u.y - pad, width: u.w + 2 * pad, height: u.h + 2 * pad, rx: 4 });
        var first = u.els.reduce(function (f, e) { return f.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING ? e : f; });
        u.parent.insertBefore(r, first);   // a golden surface behind the numbers in hand (round 5), not a ring round them
        made.push(hide(r));
      });
      rings = rings.concat(made);
      return made.length ? C.fadeIn(made) : Promise.resolve();
    }
    // round 6: a light dotted arrow down the column as a digit comes down; it goes at the next stage with the gold surfaces
    function downArrow(x, y1, y2, hue) {
      if (y2 - y1 < 6) return Promise.resolve();
      var a = hide(node(L.work, 'g', { class: 'ld-down' }));
      node(a, 'path', { class: 'ld-down-shaft', d: 'M' + x + ' ' + y1 + ' L' + x + ' ' + (y2 - 3) });
      node(a, 'path', { class: 'ld-down-head', d: 'M' + (x - 4.5) + ' ' + (y2 - 6) + ' L' + x + ' ' + y2 + ' L' + (x + 4.5) + ' ' + (y2 - 6) });
      if (hue) a.dataset.hue = hue;
      rings.push(a);
      return C.fadeIn([a]);
    }
    function clearRings() { rings.forEach(function (r) { r.remove(); }); rings = []; }
    // round 6: an empty white surface in the quotient row for each column the answer uses; each digit is written onto its own
    var qRowBoxes = [];
    // round 3: "Remove it completely": no answer boxes on this piece
    if (false) for (var qc = base; qc < ncols; qc++) qRowBoxes.push(hide(C.svgNode('rect', { class: 'ld-group ld-qcard', x: cx(qc) - cw * 0.4, y: ry(0) - pitch * 0.62,
      width: cw * 0.8, height: pitch * 0.78, rx: C.token(svg, '--cc-r-shape') * 0.4 })));
    // round 7: above the column's surface, so the highlighted column still shows its empty box
    var qAnchor = colBand.nextSibling; qRowBoxes.forEach(function (b) { L.band.insertBefore(b, qAnchor); });
    function tintPlace(p, rows) {
      var col = null;
      for (var cc = 0; cc < ncols; cc++) if (placeOfCol(cc) === p) col = cc;
      var els = [];
      if (col !== null) { colBand.setAttribute('x', cx(col) - cw / 2); colBand.setAttribute('height', rowBottom(rows - 1) - gridTop); colBand.removeAttribute('hidden'); els.push(colBand); }
      var show = [];
      if (S) {
        // the place in play gets its surface in the expanded form; the places before it are done and go grey
        S.order.forEach(function (T) { if (T.q > p) greyTerm(T); else if (T.q !== p) hide(T.pill); });
        var T = S.terms[p];
        if (T && T.pill.hasAttribute('hidden')) show.push(T.pill);
      }
      return Promise.all([els.length ? hueTint(els, PV_HUE[p]) : null, show.length ? C.fadeIn(show) : null]);
    }

    /* ---------- rows below the header: all of them stay on the board (round 4) ---------- */
    var nextRow = 2, rowEls = [], working = null, shift = 0;
    // every working row in place: its baseline from the rows above, its digits at the row's size, its rule under it
    function applyRows() {
      rowEls.forEach(function (gs, k) {
        var r = 2 + k, sc = Math.max(0.5, Math.min(1, rp(r) / pitch));
        gs.forEach(function (g) {
          [].forEach.call(g.querySelectorAll('text'), function (t) {
            if (!t.dataset.fs0) t.dataset.fs0 = parseFloat(getComputedStyle(t).fontSize);
            t.style.fontSize = sc < 1 ? (t.dataset.fs0 * sc) + 'px' : '';
            t.setAttribute('y', ry(r));
          });
          [].forEach.call(g.querySelectorAll('line'), function (ln) { var y = ry(r) + rp(r) * 0.24; ln.setAttribute('y1', y); ln.setAttribute('y2', y); });
        });
      });
      if (working && !colBand.hasAttribute('hidden')) colBand.setAttribute('height', rowBottom(working.row) - gridTop);
    }
    // make room for a step's two rows: when they would fall below the work's room, the rows before the line being
    // worked on share what is left, at one smaller pitch; the header, that line and the step's rows stay full
    function ensure(row) {
      var last = row % 2 === 0 ? row + 1 : row;
      if (rowTop(last) + pitch <= gridTop + avail + 0.5) return Promise.resolve(row);
      var n = last - 4;   // rows 2 .. last - 3
      if (n <= 0) return Promise.resolve(row);
      var ps = Math.min(pitch, (avail - 5 * pitch) / n);
      for (var k = 2; k <= last; k++) { if (k <= last - 3) rowP[k] = ps; else delete rowP[k]; }
      var items = [];
      rowEls.forEach(function (gs) { gs.forEach(function (g) { [].forEach.call(g.querySelectorAll('text,line'), function (e) { if (!e.hasAttribute('hidden')) items.push(e); }); }); });
      return C.glide(items, applyRows).then(function () { return row; });
    }

    /* ---------- the stages, Devjyoti's names kept ---------- */
    // copies of the sources travel to the result and merge into it; the sources stay (Canvas working meet, by its move converge)
    function meet(srcs, result) {
      var copies = srcs.filter(Boolean).map(function (e) { var c2 = e.cloneNode(true); c2.removeAttribute('hidden'); c2.classList.remove('ld-faint'); e.parentNode.appendChild(c2); return c2; });
      var bx = result.map(function (r) { return +r.getAttribute('x'); }), y = result[0].getAttribute('y');
      var to = node(L.work, 'text', { class: sizeCls + ' ld-anchor', x: (Math.min.apply(null, bx) + Math.max.apply(null, bx)) / 2, y: y, 'text-anchor': 'middle' }, '0');
      return C.converge(copies, { to: to, result: result }).then(function () { copies.forEach(function (c2) { c2.remove(); }); to.remove(); });
    }
    // the dividend digits that make the first number divided (leading zeros left out), with any zero added after them
    function leadCells(s) {
      var out = [];
      for (var k = 0; k <= s.c; k++) { var cell = k < dividendCells.length ? dividendCells[k] : dZeros[k]; if (!out.length && P.steps[k] && P.steps[k].working === 0) continue; if (cell) out.push(cell); }
      return out;
    }
    var stages = [], qDone = [];
    function stage(id, run, name) { stages.push({ id: id, name: name || id, run: function () { clearRings(); if (name) sayLine(name); return run(); } }); }
    // round 3: the sample dialogue along the bottom of the board, as the storyboard has it beside each frame; it changes
    // with each stage (wrapped to two lines, smaller only when two lines cannot hold it)
    // round 6: with no panel the dialogue is centred on the board under the centred division (from the block's left edge
    // it would wrap to the division's narrow width)
    var DX = sharing ? compX : BOARD_W / 2, DMAX = sharing ? Math.max(compW, BOARD_W - 2 * compX) : BOARD_W - 2 * left;
    var dlg = v.dialogue ? hide(node(svg, 'text', { class: 'ld-t ld2-say', x: DX, y: BOARD_H - DLG + 6 + dlgFs, 'text-anchor': sharing ? 'start' : 'middle', style: 'font-size:' + dlgFs + 'px' })) : null;
    function wrapSay(str) {
      var maxW = DMAX, sz = dlgFs, lines;
      for (;;) {
        lines = ['']; str.split(' ').forEach(function (wd) { var t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + wd : wd; if (lines[lines.length - 1] && textW(t, sz) > maxW) lines.push(wd); else lines[lines.length - 1] = t; });
        if (lines.length <= 2 || sz <= 11) break;
        sz -= 0.5;
      }
      dlg.replaceChildren(); dlg.style.fontSize = sz + 'px';
      lines.forEach(function (ln, i) { node(dlg, 'tspan', i ? { x: DX, dy: sz * 1.35 } : { x: DX }, ln); });
    }
    function sayLine(str) {
      if (!dlg || dlg.dataset.say === str) return;
      dlg.dataset.say = str;
      var go = function () { if (dlg.dataset.say !== str) return; wrapSay(str); return C.fadeIn([dlg]); };
      if (dlg.hasAttribute('hidden')) go(); else C.leave([dlg]).then(go);
    }
    // storyboard 2: each stage carries a line saying what it shows, for the stage list and the kit:stage event
    function andList(xs) { return xs.length < 2 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }
    function fmtW(n, p) { var nm = place2name(p); return n === 1 ? '1 ' + nm.replace(/s$/, '') : n + ' ' + nm; }
    function dOf(q) { var k = P.ip - 1 - q; return k >= 0 && k < P.D.length ? P.D[k] : 0; }
    function qDonePlan(i) { return P.steps.slice(0, i + 1).some(function (st) { return st.q > 0; }); }   // something shared by step i
    var ansStr = (function () { var o = '', wr = P.steps.filter(function (s) { return s.write; });
      wr.forEach(function (s) { if (s.place === -1 && P.decimals) o += '.'; o += s.q; }); return o || '0'; })();
    function fast(i) { return v.pace === 'steady' || i === 0 ? 1 : 0.5; }

    stage('state', function () { return C.typeIn(stmt.removeAttribute('hidden') || [stmt]); }, 'Divide ' + stmtQ.textContent.replace(' ÷ ', ' by ') + '.');
    // each number is a copy that starts on its own character in the problem line and travels to its place (round 2)
    var stmtLen = stmtQ.textContent.length, divStart = stmtLen - String(v.divisor).length;
    function fromStmt(els, idx) {
      var y = 24 + statementH * 0.8;
      els.forEach(function (e, k) {
        var r = stmt.getExtentOfChar(idx[k]);
        e.removeAttribute('hidden'); e.dataset.x = e.getAttribute('x'); e.dataset.y = e.getAttribute('y');
        e.setAttribute('x', r.x + r.width / 2); e.setAttribute('y', y);
      });
      return C.arc(els, function () { els.forEach(function (e) { e.setAttribute('x', e.dataset.x); e.setAttribute('y', e.dataset.y); }); }, { stagger: C.token(svg, '--cc-label-gap') });
    }
    var dEls = dividendCells.slice(), dIdx = dividendCells.map(function (e, c) { return c < P.ip ? c : c + 1; });
    if (dPoint && P.f) { dEls.push(dPoint); dIdx.push(P.ip); }
    var vIdx = divisorCells.map(function (e, i) { return divStart + i; });
    // on the sharing view the dividend comes down grey and takes its place colours as the panel names its places
    function grey(e) { if (e.hasAttribute('data-hue')) { e.dataset.ldHue = e.getAttribute('data-hue'); e.removeAttribute('data-hue'); } e.classList.add('ld-grey'); }
    function colour(e) { e.classList.remove('ld-grey'); return e.dataset.ldHue ? hueTint([e], e.dataset.ldHue) : Promise.resolve(); }
    stage('copy-down', function () {
      if (!S) return fromStmt(divisorCells.concat(dEls), vIdx.concat(dIdx)).then(function () { return C.draw(bracket); });
      dEls.forEach(grey);
      return fromStmt(dEls, dIdx).then(function () { return C.draw(bracket); });
    }, 'Set it out as a long division.');
    // the expanded form comes in: place by place each digit takes its colour as its term is written (with its answer box)
    if (S) stage('sharing-in', function () {
      layXf();
      var boxOf = function (q) { return qRowBoxes.filter(function (b, k) { return placeOfCol(base + k) === q; }); }, used = [];
      var p = Promise.resolve();
      S.order.forEach(function (T) {
        if (!T.shown) return;
        var q = T.q, k = P.ip - 1 - q, d = k >= 0 && k < dividendCells.length ? dividendCells[k] : null, bx = boxOf(q);
        used = used.concat(bx);
        p = p.then(function () {
          if (q === 0 && dPoint) dPoint.classList.remove('ld-grey');
          return Promise.all([d ? colour(d) : null, C.fadeIn([T.t1].concat(T.plus ? [T.plus] : [], bx))]);
        });
      });
      var rest = qRowBoxes.filter(function (b) { return used.indexOf(b) < 0; });
      return rest.length ? p.then(function () { return C.fadeIn(rest); }) : p;
    }, S ? 'The number has ' + andList(S.order.filter(function (T) { return T.shown; }).map(function (T) { return fmtW(T.d, T.q); })) + '.' : '');
    // then the divisor comes down and its empty groups appear, one per group
    if (S) stage('groups-in', function () {
      return fromStmt(divisorCells, vIdx).then(function () { return C.appear(S.groupRects, { stagger: C.token(svg, '--cc-label-gap') }); });
    }, 'Let\'s share it into ' + v.divisor + ' groups and see how much each group gets.');

    var pointShown = false;
    P.steps.forEach(function (s, i) {
      var nm = place2name(s.place), col = colOf(s.c), T = S ? S.terms[s.place] : null;
      if (s.place === -3 && v.pauseThousandths) stage('thousandths-begin', function () { return Promise.resolve(); }, 'Now the thousandths.');
      // the place comes into play: its column is highlighted on the left and its term on the right; what was carried
      // stacks under the term's digit ("3 Hundreds + 10 Hundreds"), and the caption says what is shared (Frame 84)
      stage('share-' + nm, function () {
        return tintPlace(s.place, nextRow + 1).then(function () {
          var parts = [];
          var cell = s.c < dividendCells.length ? dividendCells[s.c] : dZeros[s.c];
          var carriedCells = s.carried > 0 ? (working ? working.cells.slice() : leadCells(s).filter(function (e) { return e !== cell; })) : [];
          var down = working && i > 0;
          parts.push(ring(down ? [cell] : carriedCells.concat([cell]), PV_HUE[s.place]));
          if (down) {
            var srcCol = colOf(s.c), row = working.row - shift;
            var t = token(working.g, srcCol, 1, String(s.dig));
            working.cells.push(t); working.endCol = srcCol;
            parts.push(C.arc([t], function () { t.setAttribute('y', ry(row)); }, { lift: 0 }).then(function () {
              return carriedCells.length ? ring(carriedCells.concat([t]), PV_HUE[s.place]) : null; }));
            parts.push(downArrow(cx(srcCol), ry(1) + pitch * 0.2, ry(row) - pitch * 0.78, PV_HUE[s.place]));
          }
          if (S && T) {
            // storyboard 2, frames 3 and 9: the term (with what was carried) comes down into the pill under it ("13 hundreds"),
            // and the term goes grey; with nothing to share yet the term only keeps its surface (frame 1)
            // round 3: no arrow; the pill appears and, as it does, the term and what was carried collapse into it
            var collapse = function (srcs) {
              var copies = srcs.map(function (e) { var c2 = e.cloneNode(true); c2.removeAttribute('hidden'); e.parentNode.appendChild(c2); return c2; });
              return Promise.all([wShow(s.working, s.place, T), C.converge(copies, { to: S.wText })]).then(function () { copies.forEach(function (c2) { c2.remove(); }); });
            };
            var panel = Promise.resolve();
            if (T.stacked) panel = later(C.token(svg, '--cc-beat')).then(function () {
              var srcs = [T.t1, T.t2];
              var go = collapse(srcs);
              T.stacked = false; hide(T.op); hide(T.t2); hide(T.pill2); greyTerm(T);
              return Promise.all([go, relayXf()]);
            });
            else if (s.q > 0) panel = later(C.token(svg, '--cc-beat')).then(function () { var go = collapse([T.t1]); greyTerm(T); return Promise.all([go, relayXf()]); });
            parts.push(panel);
          }
          return Promise.all(parts);
        });
      }, s.working === 0 ? 'No ' + nm + ' to share.' : s.q > 0 ? 'We have ' + fmtW(s.working, s.place) + ' to share into ' + v.divisor + ' groups.'
        : cap(fmtW(s.working, s.place)) + ' is too few to share into ' + v.divisor + ' groups as ' + nm + '.');
      // deal: the number shared becomes its counters, then one to each group, round and round, into the place's band
      if (S && s.q > 0) stage('deal-' + nm, function () {
        // storyboard 2, frames 4 and 5: the amount's counters in a line under its pill, dealt one to each group, round and
        // round; the pill counts down as they go ("13 hundreds" ... "1 hundred"), what is left stays under it
        var pile = chips(s.working, s.place);
        S.pile = pile; layW();
        return C.appear(pile, { stagger: Math.min(C.token(svg, '--cc-label-gap'), 600 / pile.length) }).then(function () {
          var set = bandsFor(s.place, s.q); s.bands = set;
          return C.fadeIn(set.map(function (b) { return b.rect; }));
        }).then(function () {
          var set = s.bands, deal = S.pile.slice(0, s.q * v.divisor), keep = S.pile.slice(s.q * v.divisor), gapMs = C.token(svg, '--cc-deal-gap') * fast(i);
          var go = [];
          for (var r = 0; r < s.q; r++) (function (r) {
            var els = deal.slice(r * v.divisor, (r + 1) * v.divisor);
            go.push(C.arc(els, function () { els.forEach(function (e, gi) { moveTo(e, slotIn(set[gi], r, s.q)); }); },
              { duration: C.token(svg, '--cc-deal'), stagger: fast(i) === 1 ? gapMs : 0, delay: r * gapMs * (fast(i) === 1 ? v.divisor : 1), landSound: 'tock', lift: 0.6 })
              .then(function () { wSet(s.working - (r + 1) * v.divisor, s.place); }));
          })(r);
          s.dealt = deal; S.pile = keep;
          return Promise.all(go).then(function () { return keep.length ? C.glide(keep, layW) : null; });
        });
      }, 'Let\'s share: one to each group, round and round.');
      // the share is named in every group ("3 Hundreds") and the answer digit is written above the bracket
      if (s.write) stage('digit-' + nm, function () {
        var t = token(head, col, 0, String(s.q));
        s.qEl = t; qDone.push(s);
        var first = [t];
        if (s.place === -1 && P.decimals) first = [token(head, 0, 0, '.', { plain: true, x: pointX() }), t];
        var panel = Promise.resolve();
        if (S) {
          var set = s.bands || bandsFor(s.place, 0), names = bandName(set, s.q, s.place);
          // frame 6: the counters go, each band takes its name; what is left stays in the pill, nothing left and the pill goes
          var olds = S.pile.slice(); S.pile = [];
          panel = Promise.all([s.bands ? C.leave(s.dealt.concat(olds)) : C.fadeIn(set.map(function (b) { return b.rect; })),
            s.q > 0 && !s.r ? wHide() : null]).then(function () {
            set.forEach(function (b) { b.rect.setAttribute('height', S.lb); });
            return C.fadeIn(names);
          });
        }
        return panel.then(function () { return C.typeIn(first); });
      // review 2026-12-12: the share alone; what is left is the learner's question and the left-<place> stage says it
      }, s.q > 0 ? 'Each group gets ' + fmtW(s.q, s.place) + '.'
        : 'Each group gets 0 ' + nm + '.');
      // the product and what is left are written on the left; the caption says what is left, beside its counters
      // review 2026-12-12: the product and its rule are their own stage, so what is left is asked for under a drawn line
      // (a difference), not in an open space under the working (which reads as the number to take away)
      if (s.q > 0) stage('product-' + nm, function () { return productWrite(); },
        cap(String(v.divisor)) + ' groups of ' + fmtW(s.q, s.place) + ' is ' + fmtW(s.q * v.divisor, s.place) + '.');
      if (s.q > 0) stage('left-' + nm, function () {
        return leftWrite().then(function () {
          if (working && !colBand.hasAttribute('hidden')) colBand.setAttribute('height', rowBottom(working.row) - gridTop);
          return ring(working ? working.cells : [], PV_HUE[s.place]);
        }).then(function () {
          return S && s.r && wShown() ? grow([S.wRect, S.wText]) : null;
        });
      }, (function () {
        if (!s.r) return 'Nothing is left in ' + nm + '.';
        var rest = [fmtW(s.r, s.place)];
        if (S) S.order.forEach(function (U) { if (U.q < s.place && U.shown && U.d) rest.push(fmtW(U.d, U.q)); });
        return 'Now we have ' + andList(rest) + ' left to share. ' + cap(fmtW(s.r, s.place)) + ' is too few to share into ' + v.divisor + ' groups as ' + nm + '.';
      })());
      var PW = {};
      function productWrite() {
        var prod = digitsOf(s.q * v.divisor), rowA = nextRow;
        PW.rowB = nextRow + 1; nextRow += 2;
        return ensure(rowA).then(function (vA) {
        var els = [], g1 = node(rowsG, 'g'); rowEls.push([g1]);
        els.push(token(g1, col - prod.length, vA, '−', { plain: true }));
        prod.forEach(function (ch, k) { els.push(token(g1, col - (prod.length - 1 - k), vA, ch)); });
        var rule = node(g1, 'line', { class: 'ld-rule', x1: cx(col - prod.length) - cw * 0.4, x2: cx(col) + cw * 0.5, y1: ry(vA) + pitch * 0.24, y2: ry(vA) + pitch * 0.24 });
        hide(rule); els.forEach(hide);
        PW.srcWork = working ? working.cells.slice() : leadCells(s); PW.els = els;
        return meet([s.qEl].concat(divisorCells), els).then(function () { return C.draw(rule); });
        });
      }
      function leftWrite() {
        var rowB = PW.rowB, srcWork = PW.srcWork, els = PW.els;
        return ensure(rowB).then(function (vB) {
          var g2 = node(rowsG, 'g'), rem = digitsOf(s.r), rels = []; rowEls.push([g2]);
          rem.forEach(function (ch, k) { rels.push(hide(token(g2, col - (rem.length - 1 - k), vB, ch))); });
          working = { g: g2, cells: rels, row: rowB, endCol: col };
          return meet(srcWork.concat(els.slice(1)), rels);
        });
      }
      var nx = P.steps[i + 1];
      if (!nx) return;
      // a new place after the point: its zero is written on the left and its term joins the expanded form
      function zeroTerm() {
        var Z = S && S.terms[nx.place];
        if (!Z || Z.shown) return Promise.resolve();
        Z.shown = true;
        return relayXf().then(function () { return Promise.all([C.fadeIn([Z.t1].concat(Z.plus ? [Z.plus] : [])), wShown() ? wMove(S.terms[s.place]) : null]); });
      }
      var withPoint = nx.place === -1 && !pointShown && !P.f && nx.added && dZeros[nx.c];
      if (withPoint) stage('point-in', function () {
        pointShown = true;
        var z = dZeros[nx.c]; z.shown = true;
        return Promise.all([C.typeIn([dPoint, z]), zeroTerm()]);
      }, 'Write the point and a 0 for the tenths, so the sharing can go on.');
      if (nx.added && dZeros[nx.c] && !withPoint) stage('add-zero', function () {
        var z = dZeros[nx.c]; z.classList.remove('ld-faint'); z.removeAttribute('hidden');
        return Promise.all([C.fadeIn([z]), zeroTerm()]);
      }, 'Write a 0 for the ' + place2name(nx.place) + '.');
      // storyboard 2, frames 2 and 7: what is left is seen in the next place: the pill under the term turns into it
      // ("1 hundred" becomes "10 tens"); with no pill yet (nothing was shared) it first shows what is left ("1 thousand")
      if (S && s.r > 0) stage('regroup-' + nm, function () {
        if (T) greyTerm(T);
        var olds = S.pile.slice(); S.pile = [];
        var p0 = Promise.all([olds.length ? C.leave(olds) : null, wShown() || !T ? null : wShow(s.r, s.place, T).then(function () { return later(C.token(svg, '--cc-beat')); })]);
        return p0.then(function () { return wSwap(s.r * 10, nx.place); });
      }, (qDonePlan(i) ? 'So when we see it as ' + place2name(nx.place) + ', ' : 'Let\'s see ' + fmtW(s.r, s.place) + ' as ' + place2name(nx.place) + ': ') + fmtW(s.r, s.place) + ' is ' + fmtW(s.r * 10, nx.place) + '.');
      // frame 8: the pill goes up into the line and stacks under the next term: "2 Tens + 10 Tens", each in its surface
      if (S && s.r > 0) stage('carry-' + nm, function () {
        var N = S.terms[nx.place];
        if (!N || !N.shown) return wHide();
        var add = s.r * 10, str = add + ' ' + termName(add, nx.place);
        N.t2.textContent = str; N.w2 = textW(str, S.fs); N.stacked = true;
        return relayXf().then(function () {
          return C.glide([S.wRect, S.wText], function () {
            var px2 = +N.pill2.getAttribute('x'), pw2 = +N.pill2.getAttribute('width');
            S.wText.setAttribute('x', px2 + pw2 / 2); S.wText.setAttribute('y', N.t2.getAttribute('y'));
            S.wRect.setAttribute('x', px2 + pw2 / 2 - (+S.wRect.getAttribute('width')) / 2); S.wRect.setAttribute('y', N.pill2.getAttribute('y'));
          });
        }).then(function () {
          hide(S.wRect); hide(S.wText);
          [N.pill2, N.t2].forEach(function (e) { e.removeAttribute('hidden'); });
          return C.fadeIn([N.op].concat(N.pill.hasAttribute('hidden') ? [N.pill] : []));
        });
      }, 'Add these ' + fmtW(s.r * 10, nx.place) + ' to the ' + fmtW(dOf(nx.place), nx.place) + ' already in the number.');
    });
    function panelOff() { if (S) S.order.forEach(function (T) { greyTerm(T); }); }   // done: every term grey, as a finished place is
    if (P.last.r === 0) stage('nothing-left', function () { return C.tint([colBand], null).then(function () { hide(colBand); panelOff(); }); }, 'Nothing is left to share.');

    stage('result', function () {
      var ans = qDone.filter(function (s) { return s.write; }), out = [['= ', null]];
      ans.forEach(function (s) { if (s.place === -1 && P.decimals) out.push(['.', null]); out.push([String(s.q), s.place]); });
      if (P.decimals && !ans.some(function (s) { return s.place < 0; })) { out.push(['.', null]); out.push(['0', -1, true]); }
      out.forEach(function (o) { var a = {}; if (o[1] !== null && PV_HUE[o[1]]) a['data-hue'] = PV_HUE[o[1]]; if (o[2]) a.class = 'ld-faint'; node(stmtA, 'tspan', a, o[0]); });
      var gI = C.token(svg, '--cc-gap-inner');
      stmtA.removeAttribute('hidden'); var aw = stmtA.getBBox().width; hide(stmtA);
      hide(colBand); panelOff();
      // round 4 (balance): the question line and its answer stand centred together over the block
      return C.glide([stmt], function () { stmt.setAttribute('x', QX - (stmt.getBBox().width + gI + aw) / 2); }).then(function () {
        var sb = stmt.getBBox(); stmtA.setAttribute('x', sb.x + sb.width + gI);
        return C.fadeIn([stmtA]);
      });
    }, 'So ' + stmtQ.textContent + ' = ' + ansStr + '.');
    stage('frame', function () { return C.answerFrame(stmtA); }, 'Each of the ' + v.divisor + ' groups gets ' + ansStr + '.');

    /* ---------- the piece ---------- */
    var at = -1, busy = null;
    function emit(i, phase) { board.dispatchEvent(new CustomEvent('kit:stage', { bubbles: true, detail: { kit: 'long-division-approach-2', stage: stages[i].id, name: stages[i].name, index: i, phase: phase } })); }
    function next() {
      if (at >= stages.length - 1) return Promise.resolve(null);
      at += 1; var i = at; emit(i, 'start');
      busy = Promise.resolve(stages[i].run()).then(function () { emit(i, 'end'); return stages[i].id; });
      return busy;
    }
    function playTo(id) {
      var target = stages.findIndex(function (s) { return s.id === id; }); if (target < 0) target = stages.length - 1;
      var p = Promise.resolve();
      for (var i = at + 1; i <= target; i++) p = p.then(next);
      return p;
    }
    return {
      kit: 'long-division-approach-2', version: '1.4.0-local', values: v, plan: P,
      stages: function () { return stages.map(function (s) { return s.id; }); },
      stageNames: function () { return stages.map(function (s) { return { id: s.id, name: s.name }; }); },
      next: next, playTo: playTo, play: function (o) { return playTo(o && o.pauseAt ? o.pauseAt : stages[stages.length - 1].id); },
      at: function () { return at < 0 ? null : stages[at].id; },
      setState: function (st) { v.state = st; return C.setState(svg, st); },
      destroy: function () { svg.remove(); }
    };
  }

  w.G07P2C04Kits = w.G07P2C04Kits || {};
  w.G07P2C04Kits['long-division-approach-2'] = { title: 'Long division approach 2', version: '1.4.0-local',
    what: 'The long division on the left as on the board; on the right the dividend written out by place, the place in play shared into the groups and each share named in its band (Frame 84).',
    params: params, presets: presets, plan: plan, create: create };
})(window);
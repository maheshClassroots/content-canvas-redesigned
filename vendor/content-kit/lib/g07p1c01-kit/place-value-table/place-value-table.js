/* REDESIGN 2026-12-30: the look of the G07P1C03 and G07P1C04 kits on Content Canvas (notes/REDESIGN-2026-12-30.md). The maths, the
   stage ids, the params and the examples are as approved on 29 Dec; notes below that speak of gold boxes, the grey
   sum box or plain tiles describe the look before this.

   place-value-table.js - the G07P1C01 chapter kit's place value table, Ones to Arabs (G07P1C01ST2J1;
   plan: the chapter kit plan, 23 Dec 2026, "Chart: lakhs and crores"). Copy law: hyphens only.

   A whole number in a place value table of up to ten places, Ones to Arabs. The design follows the ruling of 23 Dec
   (#spaak_team_updates thread): the Content Canvas design of G07P1C03's place value table (g07p1c03-column-kit's
   table: a row of place-name tiles over one tile per place, the digit in its place's colours, a line where the number
   breaks), without the decimal point and for whole numbers. The colours are one per group (28 Dec): every
   place of a group takes that group's Content Canvas hue, read through Canvas's hue tokens (data-hue), so the number
   reads group by group: Ones orange (as the ones of G07P1C03), Thousands teal, Lakhs pink, Crores blue, Arabs grape.
   With the American system the groups are Ones, Thousands, Millions and Billions, in the same order of hues.

   What it does, each a stage (every one a stop): the table comes in; the number's digits go into their places; +1 (or
   any step) with the digits that change lit, a new place opening when the count crosses one; the groups lit and named
   one at a time, then the whole name; the number written with its commas (Indian, American or both); the board shows
   how the Indian commas go in, from the right (teach); each digit times its place value as terms; a second number under the first,
   compared from the left; two digits swapped, or one struck out; the child builds a number from digit cards (a learner
   stage, the stand-in while the Canvas number pad stops at 6 digits).

   Played through g07p2c04-kit-core (G7Kit.define / create, stages, kit:stage), as g04c04-token-board is. Every
   move is Content Canvas's (appear, glide, pulse, leave), every sound its sfx, every size and colour its tokens. The kit
   never judges: a learner's act raises cc:act and the applet decides; the board only puts the answer in at the stage
   after a learner stage, as the token board's "made" does. */
(function (w) {
  'use strict';
  var K = w.G7Kit;
  if (!K) throw Error('place-value-table: load g07p2c04-kit-core first');

  /* places, Ones (0) to Arabs (9); Indian and American names */
  var IN_NAME = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Lakhs', 'Ten lakhs', 'Crores', 'Ten crores', 'Arabs'];
  var AM_NAME = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Hundred thousands', 'Millions', 'Ten millions', 'Hundred millions', 'Billions'];
  /* groups: [name, lowest place, highest place] */
  var IN_GROUPS = [['Ones', 0, 2], ['Thousands', 3, 4], ['Lakhs', 5, 6], ['Crores', 7, 8], ['Arabs', 9, 9]];
  var AM_GROUPS = [['Ones', 0, 2], ['Thousands', 3, 5], ['Millions', 6, 8], ['Billions', 9, 9]];
  var HUES = ['orange', 'teal', 'pink', 'blue', 'grape'];          // Content Canvas hues, one per group, Ones first
  var IN_WORD = ['', 'thousand', 'lakh', 'crore', 'arab'], AM_WORD = ['', 'thousand', 'million', 'billion'];

  /* ---- numbers as digit strings (up to 10 digits, so no rounding: plain strings, BigInt for sums) ---- */
  function clean(s) { s = String(s == null ? '' : s).replace(/[,\s]/g, ''); return s.replace(/^0+(?=\d)/, ''); }
  function isNum(s) { return /^\d{1,10}$/.test(s); }
  function add(s, k) { var r = BigInt(s) + BigInt(k); return r < 0n ? null : r.toString(); }
  function digitAt(s, e) { var i = s.length - 1 - e; return i >= 0 ? s[i] : ''; }
  function groupsOf(sys) { return sys === 'american' ? AM_GROUPS : IN_GROUPS; }
  function groupOf(sys, e) { var g = groupsOf(sys); for (var i = 0; i < g.length; i++) if (e >= g[i][1] && e <= g[i][2]) return i; return 0; }
  /* the places a comma follows: after the hundreds, then every two (Indian) or three (American) places */
  function commaAfter(sys) { return sys === 'american' ? [3, 6, 9] : [3, 5, 7, 9]; }   // a comma sits left of place e
  function withCommas(s, sys) {
    var at = commaAfter(sys), out = '';
    for (var e = s.length - 1; e >= 0; e--) { out += digitAt(s, e); if (e && at.indexOf(e) >= 0) out += ','; }
    return out;
  }

  /* names in words as the book writes them: no hyphens, no "and" (8,46,215 is eight lakh forty six thousand two hundred fifteen) */
  var W1 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var W10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function w2(n) { return n < 20 ? W1[n] : W10[Math.floor(n / 10)] + (n % 10 ? ' ' + W1[n % 10] : ''); }
  function w3(n) { var h = Math.floor(n / 100), r = n % 100, p = []; if (h) p.push(W1[h] + ' hundred'); if (r) p.push(w2(r)); return p.join(' '); }
  function groupValue(s, sys, gi) { var g = groupsOf(sys)[gi], v = ''; for (var e = g[2]; e >= g[1]; e--) v += digitAt(s, e) || '0'; return parseInt(v, 10); }
  function groupWords(s, sys, gi) { var n = groupValue(s, sys, gi); if (!n) return ''; var t = gi === 0 ? w3(n) : (n < 100 ? w2(n) : w3(n)); var word = (sys === 'american' ? AM_WORD : IN_WORD)[gi]; return word ? t + ' ' + word : t; }
  function words(s, sys) {
    if (/^0+$/.test(s)) return 'zero';
    var g = groupsOf(sys), p = [];
    for (var i = g.length - 1; i >= 0; i--) { var t = groupWords(s, sys, i); if (t) p.push(t); }
    return p.join(' ');
  }
  function placeValue(e, sys) { return withCommas('1' + new Array(e + 1).join('0'), sys); }

  var params = {
    number: { type: 'string', default: '1278830', maxLength: 14, label: 'the number (up to 10 digits; commas are ignored)' },
    system: { type: 'enum', values: ['indian', 'american', 'both'], default: 'indian', label: 'the groups and commas: Indian, American, or both (Indian in the table)' },
    places: { type: 'enum', values: ['auto', '4', '5', '6', '7', '8', '9', '10'], default: 'auto', label: 'how many places the table shows (auto: as many as the numbers need)' },
    mode: { type: 'enum', values: ['watch', 'child'], default: 'watch', label: 'the digits go in by the board, or the child builds the number from digit cards' },
    step: { type: 'integer', min: -100000, max: 100000, default: 0, label: 'a step to add each time, such as 1, 10 or -1 (0: none)' },
    steps: { type: 'integer', min: 1, max: 10, default: 1, label: 'how many steps', when: function (v) { return v.step !== 0; } },
    names: { type: 'bool', default: true, label: 'the groups lit and named, then the whole name' },
    commas: { type: 'enum', values: ['shown', 'teach', 'none'], default: 'shown', label: 'the number written with its commas, or the board shows how the Indian commas go in, from the right (teach)' },
    terms: { type: 'bool', default: false, label: 'each digit times its place value, as terms' },
    second: { type: 'string', default: '', maxLength: 14, label: 'a second number, under the first, compared from the left (empty: none)' },
    swap: { type: 'string', default: '', maxLength: 5, label: 'two places to swap, by place number from the Ones (0) up, such as 4-1 (empty: none)' },
    strike: { type: 'string', default: '', maxLength: 2, label: 'a place to strike out, by place number from the Ones (0) up (empty: none)' },
    stack: { type: 'bool', default: false, label: 'system both: the Indian chart, then the American chart under it, each in its labelled box and named group by group' },
    edges: { type: 'bool', default: true, label: 'when a step crosses into a new place: name the largest and the smallest number of each length (99,999 and 1,00,000)' }
  };
  function nines(n) { return new Array(n + 1).join('9'); }

  function nums(v) {
    var a = clean(v.number), b = clean(v.second);
    var end = a;
    if (v.step) for (var i = 0; i < v.steps; i++) { end = end == null ? null : add(end, v.step); }
    return { a: a, b: b, end: end };
  }
  function placesFor(v) {
    var n = nums(v), need = Math.max(n.a.length, n.b.length, n.end ? n.end.length : 0, 1);
    if (v.system === 'indian' || v.system === 'both') need = Math.max(need, 3);
    return v.places === 'auto' ? need : Math.max(need, Number(v.places));
  }
  function validate(v) {
    var n = nums(v);
    if (!isNum(n.a)) throw Error('place-value-table: the number must be 1 to 10 digits, such as 1278830 or 12,78,830');
    if (n.b && !isNum(n.b)) throw Error('place-value-table: the second number must be 1 to 10 digits');
    if (v.step && n.end == null) throw Error('place-value-table: the steps go below zero');
    if (v.step && n.end.length > 10) throw Error('place-value-table: the steps go past 10 digits (99,99,99,99,999)');
    if (n.b && v.step) throw Error('place-value-table: a second number and steps do not go together; make two boards');
    var p = placesFor(v);
    function place(t, what) { if (!/^\d$/.test(t)) throw Error('place-value-table: ' + what + ' names a place by its number, 0 (Ones) to 9 (Arabs)'); if (+t >= n.a.length) throw Error('place-value-table: ' + what + ' names place ' + t + ', but ' + n.a + ' has ' + n.a.length + ' places'); }
    if (v.swap) { var s = v.swap.split('-'); if (s.length !== 2 || s[0] === s[1]) throw Error('place-value-table: swap names two different places, such as 4-1'); place(s[0], 'swap'); place(s[1], 'swap'); if (s.indexOf(String(n.a.length - 1)) >= 0 && digitAt(n.a, +s[0] === n.a.length - 1 ? +s[1] : +s[0]) === '0') throw Error('place-value-table: that swap puts a 0 in the first place'); }
    if (v.strike) place(v.strike, 'strike');
    if (v.mode === 'child' && (v.step || n.b)) throw Error('place-value-table: the child builds one number; steps and a second number are for watching');
    if (v.commas === 'teach' && v.system === 'american') throw Error('place-value-table: teach shows the Indian commas; use system indian or both');
    if (v.commas === 'teach' && (v.step || n.b || v.mode === 'child')) throw Error('place-value-table: teach shows the commas of one number the board puts in; no steps, second number or digit cards');
    if (p > 10) throw Error('place-value-table: the table stops at Arabs (10 places)');
  }

  /* Indian and American, one under the other (29 Dec): the number, plain, at the top; then the Indian chart in a box
     labelled "Indian system", the digits jumping down into it and the name built group by group as the naming board, then
     "12,78,830 is" on its left; then the American chart in its box under it, the same way. Every colour stays. Each chart is
     this kit again on its own part of the board (v._sub), compact to fit. */
  function duo(host, v, api) {
    var CC = api.CC, n = nums(v).a;
    var root = document.createElement('div'); root.className = 'g7pvt'; root.dataset.ccHues = 'place-value'; host.appendChild(root);
    var head = document.createElement('div'); head.className = 'g7pvt-chead big'; root.appendChild(head);
    var src = []; for (var i = 0; i < n.length; i++) { var sp = document.createElement('span'); sp.className = 'g7pvt-hd'; sp.textContent = n[i]; head.appendChild(sp); src.unshift(sp); }   // src[e] is place e
    K.held(head);
    var stages = [{ id: 'number', name: 'The number, plain, without commas, at the top', run: function () { return CC.appear([head]); }, pause: true, learner: false }];
    /* a long name (9,87,65,01,234) goes on two lines, broken between groups, and both charts are a little tighter to make room
       (29 Dec); both boxes take the same size */
    var two = ['indian', 'american'].some(function (s) { return (withCommas(n, s) + ' is ' + words(n, s)).length > 84; });
    if (two) root.classList.add('two');
    [['indian', 'Indian system', two ? 52 : 66, 'in-'], ['american', 'American system', two ? 286 : 290, 'am-']].forEach(function (s) {
      var h = document.createElement('div'); h.className = 'g7pvt-sub'; h.style.top = s[2] + 'px'; root.appendChild(h);
      var vv = {}; for (var k in v) vv[k] = v[k]; vv.system = s[0]; vv._sub = s[1]; vv._src = src; vv._pre = s[3]; vv._two = two;
      stages = stages.concat(create(h, vv, api).stages);
    });
    return { stages: stages };
  }

  function create(host, v, api) {
    var CC = api.CC, tok = function (n) { return api.tok(host, n); };
    if (!v._sub && v.system === 'both' && v.stack && v.names && v.mode !== 'child' && !nums(v).b && !v.step && !v.swap && !v.strike && !v.terms) return duo(host, v, api);
    var SUB = v._sub || null;
    /* Indian and American: the number, plain, without commas, at the top first (29 Dec) */
    var TOPN = v.system === 'both' && v.mode !== 'child' && !nums(v).b && !v.step && !v.swap && !v.strike && !v.terms;
    var BOARD_W = tok('--cc-design-width') || 924, sys = v.system === 'american' ? 'american' : 'indian', both = v.system === 'both';
    var N = nums(v), P = placesFor(v), cur = N.a, stages = [];
    var root = el('div', 'g7pvt', host); root.dataset.ccHues = 'place-value';
    function el(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
    function stage(id, name, run, o) { o = o || {}; stages.push({ id: (v._pre || '') + id, name: (SUB ? SUB.split(' ')[0] + ': ' : '') + name, run: run, pause: o.pause !== false, learner: !!o.learner }); }
    function act(interaction, args) { host.dispatchEvent(new CustomEvent('cc:act', { bubbles: true, detail: { type: 'place-value-table', variant: v.system, interaction: interaction, args: args } })); }
    function hueOf(e) { return HUES[groupOf(sys, e)]; }

    /* ---- layout on the 924-wide board: columns from the left, biggest place first, a gap between groups ---- */
    /* teach (29 Dec): the board shows how the commas go in, from the right; the tiles are tinted, and the group lines
       are wider so a comma sits clear of the gold box round its group */
    var TEACH = v.commas === 'teach';
    /* the name built group by group (29 Dec; storyboard pvt-names-storyboard.html): an Indian table, one number the
       board puts in, no step. The American name (system both) keeps the older naming for now. */
    var NT = !!v.names && !v.step && v.mode !== 'child' && !nums(v).b && (v.system === 'indian' || !!SUB) && !TEACH;
    /* the terms built place by place (29 Dec), on the naming pattern: an Indian table, one number, no step, no name */
    var TM = !!v.terms && !NT && !v.step && v.mode !== 'child' && !nums(v).b && v.system === 'indian' && !TEACH;
    var NTM = NT || TM;
    /* TI: a tile stands in from each side of its column, so tiles keep G07P1C03's gap between them (8px, 6px where columns are narrow).
       two charts share one set of columns, so each digit stands under itself and only the groups differ */
    var CW = SUB ? 74 : P > 9 ? 76 : P > 8 ? 84 : 96, GG = SUB ? 10 : TEACH ? 28 : 20, TI = CW > 90 ? 4 : 3, gapAt = SUB ? [3, 5, 6, 7, 9] : commaAfter(sys), x = 0, colX = [];
    for (var e = P - 1; e >= 0; e--) { colX[e] = x; x += CW; if (e && gapAt.indexOf(e) >= 0) x += GG; }
    var TW = x, X0 = Math.round((BOARD_W - TW) / 2);
    /* a step: the sum is written at the top of the board and worked as a column sum under the table, as G07P1C03's column add
       (29 Dec). The places the step opens stay out of the table until the sum reaches them. */
    var EQ = !!v.step, rounds = [];
    if (v.step) { var c0 = N.a; for (var ri = 0; ri < v.steps; ri++) { var nx = add(c0, v.step); rounds.push({ from: c0, to: nx, step: v.step, tag: String(ri + 1) }); c0 = nx; } }
    var shownTo = EQ ? Math.min(P, Math.max(N.a.length, String(Math.abs(v.step)).length, v.places === 'auto' ? 0 : Number(v.places), sys === 'indian' ? 3 : 1)) : P;
    var Y = SUB ? { group: 30, name: 60, a: 96, line: 154 }
      : EQ ? { eq: 14, group: 122, name: 154, carry: 202, a: 232, add: 308, rule: 386, sum: 396, line: 302 }
      : N.b ? { group: 76, name: 108, a: 158, b: 236, line: 374 }
      : (v.mode === 'child' || TOPN) ? { group: 96, name: 128, a: 178, line: 292 }
      : { group: 120, name: 152, a: 202, line: 316 }, TH = SUB ? 50 : 72, NH = SUB ? 34 : 44;
    if (P > 8) root.dataset.dense = '';
    root.dataset.tiles = 'tint';   // a digit in the table is a tile in its group's tint; a column sum being worked is plain digits (G07P1C03)
    var frame = null, frameL = null;
    if (SUB) {   // the chart in a box, its label in a rounded tile on the box's top edge (29 Dec)
      root.classList.add('compact'); if (v._two) root.classList.add('two'); frame = el('div', 'g7pvt-frame', root); frameL = el('div', 'g7pvt-frame-label', root, SUB); K.held(frame); K.held(frameL);
    }
    var table = el('div', 'g7pvt-table', root); table.style.left = X0 + 'px'; table.style.width = TW + 'px';
    table.setAttribute('role', 'table'); table.setAttribute('aria-label', 'place value table, ' + (sys === 'american' ? AM_NAME : IN_NAME)[P - 1] + ' to Ones');
    function at(node, e, y, w) { node.style.left = (colX[e] + TI) + 'px'; node.style.top = y + 'px'; node.style.width = ((w || CW) - 2 * TI) + 'px'; return node; }

    /* the group tiles over their places */
    function groupW(g, upto, t) { var hi = Math.min(g[2], upto - 1), i = TI; t.style.left = (colX[hi] + i) + 'px'; t.style.width = (colX[g[1]] + CW - colX[hi] - 2 * i) + 'px'; t.toggleAttribute('data-solo', hi === g[1]); }   // teach: in line with the names' tiles, so the gold box meets both
    var groupTiles = groupsOf(sys).map(function (g, gi) {
      if (g[1] > P - 1) return null;
      var t = el('div', 'g7pvt-group', table, g[0]); t.dataset.hue = HUES[gi]; t.dataset.gi = gi;
      groupW(g, g[1] < shownTo ? shownTo : P, t); t.style.top = Y.group + 'px'; K.held(t); return t;
    });
    var names = [], cellsA = [], cellsB = [], cellsS = [];
    /* the places being worked stay lit and the rest of the table rests (Canvas's --cc-rest); gold is kept for the result */
    function focusOff() { delete root.dataset.focus; [].forEach.call(table.querySelectorAll('[data-on]'), function (n) { n.removeAttribute('data-on'); }); }
    function focusOn(es) { focusOff(); root.dataset.focus = ''; es.forEach(function (e) { [cellsA[e], cellsB[e], names[e], groupTiles[groupOf(sys, e)]].forEach(function (n) { if (n) n.setAttribute('data-on', ''); }); }); }
    function range(lo, hi) { var o = []; for (var e = lo; e <= hi; e++) o.push(e); return o; }
    function final(n) { n.classList.add('g7pvt-final'); n.dataset.hue = 'gold'; return n; }
    /* a sentence's words in body type, its numbers bold */
    function phrase(parent, parts) { parts.forEach(function (t, i) { el('span', i % 2 ? 'g7pvt-key' : 'g7pvt-wd', parent, t); }); }
    for (e = P - 1; e >= 0; e--) {
      var nm = at(el('div', 'g7pvt-name', table, (sys === 'american' ? AM_NAME : IN_NAME)[e]), e, Y.name); nm.dataset.hue = hueOf(e); nm.dataset.place = e; K.held(nm); names[e] = nm;
      var ca = at(el('div', 'g7pvt-cell', table), e, Y.a); ca.dataset.hue = hueOf(e); ca.dataset.place = e; ca.setAttribute('role', 'cell'); K.held(ca); cellsA[e] = ca;
      if (N.b) { var cb = at(el('div', 'g7pvt-cell', table), e, Y.b); cb.dataset.hue = hueOf(e); K.held(cb); cellsB[e] = cb; }
      if (EQ) { var cs = at(el('div', 'g7pvt-cell sum', table), e, Y.sum); cs.dataset.hue = hueOf(e); K.held(cs); cellsS[e] = cs; }
    }
    /* the lines where the number breaks into groups (the line of G07P1C03's table, here at every comma) */
    var breaks = commaAfter(sys).filter(function (k) { return k < P; }).map(function (k) {
      var b = el('div', 'g7pvt-break', table); b.dataset.k = k; b.style.left = (colX[k - 1] - GG / 2) + 'px'; b.style.top = Y.name + 'px';
      b.style.height = ((N.b ? Y.b : Y.a) + TH - Y.name) + 'px'; K.held(b); return b;
    });

    /* digits in cells */
    function digitEl(cell, d) { var s = el('span', 'g7pvt-digit', cell, d); K.held(s); return s; }
    function fill(cells, s, held) { var out = []; for (var e = 0; e < P; e++) { var c = cells[e]; c.textContent = ''; var d = digitAt(s, e); if (d) { var sp = digitEl(c, d); if (!held) K.release(sp); out.push(sp); } } return out; }

    /* lines under the table: the number as written, its name, terms, a note */
    var lines = el('div', 'g7pvt-lines', root); lines.style.top = (Y.line) + 'px';
    function line(cls) { var l = el('div', 'g7pvt-line ' + (cls || ''), lines); K.held(l); return l; }
    var lnNum = line('num'), lnNum2 = both ? line('num am') : null, lnSay = line('say'), lnTerms = line('terms');

    /* a number's name in the final style of the naming boards (29 Dec, option 7): each group's words together, the
       number words dark, the place word bold in the group's colour, a line in that colour under the group */
    function nameInto(ln, s, sy) {
      ln.textContent = ''; var g = groupsOf(sy), PWx = sy === 'american' ? AM_WORD : IN_WORD, firstG = true;
      for (var gi = g.length - 1; gi >= 0; gi--) {
        var n = groupValue(s, sy, gi); if (!n) continue;
        if (!firstG) ln.appendChild(document.createTextNode(' ')); firstG = false;
        var grp = el('span', 'g7pvt-ngrp', ln); grp.dataset.hue = HUES[gi];
        var nw = el('span', 'g7pvt-nw', grp, gi === 0 ? w3(n) : (n < 100 ? w2(n) : w3(n))); nw.dataset.hue = HUES[gi];
        if (gi) { grp.appendChild(document.createTextNode(' ')); var pw = el('span', 'g7pvt-nw pw', grp, PWx[gi]); pw.dataset.hue = HUES[gi]; }
      }
      ln.classList.add('calm');
    }

    /* the number with commas, as pieces: digits hued by group, commas as gaps the child can tap */
    function writeNumber(ln, s, sy, o) {
      o = o || {}; ln.textContent = ''; var at2 = commaAfter(sy), gaps = [];
      if (o.label) el('span', 'g7pvt-label', ln, o.label);
      for (var e = s.length - 1; e >= 0; e--) {
        var d = el('span', 'g7pvt-d', ln, digitAt(s, e));
        if (sy === sys && !o.ink) d.dataset.hue = HUES[groupOf(sy, e)];   // the table's groups only: the other system's line stays in ink, so its colours never clash with the table's
        if (e) {
          var isC = at2.indexOf(e) >= 0;
          if (o.child) { var g = el('button', 'g7pvt-gap', ln); g.type = 'button'; g.dataset.place = e; g.setAttribute('aria-label', 'a comma after the ' + IN_NAME[e].toLowerCase() + ' place'); g.setAttribute('aria-pressed', 'false'); gaps.push(g); }
          else if (isC && o.commas) el('span', 'g7pvt-comma', ln, ',');
        }
      }
      return gaps;
    }

    /* the sum as written at the top: the number and the step in ink (29 Dec), the answer's digits in their groups' colours */
    var eq = EQ ? el('div', 'g7pvt-eq', root) : null, EQS = {};
    if (eq) { eq.style.top = Y.eq + 'px'; K.held(eq); eq.setAttribute('aria-live', 'polite'); }
    function eqNum(parent, s, plain) {
      var box = el('span', 'g7pvt-eqn' + (plain ? ' plain' : ''), parent), ds = [], at2 = commaAfter(sys);
      for (var e = s.length - 1; e >= 0; e--) { var d = el('span', 'g7pvt-d', box, digitAt(s, e)); if (!plain) d.dataset.hue = HUES[groupOf(sys, e)]; ds[e] = d; if (e && at2.indexOf(e) >= 0) el('span', 'g7pvt-comma', box, ','); }
      return { box: box, d: ds };
    }
    function writeEq(r) {
      eq.textContent = '';
      EQS.from = eqNum(eq, r.from, true); EQS.sign = el('span', '', eq, r.step > 0 ? '+' : '\u2212'); EQS.step = eqNum(eq, String(Math.abs(r.step)), true);
      EQS.eqs = el('span', '', eq, '='); K.held(EQS.eqs); EQS.res = eqNum(eq, r.to); final(EQS.res.box); K.held(EQS.res.box);
      EQS.eqs.style.display = EQS.res.box.style.display = 'none';   // the sum stays centred until its answer comes (29 Dec)
    }
    function note(num, text) { var n = el('div', 'g7pvt-note', num.box); el('div', 'bracket', n).style.width = num.box.offsetWidth + 'px'; el('div', '', n, text); K.held(n); return n; }
    /* Content Canvas's hand taps the sum once round (its tap hint), then goes */
    function tap() {
      var h; try { h = CC.tapHint(eq); } catch (err) { return Promise.resolve(); }
      return api.wait(tok('--cc-hint-loop') || 1600).then(function () { h.stop(); });
    }
    /* a copy of what is at src (one element, or several taken as one box) travels in Canvas's arc and lands on to, then is gone */
    function flyFrom(src, to, build) {
      src = [].concat(src); var R = root.getBoundingClientRect(), s = (R.width / (root.offsetWidth || BOARD_W)) || 1, L = 1e9, T = 1e9, Rr = -1e9, B = -1e9;
      src.forEach(function (e) { var r = e.getBoundingClientRect(); L = Math.min(L, r.left); T = Math.min(T, r.top); Rr = Math.max(Rr, r.right); B = Math.max(B, r.bottom); });
      var g = el('div', 'g7pvt-fly', root); build(g);
      g.style.left = (L - R.left) / s + 'px'; g.style.top = (T - R.top) / s + 'px'; g.style.width = (Rr - L) / s + 'px'; g.style.height = (B - T) / s + 'px';
      return CC.place([g], { to: to, path: 'arc' }).then(function () { g.remove(); });
    }
    function tpos(e) { var T = table.getBoundingClientRect(), s = (T.width / (table.offsetWidth || TW)) || 1, r = e.getBoundingClientRect(); return { x: (r.left - T.left) / s, y: (r.top - T.top) / s, w: r.width / s, h: r.height / s }; }
    function gone(els) { els = els.filter(Boolean); return els.length ? CC.leave(els).then(function () { els.forEach(function (e) { if (e !== eq) e.remove(); }); }) : Promise.resolve(); }

    /* a copy of the table's row, with its commas, moves down and shrinks onto the number written under the table (29 Dec).
       move: the table's own commas go with it (teach); else copies go and the table keeps its commas. The digits turn to the
       written number's colour on the way. */
    function rowDown(top, cms, move) {
      var copy = el('div', 'g7pvt-copy', table), x0 = colX[cur.length - 1], w0 = colX[0] + CW - x0, ink = [];
      copy.style.left = x0 + 'px'; copy.style.top = top + 'px'; copy.style.width = w0 + 'px';
      var target = [].slice.call(lnNum.querySelectorAll('.g7pvt-d')).reverse();
      for (var e = 0; e < cur.length; e++) { var d = el('div', 'g7pvt-copyd', copy, digitAt(cur, e)); d.dataset.hue = hueOf(e); d.style.left = (colX[e] - x0) + 'px'; d.style.width = CW + 'px'; ink.push([d, target[e]]); }
      cms.forEach(function (c) { var k = move ? c : el('div', 'g7pvt-tcomma', copy, ','); k.style.left = (parseFloat(c.style.left) - x0) + 'px'; k.style.top = '0'; if (move) copy.appendChild(c); });
      var t = tpos(lnNum.querySelector('.g7pvt-d')), last = tpos([].slice.call(lnNum.querySelectorAll('.g7pvt-d')).pop()), sc = (last.x + last.w - t.x) / w0, dur = tok('--cc-morph') || 600;
      api.snd('whoosh');
      if (copy.animate) ink.forEach(function (p) { var to = getComputedStyle(p[1]).color, fr = getComputedStyle(p[0]).color; if (to !== fr) p[0].animate([{ color: fr }, { color: to }], { duration: dur, fill: 'forwards' }); });
      var go = copy.animate ? copy.animate([{ transform: 'none' }, { transform: 'translate(' + (t.x - x0) + 'px,' + (t.y + t.h / 2 - top - TH * sc / 2) + 'px) scale(' + sc + ')' }],
        /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
        { duration: dur, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(function () {}) : Promise.resolve();
      return go.then(function () { copy.remove(); });
    }

    /* ---- stages ---- */
    /* the swap and the strike (29 Dec): no empty table first; step 1 is the table with the number already in it */
    var FILLED = (!!v.swap || !!v.strike) && !EQ && v.mode !== 'child' && !TEACH && !NTM && !N.b;
    if (EQ) stage('sum-in', 'The sum comes in, and a hand taps it', function () { writeEq(rounds[0]); return CC.appear([eq]).then(tap); });
    stage('table-in', FILLED ? 'The table comes in with the number in it' : 'The table comes in', function () {
      var ins = groupTiles.filter(function (t) { return t && groupsOf(sys)[+t.dataset.gi][1] < shownTo; }).concat(
        names.filter(function (n, e) { return n && e < shownTo; }), cellsA.filter(function (c, e) { return c && e < shownTo; }), cellsB.filter(Boolean),
        breaks.filter(function (b) { return +b.dataset.k < shownTo; }));
      if (SUB) ins.unshift(frame, frameL);
      else if (TEACH || NTM) { writeNumber(lnNum, cur, sys, { ink: true }); K.release(lnNum); ins.push(lnNum); }   // the number in black under the table, no commas
      if (FILLED) ins = ins.concat(fill(cellsA, cur, true).slice().reverse());
      return CC.appear(ins, { stagger: tok('--cc-stagger') / 3 });
    }, { pause: FILLED });

    if (v.mode === 'child') {
      /* the child builds the number with Content Canvas's drag and drop (its drag-drop control; review round 2, 30 Dec): draggable
         tiles 0 to 9 on Canvas's tray, carried by ContentCanvas.bindDrag (drag; or tap a card, then a place; or the keys). The
         place under the card lights, in its group's hue. A right card snaps in and a new one comes to its spot in the tray,
         since a digit can be needed again. */
      var tray = el('div', 'g7pvt-tray', root), built = {}, unbind = [];
      tray.style.top = (Y.a + TH + 48) + 'px'; K.held(tray);
      var say = el('div', 'g7pvt-say', root); say.setAttribute('role', 'status');
      function places() { return root.dataset.live !== 'build' ? [] : cellsA.map(function (c, e) { return { el: c, key: e, label: names[e].textContent }; }).reverse(); }
      function lightUp(t, on) { if (t) t.el.toggleAttribute('data-over', on); }
      function card(seat, d) {
        /* canvas-check: allow a new card's starting state, set before it is on the board; every later change goes through setState */
        var c = el('button', 'cc-chip g7pvt-card', seat, d); c.type = 'button'; c.dataset.tappable = ''; c.dataset.ccKind = 'control'; c.dataset.state = 'default'; c.dataset.label = d;
        c.setAttribute('aria-label', 'digit ' + d);
        unbind[+d] = CC.bindDrag(c, { places: places, tap: true, light: lightUp, say: function (t) { say.textContent = t; }, name: function () { return 'digit ' + d; }, drop: function (t) { tryPut(t.key, d, c); } });
        return c;
      }
      '0123456789'.split('').forEach(function (d) { card(el('span', 'g7pvt-seat', tray), d); });
      function mid(n) { var r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
      function tryPut(e, d, c) {
        c.dataset.ccBusy = '';   // Canvas's mark that the drop has been answered
        if (digitAt(N.a, e) !== d) {   /* a wrong digit does not stay (29 Dec): Canvas's refused drop, red on the way and normal once home (review round 3, 30 Dec) */
          act('wrong', { place: e, digit: d }); CC.setState(c, 'wrong');
          CC.returnHome(c).then(function () { CC.setState(c, 'default', { sound: false }); delete c.dataset.ccBusy; }); return;
        }
        built[e] = d; var str = ''; for (var k = P - 1; k >= 0; k--) str += built[k] != null ? built[k] : '_';
        act('place', { place: e, digit: d, built: str });
        var sc = root.getBoundingClientRect().width / BOARD_W || 1, m = mid(c), t = mid(cellsA[e]), o = (c.style.translate || '0px 0px').split(' ').map(parseFloat), seat = c.parentNode, focused = document.activeElement === c;
        CC.snap(c, function () { c.style.translate = (o[0] + (t[0] - m[0]) / sc) + 'px ' + ((o[1] || 0) + (t[1] - m[1]) / sc) + 'px'; }).then(function () {
          unbind[+d](); c.remove();
          var cell = cellsA[e]; cell.textContent = ''; el('span', 'g7pvt-digit', cell, d); done(e); CC.settle(cell);
          cell.classList.add('ok'); setTimeout(function () { cell.classList.remove('ok'); }, tok('--cc-hold') || 1100);
          var n = card(seat, d); if (focused) n.focus(); return CC.appear([n]);
        });
      }
      /* the number to build, at the top of the board from the start (29 Dec): Build 3,40,00,600 */
      var headB = el('div', 'g7pvt-chead big', root), headD = {}; K.held(headB); el('span', 'g7pvt-wd', headB, 'Build ');
      (function () { var at = commaAfter(sys); for (var e = N.a.length - 1; e >= 0; e--) { headD[e] = el('span', 'g7pvt-hd', headB, digitAt(N.a, e)); if (e && at.indexOf(e) >= 0) headB.appendChild(document.createTextNode(',')); } })();
      /* a digit put in its place (29 Dec): the place flashes green for a moment, and that digit of the number at the
         top takes its place's colour, so the child sees which digits are done */
      function done(e) { var h = headD[e]; if (h) { h.dataset.hue = hueOf(e); h.classList.add('done'); } }
      var fs0 = stages[0], fr0 = fs0.run;
      fs0.run = function () { return Promise.all([fr0.apply(this, arguments), CC.appear([headB])]); };
      stage('build', 'The child builds the number from digit cards', function () { root.dataset.live = 'build'; return CC.appear([tray]); }, { learner: true });
      stage('built', 'The board puts the number in', function () {
        root.dataset.live = ''; unbind.forEach(function (u) { u(); }); var fix = []; Object.keys(headD).forEach(function (e) { done(+e); });
        for (var k = 0; k < P; k++) { var want = digitAt(N.a, k); if ((built[k] || '') !== want) { cellsA[k].textContent = ''; if (want) { var s = digitEl(cellsA[k], want); fix.push(s); } } }
        return CC.leave([tray]).then(function () { return fix.length ? CC.appear(fix) : null; });
      });
    } else {
      if (EQ) stage('digits-in', 'The number jumps into the table', function () {
        var n = cur.length, ds = []; for (var e0 = 0; e0 < n; e0++) { cellsA[e0].textContent = ''; ds.push(null); }
        return Promise.all(ds.map(function (x, e) {
          return api.wait((n - 1 - e) * tok('--cc-stagger') / 2).then(function () {
            var src = EQS.from.d[e]; return flyFrom(src, cellsA[e], function (g) { g.textContent = src.textContent; g.style.fontSize = getComputedStyle(src).fontSize; });
          }).then(function () { return CC.settle(el('span', 'g7pvt-digit', cellsA[e], digitAt(cur, e))); });
        }));
      });
      else if (TEACH || NTM) stage('digits-in', 'The number jumps up into the table and is gone from under it', function () {
        var n = cur.length, src = SUB ? v._src.slice(0, n) : [].slice.call(lnNum.querySelectorAll('.g7pvt-d')).reverse();   // src[e] is place e; with two charts, from the number at the top, which stays
        for (var e0 = 0; e0 < n; e0++) cellsA[e0].textContent = '';
        return Promise.all(src.map(function (sd, e) {
          return api.wait((n - 1 - e) * tok('--cc-stagger') / 2).then(function () {
            var f = flyFrom(sd, cellsA[e], function (g) { g.textContent = sd.textContent; g.style.fontSize = getComputedStyle(sd).fontSize; });
            if (!SUB) sd.style.visibility = 'hidden'; return f;
          }).then(function () { return CC.settle(el('span', 'g7pvt-digit', cellsA[e], digitAt(cur, e))); });
        })).then(function () { if (!SUB) { K.held(lnNum); lnNum.textContent = ''; } });
      });
      else if (!FILLED) stage('digits-in', 'The digits go into their places', function () {
        var ds = fill(cellsA, cur, true); api.snd('drop');
        return CC.appear(ds.slice().reverse(), { stagger: tok('--cc-stagger') });
      });
    }

    /* +step: each round in three stages, as G07P1C03's column add (28 and 29 Dec).
       add: the step's digits jump from the sum into a row under the number, in ink; the + stands outside the table on the
       left; a rule under them.
       carry: from the Ones, place by place: a light band of the place's colour flows down the place to the sum's row, the
       place's total comes in whole (10), and its 1 jumps over the next place as a carry, the 0 staying. The first two places
       go slowly, the rest faster; the places the step does not reach come down together. A carry out of the last place lands
       in the sum's row where the new place will be. The stage ends there, the new number formed but not named: the journey
       can ask what it is (the kit asks nothing).
       reveal: the number, the step and the carries go; the sum moves up into the number's row; a new place comes into the
       table in gold, then takes its group's colour; the new number jumps up beside the sum; and, when the step crosses
       into a new place at its edge, short arrows name the largest number of the shorter length and the smallest of the
       longer (edges). Taking away (a step below 0) is the same column work with borrows (takeAway). */
    function isEdge(small, big) { return small === nines(small.length) && big === '1' + new Array(big.length).join('0') && big.length === small.length + 1; }
    function slow(i) { return i < 2; }
    var NAME_BOTTOM = Y.name + NH;   // the band flows from the place's name tile, touching it (29 Dec)
    var CLOSE = NAME_BOTTOM + 6;     // the answer's row, with no room left for carries: as close to the names as a table with no sum (29 Dec)
    function rowTo(y) {   /* the number's row moves up to the names (the answer) or down to leave room for carries (a next step) */
      return CC.glide(cellsA.filter(Boolean), function () {
        cellsA.forEach(function (c) { c.style.top = y + 'px'; }); breaks.forEach(function (b) { b.style.height = (y + TH - Y.name) + 'px'; });
      });
    }
    function band(k, fromY, d) {   /* G07P1C03's band: the place's light colour, drawn down from under its name tile to the sum's row */
      var b = el('div', 'g7pvt-band', table); b.dataset.hue = hueOf(k);
      b.style.left = (colX[k] + TI) + 'px'; b.style.width = (CW - 2 * TI) + 'px'; b.style.top = fromY + 'px'; b.style.height = (Y.sum + TH - fromY) + 'px';
      if (!b.animate) return Promise.resolve(b);
      /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
      return b.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: d, easing: 'ease-in-out', fill: 'forwards' }).finished.then(function () { return b; }, function () { return b; });
    }
    function newColumns(len, fin) {   /* places the sum has reached come into the table in their group's colour */
      if (len <= shownTo) return Promise.resolve();
      var from = shownTo, ins = [];
      for (var e = from; e < len; e++) { ins.push(names[e], cellsA[e]); }
      breaks.forEach(function (b) { if (+b.dataset.k >= from && +b.dataset.k < len) ins.push(b); });
      groupTiles.forEach(function (t) {
        if (!t) return; var g = groupsOf(sys)[+t.dataset.gi];
        if (g[1] >= from && g[1] < len) { ins.push(t); groupW(g, len, t); }
        else if (g[1] < from && g[2] >= from) groupW(g, len, t);   // a group the new place joins grows over it
      });
      shownTo = len; api.snd('pop');
      return CC.appear(ins).then(function () {
        if (fin) { var e = +fin.dataset.place; cellsA[e].textContent = ''; el('span', 'g7pvt-digit', cellsA[e], fin.textContent); fin.remove(); }
        return api.wait(tok('--cc-swell') || 900);
      });
    }

    /* a column take-away (29 Dec), as the column add: from the Ones, place by place. Where the top digit is too small
       it borrows: the nearest place to the left with something to lend is struck and its new value written small above it,
       every 0 on the way is struck with 9 above it, and the place itself gets 10 more above it (as G07P1C03 marks a carry,
       a small muted tile on the top). Then a band flows down the place and its difference comes into the row under the rule.
       The places the step does not reach come down together; a place left at 0 on the left stays empty (no leading 0). */
    function takeAway(r, sAbs) {
      var flen = r.from.length, slen = sAbs.length, val = [], ones = {}, worked = 0, sums = cellsS.slice(0, shownTo);
      for (var k0 = 0; k0 < flen; k0++) val[k0] = +digitAt(r.from, k0);
      sums.forEach(function (c) { c.textContent = ''; });
      /* the borrow, as G07P1C03's column kit (29 Dec: "as 17 - 0.05"): the place that lends is crossed out with
         one slanting line in its own colour (a 10, its small 1 and its 0, crossed as one number); a copy of it goes up over the
         place into a gold box, where it splits into "{n-1} + 1"; the 1 goes to the place on the right and sits small beside its
         digit (10), in that place's colour; the {n-1} rests above, grey, with no box. Each 0 on the way lends in turn. */
      function strike(m) {
        var sl = el('div', 'g7pvt-slash' + (ones[m] ? ' wide' : ''), cellsA[m]); api.snd('scratch');
        /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
        if (sl.animate) sl.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: tok('--cc-enter') || 340, easing: 'ease-out' });
        return api.wait(tok('--cc-enter') || 340);
      }
      function lend(m, to, slowly) {
        var n1 = val[m] - 1, srcEls = [cellsA[m].querySelector('.g7pvt-one'), cellsA[m].querySelector('.g7pvt-digit')].filter(Boolean);   // the small 1 first: the copy reads 10, not 01 (29 Dec)
        return strike(m).then(function () {
          var box = el('div', 'g7pvt-bsplit', table); box.dataset.hue = hueOf(m); box.style.top = Y.carry + 'px';
          var nv = el('span', 'nv', box, String(n1)), plus = el('span', 'pl', box, ' + '), one = el('span', 'one', box, '1'); K.held(box);
          box.style.left = (colX[m] + CW / 2) + 'px';
          /* canvas-check: allow the board's own sizes, fitted to its 1200 stage (approved look, 30 Dec) */
          return flyFrom(srcEls, box, function (g) { g.dataset.hue = hueOf(m); g.textContent = srcEls.map(function (x) { return x.textContent; }).join(''); g.style.fontSize = '29px'; }).then(function () {
            K.release(box); api.snd('pop'); return api.wait((tok('--cc-morph') || 600) + (slowly ? 300 : 0));
          }).then(function () {
            var small = el('span', 'g7pvt-one', cellsA[to], '1'); K.held(small); ones[to] = small;
            /* canvas-check: allow the board's own sizes, fitted to its 1200 stage (approved look, 30 Dec) */
            var go = flyFrom(one, small, function (g) { g.dataset.hue = hueOf(to); g.textContent = '1'; g.style.fontSize = '29px'; });
            one.style.visibility = 'hidden'; plus.remove(); one.remove(); box.classList.add('rest');   // the {n-1} rests, grey, no box
            val[m] = n1; return go.then(function () { K.release(small); val[to] += 10; api.snd('tick'); return CC.settle(small); });
          });
        });
      }
      function borrow(k, slowly) {
        var j = k + 1; while (j < flen && val[j] === 0) j++;
        if (j >= flen) return Promise.resolve();
        var p0 = Promise.resolve();
        for (var m = j; m > k; m--) (function (m) { p0 = p0.then(function () { return lend(m, m - 1, slowly); }); })(m);
        return p0;
      }
      function digitIn(k, t) { if (!t) return null; var d = el('span', 'g7pvt-digit', cellsS[k], t); K.held(d); return d; }
      function lead(k, v) { return v === 0 && k >= r.to.length; }   // nothing written for a 0 on the left
      var p1 = CC.appear(sums);
      for (var k = 0; k < slen; k++) (function (k) {
        p1 = p1.then(function () {
          var sub = +digitAt(sAbs, k), i = worked++, slowly = i < 2;
          var bnd;   // as G07P1C03: the band comes down the place first, then any borrow, then its difference
          return band(k, NAME_BOTTOM + 4, slowly ? 520 : 220).then(function (b) { bnd = b; return val[k] < sub ? borrow(k, slowly) : null; }).then(function () {
            var b = bnd, dv = val[k] - sub, d = lead(k, dv) ? null : digitIn(k, String(dv)); api.snd('tick');
            return (d ? CC.appear([d]) : Promise.resolve()).then(function () { return api.wait(slowly ? (tok('--cc-enter') || 340) * 1.5 : 120); }).then(function () { return gone([b]); });
          });
        });
      })(k);
      return p1.then(function () {   // the places the step does not reach come down as they now are, together
        var ks = []; for (var j = slen; j < flen; j++) ks.push(j);
        if (!ks.length) return;
        return Promise.all(ks.map(function (j) { return band(j, NAME_BOTTOM + 4, 260); })).then(function (bs) {
          var ds = ks.map(function (j) { return lead(j, val[j]) ? null : digitIn(j, String(val[j])); }).filter(Boolean);
          api.snd('tick'); return CC.appear(ds).then(function () { return gone(bs); });
        });
      }).then(function () { cur = r.to; });
    }

    rounds.forEach(function (r, ri) {
      var sAbs = String(Math.abs(r.step)), plus = r.step > 0, addEls = [], fin = null;
      stage('add-' + r.tag, (plus ? '+ ' : '\u2212 ') + withCommas(sAbs, sys) + ' jumps in under the number', function () {
        var p0 = Promise.resolve(); delete root.dataset.tiles;
        if (ri > 0) p0 = Promise.all([rowTo(Y.a), CC.leave([eq])]).then(function () { writeEq(r); return CC.appear([eq]); }).then(tap);
        return p0.then(function () {
          var cells = [];
          for (var k = 0; k < sAbs.length; k++) { var c = at(el('div', 'g7pvt-add', table), k, Y.add); K.held(c); cells.push(c); }
          var left = colX[shownTo - 1] - Math.round(CW * 0.75), sg = el('div', 'g7pvt-sign', table, plus ? '+' : '\u2212');
          sg.style.left = left + 'px'; sg.style.width = Math.round(CW * 0.6) + 'px'; sg.style.top = Y.add + 'px'; K.held(sg);
          var rule = el('div', 'g7pvt-rule', table); rule.style.left = left + 'px'; rule.style.width = (TW - left) + 'px'; rule.style.top = Y.rule + 'px'; K.held(rule);
          addEls = cells.concat([sg, rule]);
          return CC.appear(cells.concat([sg])).then(function () {
            return Promise.all(cells.map(function (c, k) {
              return api.wait((sAbs.length - 1 - k) * tok('--cc-stagger') / 2).then(function () {
                var src = EQS.step.d[k]; return flyFrom(src, c, function (g) { g.textContent = src.textContent; g.style.fontSize = getComputedStyle(src).fontSize; });
              }).then(function () { return CC.settle(el('span', 'g7pvt-digit', c, digitAt(sAbs, k))); });
            }));
          }).then(function () { return CC.appear([rule]); });
        });
      });

      stage('carry-' + r.tag, plus ? 'Added place by place from the ones, each carry jumping to the next place' : 'Taken away place by place from the ones, borrowing where a digit is too small', function () {
        if (!plus) return takeAway(r, sAbs);
        var sums = cellsS.slice(0, shownTo), carryIn = {}, worked = 0, flen = r.from.length, slen = sAbs.length, stop = false;
        sums.forEach(function (c) { c.textContent = ''; });
        function col(k) {
          return function () {
            if (stop) return;
            var top = digitAt(r.from, k), ad = k < slen ? digitAt(sAbs, k) : '', c = carryIn[k];
            if (!top && !ad) { stop = true; return; }
            if (!ad && !c) {   // the places the step does not reach come down as they are, together
              stop = true; var ks = []; for (var j = k; j < flen; j++) ks.push(j);
              return Promise.all(ks.map(function (j) { return band(j, NAME_BOTTOM + 4, 260); })).then(function (bs) {
                var ds = ks.map(function (j) { var d = el('span', 'g7pvt-digit', cellsS[j], digitAt(r.from, j)); K.held(d); return d; });
                api.snd('tick'); return CC.appear(ds).then(function () { return gone(bs); });
              });
            }
            var i = worked++, tot = +(top || 0) + +(ad || 0) + (c ? 1 : 0);
            return band(k, NAME_BOTTOM + 4, slow(i) ? 520 : 220).then(function (b) {
              var spans = String(tot).split('').map(function (ch) { var d = el('span', 'g7pvt-digit', cellsS[k], ch); K.held(d); return d; });
              api.snd('tick');
              return CC.appear(spans).then(function () { return api.wait(slow(i) ? (tok('--cc-enter') || 340) * 1.5 : 120); }).then(function () {
                if (tot < 10) return gone([b]);
                return (slow(i) ? CC.pulse([cellsS[k]]) : Promise.resolve()).then(function () {
                  var one = spans[0], p = tpos(one), last = !digitAt(r.from, k + 1) && k + 1 >= slen;
                  var chip = el('div', last ? 'g7pvt-free' : 'g7pvt-carry', table, '1'), wd = last ? CW : 30, ht = last ? TH : 29;
                  chip.style.width = wd + 'px'; chip.style.left = (p.x + p.w / 2 - wd / 2) + 'px'; chip.style.top = (p.y + p.h / 2 - ht / 2) + 'px'; chip.dataset.place = k + 1;
                  one.remove();
                  return CC.arc([chip], function () {
                    chip.style.left = (last ? colX[k + 1] : colX[k + 1] + (CW - wd) / 2) + 'px'; chip.style.top = (last ? Y.sum : Y.carry) + 'px';
                  /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
                  }, slow(i) ? {} : { duration: 320 }).then(function () { if (last) fin = chip; else carryIn[k + 1] = chip; return gone([b]); });
                });
              });
            });
          };
        }
        var p1 = CC.appear(sums);
        for (var k = 0; k < P; k++) p1 = p1.then(col(k));
        return p1.then(function () { cur = r.to; });
      });

      stage('reveal-' + r.tag, 'The new number' + (v.edges ? ', and the largest and smallest' : ''), function () {
        var p2;
        if (plus) {
          var tops = []; for (var e = 0; e < P; e++) if (cellsA[e].firstChild) tops.push(cellsA[e].firstChild);
          /* one move (29 Dec): the number, the step and the carries fade while the sum's row rises to the names; no
             empty tile shows its box meanwhile. The risen digits then go into the number's tiles, which stand there unseen. */
          var sumCells = cellsS.slice(0, shownTo); root.dataset.moving = '';
          p2 = Promise.all([
            gone(tops.concat(addEls, [].slice.call(table.querySelectorAll('.g7pvt-carry')))),
            CC.glide(sumCells.concat(fin ? [fin] : []), function () { sumCells.forEach(function (c) { c.style.top = CLOSE + 'px'; }); if (fin) fin.style.top = CLOSE + 'px'; })
          ]).then(function () {
            cellsA.forEach(function (c) { c.style.top = CLOSE + 'px'; }); breaks.forEach(function (b) { b.style.height = (CLOSE + TH - Y.name) + 'px'; });
            for (var e = 0; e < shownTo; e++) { cellsA[e].textContent = ''; [].slice.call(cellsS[e].children).forEach(function (d) { cellsA[e].appendChild(d); }); }
            sumCells.forEach(function (c) { c.setAttribute('hidden', ''); c.style.top = Y.sum + 'px'; });
            if (fin && +fin.dataset.place < shownTo) { var k = +fin.dataset.place; cellsA[k].textContent = ''; el('span', 'g7pvt-digit', cellsA[k], '1'); fin.remove(); fin = null; }
            var f = fin; fin = null; return newColumns(r.to.length, f);
          }).then(function () { delete root.dataset.moving; root.dataset.tiles = 'tint'; });
        } else {
          /* taking away (29 Dec), as the sum: the number, the step and the borrows fade while the difference's row rises
             to the names; its digits go into the number's tiles; a place the difference does not reach stays empty */
          var tops2 = []; for (var e2 = 0; e2 < P; e2++) tops2 = tops2.concat([].slice.call(cellsA[e2].children));
          var diffCells = cellsS.slice(0, shownTo); root.dataset.moving = '';
          p2 = Promise.all([
            gone(tops2.concat(addEls, [].slice.call(table.querySelectorAll('.g7pvt-bsplit')))),
            CC.glide(diffCells, function () { diffCells.forEach(function (c) { c.style.top = CLOSE + 'px'; }); })
          ]).then(function () {
            cellsA.forEach(function (c) { c.style.top = CLOSE + 'px'; }); breaks.forEach(function (b) { b.style.height = (CLOSE + TH - Y.name) + 'px'; });
            for (var e = 0; e < shownTo; e++) { cellsA[e].textContent = ''; [].slice.call(cellsS[e].children).forEach(function (d) { cellsA[e].appendChild(d); }); }
            diffCells.forEach(function (c) { c.setAttribute('hidden', ''); c.style.top = Y.sum + 'px'; });
            delete root.dataset.moving; root.dataset.tiles = 'tint';
            /* a place the difference does not reach dims a little: its empty tile, its name, and its group's tile when none of
               the group's places is reached (29 Dec: the Lakhs, pink, beside the blank box) */
            for (var e3 = r.to.length; e3 < shownTo; e3++) { cellsA[e3].dataset.dim = ''; if (names[e3]) names[e3].dataset.dim = ''; }
            groupTiles.forEach(function (t) { if (t && groupsOf(sys)[+t.dataset.gi][1] >= r.to.length && groupsOf(sys)[+t.dataset.gi][1] < shownTo) t.dataset.dim = ''; });
          });
        }
        /* the last step, with its name and commas to come: the answer goes up to the sum only after it is written under
           the table (names) (29 Dec) */
        if ((DEFER || DEFER2) && ri === rounds.length - 1) return p2;
        return p2.then(function () { var row = []; for (var e = r.to.length - 1; e >= 0; e--) row.push(cellsA[e]); return answerUp(r, row); });
      });
    });
    var DEFER = EQ && v.names && v.commas === 'shown';
    /* a step with no name (29 Dec: 1,00,000 - 1, then the three steps by 10): the last answer is written with its commas
       under the table first, then it goes up beside the sum with its labels; no separate commas step after */
    var DEFER2 = EQ && !v.names && v.commas === 'shown';
    function answerUp(r, src) {   /* the sum moves aside for "=", a copy of the answer jumps up beside it, then the arrows */
      return CC.glide([EQS.from.box, EQS.sign, EQS.step.box], function () { EQS.eqs.style.display = EQS.res.box.style.display = ''; }).then(function () { return CC.appear([EQS.eqs]); }).then(function () {
        return flyFrom(src, EQS.res.box, function (g) { g.style.fontSize = getComputedStyle(eq).fontSize; eqNum(g, r.to); });
      }).then(function () {
        K.release(EQS.res.box); api.snd('pop');
        var big = r.to.length > r.from.length ? r.to : r.from, small = big === r.to ? r.from : r.to;
        return CC.settle(EQS.res.box).then(function () {
          if (!v.edges || r.to.length === r.from.length || !isEdge(small, big)) return;
          var ns = [r.from, r.to].map(function (x) { return note(x === r.from ? EQS.from : EQS.res, (x === big ? 'smallest ' : 'largest ') + x.length + '-digit number'); });
          return CC.appear(ns, { stagger: tok('--cc-stagger') });
        });
      });
    }

    if (TOPN) {
      var headN = el('div', 'g7pvt-chead big', root, N.a); K.held(headN);
      var tn0 = stages[0], tr0 = tn0.run;
      tn0.run = function () { return Promise.all([tr0.apply(this, arguments), CC.appear([headN])]); };
    }

    /* the number written with its commas */
    if (DEFER2) {
      stage('commas', 'The ' + (+v.step < 0 ? 'difference' : 'new number') + ' with its commas, under the table; then it goes up beside the sum', function () {
        var top = parseFloat(cellsA[0].style.top), cms = breaks.filter(function (b) { return +b.dataset.k < cur.length; }).map(function (b) {
          var x = colX[+b.dataset.k - 1] - GG / 2, c = el('div', 'g7pvt-tcomma', table, ','); c.style.left = (x - 10) + 'px'; c.style.top = top + 'px'; K.held(c); return c;
        });
        writeNumber(lnNum, cur, sys, { commas: true }); K.held(lnNum);
        return CC.appear(cms, { stagger: tok('--cc-stagger') / 2 }).then(function () {
          return rowDown(top, cms, true);   // as 99,999 + 1: the table's commas go down with the digits
        }).then(function () { K.release(lnNum); return api.wait(tok('--cc-swell') || 900); }).then(function () {
          return answerUp(rounds[rounds.length - 1], [].slice.call(lnNum.querySelectorAll('.g7pvt-d, .g7pvt-comma')));
        });
      });
    } else if (v.commas === 'shown' && !(EQ && v.names) && !NTM && v.mode !== 'child') {   // after a step with names, the number comes in with its name (names); the child build shows it at the top already (29 Dec)
      stage('commas', 'The number written with its commas', function () {
        writeNumber(lnNum, cur, sys, { commas: true, label: both ? 'Indian' : null }); K.release(lnNum);
        var ins = [lnNum];
        if (both) { writeNumber(lnNum2, cur, 'american', { commas: true, label: 'American' }); K.release(lnNum2); ins.push(lnNum2); }
        return CC.appear(ins, { stagger: tok('--cc-stagger') });
      });
    } else if (TEACH) {
      /* teach (29 Dec; storyboard pvt-commas-storyboard.html): an arrow under the right three digits, pointing left,
         with "Start from the right" under it (no box, no hand: nothing to tap); then one gold box round the right three digits,
         from the place names down, and a comma onto the group line to their left; the box moves to the next two, a comma; and
         so on. Last, the same commas and a copy of the digits slide down and make the number, in black, under the table. */
      var r3 = colX[0] + CW, start = el('div', 'g7pvt-start', table); start.style.left = colX[Math.min(2, cur.length - 1)] + 'px';
      start.style.width = (r3 - colX[Math.min(2, cur.length - 1)]) + 'px'; start.style.top = (Y.a + TH + 12) + 'px';
      el('div', 'shaft', start); el('div', 'txt', start, 'Start from the right'); K.held(start);
      var tcs = [];
      stage('start-right', 'Start from the right: an arrow under the right three digits', function () { return CC.appear([start]); });
      var cks = commaAfter('indian').filter(function (k) { return k < cur.length; });
      cks.forEach(function (k, i) {
        var lo = i ? cks[i - 1] : 0, hi = k - 1;
        stage('comma-' + (i + 1), (i ? 'The next two digits' : 'The right three digits') + ' lit, and a comma to their left', function () {
          focusOn(range(lo, hi));
          var p0 = i ? api.wait(tok('--cc-morph') || 600) : CC.leave([start]);
          return p0.then(function () {
            var c = el('div', 'g7pvt-tcomma', table, ','); c.style.left = (colX[k - 1] - GG / 2 - 10) + 'px'; c.style.top = Y.a + 'px'; K.held(c); tcs.push(c);
            api.snd('drop'); return CC.appear([c]);
          });
        });
      });
      stage('commas-down', 'The commas and a copy of the digits slide down and make the number under the table', function () {
        focusOff(); writeNumber(lnNum, cur, 'indian', { commas: true, ink: true }); final(lnNum); K.held(lnNum);
        return api.wait(tok('--cc-enter') || 340).then(function () { return rowDown(Y.a, tcs, true); }).then(function () { K.release(lnNum); });
      });
    }

    /* the groups lit and named, then the whole name */
    if (v.names) {
      if (EQ) stage('names', 'The new number' + (v.commas === 'shown' ? ' with its commas, and its name, under it; then it goes up beside the sum' : '\u2019s name, under it'), function () {   /* after a step: only the name, in its first group's colour, under the number (29 Dec) */
        nameInto(lnSay, cur, sys); lnSay.classList.add('named');   // in the naming boards' final style (29 Dec)
        if (v.commas !== 'shown') { K.release(lnSay); return CC.appear([lnSay]); }
        K.held(lnSay);   // the name waits until the number has settled under the table (29 Dec)
        /* with commas shown (29 Dec): the commas come into the table's row on its group lines, then a copy of the row
           moves down, shrinking, and becomes the number written under the table; its name comes in with it */
        var top = parseFloat(cellsA[0].style.top), cms = breaks.filter(function (b) { return +b.dataset.k < cur.length; }).map(function (b) {
          var x = colX[+b.dataset.k - 1] - GG / 2, c = el('div', 'g7pvt-tcomma', table, ','); c.style.left = (x - 10) + 'px'; c.style.top = top + 'px'; K.held(c); return c;
        });
        writeNumber(lnNum, cur, sys, { commas: true, label: both ? 'Indian' : null }); K.held(lnNum);
        if (both) { writeNumber(lnNum2, cur, 'american', { commas: true, label: 'American' }); K.held(lnNum2); }
        return CC.appear(cms, { stagger: tok('--cc-stagger') / 2 }).then(function () {
          return rowDown(top, cms, true).then(function () {   // the table's commas go down with the digits; none stay in the table (29 Dec)
            K.release(lnNum); if (both) K.release(lnNum2);
            return (both ? CC.appear([lnNum2]) : Promise.resolve());
          }).then(function () {
            K.release(lnSay); return CC.appear([lnSay]);
          }).then(function () { return api.wait(tok('--cc-swell') || 900); }).then(function () {
            return answerUp(rounds[rounds.length - 1], [].slice.call(lnNum.querySelectorAll('.g7pvt-d, .g7pvt-comma')));   // then 1,00,000 goes up beside the sum
          });
        });
      });
      else if (NT) {
        /* "Start from the left" under the first group; then gold (no border) on each group in turn, from its group tile down;
           its number in words is written under the table in its group's colour, and a copy of its group tile slides down and
           becomes its place word (lakh, thousand); nothing for the Ones. The name starts a little left of the first digit and
           is sized to fit one line; once it is whole, a short pause, then it all turns black. */
        var gs = groupsOf(sys), topG = groupOf(sys, cur.length - 1), loTop = gs[topG][1], PW = sys === 'american' ? AM_WORD : IN_WORD;
        var startL = el('div', 'g7pvt-start right', table); startL.style.left = colX[cur.length - 1] + 'px';
        startL.style.width = (colX[loTop] + CW - colX[cur.length - 1]) + 'px'; startL.style.top = (Y.a + TH + 12) + 'px';
        el('div', 'shaft', startL); el('div', 'txt', startL, 'Start from the left'); K.held(startL);
        var nameLn = el('div', 'g7pvt-name-line', root); nameLn.style.top = Y.line + 'px'; nameLn.style.left = (X0 + colX[cur.length - 1] - 8) + 'px'; K.held(nameLn);
        nameLn.setAttribute('aria-live', 'polite');
        /* every naming board writes its name the same way (29 Dec): the number with its commas under the chart, then
           "=" and the words a little smaller, and the final style of the Indian and American boards */
        var ROW = true, WSCALE = 0.88, fitted = false, zeros = [], brAt = -1, rowLeft = 0, nameHost = nameLn, preNum = null, preEq = null;
        if (ROW) {   /* with the digits in the chart, the number with its commas comes under it, in the middle (29 Dec) */
          preNum = el('span', 'g7pvt-npre'); var pe0 = cur.length;
          withCommas(cur, sys).split('').forEach(function (ch) { var c = el('span', '', preNum, ch); if (ch !== ',') { pe0--; c.dataset.hue = HUES[groupOf(sys, pe0)]; } });
          preEq = el('span', 'g7pvt-neq', null, '='); K.held(preEq); nameHost = el('span', 'g7pvt-nwords');
          var dIn = stages.filter(function (st) { return st.id === (v._pre || '') + 'digits-in'; })[0], dRun = dIn.run;
          dIn.name = SUB ? SUB.split(' ')[0] + ': The digits jump down into the chart, and the number with its commas comes under it' : 'The number jumps up into the table, and the number with its commas comes under it';
          dIn.run = function () {
            return dRun.apply(this, arguments).then(function () {
              fitName(); nameLn.textContent = ''; nameLn.appendChild(preNum); K.held(preNum); K.release(nameLn);
              nameLn.style.left = Math.round((BOARD_W - nameLn.offsetWidth) / 2) + 'px';
              return CC.appear([preNum]);
            });
          };
        }
        function fitName() {
          if (fitted) return; fitted = true;
          var said = []; for (var q = topG; q >= 0; q--) { var t = groupWords(cur, sys, q); if (t) said.push(t); else if (q) said.push('zero ' + PW[q]); }   // the longest the line gets, "zero thousand" and all
          var probe = el('span', '', nameLn, said.join(' ')), w0 = probe.offsetWidth, room = BOARD_W - parseFloat(nameLn.style.left) - (SUB ? 40 : 24), k0 = room / w0;
          if (ROW) {   /* the row: the number, "=", then the words, on one line or two (the second starting under the first word),
                          the whole row inside the box and centred in it (29 Dec) */
            var box = BOARD_W - 96, parts = [], fs = parseFloat(getComputedStyle(nameLn).fontSize);
            for (var q2 = topG; q2 >= 0; q2--) { var t2 = groupWords(cur, sys, q2) || (q2 ? 'zero ' + PW[q2] : ''); if (t2) parts.push({ gi: q2, t: t2 }); }
            var wOf = function (txt) { probe.textContent = txt; return probe.offsetWidth; }, txt = function (a) { return a.map(function (x) { return x.t; }).join(' '); };
            var preW = wOf(withCommas(cur, sys)) + wOf('=') + 0.7 * fs, lw = wOf(said.join(' '));
            if (v._two && parts.length > 1) {   // two lines, broken between groups where the longer line is shortest
              var best = null;
              for (var j = 1; j < parts.length; j++) { var m = Math.max(wOf(txt(parts.slice(0, j))), wOf(txt(parts.slice(j)))); if (!best || m < best.m) best = { j: j, m: m }; }
              brAt = parts[best.j].gi; lw = best.m;
            }
            var padN = v._two && brAt >= 0 ? Math.max(parts.filter(function (x) { return x.gi > brAt; }).length, parts.filter(function (x) { return x.gi <= brAt; }).length) : parts.length;
            lw = lw * WSCALE + padN * 0.62 * fs;   // each group's words stand in a tint pill, a little wider than the words;   // the words are written a little smaller than the number (29 Dec)
            k0 = Math.min(1, box / (preW + lw)); rowLeft = Math.round((BOARD_W - (preW + lw) * k0) / 2);
          }
          probe.remove();
          if (k0 < 1) nameLn.style.fontSize = (parseFloat(getComputedStyle(nameLn).fontSize) * k0) + 'px';
        }
        function finish() {   // the whole name: a short pause, then it all turns black (29 Dec)
          return api.wait(1200).then(function () {
            /* an empty group, said as "zero thousand" while the name is built (29 Dec): a red border round it pulses
               as it fades away, the words close up, and a moment later the name turns black */
            if (!zeros.length) return;
            zeros.forEach(function (z) { z.classList.add('cross'); });
            /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
            var fades = zeros.map(function (z) { return z.animate ? z.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1600, easing: 'ease-in', fill: 'forwards' }).finished.catch(function () {}) : null; });
            return Promise.all([CC.pulse(zeros)].concat(fades)).then(function () {
              var rest = [].slice.call(nameLn.querySelectorAll('.g7pvt-nw')).filter(function (x) { return !x.closest('.g7pvt-nzero'); });
              return CC.glide(rest, function () { zeros.forEach(function (z) { var t = z.parentNode && z.parentNode.classList.contains('g7pvt-ngrp') ? z.parentNode : z, pv = t.previousSibling; if (pv && pv.nodeType === 3) pv.remove(); t.remove(); }); });
            }).then(function () { return api.wait(500); });
          }).then(function () {
            focusOff();
            /* two charts: once the name is whole, the number words turn dark and only the place words (crore, lakh, million,
               thousand) keep their group's colour, with the number's digits; less colour on the final screen (29 Dec) */
            /* the final row (29 Dec, option 7): number words dark and lighter, place words bold in their group's colour,
               a line in the group's colour under each group's words; the row then settles back to the middle */
            if (ROW) return api.wait(500).then(function () {
              nameLn.classList.add('calm');
              return CC.glide([preNum, preEq, nameHost], function () { nameLn.style.left = Math.round((BOARD_W - nameLn.offsetWidth) / 2) + 'px'; });
            });
            nameLn.classList.add('ink');   // and the whole name moves to the middle under the chart (29 Dec)
            return Promise.all([CC.glide([nameLn], function () { nameLn.style.left = Math.round((BOARD_W - nameLn.offsetWidth) / 2) + 'px'; })]);
          });
        }
        stage('start-left', 'Start from the left: an arrow under the first group', function () { return CC.appear([startL]); });
        for (var gi0 = topG; gi0 >= 0; gi0--) (function (gi) {
          var g = gs[gi], lo = g[1], hi = Math.min(g[2], cur.length - 1), n = groupValue(cur, sys, gi);
          var zero = !n && gi > 0, zeroWrap = null, grpW = null;   // an empty group (not the Ones) is said "zero thousand" first, then struck out
          var numW = n ? (gi === 0 ? w3(n) : (n < 100 ? w2(n) : w3(n))) : (zero ? 'zero' : ''), placeW = (n || zero) && gi ? PW[gi] : '', first = gi === topG, last = gi === 0;
          stage('name-' + g[0].toLowerCase(), 'The ' + g[0] + ' group lit' + (numW ? ', and "' + numW + '" written under the table' : ': nothing to say'), function () {
            focusOn(range(lo, hi));
            var p0 = first ? CC.leave([startL]) : api.wait(tok('--cc-morph') || 600);
            if (ROW && first) p0 = p0.then(function () {   // the number moves to the left, and "=" comes in after it
              return CC.glide([preNum], function () { nameLn.style.left = rowLeft + 'px'; nameLn.appendChild(preEq); nameLn.appendChild(nameHost); });
            }).then(function () { return CC.appear([preEq]); });
            return p0.then(function () {
              if (!numW) return last ? finish() : null;
              fitName(); if (nameHost.childNodes.length) nameHost.appendChild(gi === brAt ? document.createElement('br') : document.createTextNode(' '));
              var host = nameHost;
              if (ROW) { host = grpW = el('span', 'g7pvt-ngrp', nameHost); grpW.dataset.hue = HUES[gi]; }   // the group's words together, for its underline at the end
              if (zero) { host = zeroWrap = el('span', 'g7pvt-nzero', host); zeros.push(zeroWrap); }
              var sp = el('span', 'g7pvt-nw', host, numW); sp.dataset.hue = HUES[gi]; K.held(sp);
              if (first) K.release(nameLn);
              return CC.appear([sp]).then(function () { return last ? finish() : null; });
            });
          });
          if (placeW) stage('word-' + g[0].toLowerCase(), 'A copy of the ' + g[0] + ' tile slides down and becomes "' + placeW + '"', function () {
            var into = zeroWrap || grpW || nameHost; into.appendChild(document.createTextNode(' ')); var wd = el('span', 'g7pvt-nw pw', into, placeW); wd.dataset.hue = HUES[gi]; K.held(wd);
            /* only the word slides, in its group's colour, from its group tile down to its place in the name (29 Dec) */
            var tile = groupTiles[gi], gh = el('div', 'g7pvt-ghostword', table, placeW); gh.dataset.hue = HUES[gi]; gh.style.fontSize = getComputedStyle(nameLn).fontSize;
            var a = tpos(tile), b = tpos(wd); gh.style.left = (a.x + a.w / 2 - b.w / 2) + 'px'; gh.style.top = (a.y + a.h / 2 - b.h / 2) + 'px';
            var dx = b.x - (a.x + a.w / 2 - b.w / 2), dy = b.y - (a.y + a.h / 2 - b.h / 2), dur = tok('--cc-morph') || 600;
            api.snd('whoosh');
            /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
            var go = gh.animate ? gh.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: dur * 1.3, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(function () {}) : Promise.resolve();
            /* canvas-check: allow clears the inline opacity the slide set, so the word shows as the CSS has it */
            return go.then(function () { K.release(wd); wd.style.opacity = ''; gh.remove(); });
          });
        })(gi0);
      }
      else stage('names', 'Each group lit and named, then the whole name', function () {
        var gs = groupsOf(sys), said = [], p0 = Promise.resolve();
        for (var gi = gs.length - 1; gi >= 0; gi--) (function (gi) {
          var g = gs[gi]; if (g[1] > cur.length - 1) return;
          var t = groupWords(cur, sys, gi);
          p0 = p0.then(function () {
            var cells = []; for (var k = g[1]; k <= Math.min(g[2], P - 1); k++) cells.push(cellsA[k]);
            cells.forEach(function (c) { c.dataset.lit = 'true'; }); if (groupTiles[gi]) groupTiles[gi].dataset.lit = 'true';
            if (t) said.push(t); lnSay.textContent = said.join(' ') || 'zero'; K.release(lnSay);
            return CC.appear([lnSay]).then(function () { return api.wait(tok('--cc-hold') || 900); }).then(function () {
              cells.forEach(function (c) { delete c.dataset.lit; }); if (groupTiles[gi]) delete groupTiles[gi].dataset.lit;
            });
          });
        })(gi);
        return p0.then(function () {
          lnSay.textContent = withCommas(cur, sys) + ' is ' + words(cur, sys) + '.';
          if (both) lnSay.textContent += ' In the American system, ' + withCommas(cur, 'american') + ' is ' + words(cur, 'american') + '.';
          return CC.pulse([lnSay]);
        });
      });
    }

    /* each digit times its place value */
    if (TM) {
      /* the terms, place by place (29 Dec), as the name is built: "Start from the left"; gold (no border) on one place
         at a time, from its name tile down; a copy of its digit slides down under the table, then its place value, "× 1,00,000",
         slides down from the place's name tile, both in the place's colour, and brackets close round them. A 0 place gets its
         term too. When all are there: a short pause, a red border round each 0 term pulses as it fades, the rest close up, and
         the terms, still in their colours, move to the middle. Then, under them, the values: 6,00,000 + 4,000 + 10 + 8. */
      /* every place value in numerals with its commas, the lakh too: 1,00,000 (29 Dec) */
      var pvW = function (k) { return withCommas('1' + new Array(k + 1).join('0'), sys); };
      var valW = function (k, d) { return withCommas(d + new Array(k + 1).join('0'), sys); };
      var startT = el('div', 'g7pvt-start right', table), lenT = cur.length; startT.style.left = colX[lenT - 1] + 'px';
      startT.style.width = CW + 'px'; startT.style.top = (Y.a + TH + 12) + 'px';
      el('div', 'shaft', startT); el('div', 'txt', startT, 'Start from the left'); K.held(startT);
      var termLn = el('div', 'g7pvt-name-line g7pvt-terms-line', root); termLn.style.top = Y.line + 'px'; K.held(termLn); termLn.setAttribute('aria-live', 'polite');
      var valLn = el('div', 'g7pvt-name-line g7pvt-vals-line', root); K.held(valLn);
      var zerosT = [], termEls = {}, fullSize = parseFloat(getComputedStyle(termLn).fontSize) || 28.8;
      function termText(k) { return '(' + digitAt(cur, k) + ' \u00D7 ' + pvW(k) + ')'; }
      function pills(text) { return (text.match(/\(/g) || []).length; }   // each term stands in a tint pill
      function fitTo(ln, text, size) {   // the size that fits the line on the board, never above the name's size
        ln.style.fontSize = size + 'px'; var probe = el('span', '', ln, text), w = probe.offsetWidth + pills(text) * 0.6 * size; probe.remove();
        var room = BOARD_W - 48; return w > room ? size * room / w : size;
      }
      var all = []; for (var q = lenT - 1; q >= 0; q--) all.push(termText(q));
      var sizeT = fitTo(termLn, all.join(' + '), fullSize); termLn.style.fontSize = sizeT + 'px';
      function startLeft() {   // under the first digit, or further left if the whole line would not fit from there
        var probe = el('span', '', termLn, all.join(' + ')), w = probe.offsetWidth + pills(all.join('')) * 0.6 * sizeT; probe.remove();
        return Math.max(24, Math.min(X0 + colX[lenT - 1] - 8, BOARD_W - 24 - w));
      }
      function slide(src, target, text, hue) {   // only the text slides, in its colour, from src to its place in the line
        var gh = el('div', 'g7pvt-ghostword', table, text); gh.dataset.hue = hue; gh.style.fontSize = getComputedStyle(termLn).fontSize;
        var a = tpos(src), b = tpos(target); gh.style.left = (a.x + a.w / 2 - b.w / 2) + 'px'; gh.style.top = (a.y + a.h / 2 - b.h / 2) + 'px';
        var dx = b.x - (a.x + a.w / 2 - b.w / 2), dy = b.y - (a.y + a.h / 2 - b.h / 2), dur = tok('--cc-morph') || 600;
        api.snd('whoosh');
        /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
        var go = gh.animate ? gh.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: dur * 1.3, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(function () {}) : Promise.resolve();
        /* canvas-check: allow clears the inline opacity the slide set, so the word shows as the CSS has it */
        return go.then(function () { K.release(target); target.style.opacity = ''; gh.remove(); });
      }
      var valParts = {}, litBox = null;
      function finishT() {
        /* the last term formed: the gold leaves the chart at once (29 Dec), then a short pause */
        focusOff();
        return api.wait(1200).then(function () {
          if (!zerosT.length) return;
          var boxes = zerosT.map(function (z) { return z.querySelector('.g7pvt-nzero'); });
          boxes.forEach(function (z) { z.classList.add('cross'); });
          /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
          var fades = zerosT.map(function (z) { return z.animate ? z.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1600, easing: 'ease-in', fill: 'forwards' }).finished.catch(function () {}) : null; });
          return Promise.all([CC.pulse(boxes)].concat(fades)).then(function () {
            /* each term moves as one, with its own + (29 Dec): the 0 term and its + fade together, then the rest close up */
            var rest = [].slice.call(termLn.querySelectorAll('.g7pvt-tterm')).filter(function (x) { return !x.classList.contains('g7pvt-tzero'); });
            return CC.glide(rest, function () { zerosT.forEach(function (z) { z.remove(); }); });
          }).then(function () { return api.wait(500); });
        }).then(function () {
          // the terms keep their places' colours to the end (29 Dec), and move to the middle under the chart, at the name's size if it fits now
          var t = termLn.textContent, sz = fitTo(termLn, t, fullSize); termLn.style.fontSize = sizeT + 'px';
          return Promise.all([CC.glide([termLn], function () { termLn.style.fontSize = sz + 'px'; termLn.style.left = Math.round((BOARD_W - termLn.offsetWidth) / 2) + 'px'; })]);
        }).then(function () {
          /* under the terms, their values (29 Dec): 6,00,000 + 4,000 + 10 + 8 */
          var vs = [], vh = []; for (var k = lenT - 1; k >= 0; k--) if (+digitAt(cur, k)) { vs.push(valW(k, digitAt(cur, k))); vh.push(hueOf(k)); }   // each value in its place's colour, the + in black (29 Dec)
          /* the values line is laid out now, all of it held; each value comes in on its own step (valueIn) */
          valLn.textContent = ''; var ks = []; for (var k = lenT - 1; k >= 0; k--) if (+digitAt(cur, k)) ks.push(k);
          ks.forEach(function (k, i) { var ps = []; if (i) { valLn.appendChild(document.createTextNode(' ')); ps.push(el('span', 'g7pvt-op', valLn, '+')); valLn.appendChild(document.createTextNode(' ')); } var sp = el('span', 'g7pvt-nw', valLn, vs[i]); sp.dataset.hue = vh[i]; ps.push(sp); valParts[k] = ps; ps.forEach(function (x) { K.held(x); }); });
          valLn.style.fontSize = fitTo(valLn, valLn.textContent, parseFloat(termLn.style.fontSize)) + 'px';
          valLn.style.top = (Y.line + termLn.offsetHeight + 14) + 'px'; valLn.style.left = Math.round((BOARD_W - valLn.offsetWidth) / 2) + 'px';
          K.release(valLn);
        });
      }
      /* the values, one term at a time (29 Dec): gold behind the term, then its value under it (6,00,000 for
         6 × 1,00,000), and the gold moves on; after the last value the gold goes */
      function valueIn(k, last) {
        if (litBox) { litBox.classList.remove('lit'); }
        litBox = termEls[k].box; litBox.classList.add('lit'); termLn.dataset.focus = '';
        return api.wait(tok('--cc-morph') || 600).then(function () { return CC.appear(valParts[k], { stagger: tok('--cc-stagger') / 2 }); }).then(function () {
          if (!last) return;
          return api.wait(600).then(function () { litBox.classList.remove('lit'); litBox = null; delete termLn.dataset.focus; final(valLn); });
        });
      }
      stage('start-left', 'Start from the left: an arrow under the first digit', function () { termLn.style.left = startLeft() + 'px'; return CC.appear([startT]); });
      for (var k0 = lenT - 1; k0 >= 0; k0--) (function (k) {
        var d = digitAt(cur, k), first = k === lenT - 1, last = k === 0, hue = hueOf(k), nm = IN_NAME[k];
        stage('digit-' + k, 'The ' + nm + ' place lit; a copy of its ' + d + ' slides down under the table', function () {
          focusOn([k]);
          var p0 = first ? CC.leave([startT]) : api.wait(tok('--cc-morph') || 600);
          return p0.then(function () {
            var host = termLn;
            if (!first) { host = el('span', 'g7pvt-tterm' + (+d ? '' : ' g7pvt-tzero'), termLn); host.appendChild(document.createTextNode(' ')); el('span', 'g7pvt-op', host, '+'); host.appendChild(document.createTextNode(' ')); }
            else host = el('span', 'g7pvt-tterm', termLn);
            var box = el('span', 'g7pvt-nzero g7pvt-tpill', host); box.dataset.hue = hue; var b1 = el('span', 'g7pvt-nw', box, '('), dg = el('span', 'g7pvt-nw', box, d);
            [b1, dg].forEach(function (x) { x.dataset.hue = hue; K.held(x); });
            termEls[k] = { box: box, b1: b1 }; if (!+d) zerosT.push(host);
            if (first) K.release(termLn);
            return slide(cellsA[k], dg, d, hue);
          });
        });
        stage('value-' + k, '"\u00D7 ' + pvW(k) + '" slides down from the ' + nm + ' tile, and brackets close round the term', function () {
          var box = termEls[k].box; box.appendChild(document.createTextNode(' '));
          var pv = el('span', 'g7pvt-nw', box, '\u00D7 ' + pvW(k)), b2 = el('span', 'g7pvt-nw', box, ')');
          [pv, b2].forEach(function (x) { x.dataset.hue = hue; K.held(x); });
          return slide(names[k], pv, '\u00D7 ' + pvW(k), hue).then(function () {
            K.release(termEls[k].b1); K.release(b2); return CC.appear([termEls[k].b1, b2]);
          }).then(function () { return last ? finishT() : null; });
        });
      })(k0);
      var nzK = []; for (var k1 = lenT - 1; k1 >= 0; k1--) if (+digitAt(cur, k1)) nzK.push(k1);
      nzK.forEach(function (k, i) {
        stage('sum-' + k, '(' + digitAt(cur, k) + ' \u00D7 ' + pvW(k) + ') lit; ' + valW(k, digitAt(cur, k)) + ' written under the terms', function () { return valueIn(k, i === nzK.length - 1); });
      });
    } else if (v.terms) {
      stage('terms', 'Each digit times its place value', function () {
        lnTerms.textContent = ''; var parts = [];
        el('span', '', lnTerms, withCommas(cur, sys) + ' = ');
        for (var k = cur.length - 1; k >= 0; k--) {
          if (k !== cur.length - 1) el('span', 'g7pvt-op', lnTerms, ' + ');
          var t = el('span', 'g7pvt-term', lnTerms, '(' + digitAt(cur, k) + ' \u00D7 ' + placeValue(k, sys) + ')'); t.dataset.hue = hueOf(k); K.held(t); parts.push(t);
        }
        K.release(lnTerms);
        return CC.appear(parts, { stagger: tok('--cc-stagger') });
      });
    }

    /* a second number under the first, compared from the left */
    if (N.b) {
      /* the task, small, at the top of the board, and "Number 1" / "Number 2" beside the rows until both are filled (29 Dec) */
      var headC = el('div', 'g7pvt-chead', root); phrase(headC, ['Compare ', withCommas(N.a, sys), ' with ', withCommas(N.b, sys)]); K.held(headC);
      var rowTags = [[Y.a, 'Number 1'], [Y.b, 'Number 2']].map(function (r) { var t = el('div', 'g7pvt-rowtag', table, r[1]); t.style.left = (colX[0] + CW + 16) + 'px'; t.style.top = r[0] + 'px'; t.style.height = TH + 'px'; K.held(t); return t; });
      var firstStage = stages[0], run0 = firstStage.run;
      firstStage.run = function () { return Promise.all([run0.apply(this, arguments), CC.appear([headC].concat(rowTags))]); };
      stage('second-in', 'A second number goes in under the first; then the Number 1 and Number 2 tags fade', function () {
        var ds = fill(cellsB, N.b, true);
        return CC.appear(ds.slice().reverse(), { stagger: tok('--cc-stagger') }).then(function () { return api.wait(600); }).then(function () { return CC.leave(rowTags); });
      });
      /* before the comparing, a black arrow under the first digits, pointing right, with "Start from the left" (29 Dec) */
      var lenC = Math.max(N.a.length, N.b.length), startC = el('div', 'g7pvt-start right', table);
      startC.style.left = colX[lenC - 1] + 'px'; startC.style.width = CW + 'px'; startC.style.top = (Y.b + TH + 12) + 'px';
      el('div', 'shaft', startC); el('div', 'txt', startC, 'Start from the left'); K.held(startC);
      stage('start-left', 'Start from the left: an arrow under the first digits', function () { return CC.appear([startC]); });
      if (N.a.length === N.b.length) {
        /* same length (29 Dec): one gold box (no border) goes on both numbers' digits at one place at a time, from the
           left, from the place's name tile down; under it a small tag, "1 = 1", until the first place that differs, "8 > 5";
           then the line under the table says which number is greater */
        var A = N.a, B = N.b, kD = A.length - 1; while (kD >= 0 && A[A.length - 1 - kD] === B[B.length - 1 - kD]) kD--;
        var tagC = el('div', 'g7pvt-ctag', table); tagC.style.top = (Y.b + TH + 14) + 'px'; tagC.style.width = CW + 'px'; K.held(tagC);
        for (var kc0 = A.length - 1; kc0 >= Math.max(kD, 0); kc0--) (function (k) {
          var da = digitAt(A, k), db = digitAt(B, k), first = k === A.length - 1, rel = da === db ? ' = ' : da > db ? ' > ' : ' < ';
          stage('place-' + k, 'The ' + IN_NAME[k] + ' place lit: ' + da + rel.trim() + db, function () {
            focusOn([k]); var p0;
            if (first) p0 = CC.leave([startC]);
            else p0 = CC.leave([tagC]).then(function () { return api.wait(tok('--cc-morph') || 600); });
            return p0.then(function () {
              tagC.textContent = ''; var x = el('span', '', tagC, da); x.dataset.hue = hueOf(k); el('span', 'op', tagC, rel); var y = el('span', '', tagC, db); y.dataset.hue = hueOf(k);
              tagC.style.left = colX[k] + 'px'; tagC.removeAttribute('hidden'); K.held(tagC); return CC.appear([tagC]);
            });
          });
        })(kc0);
      }
      stage('compare', 'Compared from the left', function () {
        CC.leave([startC]);
        var a = N.a, b = N.b, t;
        if (a.length !== b.length) {
          var big = a.length > b.length ? a : b; t = withCommas(big, sys) + ' has more digits, so it is greater: ' + withCommas(a, sys) + (a.length > b.length ? ' > ' : ' < ') + withCommas(b, sys) + '.';
          var e0 = big.length - 1; (a.length > b.length ? cellsA : cellsB)[e0].dataset.lit = 'true';
        } else {
          var k = a.length - 1; while (k >= 0 && a[a.length - 1 - k] === b[b.length - 1 - k]) k--;
          if (k < 0) t = 'The two numbers are the same.';
          else { var da = digitAt(a, k), db = digitAt(b, k);
            t = 'The first place that differs is the ' + (sys === 'american' ? AM_NAME : IN_NAME)[k].toLowerCase() + ' place: ' + da + (da > db ? ' > ' : ' < ') + db + ', so ' + withCommas(a, sys) + (da > db ? ' > ' : ' < ') + withCommas(b, sys) + '.'; }
        }
        /* same length, a place differs (29 Dec): only the answer, big, under the table: 12,78,830 > 12,75,999 */
        if (a.length === b.length && k >= 0) {
          /* black, but the two digits compared in their place's colour, 8 and 5 in teal (29 Dec) */
          lnSay.textContent = ''; lnSay.classList.add('big'); final(lnSay);
          var put = function (n) {
            var at = commaAfter(sys);
            for (var e = n.length - 1; e >= 0; e--) {
              var sp = el('span', '', lnSay, digitAt(n, e)); if (e === k) { sp.dataset.hue = hueOf(k); sp.className = 'g7pvt-cmpd'; }
              if (e && at.indexOf(e) >= 0) lnSay.appendChild(document.createTextNode(','));
            }
          };
          put(a); lnSay.appendChild(document.createTextNode(digitAt(a, k) > digitAt(b, k) ? ' > ' : ' < ')); put(b);
          K.release(lnSay); return CC.appear([lnSay]);
        }
        lnSay.textContent = t; K.release(lnSay); return CC.appear([lnSay]);
      });
    }

    /* two digits swapped, or one struck out */
    if (v.swap) {
      stage('swap', 'Two digits swap places', function () {
        var s = v.swap.split('-').map(Number), A = cellsA[s[0]].firstChild, B = cellsA[s[1]].firstChild, ca = cellsA[s[0]], cb = cellsA[s[1]];
        focusOn(s);
        /* slower (29 Dec): the two places light, a pause, then the digits cross over in 1.6 s so the move can be seen */
        /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
        [A, B].forEach(function (d) { d.style.setProperty('--cc-morph', '1600ms'); });
        return api.wait(700).then(function () { api.snd('whoosh'); return CC.glide([A, B], function () { ca.appendChild(B); cb.appendChild(A); }); }).then(function () {
          [A, B].forEach(function (d) { d.style.removeProperty('--cc-morph'); });
          var arr = cur.split(''), i = cur.length - 1 - s[0], j = cur.length - 1 - s[1], tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; var was = cur; cur = arr.join('');
          focusOff();
          if (!FILLED || v.commas !== 'shown' || both) { lnSay.textContent = withCommas(was, sys) + ' becomes ' + withCommas(cur, sys) + '.'; K.release(lnSay); return CC.appear([lnSay]); }
          /* on the number's own line (29 Dec): 6,52,318 moves left to make room, "becomes" comes in, smaller and black,
             then the new number on its right; then both numbers turn black but for the two swapped digits */
          var tmp = document.createElement('div'); writeNumber(tmp, cur, sys, { commas: true });
          var old = [].slice.call(lnNum.children), bec = document.createElement('span'); bec.className = 'g7pvt-becomes'; bec.textContent = 'becomes';
          var nw = [].slice.call(tmp.children), res = el('span', 'g7pvt-res'); K.held(bec); nw.forEach(function (x) { K.held(x); res.appendChild(x); });
          var keep = function (ds) { ds.slice().reverse().forEach(function (d, e) { if (e === s[0] || e === s[1]) d.classList.add('keep'); }); };
          keep(old.filter(function (x) { return x.classList.contains('g7pvt-d'); })); keep(nw.filter(function (x) { return x.classList.contains('g7pvt-d'); }));
          return CC.glide(old, function () { lnNum.appendChild(bec); lnNum.appendChild(res); }).then(function () {
            return CC.appear([bec]);
          }).then(function () { return CC.appear(nw, { stagger: tok('--cc-stagger') / 2 }); }).then(function () { return api.wait(tok('--cc-swell') || 900); }).then(function () {
            lnNum.classList.add('inked'); final(res);
          });
        });
      });
    }
    if (v.strike) {
      stage('strike', 'A digit is struck out', function () {
        /* (29 Dec) a red box round the digit, and one red line corner to corner across the box, behind the digit, so
           the digit still reads but is plainly struck out; a pause; the digit, box and line fade; the digits on its left close
           up, slowly; then, as the swap, the new number on the number's own line */
        var k = +v.strike, cell = cellsA[k], d = cell.firstChild;
        var box = el('div', 'g7pvt-xbox', cell), ln = el('div', 'g7pvt-xline', box); K.held(box);
        var bw = CW * 0.5, bh = TH * 0.7; focusOn([k]); ln.style.width = Math.hypot(bw, bh) + 'px'; ln.style.transform = 'rotate(' + (-Math.atan2(bh, bw)) + 'rad)';
        d.classList.add('over');
        var was = cur, i = cur.length - 1 - k; cur = (cur.slice(0, i) + cur.slice(i + 1)).replace(/^0+(?=\d)/, '');
        var onLine = FILLED && v.commas === 'shown' && !both, pre = null;
        if (onLine) {   /* first the task, on the left of the number: "Strike out the thousands digit of" 7,30,915 (29 Dec) */
          pre = document.createElement('span'); pre.className = 'g7pvt-becomes'; K.held(pre);   // the place's name in its colour (29 Dec)
          pre.appendChild(document.createTextNode('Strike out the ')); var pw = el('span', 'g7pvt-pw', pre, IN_NAME[k].toLowerCase()); pw.dataset.hue = hueOf(k); pre.appendChild(document.createTextNode(' digit of'));
        }
        var p0 = onLine ? CC.glide([].slice.call(lnNum.children), function () { lnNum.insertBefore(pre, lnNum.firstChild); }).then(function () { return CC.appear([pre]); }).then(function () { return api.wait(500); }) : Promise.resolve();
        return p0.then(function () { return CC.appear([box]); }).then(function () {
          api.snd('scratch');
          /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
          return ln.animate ? ln.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, easing: 'ease-out', fill: 'both' }).finished.catch(function () {}) : null;
        }).then(function () { return api.wait(900); }).then(function () {
          var moving = []; for (var e2 = k + 1; e2 < P; e2++) if (cellsA[e2].firstChild) moving.push(cellsA[e2].firstChild);
          return CC.leave([d, box]).then(function () {
            d.remove(); box.remove(); focusOff();
            /* canvas-check: allow the board's own timing (approved motion, 30 Dec) */
            moving.forEach(function (m) { m.style.setProperty('--cc-morph', '1200ms'); });
            return CC.glide(moving, function () { for (var e3 = k + 1; e3 < P; e3++) { var c = cellsA[e3].firstChild; if (c) cellsA[e3 - 1].appendChild(c); } });
          }).then(function () {
            moving.forEach(function (m) { m.style.removeProperty('--cc-morph'); });
            /* the place left empty on the left dims a little, as on 1,00,000 - 1: its box, its name tile, and its group's tile
               when none of the group's places has a digit now (29 Dec) */
            for (var e4 = cur.length; e4 < was.length; e4++) { cellsA[e4].dataset.dim = ''; if (names[e4]) names[e4].dataset.dim = ''; }
            groupTiles.forEach(function (t) { if (t && groupsOf(sys)[+t.dataset.gi][1] >= cur.length && groupsOf(sys)[+t.dataset.gi][1] < was.length) t.dataset.dim = ''; });
          });
        }).then(function () {
          if (!onLine) { lnSay.textContent = 'Strike out the ' + IN_NAME[k].toLowerCase() + ' digit of ' + withCommas(was, sys) + ': ' + withCommas(cur, sys) + '.'; K.release(lnSay); return CC.appear([lnSay]); }
          /* as the swap: the number moves left, "gives" and the new number come in on its right; then all black but the struck
             digit in the first number, in its place's colour (29 Dec) */
          var tmp = document.createElement('div'); writeNumber(tmp, cur, sys, { commas: true });
          var old = [].slice.call(lnNum.children), bec = document.createElement('span'); bec.className = 'g7pvt-becomes'; bec.textContent = 'gives';   // a word, not a colon, which reads as a ratio (29 Dec)
          old.filter(function (x) { return x.classList.contains('g7pvt-d'); }).reverse().forEach(function (dd, e) { if (e === k) dd.classList.add('keep'); });
          var nw = [].slice.call(tmp.children), res = el('span', 'g7pvt-res'); K.held(bec); nw.forEach(function (x) { K.held(x); res.appendChild(x); });
          return CC.glide(old, function () { lnNum.appendChild(bec); lnNum.appendChild(res); }).then(function () {
            return CC.appear([bec]);
          }).then(function () { return CC.appear(nw, { stagger: tok('--cc-stagger') / 2 }); }).then(function () { return api.wait(tok('--cc-swell') || 900); }).then(function () {
            lnNum.classList.add('inked'); final(res);
          });
        });
      });
    }

    return { stages: stages };
  }

  var PRESETS = [
    { label: 'p.2: 99,999 + 1 = 1,00,000 (one lakh)', values: { number: '99999', step: 1, names: true } },
    { label: '9,99,999 + 1 = 10,00,000', values: { number: '999999', step: 1 } },
    { label: '1,00,000 − 1 = 99,999', values: { number: '100000', step: -1, names: false } },
    { label: 'p.2: 7,99,980 on by 10, three steps', values: { number: '799980', step: 10, steps: 3, names: false } },
    { label: 'p.4: 12,78,830 named group by group', values: { number: '1278830' } },
    { label: 'p.4: 3,00,600 (empty places stay unsaid)', values: { number: '300600' } },
    { label: '6,00,407: six lakh four hundred seven', values: { number: '600407' } },
    { label: 'Placing the commas, from the right: 30,51,20,046', values: { number: '305120046', commas: 'teach', names: false } },
    { label: 'pp.8-9: 9,87,65,01,234, Indian and American', values: { number: '9876501234', system: 'both', stack: true } },
    { label: 'Indian and American: 12,78,830 and 1,278,830', values: { number: '1278830', system: 'both', stack: true } },
    { label: '6,04,018 as terms', values: { number: '604018', names: false, terms: true } },
    { label: 'Compare 12,78,830 with 12,75,999', values: { number: '1278830', second: '1275999', names: false, commas: 'none' } },
    { label: 'Swap the lakhs and tens digits of 6,52,318', values: { number: '652318', swap: '5-1', names: false } },
    { label: 'Strike out the thousands digit of 7,30,915', values: { number: '730915', strike: '3', names: false } },
    { label: 'The child builds 3,40,00,600 from digit cards', values: { number: '34000600', mode: 'child', names: false } }
  ];

  /* ---- the component's registry entry for its teacher page: what it teaches, its settings, examples, moments and
     questions. Every answer comes from the same helpers the board draws from. The page only previews this entry; an applet
     ignores it (KIT-STRUCTURE, 23 Dec). ---- */
  var TEACHER = (function () {
    function num(t) { return clean(t); }
    function int(t) { return /^-?\d+$/.test(String(t).trim()) ? +t : t; }
    function sysOf(c) { return c.idea === 'systems' ? 'both' : 'indian'; }
    function IN(s) { return withCommas(s, 'indian'); }
    function AM(s) { return withCommas(s, 'american'); }
    function low(t) { return t.toLowerCase(); }
    function valuesOf(c) {
      var v = { number: num(c.number), system: sysOf(c), names: false };
      if (c.idea === 'step') { v.step = int(c.step); v.steps = +c.steps; v.names = !!c.names; v.edges = !!c.edges; }
      if (c.idea === 'name') v.names = true;
      if (c.idea === 'commas') v.commas = 'teach';
      if (c.idea === 'systems') { v.names = true; v.stack = true; }
      if (c.idea === 'terms') v.terms = true;
      if (c.idea === 'compare') { v.second = num(c.second); v.commas = 'none'; }
      if (c.idea === 'change') { if (c.change === 'strike') v.strike = String(c.strike); else v.swap = c.swapA + '-' + c.swapB; }
      if (c.idea === 'build') v.mode = 'child';
      return v;
    }
    /* the number before and after each step of a sum */
    function rounds(c) { var o = [], a = num(c.number), k = int(c.step); for (var i = 0; i < +c.steps; i++) { var b = add(a, k); if (b == null) break; o.push([a, b]); a = b; } return o; }
    function plusText(a, k) { return IN(a) + (k < 0 ? ' \u2212 ' : ' + ') + IN(String(Math.abs(k))); }
    /* does any place carry (adding) or borrow (taking away) */
    function crosses(a, k) { var t = String(Math.abs(k)), c = 0; for (var e = 0; e < Math.max(a.length, t.length); e++) { var x = +(digitAt(a, e) || 0), y = +(digitAt(t, e) || 0); if (k > 0 ? x + y > 9 : x < y) c++; } return c > 0; }
    function changed(c) {
      var a = num(c.number), d = a.split(''), n = d.length;
      if (c.change === 'strike') { d.splice(n - 1 - c.strike, 1); return clean(d.join('')); }
      var i = n - 1 - c.swapA, j = n - 1 - c.swapB, x = d[i]; d[i] = d[j]; d[j] = x; return clean(d.join(''));
    }
    /* the right one and up to three others, in an order that does not give it away */
    function options(right, others) {
      var o = [String(right)]; others.forEach(function (x) { x = String(x); if (x && o.indexOf(x) < 0 && o.length < 4) o.push(x); });
      var k = (String(right).length % o.length); return o.slice(k).concat(o.slice(0, k));
    }
    function everyTwo(s) { return s.split('').reverse().join('').replace(/(\d\d)(?=\d)/g, '$1,').split('').reverse().join(''); }
    function places(c) { var n = Math.max(1, num(c.number).length); return { values: IN_NAME.slice(0, n).map(function (x, e) { return String(e); }), labels: IN_NAME.slice(0, n) }; }
    var IDEAS = [
      { id: 'step', idea: null, label: 'The next number', sub: 'Add 1 or 10, or take away, place by place: 99,999 + 1 is one lakh' },
      { id: 'name', idea: null, label: 'Read a large number', sub: 'Group by group from the left; a group of zeros is not said' },
      { id: 'commas', idea: null, label: 'Place the commas', sub: 'From the right: three digits first, then every two' },
      { id: 'systems', idea: null, label: 'Indian and American', sub: 'The same digits, grouped and named in two ways' },
      { id: 'terms', idea: null, label: 'What each digit is worth', sub: 'Each digit times its place value, written as a sum' },
      { id: 'compare', idea: null, label: 'Compare two numbers', sub: 'Start from the left; the first place that differs decides' },
      { id: 'change', idea: null, label: 'Change a digit', sub: 'Swap two digits, or strike one out, and read the new number' },
      { id: 'build', idea: null, label: 'Build a number', sub: 'Learners drag digit cards into their places' }
    ];
    function ideaOf(v) { return v.mode === 'child' ? 'build' : v.step ? 'step' : v.commas === 'teach' ? 'commas' : v.stack ? 'systems' : v.terms ? 'terms' : v.second ? 'compare' : v.swap || v.strike ? 'change' : 'name'; }
    function setOf(v) {
      var id = ideaOf(v), o = { idea: id, number: IN(num(v.number)) };
      if (id === 'step') { o.step = String(v.step); o.steps = String(v.steps || 1); o.names = v.names !== false; o.edges = v.edges !== false; }
      if (id === 'compare') o.second = IN(num(v.second));
      if (id === 'change') { o.change = v.strike ? 'strike' : 'swap'; if (v.strike) o.strike = v.strike; else { o.swapA = v.swap.split('-')[0]; o.swapB = v.swap.split('-')[1]; } }
      return o;
    }
    /* the line said at a stage, from the numbers on the board */
    function lineOf(id, c, said) {
      var a = num(c.number), am = /^am-/.test(id), sys = am ? 'american' : 'indian', NM = am ? AM_NAME : IN_NAME, m, k = int(c.step);
      id = id.replace(/^(in|am)-/, '');
      if (id === 'number') return 'One number, ' + a + ', in two systems.';
      if (id === 'sum-in') return 'What is ' + plusText(a, k) + '?';
      if (id === 'table-in') return c.idea === 'systems' ? 'The ' + (am ? 'American' : 'Indian') + ' system: ' + (am ? 'after the ones, the groups go in threes.' : 'after the ones, the groups go in twos.') : 'The places in their groups.';
      if (id === 'digits-in') return 'Each digit goes into its place.';
      if ((m = id.match(/^(add|carry|reveal)-(\d+)$/))) {
        var r = rounds(c)[+m[2] - 1]; if (!r) return said;
        if (m[1] === 'add') return 'Write ' + IN(String(Math.abs(k))) + ' under ' + IN(r[0]) + ', ones under ones.';
        if (m[1] === 'reveal') return 'The new number: ' + IN(r[1]) + '.';
        return k > 0 ? 'Add from the ones.' + (crosses(r[0], k) ? ' Ten in a place makes 1 in the next place.' : ' No place reaches ten.')
          : 'Take away from the ones.' + (crosses(r[0], k) ? ' Where a digit is too small, borrow 1 from the next place.' : ' No need to borrow.');
      }
      if (c.idea === 'step' && (id === 'names' || id === 'commas')) { var rs = rounds(c), l = rs[rs.length - 1]; return l ? plusText(l[0], k) + ' = ' + IN(l[1]) + (id === 'names' ? ': ' + words(l[1], 'indian') : '') + '.' : said; }
      if (id === 'commas') return 'With its commas: ' + IN(a) + '.';
      if (id === 'start-right') return 'Start from the right.';
      if (id === 'comma-1') return 'Count three digits from the right, then a comma.';
      if (/^comma-\d+$/.test(id)) return 'Count two more digits, then a comma.';
      if (id === 'commas-down') return 'The number is ' + IN(a) + '.';
      if (id === 'start-left') return 'Start from the left.';
      if ((m = id.match(/^(name|word)-(\w+)$/))) {
        var gs = groupsOf(sys), gi = gs.map(function (g) { return low(g[0]); }).indexOf(m[2]); if (gi < 0) return said;
        var w0 = groupWords(a, sys, gi); if (!w0) return gi ? 'The ' + gs[gi][0] + ' group is all zeros, so it is not said.' : 'The Ones group is all zeros, so there is nothing more to say.';
        return m[1] === 'word' || !gi ? 'We say: ' + w0 + '.' : 'The ' + gs[gi][0] + ' group has ' + groupValue(a, sys, gi) + '.';
      }
      if ((m = id.match(/^(digit|value|sum|place)-(\d)$/))) {
        var e = +m[2], d = digitAt(a, e), pv = placeValue(e, 'indian');
        if (m[1] === 'digit') return 'The digit in the ' + NM[e] + ' place is ' + d + '.';
        if (m[1] === 'value') return d === '0' ? 'There are 0 ' + low(NM[e]) + ', so it adds nothing.' : 'It is worth ' + d + ' \u00D7 ' + pv + '.';
        if (m[1] === 'sum') return d + ' \u00D7 ' + pv + ' = ' + IN(d + new Array(e + 1).join('0')) + '.';
        var x = digitAt(a, e) || '0', y = digitAt(num(c.second), e) || '0';
        return NM[e] + ': ' + (x === y ? x + ' and ' + y + ' are the same, so look at the next place.' : x + (+x > +y ? ' is greater than ' : ' is less than ') + y + ', so this place decides.');
      }
      if (id === 'second-in') return 'Write ' + IN(num(c.second)) + ' under ' + IN(a) + ', place under place.';
      if (id === 'compare') return verdict(c) + '.';
      if (id === 'swap') return 'Swap the ' + low(IN_NAME[c.swapA]) + ' and ' + low(IN_NAME[c.swapB]) + ' digits: ' + IN(a) + ' becomes ' + IN(changed(c)) + '.';
      if (id === 'strike') return 'Strike out the ' + low(IN_NAME[c.strike]) + ' digit: ' + IN(a) + ' gives ' + IN(changed(c)) + '.';
      if (id === 'build') return 'Build ' + IN(a) + ': put each digit card in its place.';
      if (id === 'built') return 'The number is ' + IN(a) + '.';
      return said;
    }
    function cmp(c) { var a = BigInt(num(c.number) || 0), b = BigInt(num(c.second) || 0); return a > b ? '>' : a < b ? '<' : '='; }
    function verdict(c) { return IN(num(c.number)) + ' ' + cmp(c) + ' ' + IN(num(c.second)); }
    return {
      cfg: { idea: 'step', number: '99,999', step: '1', steps: '1', names: true, edges: true, second: '12,75,999', change: 'swap', swapA: '5', swapB: '1', strike: '3',
        byLearner: { sum: true, read: true, commas: true, american: true, worth: true, greater: true, changed: true } },
      ideas: IDEAS,
      fields: function (c) {
        var p = places(c), f = [{ key: 'number', label: c.idea === 'step' ? 'Start from' : c.idea === 'compare' ? 'First number' : 'Number' }];
        if (c.idea === 'step') f.push({ key: 'step', label: 'Add each time (-1: take away)' }, { key: 'steps', label: 'How many times', type: 'select', values: ['1', '2', '3', '4', '5'] });
        if (c.idea === 'compare') f.push({ key: 'second', label: 'Second number' });
        if (c.idea === 'change') {
          f.push({ key: 'change', label: 'Change', type: 'seg', values: ['swap', 'strike'], labels: ['Swap two', 'Strike one'] });
          if (c.change === 'strike') f.push({ key: 'strike', label: 'Strike out', type: 'select', values: p.values, labels: p.labels });
          else f.push({ key: 'swapA', label: 'Swap', type: 'select', values: p.values, labels: p.labels }, { key: 'swapB', label: 'with', type: 'select', values: p.values, labels: p.labels });
        }
        return f;
      },
      examples: function (c) {
        return PRESETS.filter(function (p) { return ideaOf(p.values) === c.idea; }).map(function (p) {
          var m = p.label.match(/^(pp?\.[\d-]+): (.*)$/);
          return { label: m ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : p.label, sub: m ? m[1] : '', set: setOf(p.values) };
        });
      },
      parts: function (c) {
        return c.idea !== 'step' ? [] : [
          { key: 'names', label: 'The new number read in words', type: 'check' },
          { key: 'edges', label: 'Largest and smallest number labels, when a new place opens', type: 'check' }];
      },
      values: valuesOf,
      moments: function (c) {
        var A = { key: 'setup', label: 'Stage setup: the table, and the number in it', re: /^(?:number|sum-in|(?:in-|am-)?table-in|(?:in-|am-)?digits-in) / };
        if (c.idea === 'step') return [A, { key: 'add', label: 'The number to add or take away, under its places', re: /^add-/ }, { key: 'work', label: 'Worked place by place, from the ones', re: /^carry-/ },
          { key: 'new', label: 'The new number in the table', re: /^reveal-/ }, { key: 'read', label: 'The answer with its commas', re: /^(?:names|commas) / }];
        if (c.idea === 'name') return [A, { key: 'start', label: 'Start from the left', re: /^start-left / }, { key: 'groups', label: 'Each group read and named', re: /^(?:name|word)-/ }];
        if (c.idea === 'systems') return [A, { key: 'start', label: 'Start from the left', re: /^(?:in|am)-start-left / }, { key: 'indian', label: 'The Indian name, group by group', re: /^in-(?:name|word)-/ }, { key: 'american', label: 'The American name, group by group', re: /^am-(?:name|word)-/ }];
        if (c.idea === 'commas') return [A, { key: 'start', label: 'Start from the right', re: /^start-right / }, { key: 'each', label: 'Each comma, group by group', re: /^comma-/ }, { key: 'whole', label: 'The number with its commas', re: /^commas-down / }];
        if (c.idea === 'terms') return [A, { key: 'start', label: 'Start from the left', re: /^start-left / }, { key: 'digit', label: 'Each digit, times its place value', re: /^(?:digit|value)-/ }, { key: 'worth', label: 'What each term is worth', re: /^(?:sum-|terms )/ }];
        if (c.idea === 'compare') return [A, { key: 'second', label: 'The second number under the first', re: /^second-in / }, { key: 'start', label: 'Start from the left', re: /^start-left / }, { key: 'place', label: 'Place by place, until one differs', re: /^place-/ }, { key: 'verdict', label: 'Which is greater', re: /^compare / }];
        if (c.idea === 'change') return [A, { key: 'line', label: 'The number with its commas', re: /^commas / }, { key: 'change', label: 'The digits changed, and the new number', re: /^(?:swap|strike) / }];
        return [A, { key: 'build', label: 'The digit cards, dragged into their places', re: /^build / }, { key: 'built', label: 'The finished number', re: /^built / }];
      },
      line: function (info, seq, c) { var id = info.ids[info.ids.length - 1], s = seq.filter(function (x) { return x.id === id; })[0]; return lineOf(id, c, s ? s.line : ''); },
      intro: function (c) {
        var a = IN(num(c.number));
        return { step: 'What comes when we work out ' + plusText(num(c.number), int(c.step)) + '?', name: 'How do we read ' + a + '?', commas: 'Where do the commas go in ' + num(c.number) + '?',
          systems: 'How do the two systems write and read ' + num(c.number) + '?', terms: 'What is each digit of ' + a + ' worth?', compare: 'Which is greater, ' + a + ' or ' + IN(num(c.second)) + '?',
          change: c.change === 'strike' ? 'What is left when a digit of ' + a + ' is struck out?' : 'What does ' + a + ' become when two digits swap?', build: 'Can you build ' + a + '?' }[c.idea];
      },
      /* one question per idea (one per term for the terms), asked before the stage that shows its answer. The answers carry
         commas or words, so they are picked, not typed */
      asks: function (c, steps) {
        var a = num(c.number), out = [], ids = (steps || []).map(function (s) { return s.id; });
        if (!isNum(a)) return out;
        function first(re) { return ids.filter(function (i) { return re.test(i); })[0]; }
        function q(before, key, line, answer, others, reply, at) { if (before) out.push({ before: before, zoneAt: at || 'none', key: key, line: line, answer: String(answer), options: options(answer, others), reply: reply }); }
        if (c.idea === 'step') rounds(c).forEach(function (r, i) {
          var k = int(c.step), b = r[1], up = add(b, Math.pow(10, Math.min(9, String(Math.abs(k)).length))), dn = add(b, -Math.pow(10, Math.min(9, String(Math.abs(k)).length)));
          q('carry-' + (i + 1), 'sum', 'What is ' + plusText(r[0], k) + '?', IN(b), [IN(r[0] + '0'), IN(b.length > 1 ? b.slice(0, -1) : b), up && IN(up), dn && IN(dn)], k > 0 ? 'Add from the ones: ten in a place makes 1 in the next place.' : 'Take away from the ones, and borrow where a digit is too small.');
        });
        if (c.idea === 'name') q(first(/^name-/), 'read', 'How do we read ' + IN(a) + '?', words(a, 'indian'), [words(clean(a + '0').slice(0, 10), 'indian'), a.length > 1 ? words(clean(a.slice(0, -1)), 'indian') : '', words(a, 'american')], 'Read one group at a time from the left, and say its name.');
        if (c.idea === 'commas' && a.length > 3) q('comma-1', 'commas', 'Where do the commas go in ' + a + '?', IN(a), [AM(a), everyTwo(a), a.replace(/^(\d{3})(\d+)$/, '$1,$2')], 'Start from the right: three digits first, then every two.');
        if (c.idea === 'systems' && a.length > 5) q(first(/^am-name-/), 'american', 'How does the American system write ' + a + '?', AM(a), [IN(a), everyTwo(a)], 'In the American system every group has three places.');
        if (c.idea === 'terms') ids.forEach(function (i) {
          var m = i.match(/^value-(\d)$/), d = m && digitAt(a, +m[1]), e = m && +m[1]; if (!m || d === '0') return;
          function t(x) { return x >= 0 && x <= 9 ? d + ' \u00D7 ' + placeValue(x, 'indian') : ''; }
          q(i, 'worth', 'What is the ' + d + ' in the ' + IN_NAME[e] + ' place worth?', t(e), [t(e + 1), t(e - 1), t(e + 2), t(e - 2)], 'Read the place name above the digit.');
        });
        if (c.idea === 'compare' && isNum(num(c.second))) {
          var b2 = num(c.second), s = cmp(c);
          q('compare', 'greater', 'Which sign goes between ' + IN(a) + ' and ' + IN(b2) + '?', s, ['>', '<', '='], 'Look at the first place from the left where the digits differ.', 'compare');
        }
        if (c.idea === 'change') {
          var n = changed(c), o = { change: 'swap', number: c.number };
          q(c.change === 'strike' ? 'strike' : 'swap', 'changed', c.change === 'strike' ? 'Strike out the ' + low(IN_NAME[c.strike]) + ' digit of ' + IN(a) + '. What is left?' : 'Swap the ' + low(IN_NAME[c.swapA]) + ' and ' + low(IN_NAME[c.swapB]) + ' digits of ' + IN(a) + '. What is the new number?', IN(n),
            c.change === 'strike' ? [IN(a.slice(0, a.length - 1 - c.strike) + '0' + a.slice(a.length - c.strike)), IN(clean(a.slice(0, -1))), IN(clean(a.slice(1)))]
              : [IN(a), IN(changed(Object.assign({}, o, { swapA: +c.swapA, swapB: (+c.swapB + 1) % a.length }))), IN(changed(Object.assign({}, o, { swapA: (+c.swapA + a.length - 1) % a.length, swapB: +c.swapB })))], 'Find each place by its name, then change only those digits.');
        }
        return out.filter(function (x) { return x.options.length > 1; });
      },
      byLearner: function (c) {
        return { step: [{ key: 'sum', label: 'The answer to each sum' }], name: [{ key: 'read', label: 'How the number is read' }], commas: [{ key: 'commas', label: 'Where the commas go' }], systems: [{ key: 'american', label: 'The American way of writing it' }],
          terms: [{ key: 'worth', label: 'What each digit is worth' }], compare: [{ key: 'greater', label: 'Which is greater' }], change: [{ key: 'changed', label: 'The new number' }], build: [] }[c.idea];
      },
      plain: function (c) { return 'Place value table: ' + low(IDEAS.filter(function (x) { return x.id === c.idea; })[0].label) + ', ' + (c.idea === 'step' ? plusText(num(c.number), int(c.step)) + (+c.steps > 1 ? ', ' + c.steps + ' times' : '') : IN(num(c.number)) + (c.idea === 'compare' ? ' and ' + IN(num(c.second)) : '')) + '.'; }
    };
  })();

  w.G7PlaceValueTable = K.define('place-value-table', {
    title: 'Place value table, Ones to Arabs',
    what: 'A whole number of up to ten digits in a place value table, Ones to Arabs, in the design of G07P1C03\'s place value table without the decimal point (23 Dec). Each group takes one Content Canvas hue (28 Dec). Stages: the digits go in or the child builds the number from digit cards; +1 or any step with the changing digits lit; the groups named; the number with Indian or American commas, or the board shows how the commas go in, from the right (teach); the terms; a second number compared from the left; two digits swapped or one struck out.',
    params: params,
    validate: validate,
    presets: PRESETS,
    teacher: TEACHER,
    create: create
  });
})(window);

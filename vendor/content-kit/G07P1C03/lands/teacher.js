/* Teacher page mockup for Where it lands (G07P1C03 kit).
 * One settings object drives everything: the sum (and an answer to check), parts on the board, how much to show, who does it.
 * The board is ST4J3's sums kit (content-kit/lib/sums-kit/sums-kit.js), unchanged: between, lines, lands, sumColumn, pool. */
(function () {
  'use strict';
  var SK = window.SumsKit, CK = window.ColumnKit, TP = window.TeacherPage, $ = TP.$;

  var EXAMPLES = [
    { a: '25.936', op: '+', b: '8.202', claim: '', label: 'Where a sum lands' },
    { a: '12.3', op: '-', b: '4.75', claim: '', label: 'Where a difference lands' },
    { a: '3.9', op: '+', b: '6.2', claim: '', label: 'Both close to the next whole number' },
    { a: '12.3', op: '+', b: '4.75', claim: '5.98', label: 'Check an answer: decimals not lined up' },
    { a: '6.42', op: '-', b: '3.75', claim: '2.67', label: 'Check an answer that could be right' }
  ];

  var cfg = {
    a: '25.936', op: '+', b: '8.202', claim: '',
    parts: { startFromCards: false, exactInColumn: true },
    by: 'app',
    byLearner: { smallest: true, biggest: true, verdict: true }
  };

  TP.sound([CK, SK]);   // the Sound switch (shared/teacher.js)

  /* ---------- the numbers ---------- */
  var NUM = /^\d{1,3}\.\d{1,3}$/, ANS = /^\d{1,4}(\.\d{1,4})?$/;
  function dec(s) { var i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function read() {
    var a = cfg.a.trim(), b = cfg.b.trim(), claim = cfg.claim.trim(), add = cfg.op === '+';
    if (!NUM.test(a) || !NUM.test(b)) return { err: 'Use two decimals like 25.936: up to 3 digits before the decimal and 1 to 3 after.' };
    if (!/[1-9]/.test(a.split('.')[1]) || !/[1-9]/.test(b.split('.')[1])) return { err: 'Each number needs a decimal part, so it sits between two whole numbers.' };
    if (claim && !ANS.test(claim)) return { err: 'The answer to check should be a number like 5.98.' };
    var loA = parseInt(a, 10), loB = parseInt(b, 10), hiA = loA + 1, hiB = loB + 1;
    if (!add && loA < hiB) return { err: 'For take away, the first number must be at least one whole number bigger, or the smallest would go below 0.' };
    var D = Math.max(dec(a), dec(b)), sc = Math.pow(10, D), x = Math.round(parseFloat(a) * sc), y = Math.round(parseFloat(b) * sc);
    var exact = SK.norm(((add ? x + y : x - y) / sc).toFixed(D));
    var small = add ? loA + loB : loA - hiB, big = add ? hiA + hiB : hiA - loB, mid = claim || exact, mv = parseFloat(mid);
    return { a: a, b: b, op: cfg.op, add: add, claim: claim, exact: exact, mid: mid, loA: loA, hiA: hiA, loB: loB, hiB: hiB, small: small, big: big, inside: mv > small && mv < big };
  }

  /* ---------- the board ---------- */
  var B = SK.board($('board')), d = null, intro = '', PL = null;   // PL: the step driver (shared/teacher.js)
  var TRAY = 330, TOKY = 415, ROWY = 490, STMTY = 412;   // the claim: its card holds the statement (STMTY); the comparison row sits under it (ROWY)
  var TOP = { stmt: STMTY, a: 110, b: 170, lines: 245, row: ROWY, tray: TRAY };   // a claim (no card pool): the statement card in its usual place under the working; its two numbers are copied up out of it to the centre (review 2026-12-09: on top was tried, then reversed)
  function tw(t, fs) { return String(t).length * fs * .6; }
  function cxOf(a, b) { return (parseFloat(a.style.left) + parseFloat(b.style.left)) / 2; }

  function setup() {
    var c = { B: B, tray: [] }, pool = cfg.parts.startFromCards, top = !!d.claim && !pool;
    c.top = top; c.LY = top ? TOP.lines : 245; c.SY = top ? TOP.stmt : STMTY; c.RY = top ? TOP.row : ROWY;
    if (pool) c.P = SK.pool(B, [d.a, d.b], { y: 45, need: 99 });
    c.A = SK.between(B, { num: d.a, lo: String(d.loA), hi: String(d.hiA), y: top ? TOP.a : 110, fs: 34 });
    c.C = SK.between(B, { num: d.b, lo: String(d.loB), hi: String(d.hiB), y: top ? TOP.b : 170, fs: 34 });
    if (!pool && !top) { c.A.show(); c.C.show(); }   // on top, the two numbers wait in the statement until they are copied down
    c.L = SK.lines(B, { y0: c.LY, fs: 34 });
    c.T = SK.lands(B, { y: d.claim ? c.RY : 468, lo: String(d.small), mid: d.mid, hi: String(d.big), fs: 40, outside: false });   // always lo < mid < hi places: a claim outside is judged in that same sentence
    if (d.claim) {   // someone's answer on its own light violet card with a ? after it (review 2026-12-09: no heading), waiting under the working; the two ends will stand either side of it
      var st = d.a + ' ' + d.op + ' ' + d.b + ' =', sw = st.length * 34 * .55, cw = tw(d.claim, 40), pad = 16, qw = 26, tot = sw + 14 + cw + 2 * pad + 10 + qw, cardW = Math.max(tot + 72, 280), x0 = 462 - tot / 2, ax = x0 + sw + 14 + pad + cw / 2;
      var SY = c.SY, ch = sw / st.length, at = function (i0, n) { return x0 + (i0 + n / 2) * ch; }, la = d.a.length, lb = d.b.length;
      c.cardBox = B.mk('tp-claimbox cc-theme', '', 462, SY, { w: cardW, h: 84 }); c.cardBox.dataset.keep = '1';   // A2 (2026-12-09): Canvas's own surface, in a Canvas scope of its own so its judged rule applies
      c.card = document.createElement('div'); c.card.className = 'cc-surface tp-claimface'; c.cardBox.appendChild(c.card);
      c.ans = B.mk('tp-claimans', '', ax, SY, { w: cw + 2 * pad, h: 58 }); c.ans.dataset.keep = '1';   // the suggested answer on its own canvas --cc-surface (white) surface
      c.st = [B.mk('sk-tok', d.a, at(0, la), SY, { fs: 34 }), B.mk('sk-tok', d.op, at(la + 1, 1), SY, { fs: 34 }), B.mk('sk-tok', d.b, at(la + 3, lb), SY, { fs: 34 }), B.mk('sk-tok', '=', at(la + lb + 4, 1), SY, { fs: 34 })];   // the statement in pieces, so its numbers can be copied out
      c.st.forEach(function (e) { e.dataset.keep = '1'; });
      var ws = c.st.map(function (e) { return e.offsetWidth; }), gap = 10, run = ws.reduce(function (a, w) { return a + w; }, 0) + gap * 3, xx = x0 + sw - run;   // measured: the pieces sit as one line, ending where the statement ends
      c.st.forEach(function (e, i) { e.style.left = (xx + ws[i] / 2) + 'px'; xx += ws[i] + gap; });
      c.tok = c.T.reserveAt('mid', ax, SY, d.claim, true); c.tok.classList.add('tp-claimtxt');
      c.q = B.mk('sk-tok tp-q', '?', x0 + tot - qw / 2, SY, { fs: 40 }); c.q.dataset.keep = '1';
      c.side = { lo: 462 - cardW / 2 - 24 - tw(d.small, 40) / 2, hi: 462 + cardW / 2 + 24 + tw(d.big, 40) / 2 };
      c.row = { lo: c.T.pos.lo, hi: c.T.pos.hi };
    } else if (cfg.parts.exactInColumn) c.tok = c.T.reserveAt('mid', 462, TOKY, d.exact, false);
    return c;
  }
  function srcA(c) { return c.P ? c.P.card(0) : c.A.card; }
  function srcB(c) { return c.P ? c.P.card(1) : c.C.card; }
  async function pick(c) { if (c.P) { await c.P.pick(0); await B.wait(200); await c.P.pick(1); } }
  async function column(c) {   // on its own surface, below the two numbers so they stay in view
    var P = SK.sumColumn(B, { op: d.op, a: { el: srcA(c), text: d.a }, b: { el: srcB(c), text: d.b }, to: { el: c.tok }, ya: 330, panel: true });
    await P.popOne(0); await B.wait(200); await P.frame(); await P.travelOne(0); await B.wait(300); await P.popOne(1); await B.wait(200); await P.travel(); await B.wait(300);
    await P.work(); await B.wait(300);
    await answerOut(P, c.tok);
  }
  async function answerOut(P, te) {   // the kit's ending reordered (review 2026-12-09): the answer lifts out of the column, the surface and the working leave, then the number glides to its place
    var S = P.S, txt = SK.norm(S.o.ans), els = S.cols.map(function (k) { return S.cells['ans:' + k.key]; }).filter(Boolean), keep = els.slice(0, txt.length);
    els.slice(txt.length).forEach(function (e) { B.rm(e); });   // trailing 0s the number does not keep
    keep.forEach(function (e) { e.dataset.keep = '1'; e.style.zIndex = 6; e.classList.add('tp-lift'); });
    B.sfx('pop'); await B.wait(CK.ENTER);
    await P.leave();   // the surface, the column and the faded board come back; the answer's digits stay where they were
    te.style.color = 'transparent'; te.innerHTML = txt.split('').map(function (ch) { return '<span>' + ch + '</span>'; }).join('');
    var w0 = te.offsetWidth, x0 = parseFloat(te.style.left), y0 = parseFloat(te.style.top), fs = parseFloat(te.style.fontSize) || 40;
    Array.prototype.forEach.call(te.querySelectorAll('span'), function (sp, i) { var e = keep[i]; if (!e) return; e.style.scale = '1'; e.style.textShadow = 'none'; e.style.left = (x0 - w0 / 2 + sp.offsetLeft + sp.offsetWidth / 2) + 'px'; e.style.top = y0 + 'px'; e.style.fontSize = fs + 'px'; e.style.color = 'var(--cc-ink,#212529)'; });
    B.sfx('whoosh', .5); await B.wait(CK.MORPH);
    keep.forEach(function (e) { e.remove(); }); te.style.transition = 'none'; te.style.color = ''; void te.offsetWidth; te.style.transition = '';
  }
  async function between(c, which) { var Bt = which ? c.C : c.A; if (c.P) await Bt.show(which ? c.P.card(1) : c.P.card(0)); else if (c.top) await Bt.show(c.st[which ? 2 : 0]); await Bt.lo(); await Bt.hi(); }   // on top: a copy of the number travels out of the statement
  function smallLine(c) {
    var parts = d.add ? [{ from: c.A.loEl, t: String(d.loA) }, '+', { from: c.C.loEl, t: String(d.loB) }, '=', { t: String(d.small) }] : [{ from: c.A.loEl, t: String(d.loA) }, '-', { from: c.C.hiEl, t: String(d.hiB) }, '=', { t: String(d.small) }];
    return c.L.line(parts, { cx: Math.min(cxOf(c.A.loEl, c.C.loEl), 324), y: c.LY });
  }
  function bigLine(c) {
    var parts = d.add ? [{ from: c.A.hiEl, t: String(d.hiA) }, '+', { from: c.C.hiEl, t: String(d.hiB) }, '=', { t: String(d.big) }] : [{ from: c.A.hiEl, t: String(d.hiA) }, '-', { from: c.C.loEl, t: String(d.loB) }, '=', { t: String(d.big) }];
    return c.L.line(parts, { cx: Math.max(cxOf(c.A.hiEl, c.C.hiEl), 600), y: c.LY });
  }
  async function ends(c) {
    var T = c.T;
    if (c.card) { T.pos.lo = c.side.lo; T.pos.hi = c.side.hi; T.o.y = c.SY; }   // a claim: the ends stand either side of its card, level with the statement
    await T.lo({ from: c.L.rows[0].result }); await B.wait(200); await T.hi({ from: c.L.rows[1].result });
    if (c.card) { T.pos.lo = c.row.lo; T.pos.hi = c.row.hi; T.o.y = c.RY; }
  }
  async function land(c) {
    var T = c.T;
    if (c.card) {   // the claim stays on its card; a copy of the answer and the two ends come down into one sentence, lo < answer < hi, and it is judged
      var cp = B.mk('sk-tok sk-keepvis', d.claim, parseFloat(c.tok.style.left), c.SY, { fs: 40 }); cp.dataset.keep = '1'; T.midEl = cp;
      ['lo', 'hi'].forEach(function (k) { var e = T[k + 'El']; e.style.left = T.pos[k] + 'px'; e.style.top = c.RY + 'px'; });
      await T.moveMid(); await B.wait(200); await T.signs(); await B.wait(300);
      return judge(c);
    }
    if (c.tok) await T.moveMid(); else await T.mid();
    await B.wait(200); await T.signs();
  }
  async function judge(c) {   // the statement's card is judged the content canvas way (badge and border, its tint kept), the ? leaves; the comparison row is coloured to match
    var T = c.T, ok = d.inside, cls = ok ? 'tp-ok' : 'tp-no';
    [T.s1El, T.s2El, T.midEl].forEach(function (e) { e.classList.add(cls); });
    c.card.dataset.state = ok ? 'correct' : 'wrong';   // Canvas's judged surface rule (canvas.css): tint kept, 3 px inset border, badge top right
    B.rm(c.q);   // the badge answers the ?
    B.sfx(ok ? 'select' : 'blocked'); await B.wait(CK.ENTER);
  }

  /* ---------- steps (I show) ---------- */
  function sums() { return d.a + ' ' + d.op + ' ' + d.b; }
  function sayBetween(w) { return w ? d.b + ' is between ' + d.loB + ' and ' + d.hiB + '.' : d.a + ' is between ' + d.loA + ' and ' + d.hiA + '.'; }
  function saySmall() { return d.add ? 'Smallest it can be: ' + d.loA + ' + ' + d.loB + ' = ' + d.small + '.' : 'Smallest: take away the bigger whole number, ' + d.loA + ' - ' + d.hiB + ' = ' + d.small + '.'; }
  function sayBig() { return d.add ? 'Biggest it can be: ' + d.hiA + ' + ' + d.hiB + ' = ' + d.big + '.' : 'Biggest: take away the smaller whole number, ' + d.hiA + ' - ' + d.loB + ' = ' + d.big + '.'; }
  function sayEnds() { return 'So ' + sums() + ' lands between ' + d.small + ' and ' + d.big + '.'; }
  function sayLand() {
    if (d.claim) return d.inside ? d.claim + ' lands between ' + d.small + ' and ' + d.big + ', so it could be right.' : d.claim + ' is not between ' + d.small + ' and ' + d.big + ', so it cannot be right. Worked exactly, it is ' + d.exact + '.';
    return (cfg.parts.exactInColumn ? d.exact + ' moves between them: ' : 'The exact answer is ' + d.exact + ': ') + d.small + ' < ' + d.exact + ' < ' + d.big + '.';
  }
  function buildSteps() {
    var out = [], pool = cfg.parts.startFromCards, col = cfg.parts.exactInColumn && !d.claim;
    intro = d.claim ? 'Someone says ' + sums() + ' = ' + d.claim + '. Can it be right?' : 'Where does ' + sums() + ' land?';
    if (pool || col) out.push({ m: 'setup', line: col ? 'Work it out exactly: ' + sums() + ' = ' + d.exact + '.' : 'Take ' + d.a + ' and ' + d.b + ' from the cards.', run: async function (c) { await pick(c); if (col) await column(c); } });
    out.push({ m: 'between', line: sayBetween(0), run: function (c) { return between(c, 0); } });
    out.push({ m: 'between', line: sayBetween(1), run: function (c) { return between(c, 1); } });
    out.push({ m: 'small', line: saySmall(), run: smallLine });
    out.push({ m: 'big', line: sayBig(), run: bigLine });
    out.push({ m: 'ends', line: sayEnds(), run: ends });
    out.push({ m: 'land', line: sayLand(), run: land });
    return out;
  }

  /* ---------- learner steps (Learners answer) ---------- */
  var say = TP.say;
  var shuffle = TP.shuffle;
  function opts(right, wrongs, seed) { right = String(right); var w = wrongs.filter(function (x) { return x >= 0; }).map(String).filter(function (x, k, a) { return x !== right && a.indexOf(x) === k; }).slice(0, 3); return { answer: right, options: shuffle([right].concat(w), seed) }; }
  function smallOptions() { return d.add ? opts(d.small, [d.big, d.small + 1, d.small - 1], 1) : opts(d.small, [d.loA - d.loB, d.big, d.small + 1, d.small - 1], 1); }   // take away paired straight across: 12 - 4
  function bigOptions() { return d.add ? opts(d.big, [d.small, d.big + 1, d.big - 1], 2) : opts(d.big, [d.hiA - d.hiB, d.small, d.big + 1, d.big - 1], 2); }
  var YES = 'It could be right', NO = 'It cannot be right';
  var O = TP.options(B, CK);   // the options in the MCQ look, judged in shared/teacher.js
  function ask(c, q, wrongSay, onRight) { return O.ask(c, q, wrongSay, onRight, { y: c.top ? TOP.tray : TRAY }); }   // a claim: the options' row (the same place as before)
  async function learnerFlow(c, live) {
    var col = cfg.parts.exactInColumn && !d.claim;
    if (c.P || col) { say(col ? 'First, the exact answer.' : 'Two numbers from the cards.'); await pick(c); if (col) await column(c); }
    if (!live()) return;
    say(sayBetween(0) + ' ' + sayBetween(1)); await between(c, 0); await between(c, 1); await B.wait(500);
    if (!live()) return;
    if (cfg.byLearner.smallest) { say('What is the smallest ' + sums() + ' can be?'); await ask(c, smallOptions(), d.add ? 'Not that one. Add the two smaller whole numbers.' : 'Not that one. For the smallest, take the bigger whole number away from the smaller one.', function () { return smallLine(c); }); }
    else await smallLine(c);
    if (!live()) return;
    if (cfg.byLearner.biggest) { say('Right. What is the biggest it can be?'); await ask(c, bigOptions(), d.add ? 'Not that one. Add the two bigger whole numbers.' : 'Not that one. For the biggest, take the smaller whole number away from the bigger one.', function () { return bigLine(c); }); }
    else await bigLine(c);
    if (!live()) return;
    say(sayEnds()); await ends(c); await B.wait(500);
    if (!live()) return;
    if (d.claim && cfg.byLearner.verdict) {
      say('Someone says ' + sums() + ' = ' + d.claim + '. Can it be right?');
      await ask(c, { answer: d.inside ? YES : NO, options: [YES, NO] }, 'Not that one. Is ' + d.claim + ' between ' + d.small + ' and ' + d.big + '?', function () { return land(c); });
    } else await land(c);
    if (live()) { say('All done. ' + sayLand()); B.sfx('solved'); }
  }

  /* ---------- driving: the step driver is shared (shared/teacher.js); the page gives its parts ---------- */
  TP.ideas([
    { id: 'sum', idea: 'idea:add', label: 'Where a sum lands', sub: 'Between which whole numbers, from the smallest and biggest it can be', on: function () { return cfg.op === '+'; }, pick: function () { document.querySelector('#segOp button[data-v="+"]').click(); } },
    { id: 'difference', idea: 'idea:subtract', label: 'Where a difference lands', sub: 'The same, for take away', on: function () { return cfg.op === '-'; }, pick: function () { document.querySelector('#segOp button[data-v="-"]').click(); } }
  ]);
  PL = TP.player({
    cfg: cfg,
    /* the method's moments (How much to show), in a teacher's words */
    moments: function () { return [
      { key: 'setup', label: 'Stage setup: the board is set out (the numbers from the cards, the exact answer in a column)' },
      { key: 'between', label: 'Each number between two whole numbers' },
      { key: 'small', label: 'The smallest it can be' },
      { key: 'big', label: 'The biggest it can be' },
      { key: 'ends', label: 'The ends of the range' },
      { key: 'land', label: 'Where it lands' }
    ]; },
    B: B, CK: CK, by: function () { return cfg.by; },
    read: function () { d = read(); return d.err; },
    build: function (learner) { return setup(); },
    steps: function () { return buildSteps(); },
    intro: function () { return intro; },
    learner: learnerFlow,
    paint: function (learner, P) {
      var claim = !d.err && !!d.claim;
      $('pCol').disabled = claim; $('pColL').classList.toggle('dis', claim);
      $('bVer').disabled = !claim; $('bVerL').classList.toggle('dis', !claim);
      var h = 'A step for each number between its whole numbers, one each for the smallest and the biggest, one for the ends, one for where the answer lands.';
      $('hSteps').textContent = learner ? 'Applies when you show. Learners tap an option for each answer.' : h + (P.steps.length ? ' This sum: ' + P.steps.length + ' steps.' : '');
    }
  });

  /* ---------- settings panel ---------- */
  function segOn(seg, v) { TP.segOn(seg, v); }
  function syncPanel() {
    $('na').value = cfg.a; $('nb').value = cfg.b; $('claim').value = cfg.claim; segOn($('segOp'), cfg.op);
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) { var x = EXAMPLES[i]; el.classList.toggle('on', x.a === cfg.a && x.b === cfg.b && x.op === cfg.op && x.claim === cfg.claim); });
  }
  function refresh() { syncPanel(); PL.goTo(0); }

  $('presets').innerHTML = EXAMPLES.map(function (x) { return '<button type="button" class="preset"><b>' + x.a + ' ' + x.op + ' ' + x.b + (x.claim ? ' = ' + x.claim + '?' : '') + '</b><span>' + x.label + '</span></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) {
    el.onclick = function () { var x = EXAMPLES[i]; cfg.a = x.a; cfg.b = x.b; cfg.op = x.op; cfg.claim = x.claim; refresh(); };
  });
  [['na', 'a'], ['nb', 'b'], ['claim', 'claim']].forEach(function (p) {
    $(p[0]).addEventListener('change', function () { cfg[p[1]] = $(p[0]).value.trim(); refresh(); });
    $(p[0]).addEventListener('keydown', function (e) { if (e.key === 'Enter') $(p[0]).blur(); });
  });
  [['segOp', function (v) { cfg.op = v; }], ['segBy', function (v) { cfg.by = v; }]].forEach(function (p) {
    Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.onclick = function () { p[1](b.dataset.v); segOn($(p[0]), b.dataset.v); refresh(); }; });
  });
  [['pPool', 'startFromCards'], ['pCol', 'exactInColumn']].forEach(function (p) { $(p[0]).onchange = function () { cfg.parts[p[1]] = $(p[0]).checked; refresh(); }; });
  [['bLo', 'smallest'], ['bHi', 'biggest'], ['bVer', 'verdict']].forEach(function (p) { $(p[0]).onchange = function () { cfg.byLearner[p[1]] = $(p[0]).checked; refresh(); }; });


  /* ---------- use this ---------- */
  function settings() {
    var o = { kit: 'G07P1C03', component: { type: 'g07p1c03-where-it-lands', values: { a: cfg.a, op: cfg.op, b: cfg.b } }, parts: Object.assign({}, cfg.parts), by: 'by:' + cfg.by };
    if (cfg.claim) { o.answerToCheck = cfg.claim; o.parts.exactInColumn = false; }
    if (cfg.by === 'learner') { o.learnerSteps = []; if (cfg.byLearner.smallest) o.learnerSteps.push('smallest'); if (cfg.byLearner.biggest) o.learnerSteps.push('biggest'); if (cfg.claim && cfg.byLearner.verdict) o.learnerSteps.push('can it be right'); }
    return o;
  }
  var andList = TP.andList;
  function plain() {
    var on = [], p = cfg.parts;
    if (p.startFromCards) on.push('the numbers starting in a row of cards'); if (p.exactInColumn && !cfg.claim) on.push('the exact answer worked in a column first');
    var t = 'Where ' + cfg.a + ' ' + cfg.op + ' ' + cfg.b + ' lands' + (cfg.claim ? ', checking the answer ' + cfg.claim : '') + '. ';
    t += cfg.by === 'app' ? PL.steps.length + ' steps, shown by the teacher. ' : 'Learners answer ' + (andList(settings().learnerSteps) || 'nothing') + '. ';
    return t + (on.length ? 'With ' + andList(on) + '.' : '');
  }
  TP.useThis(settings, plain);

  window.__teacher = { cfg: cfg, goTo: PL.goTo, next: PL.next, showMe: PL.showMe, state: PL.state };
  refresh();
})();

/* Teacher page mockup for Place value table (G07P1C03 kit).
 * One settings object drives everything: the numbers, parts on the board, how much to show, who does it.
 * The board is ST4J1's column kit (content-kit/lib/column-kit/column-kit.js), unchanged: CK.sum with S.table, stageNum/copyInto,
 * writeNum, highlight, fillZeros/tapHoles and CK.dragIn. The board host is SumsKit.board so the page's option style applies. */
(function () {
  'use strict';
  var SK = window.SumsKit, CK = window.ColumnKit, TP = window.TeacherPage, $ = TP.$;

  var EXAMPLES = [
    { nums: ['25.936', ''], label: 'One number, three decimal places' },
    { nums: ['4.6', '1.85'], label: 'Line up two numbers, fill the 0' },
    { nums: ['0.25', '0.3'], label: 'Longer is not bigger' },
    { nums: ['17', '0.05'], label: 'A whole number has a decimal too' },
    { nums: ['305.07', ''], label: 'Zeros inside a number' }
  ];

  var cfg = {
    nums: ['25.936', ''],
    parts: { slideIn: true, worth: true, writeOut: true, fillZeros: true, placeColours: true },
    by: 'app',
    byLearner: { drag: true, zeros: true, worth: true }
  };

  TP.sound([CK, SK]);   // the Sound switch (shared/teacher.js)

  /* ---------- the numbers ---------- */
  var NUM = /^(0|[1-9]\d{0,2})(\.\d{1,3})?$/;
  function parts(s) { var i = s.indexOf('.'); return { w: i < 0 ? s : s.slice(0, i), d: i < 0 ? '' : s.slice(i + 1) }; }
  function read() {
    var list = cfg.nums.map(function (s) { return String(s || '').trim(); }).filter(Boolean);
    if (!list.length) return { err: 'Type a number.' };
    for (var i = 0; i < list.length; i++) if (!NUM.test(list[i])) return { err: 'Use numbers like 25.936: up to 3 digits before the decimal and up to 3 after, with no 0 in front.' };
    var rows = list.map(function (s, i) { return { row: i ? 'b' : 'a', str: s, p: parts(s) }; });
    var W = Math.max.apply(null, rows.map(function (r) { return r.p.w.length; })), D = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.p.d.length; })));
    var holes = [];   // empty decimal places, right of a shorter number: these take a 0
    if (rows.length > 1) rows.forEach(function (r) { for (var j = r.p.d.length + 1; j <= D; j++) holes.push([r.row, 'd' + j]); });
    return { rows: rows, W: W, D: D, holes: holes };
  }
  var NAMES_W = ['', 'ones', 'tens', 'hundreds'], NAMES_D = ['', 'tenths', 'hundredths', 'thousandths'];
  function digitsOf(r) {   // [{key, ch, name, worth}] from left to right
    var out = [], w = r.p.w, d = r.p.d;
    for (var i = 0; i < w.length; i++) { var k = w.length - i; out.push({ key: 'w' + k, ch: w[i], name: NAMES_W[k], worth: w[i] === '0' ? '0' : w[i] + new Array(k).join('0') }); }
    for (var j = 0; j < d.length; j++) out.push({ key: 'd' + (j + 1), ch: d[j], name: NAMES_D[j + 1], worth: d[j] === '0' ? '0' : '0.' + new Array(j + 1).join('0') + d[j] });
    return out;
  }
  function written(r) { var t = digitsOf(r).filter(function (g) { return g.ch !== '0'; }).map(function (g) { return g.worth; }); return r.str + ' = ' + (t.length ? t.join(' + ') : '0'); }
  function withZeros(r) { return r.p.d.length < data.D ? (r.p.d ? r.str : r.str + '.') + new Array(data.D - r.p.d.length + 1).join('0') : r.str; }

  /* ---------- the board ---------- */
  var B = SK.board($('board')), data = null, intro = '', PL = null;   // PL: the step driver (shared/teacher.js)

  function geometry(drag) {
    var cw = 96, n = data.rows.length, total = (data.W + data.D) * cw + cw * .4, rh = drag ? 80 : 88;
    var ya = drag ? 270 : (n > 1 ? 220 : 250), cx = 462, stageX = 0, sfs = 60;
    if (!drag && cfg.parts.slideIn) {   // the numbers wait on the left, the table sits on the right
      cx = 924 - 36 - total / 2;
      var room = cx - total / 2 - 40, longest = Math.max.apply(null, data.rows.map(function (r) { return r.str.length; }));
      sfs = Math.min(60, Math.floor(room / (longest * .58)));
      stageX = 30 + room / 2;
    }
    var last = ya + (n - 1) * rh;
    return { cw: cw, rh: rh, ya: ya, cx: cx, total: total, stageX: stageX, sfs: sfs, worthY: last + rh / 2 + 26, lineY: function (i) { return last + rh / 2 + 76 + i * 44; } };
  }
  function setup(drag) {
    var G = geometry(drag), rows = data.rows.map(function (r) { return r.row; });
    var S = CK.sum(B, { a: data.rows[0].str, b: data.rows[1] ? data.rows[1].str : '0', ans: '0', cx: G.cx, ya: G.ya, cw: G.cw, rh: G.rh, fs: drag ? 50 : 52, plain: !cfg.parts.placeColours });
    S.y.b = G.ya + G.rh;
    S.table(rows);
    var c = { S: S, G: G, worth: [], lines: [], lit: null, tray: [] };
    if (!drag) data.rows.forEach(function (r) { if (cfg.parts.slideIn) S.stageNum(r.row, r.str, { x: G.stageX, fs: G.sfs }); });
    return c;
  }
  async function put(c, r) {
    await (c.S.staged[r.row] ? c.S.copyInto(r.row) : c.S.writeNum(r.row, r.str));
    if (!r.p.d && !c.S.cells[r.row + ':dot']) { c.S.put(r.row, 'dot', '.', { cls: 'ck-dot' }); await B.wait(CK.ENTER); }   // a whole number has a decimal too: it sits on the line
  }
  function unlight(c) { if (c.lit) { var q = c.lit; c.lit = null; return c.S.highlight(q, false); } }
  function clearWorth(c) { c.worth.forEach(function (e) { B.rm(e); }); c.worth = []; }
  function worthLabel(c, r, g) {
    var S = c.S, col = S.byKey[g.key], e = B.mk('ck-d', g.worth, col.x, c.G.worthY, { fs: g.worth.length > 4 ? 20 : 24, color: S.colour(col, r.row) });
    c.worth.push(e); B.sfx('pop'); return B.wait(CK.ENTER);
  }
  async function readDigit(c, r, g) {
    await unlight(c); c.lit = [[r.row, g.key]]; await c.S.highlight(c.lit);
    if (cfg.parts.worth) await worthLabel(c, r, g);
  }
  async function writeOut(c, r, i) {
    await unlight(c);
    var e = B.mk('ck-wlabel tp-written', written(r), 462, c.G.lineY(i), {}); c.lines.push(e); B.sfx('pop'); await B.wait(CK.ENTER);
  }

  /* ---------- steps (I show) ---------- */
  var andList = TP.andList;
  function placeSay(r) { return digitsOf(r).map(function (g) { return g.ch + ' ' + g.name; }); }
  function sayDigit(r, g) { return 'The ' + g.ch + ' is in the ' + g.name + ' place' + (g.ch === '0' ? ': no ' + g.name + '.' : ': ' + g.ch + ' ' + g.name + (g.key === 'w1' ? '' : ', worth ' + g.worth) + '.'); }
  function buildSteps() {
    var out = [], rows = data.rows, P = cfg.parts, zeros = P.fillZeros && data.holes.length;
    intro = rows.length > 1 ? 'Put ' + rows[0].str + ' and ' + rows[1].str + ' in the place value table, lined up by the decimal.' : 'Put ' + rows[0].str + ' in the place value table. What is each digit worth?';
    rows.forEach(function (r, i) {
      out.push({ m: 'put', line: (i ? 'Now ' + r.str + ', with its decimal under the decimal: ' : r.str + ': ') + andList(placeSay(r)) + '.', run: function (c) { return put(c, r); } });
    });
    if (zeros) out.push({ m: 'zeros', line: 'An empty decimal place can take a 0: ' + rows.filter(function (r) { return r.p.d.length < data.D; }).map(function (r) { return r.str + ' is the same as ' + withZeros(r); }).join(', and ') + '.', run: function (c) { return c.S.fillZeros(data.holes); } });
    if (P.worth || P.writeOut) rows.forEach(function (r, i) {
      var gs = digitsOf(r);
      if (P.worth) gs.forEach(function (g, k) { out.push({ m: 'worth', line: sayDigit(r, g), run: async function (c) { if (k === 0) clearWorth(c); await readDigit(c, r, g); } }); });
      if (P.writeOut) out.push({ m: 'write', line: 'So ' + written(r) + '.', run: function (c) { if (!P.worth) clearWorth(c); return writeOut(c, r, i); } });
    });
    return out;
  }

  /* ---------- learner steps (Learners answer) ---------- */
  var say = TP.say;
  var shuffle = TP.shuffle;
  var O = TP.options(B, CK);   // the options in the MCQ look, judged in shared/teacher.js
  function ask(c, q, y, wrongSay, onRight) { return O.ask(c, q, wrongSay, onRight, { y: y }); }
  function askDigit(r) {   // the digit to ask about: the last non-zero decimal digit, else the last non-zero digit
    var gs = digitsOf(r).filter(function (g) { return g.ch !== '0'; }), dec = gs.filter(function (g) { return g.key[0] === 'd'; });
    return (dec.length ? dec : gs)[(dec.length ? dec : gs).length - 1] || null;
  }
  function worthOptions(g, seed) {   // the same digit in every place from hundreds to thousandths, the right one with its neighbours
    var all = ['w3', 'w2', 'w1', 'd1', 'd2', 'd3'], at = all.indexOf(g.key), pick = all.slice(Math.max(0, Math.min(at - 2, all.length - 4)), Math.max(0, Math.min(at - 2, all.length - 4)) + 4);
    var vals = pick.map(function (k) { return k[0] === 'w' ? g.ch + new Array(+k[1]).join('0') : '0.' + new Array(+k[1]).join('0') + g.ch; });
    return { answer: g.worth, options: shuffle(vals, seed) };
  }
  function dragFlow(c) {
    return new Promise(function (done) {
      var n = data.rows.length, xs = n > 1 ? [250, 674] : [462];
      c.D = CK.dragIn(c.S, { items: data.rows.map(function (r, i) { return { row: r.row, str: r.str, x: xs[i], y: 70 }; }),
        onWrong: function (i) { say(i.reason === 'row' ? 'That is the other number\'s row.' : 'Not that place. Line it up by the decimal: ' + (i.places > 1 ? i.places + ' places' : 'one place') + ' too far ' + i.side + '.'); },
        onDigit: function () { say('Right. Keep going.'); },
        onDone: function () { done(); } });
    });
  }
  function tapFlow(c) {
    return new Promise(function (done) { var left = data.holes.length; c.S.tapHoles(data.holes, function () { if (--left === 0) done(); }); });
  }
  async function learnerFlow(c, live) {
    var rows = data.rows, F = cfg.byLearner;
    if (F.drag) { say(rows.length > 1 ? 'Drag each digit into its place. Line the numbers up by the decimal.' : 'Drag each digit into its place.'); await dragFlow(c); }
    else for (var i = 0; i < rows.length; i++) { await put(c, rows[i]); await B.wait(300); }
    if (!live()) return;
    if (data.holes.length && cfg.parts.fillZeros) {
      if (F.zeros) { say('Some decimal places are empty. Tap each one to fill it with 0.'); await tapFlow(c); }
      else await c.S.fillZeros(data.holes);
    }
    if (!live()) return;
    if (F.worth) for (var j = 0; j < rows.length && live(); j++) {
      var r = rows[j], g = askDigit(r); if (!g) continue;
      c.lit = [[r.row, g.key]]; await c.S.highlight(c.lit);
      say('What is the ' + g.ch + ' in ' + r.str + ' worth?');
      await ask(c, worthOptions(g, j + 1), 478, 'Not that one. Which place is the ' + g.ch + ' in?', async function () { say('Right: the ' + g.ch + ' is in the ' + g.name + ' place, worth ' + g.worth + '.'); clearWorth(c); if (cfg.parts.worth) await worthLabel(c, r, g); await B.wait(900); await unlight(c); clearWorth(c); });
    }
    if (live()) { say('All done. ' + rows.map(function (r) { return written(r); }).join('. ') + '.'); B.sfx('solved'); }
  }

  /* ---------- driving: the step driver is shared (shared/teacher.js); the page gives its parts ---------- */
  TP.ideas([{ id: 'place-value', idea: 'idea:place-value', label: "A decimal's digits in their places", sub: 'Lined up by the decimal; what each digit is worth; written out as a sum', on: function () { return true; } }]);
  PL = TP.player({
    cfg: cfg,
    /* the method's moments (How much to show), in a teacher's words */
    moments: function () { return [
      { key: 'put', label: "Each number's digits go into their places" },
      { key: 'zeros', label: 'An empty decimal place takes a 0' },
      { key: 'worth', label: 'What each digit is worth' },
      { key: 'write', label: 'Written out as a sum' }
    ]; },
    B: B, CK: CK, by: function () { return cfg.by; },
    read: function () { data = read(); return data.err; },
    build: function (learner) { return setup(learner && cfg.byLearner.drag); },
    steps: function () { return buildSteps(); },
    intro: function () { return intro; },
    learner: learnerFlow,
    paint: function (learner, P) {
      var two = !data.err && data.rows.length > 1, holes = !data.err && data.holes.length > 0;
      $('pZeros').disabled = !two; $('pZerosL').classList.toggle('dis', !two);
      $('bZero').disabled = !(holes && cfg.parts.fillZeros); $('bZeroL').classList.toggle('dis', !(holes && cfg.parts.fillZeros));
      var h = 'A step for each number going in, one for the zeros, one for each digit, one for writing it out.';
      $('hSteps').textContent = learner ? 'Applies when you show. Learners drag the digits, tap the empty places and pick what a digit is worth.' : h + (P.steps.length ? ' These numbers: ' + P.steps.length + ' steps.' : '');
      if (learner) {
        var F = cfg.byLearner, acts = [];
        if (F.drag) acts.push('drag the digits into their places'); if (F.zeros && holes && cfg.parts.fillZeros) acts.push('tap the empty places'); if (F.worth) acts.push('pick what a digit is worth');
        $('fillnote').textContent = acts.length ? 'Learners ' + andList(acts) + '. Try it yourself.' : 'Learners watch: nothing is left for them to do.';
      }
    }
  });

  /* ---------- settings panel ---------- */
  function segOn(seg, v) { TP.segOn(seg, v); }
  function syncPanel() {
    $('n0').value = cfg.nums[0]; $('n1').value = cfg.nums[1];
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) { el.classList.toggle('on', EXAMPLES[i].nums[0] === cfg.nums[0] && EXAMPLES[i].nums[1] === cfg.nums[1]); });
  }
  function refresh() { syncPanel(); PL.goTo(0); }

  $('presets').innerHTML = EXAMPLES.map(function (x) { return '<button type="button" class="preset"><b>' + x.nums.filter(Boolean).join(', ') + '</b><span>' + x.label + '</span></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) { el.onclick = function () { cfg.nums = EXAMPLES[i].nums.slice(); refresh(); }; });
  [0, 1].forEach(function (i) {
    $('n' + i).addEventListener('change', function () { cfg.nums[i] = $('n' + i).value.trim(); refresh(); });
    $('n' + i).addEventListener('keydown', function (e) { if (e.key === 'Enter') $('n' + i).blur(); });
  });
  [['segBy', function (v) { cfg.by = v; }]].forEach(function (p) {
    Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.onclick = function () { p[1](b.dataset.v); segOn($(p[0]), b.dataset.v); refresh(); }; });
  });
  [['pSlide', 'slideIn'], ['pRead', 'worth'], ['pExp', 'writeOut'], ['pZeros', 'fillZeros'], ['pColour', 'placeColours']].forEach(function (p) { $(p[0]).onchange = function () { cfg.parts[p[1]] = $(p[0]).checked; refresh(); }; });
  [['bDrag', 'drag'], ['bZero', 'zeros'], ['bWorth', 'worth']].forEach(function (p) { $(p[0]).onchange = function () { cfg.byLearner[p[1]] = $(p[0]).checked; refresh(); }; });


  /* ---------- use this ---------- */
  function settings() {
    var o = { kit: 'G07P1C03', component: { type: 'g07p1c03-place-value-table', values: { numbers: cfg.nums.filter(Boolean) } }, parts: Object.assign({}, cfg.parts), by: 'by:' + cfg.by };
    if (cfg.by === 'learner') { o.learnerSteps = []; if (cfg.byLearner.drag) o.learnerSteps.push('drag digits into places'); if (cfg.byLearner.zeros && cfg.parts.fillZeros) o.learnerSteps.push('learner empty places with 0'); if (cfg.byLearner.worth) o.learnerSteps.push('what a digit is worth'); }
    return o;
  }
  function plain() {
    var p = cfg.parts, on = [], nums = cfg.nums.filter(Boolean);
    if (p.slideIn) on.push('the numbers sliding in'); if (p.worth) on.push('what each digit is worth'); if (p.writeOut) on.push('the number written out');
    if (p.fillZeros && nums.length > 1) on.push('empty decimal places filled with 0'); if (!p.placeColours) on.push('no place colours');
    var t = 'Place value table, for ' + andList(nums) + '. ';
    t += cfg.by === 'app' ? PL.steps.length + ' steps, shown by the teacher. ' : 'Learners ' + (andList(settings().learnerSteps) || 'watch') + '. ';
    return t + (on.length ? 'With ' + andList(on) + '.' : '');
  }
  TP.useThis(settings, plain);

  window.__teacher = { cfg: cfg, goTo: PL.goTo, next: PL.next, showMe: PL.showMe, ctx: function () { return PL.ctx; }, state: PL.state };
  refresh();
})();

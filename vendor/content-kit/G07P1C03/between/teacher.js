/* Teacher page mockup for Between (G07P1C03 kit).
 * One settings object drives everything: the numbers, parts on the board, how much to show, who does it.
 * The board is ST4J3's sums kit (content-kit/lib/sums-kit/sums-kit.js), unchanged: SumsKit.between, SumsKit.lines, SumsKit.pool. */
(function () {
  'use strict';
  var SK = window.SumsKit, CK = window.ColumnKit, TP = window.TeacherPage, $ = TP.$;

  var EXAMPLES = [
    { nums: ['25.936'], label: 'One number' },
    { nums: ['25.936', '8.202'], label: 'Two numbers, ready to add' },
    { nums: ['12.3', '4.75'], label: 'Two numbers, ready to take away' },
    { nums: ['0.75'], label: 'Below 1' },
    { nums: ['9.99', '10.01', '19.9'], label: 'Close to a whole number' }
  ];

  var cfg = {
    nums: ['25.936', '8.202', ''],
    parts: { startFromCards: false, lessThanSigns: true },
    by: 'app',
    byLearner: { below: true, above: true }
  };

  TP.sound([CK, SK]);   // the Sound switch (shared/teacher.js)

  /* ---------- the numbers ---------- */
  var NUM = /^\d{1,3}\.\d{1,3}$/;
  function read() {
    var list = cfg.nums.map(function (s) { return String(s || '').trim(); }).filter(Boolean);
    if (!list.length) return { err: 'Type at least one number.' };
    for (var i = 0; i < list.length; i++) {
      if (!NUM.test(list[i])) return { err: 'Use decimals like 25.936: up to 3 digits before the decimal and 1 to 3 after.' };
      if (!/[1-9]/.test(list[i].split('.')[1])) return { err: list[i] + ' is a whole number. Pick a number with a decimal part.' };
    }
    return { rows: list.map(function (s) { var lo = String(parseInt(s.split('.')[0], 10)); return { num: s, lo: lo, hi: String(+lo + 1) }; }) };
  }

  /* ---------- the board ---------- */
  var B = SK.board($('board')), data = null, intro = '', PL = null;   // PL: the step driver (shared/teacher.js)
  var PITCH = 76, LINE = 54, TRAY = 470;

  function layout() {
    var k = data.rows.length, pool = cfg.parts.startFromCards, top = pool ? 140 : (k === 1 ? 150 : 110);
    return { poolY: 50, rowY: function (i) { return top + i * PITCH; }, lineY: function (i) { return top + (k - 1) * PITCH + 76 + i * LINE; } };
  }
  function setup() {
    var L = layout(), c = { B: B, L: L, rows: [], tray: [] };
    if (cfg.parts.startFromCards) c.P = SK.pool(B, data.rows.map(function (r) { return r.num; }), { y: L.poolY, need: 99 });
    data.rows.forEach(function (r, i) {
      var Bt = SK.between(B, { num: r.num, lo: r.lo, hi: r.hi, y: L.rowY(i), fs: 34 });
      if (!cfg.parts.startFromCards) Bt.show();
      c.rows.push(Bt);
    });
    c.lines = SK.lines(B, { y0: L.lineY(0), fs: 30 });
    return c;
  }
  async function showRow(c, i) { if (c.P) { await c.P.pick(i); await c.rows[i].show(c.P.card(i)); } }
  function sentence(c, i) {
    var r = data.rows[i], Bt = c.rows[i];
    return c.lines.line([{ from: Bt.loEl, t: r.lo }, '<', { from: Bt.card, t: r.num }, '<', { from: Bt.hiEl, t: r.hi }], { cx: 462, y: c.L.lineY(i) });
  }

  /* ---------- steps (I show) ---------- */
  var andList = TP.andList;
  function buildSteps() {
    var out = [], rows = data.rows, pool = cfg.parts.startFromCards, signs = cfg.parts.lessThanSigns;
    intro = rows.length === 1 ? 'Which two whole numbers is ' + rows[0].num + ' between?' : 'Which two whole numbers is each number between?';
    rows.forEach(function (r, i) {
      if (pool) out.push({ m: 'cards', line: 'Take ' + r.num + ' from the cards. Which two whole numbers is it between?', run: function (c) { return showRow(c, i); } });
      out.push({ m: 'below', line: 'The whole number part of ' + r.num + ' is ' + r.lo + ', so ' + r.num + ' is more than ' + r.lo + '.', run: function (c) { return c.rows[i].lo(); } });
      out.push({ m: 'above', line: 'The next whole number is ' + r.hi + ', and ' + r.num + ' is less than ' + r.hi + '.', run: function (c) { return c.rows[i].hi(); } });
      if (signs) out.push({ m: 'signs', line: 'So ' + r.lo + ' < ' + r.num + ' < ' + r.hi + '.', run: function (c) { return sentence(c, i); } });
    });
    if (rows.length > 1) out.push({ m: 'answer', line: 'Each number sits between two whole numbers: ' + andList(rows.map(function (r) { return r.lo + ' and ' + r.hi; })) + '.', run: async function () { B.sfx('solved'); await B.wait(400); } });
    return out;
  }

  /* ---------- learner steps (Learners answer) ---------- */
  var say = TP.say;
  var shuffle = TP.shuffle;
  function uniq(right, w) { return w.filter(function (x, k) { return x !== right && w.indexOf(x) === k; }).slice(0, 3); }
  function belowOptions(r, i) {
    var L = +r.lo, dp = String(parseInt(r.num.split('.')[1], 10)), w = uniq(r.lo, [String(L + 1), dp, String(L > 0 ? L - 1 : L + 2)]);   // rounding up; the digits after the decimal read as a number; one too low
    return { answer: r.lo, options: shuffle([r.lo].concat(w), i + 1) };
  }
  function aboveOptions(r, i) {
    var L = +r.lo, w = uniq(r.hi, [r.lo, String(L + 2), String(L > 0 ? L - 1 : L + 3)]);
    return { answer: r.hi, options: shuffle([r.hi].concat(w), i + 2) };
  }
  var O = TP.options(B, CK);   // the options in the MCQ look, judged in shared/teacher.js
  function ask(c, q, wrongSay, onRight) { return O.ask(c, q, wrongSay, onRight, { y: TRAY }); }
  async function learnerFlow(c, live) {
    for (var i = 0; i < data.rows.length && live(); i++) {
      var r = data.rows[i], Bt = c.rows[i];
      await showRow(c, i);
      if (cfg.byLearner.below) { say('Which whole number is just below ' + r.num + '?'); await ask(c, belowOptions(r, i), 'Not that one. Look at the part before the decimal.', function () { return Bt.lo(); }); }
      else await Bt.lo();
      if (!live()) return;
      if (cfg.byLearner.above) { say('Right. Which whole number is just above ' + r.num + '?'); await ask(c, aboveOptions(r, i), 'Not that one. Which whole number comes next after ' + r.lo + '?', function () { return Bt.hi(); }); }
      else await Bt.hi();
      if (!live()) return;
      say('Right: ' + r.num + ' is between ' + r.lo + ' and ' + r.hi + '.');
      if (cfg.parts.lessThanSigns) await sentence(c, i);
      await B.wait(600);
    }
    if (live()) { say('All done. ' + andList(data.rows.map(function (r) { return r.lo + ' < ' + r.num + ' < ' + r.hi; })) + '.'); B.sfx('solved'); }
  }

  /* ---------- driving: the step driver is shared (shared/teacher.js); the page gives its parts ---------- */
  TP.ideas([{ id: 'between', idea: 'idea:compare-numbers', label: 'Which two whole numbers it is between', sub: 'The whole number part is just below; the next whole number is just above', on: function () { return true; } }]);
  PL = TP.player({
    cfg: cfg,
    /* the method's moments (How much to show), in a teacher's words */
    moments: function () { return [
      { key: 'cards', label: 'The number comes from the cards' },
      { key: 'below', label: 'The whole number below' },
      { key: 'above', label: 'The whole number above' },
      { key: 'signs', label: 'Written with < signs' },
      { key: 'answer', label: 'Each number between two whole numbers' }
    ]; },
    B: B, CK: CK, by: function () { return cfg.by; },
    read: function () { data = read(); return data.err; },
    build: function (learner) { return setup(); },
    steps: function () { return buildSteps(); },
    intro: function () { return intro; },
    learner: learnerFlow,
    paint: function (learner, P) {
      var h = 'One step for the whole number below, one for the whole number above' + (cfg.parts.lessThanSigns ? ', one for the sentence with < signs.' : '.');
      $('hSteps').textContent = learner ? 'Applies when you show. Learners tap a card for each whole number.' : h + (P.steps.length ? ' These numbers: ' + P.steps.length + ' steps.' : '');
    }
  });

  /* ---------- settings panel ---------- */
  function segOn(seg, v) { TP.segOn(seg, v); }
  function syncPanel() {
    [0, 1, 2].forEach(function (i) { $('n' + i).value = cfg.nums[i] || ''; });
    var now = cfg.nums.filter(Boolean).join(',');
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) { el.classList.toggle('on', EXAMPLES[i].nums.join(',') === now); });
  }
  function refresh() { syncPanel(); PL.goTo(0); }

  $('presets').innerHTML = EXAMPLES.map(function (x) { return '<button type="button" class="preset"><b>' + x.nums.join(', ') + '</b><span>' + x.label + '</span></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) {
    el.onclick = function () { var x = EXAMPLES[i]; cfg.nums = [x.nums[0] || '', x.nums[1] || '', x.nums[2] || '']; refresh(); };
  });
  [0, 1, 2].forEach(function (i) {
    $('n' + i).addEventListener('change', function () { cfg.nums[i] = $('n' + i).value.trim(); refresh(); });
    $('n' + i).addEventListener('keydown', function (e) { if (e.key === 'Enter') $('n' + i).blur(); });
  });
  [['segBy', function (v) { cfg.by = v; }]].forEach(function (p) {
    Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.onclick = function () { p[1](b.dataset.v); segOn($(p[0]), b.dataset.v); refresh(); }; });
  });
  [['pPool', 'startFromCards'], ['pSigns', 'lessThanSigns']].forEach(function (p) { $(p[0]).onchange = function () { cfg.parts[p[1]] = $(p[0]).checked; refresh(); }; });
  [['bLo', 'below'], ['bHi', 'above']].forEach(function (p) { $(p[0]).onchange = function () { cfg.byLearner[p[1]] = $(p[0]).checked; refresh(); }; });


  /* ---------- use this ---------- */
  function settings() {
    var o = { kit: 'G07P1C03', component: { type: 'g07p1c03-between', values: { numbers: cfg.nums.filter(Boolean) } }, parts: Object.assign({}, cfg.parts), by: 'by:' + cfg.by };
    if (cfg.by === 'learner') { o.learnerSteps = []; if (cfg.byLearner.below) o.learnerSteps.push('whole number below'); if (cfg.byLearner.above) o.learnerSteps.push('whole number above'); }
    return o;
  }
  function plain() {
    var p = cfg.parts, on = [], nums = cfg.nums.filter(Boolean);
    if (p.startFromCards) on.push('the numbers starting in a row of cards'); if (p.lessThanSigns) on.push('the sentence with < signs');
    var t = 'Between, for ' + andList(nums) + '. ';
    t += cfg.by === 'app' ? PL.steps.length + ' steps, shown by the teacher. ' : 'Learners answer ' + (settings().learnerSteps.join(' and ') || 'nothing') + '. ';
    return t + (on.length ? 'With ' + andList(on) + '.' : '');
  }
  TP.useThis(settings, plain);

  window.__teacher = { cfg: cfg, goTo: PL.goTo, next: PL.next, showMe: PL.showMe, state: PL.state };
  refresh();
})();

/* Teacher page mockup for the column component (G07P1C03 kit).
 * One settings object drives everything: numbers, parts on the board, how much to show, who does it.
 * The board itself is ST4J1's column kit (content-kit/lib/column-kit/column-kit.js), unchanged. */
(function () {
  'use strict';
  var CK = window.ColumnKit, TP = window.TeacherPage, $ = TP.$;

  var EXAMPLES = [
    { a: '3.21', op: '+', b: '1.45', label: 'No carry' },
    { a: '4.6', op: '+', b: '1.85', label: 'Empty place, carry' },
    { a: '2.7', op: '+', b: '3.45', label: 'Carry into the ones' },
    { a: '6.42', op: '-', b: '3.75', label: 'Borrow twice' },
    { a: '17', op: '-', b: '0.05', label: 'Borrow across zeros' }
  ];

  var cfg = {
    a: '4.6', op: '+', b: '1.85',
    parts: { placeNames: true, placeColours: true, decimalLine: true, tiles: false },
    by: 'app',
    byLearner: { work: false, dot: true, zero: true }
  };

  TP.sound([CK]);   // the Sound switch (shared/teacher.js)

  /* ---------- numbers ---------- */
  var NUM = /^\d{1,3}(\.\d{1,3})?$/;
  function dec(s) { var i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function check(a, b, op) {
    if (!NUM.test(a) || !NUM.test(b)) return 'Use numbers like 4.6 or 17: up to 3 digits before the decimal and 3 after.';
    if (a.indexOf('.') < 0 && b.indexOf('.') < 0) return 'At least one number needs a decimal.';
    if (op === '-' && parseFloat(a) < parseFloat(b)) return 'For take away, put the bigger number first.';
    return '';
  }
  /* what the kit draws: a number with fewer decimal places gets its decimal written, so its empty places can take a 0 */
  function written(s, D) { return D > 0 && s.indexOf('.') < 0 ? s + '.' : s; }

  /* ---------- the board ---------- */
  var B = CK.board($('board')), S = null, E = null, colSteps = [], intro = '', zeroList = [], PL = null;   // PL: the step driver (shared/teacher.js)

  function geometry(D, whole) {
    var tiles = cfg.parts.tiles, cw = tiles ? 92 : 84, total = (whole + D) * cw + cw * .4, cx;
    if (cfg.by === 'learner') cx = Math.max(total / 2 + 100, Math.min(330, 640 - total / 2));
    else cx = Math.max(total / 2 + 100, Math.min(462, 620 - total / 2));
    return tiles ? { cx: cx, cw: cw, rh: 84, ya: 240 } : { cx: cx, cw: cw, rh: 84, ya: 215 };
  }

  function setup() {
    var D = Math.max(dec(cfg.a), dec(cfg.b)), a = written(cfg.a, D), b = written(cfg.b, D);
    var whole = Math.max(a.split('.')[0].length, b.split('.')[0].length) + 1;
    var g = geometry(D, whole);
    var s = CK.sum(B, Object.assign({ op: cfg.op, a: a, b: b, plain: !cfg.parts.placeColours }, g));
    if (cfg.parts.tiles) {
      s.table(['a', 'b', 'ans'], { carry: true });
      if (!cfg.parts.placeNames) Object.keys(s.names).forEach(function (k) { s.names[k].el.remove(); });
      if (!cfg.parts.decimalLine && s.line) { B.lines = B.lines.filter(function (l) { return l !== s.line; }); s.line.el.remove(); }
      s.writeNum('a', a); s.writeNum('b', b); s.sign();
    } else {
      if (cfg.parts.placeNames) s.heads();
      s.writeNum('a', a); s.writeNum('b', b); s.sign(); s.rule();
      if (cfg.parts.decimalLine) s.dotGuide(); else s.guideEl = document.createElement('div');   // the kit draws a line on bring-down if there is none: a stand-in keeps it off
    }
    zeroList = [];
    ['a', 'b'].forEach(function (r) { var str = r === 'a' ? a : b; for (var j = dec(str) + 1; j <= D; j++) zeroList.push([r, 'd' + j]); });
    return s;
  }

  /* ---------- steps (I show) ---------- */
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function one(t) { return t.replace(/s$/, ''); }
  var andList = TP.andList;

  function buildSteps(s) {
    var out = [], add = cfg.op === '+', mode = 'primary', o = s.o;
    var nm = function (k) { return s.byKey[k].name; }, D = Math.max(dec(cfg.a), dec(cfg.b));
    intro = cfg.a + ' ' + cfg.op + ' ' + cfg.b + ': write the numbers in columns, decimal under decimal.';
    if (zeroList.length) {
      var rows = ['a', 'b'].filter(function (r) { return zeroList.some(function (z) { return z[0] === r; }); });
      var said = rows.map(function (r) { var str = r === 'a' ? cfg.a : cfg.b, w = written(str, D); while (dec(w) < D) w += '0'; return str + ' becomes ' + w; });
      var list = zeroList.slice();
      out.push({ m: 'zeros', line: andList(said) + ': a 0 in each empty place, so both have ' + D + ' decimal place' + (D > 1 ? 's' : '') + '.', run: function (S) { return S.fillZeros(list); } });
    }
    var keys = s.digitKeys().slice().reverse(), top = {}, carry = {};
    keys.forEach(function (k) { top[k] = +s.digit(o.a, k) || 0; });
    keys.forEach(function (k) {
      var parts = [], Name = cap(nm(k)), aE = s.digit(o.a, k) === '', bE = s.digit(o.b, k) === '', vb = +s.digit(o.b, k) || 0;
      if (k === 'w1') parts.push({ m: 'point', line: 'Bring the decimal straight down into the answer.', run: function (S) { return S.bringDown(); } });
      if (add) {
        var ci = carry[k] || 0, va = top[k], tot = va + vb + ci, terms = [], left = s.left(k), say;
        if (!aE) terms.push(va); if (!bE) terms.push(vb); if (ci) terms.push(ci);
        if (aE && bE) say = Name + ': the carried ' + ci + ' comes down.';
        else say = Name + ': ' + terms.join(' + ') + ' = ' + tot + (tot >= 10 ? '. Write ' + (tot % 10) + ', carry ' + Math.floor(tot / 10) + ' to the ' + nm(left) + '.' : '.');
        if (tot >= 10 && left) carry[left] = (carry[left] || 0) + Math.floor(tot / 10);
        parts.push({ m: 'places', line: say, run: function (S) { return S.column(k, mode); } });
      } else {
        if (top[k] < vb) {
          var path = [k], f = s.left(k); while (f && top[f] === 0) { path.unshift(f); f = s.left(f); } path.unshift(f);
          var zeros = path.slice(1, -1).map(nm), bsay = Name + ': ' + top[k] + ' is less than ' + vb + '. ';
          bsay += zeros.length ? 'The ' + andList(zeros) + ' have nothing to give, so take 1 from the ' + nm(f) + ': each 0 on the way becomes 9.' : 'Take 1 ' + one(nm(f)) + ' as 10 ' + nm(k) + '.';
          for (var i = 0; i < path.length - 1; i++) { top[path[i]] -= 1; top[path[i + 1]] += 10; }
          parts.push({ m: 'borrow', line: bsay, run: async function (S) { await S.bandTo(k); await S.borrowChain(k); } });
        }
        var v2 = top[k], t2 = v2 - vb;
        parts.push({ m: 'places', line: bE ? Name + ': nothing to take away, so ' + v2 + ' comes down.' : Name + ': ' + v2 + ' - ' + vb + ' = ' + t2 + '.', run: function (S) { return S.column(k, mode); } });
      }
      parts.forEach(function (p) { out.push(p); });
    });
    out.push({ m: 'answer', line: 'So ' + cfg.a + ' ' + cfg.op + ' ' + cfg.b + ' = ' + o.ans + '.', run: async function (S) { S.unband(); S.B.sfx('solved'); await S.B.wait(400); } });
    return out;
  }

  /* ---------- learner steps (Learners answer) ---------- */
  var fillSay = TP.say;
  function makeEntry() {
    E = CK.entry(S, {
      padX: 790, padY: 270, work: cfg.byLearner.work, live: true, dot: cfg.byLearner.dot,
      onChange: function (ev) {
        if (ev.event === 'digit' && ev.right === false) fillSay('Not quite. Look at that column again.');
        else if (E && E.ready()) fillSay('All right: ' + cfg.a + ' ' + cfg.op + ' ' + cfg.b + ' = ' + S.o.ans + '.');
        else if (ev.event === 'digit') fillSay('Right. Now the next place to the left.');
      },
      onWork: function (w) { fillSay(w.right ? 'Right.' : 'Check the ' + (w.kind === 'carry' ? 'carry' : 'borrow') + ' again.'); }
    });
    fillSay('Type the answer from the right, one place at a time' + (cfg.byLearner.work ? ', with each ' + (cfg.op === '+' ? 'carry' : 'borrow') + ' when it comes.' : '.'));
  }
  function setupFill() {
    E = null;
    var zero = zeroList.slice();
    if (zero.length && cfg.byLearner.zero) {
      var left = zero.length;
      S.tapHoles(zero, function () { if (--left === 0) makeEntry(); });
      fillSay('Tap each empty place to write its 0.');
    } else {
      zero.forEach(function (z) { S.fillZero(z[0], z[1]); });
      makeEntry();
    }
  }

  /* ---------- driving: the step driver is shared (shared/teacher.js); the page gives its parts.
   * Learners answer with the kit's own entry pad (set up with the board), so there are no learner steps here; Show me how fills the answer for them. */
  TP.ideas([
    { id: 'add', idea: 'idea:add', label: 'Add decimals', sub: 'Decimal under decimal; carry when a place reaches ten', on: function () { return cfg.op === '+'; }, pick: function () { document.querySelector('.nums .seg button[data-op="+"]').click(); } },
    { id: 'subtract', idea: 'idea:subtract', label: 'Take away decimals', sub: 'Borrow when there is not enough; 17 - 0.05 needs 17.00 first', on: function () { return cfg.op === '-'; }, pick: function () { document.querySelector('.nums .seg button[data-op="-"]').click(); } }
  ]);
  PL = TP.player({
    cfg: cfg,
    /* the method's moments (How much to show), in a teacher's words */
    moments: function () { return [
      { key: 'zeros', label: 'A 0 in each empty place' },
      { key: 'point', label: 'The decimal comes straight down' },
      { key: 'borrow', label: 'Borrowing: take 1 as 10' },
      { key: 'places', label: 'Each place worked, from the right' },
      { key: 'answer', label: 'The answer' }
    ]; },
    B: B, CK: CK, by: function () { return cfg.by; },
    build: function (learner) { S = setup(); if (learner) setupFill(); else colSteps = buildSteps(S); return S; },
    steps: function () { return cfg.by === 'learner' ? [] : colSteps; },
    intro: function () { return intro; },
    showMe: async function (c, live) {
      if (!E) { var hs = S.hits.slice(); for (var i = 0; i < hs.length; i++) await S.fillZero(hs[i].row, hs[i].key); if (!E) makeEntry(); }
      fillSay('Watch: each place from the right.');
      await E.fill(S.o.ans);
      if (live()) fillSay('So ' + cfg.a + ' ' + cfg.op + ' ' + cfg.b + ' = ' + S.o.ans + '.');
    },
    paint: function (learner, P) {
      $('bZero').disabled = !zeroList.length; $('bZeroL').classList.toggle('dis', !zeroList.length);
      $('bWork').parentNode.lastChild.textContent = cfg.op === '+' ? ' Carries' : ' Borrows';
      var stepsHint = 'Each place is worked as a small sum beside the column, then its digit comes down. A borrow is its own step.';
      if (!learner) stepsHint += ' This example: ' + P.steps.length + ' steps.';
      $('hSteps').textContent = learner ? 'Applies when you show. Learners fill one place at a time.' : stepsHint;
    }
  });

  /* ---------- settings panel ---------- */
  function readNums() {
    var a = $('na').value.trim(), b = $('nb').value.trim(), e = check(a, b, cfg.op);
    $('err').textContent = e; if (e) return false;
    cfg.a = a; cfg.b = b; return true;
  }
  function markExample() {
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) { var x = EXAMPLES[i]; el.classList.toggle('on', x.a === cfg.a && x.b === cfg.b && x.op === cfg.op); });
  }
  function refresh() { markExample(); PL.goTo(0); }

  $('presets').innerHTML = EXAMPLES.map(function (x) { return '<button type="button" class="preset"><b>' + x.a + ' ' + x.op + ' ' + x.b + '</b><span>' + x.label + '</span></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) {
    el.onclick = function () { var x = EXAMPLES[i]; cfg.a = x.a; cfg.b = x.b; cfg.op = x.op; $('na').value = x.a; $('nb').value = x.b; segOn(document.querySelector('.nums .seg'), 'op', x.op); $('err').textContent = ''; refresh(); };
  });
  ['na', 'nb'].forEach(function (id) { $(id).addEventListener('change', function () { if (readNums()) refresh(); }); $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') $(id).blur(); }); });

  function segOn(seg, attr, v) { TP.segOn(seg, v, attr); }
  Array.prototype.forEach.call(document.querySelectorAll('.nums .seg button'), function (b) {
    b.onclick = function () { var old = cfg.op; cfg.op = b.dataset.op; if (!readNums()) { cfg.op = old; return; } segOn(b.parentNode, 'op', cfg.op); refresh(); };
  });
  [['segBy', 'by']].forEach(function (p) {
    Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.onclick = function () { cfg[p[1]] = b.dataset.v; segOn($(p[0]), 'v', b.dataset.v); refresh(); }; });
  });
  [['pNames', 'placeNames'], ['pColours', 'placeColours'], ['pLine', 'decimalLine'], ['pTiles', 'tiles']].forEach(function (p) {
    $(p[0]).onchange = function () { cfg.parts[p[1]] = $(p[0]).checked; refresh(); };
  });
  [['bWork', 'work'], ['bDot', 'dot'], ['bZero', 'zero']].forEach(function (p) { $(p[0]).onchange = function () { cfg.byLearner[p[1]] = $(p[0]).checked; refresh(); }; });


  /* ---------- use this ---------- */
  function settings() {
    var o = { kit: 'G07P1C03', component: { type: 'g07p1c03-column-add-subtract', values: { a: cfg.a, op: cfg.op, b: cfg.b } }, parts: Object.assign({}, cfg.parts), by: 'by:' + cfg.by };
    if (cfg.by === 'learner') { o.learnerSteps = ['answer']; if (cfg.byLearner.work) o.learnerSteps.push(cfg.op === '+' ? 'carries' : 'borrows'); if (cfg.byLearner.dot) o.learnerSteps.push('decimal'); if (cfg.byLearner.zero && zeroList.length) o.learnerSteps.push('zeros'); }
    return o;
  }
  function plain() {
    var p = cfg.parts, on = [];
    if (p.placeNames) on.push('place names'); if (p.placeColours) on.push('a colour per place'); if (p.decimalLine) on.push('the decimal line'); if (p.tiles) on.push('digits in boxes');
    var t = (cfg.op === '+' ? 'Column add: ' : 'Column take away: ') + cfg.a + ' ' + cfg.op + ' ' + cfg.b + '. ';
    if (cfg.by === 'app') t += PL.steps.length + ' steps, shown by the teacher. ';
    else t += 'Learners answer ' + andList(settings().learnerSteps.map(function (x) { return x === 'answer' ? 'the answer digits' : x === 'decimal' ? 'the decimal' : x === 'zeros' ? 'the 0s' : 'the ' + x; })) + '. ';
    return t + (on.length ? 'On the board: ' + andList(on) + '.' : 'Plain board.');
  }
  TP.useThis(settings, plain);

  window.__teacher = { cfg: cfg, goTo: PL.goTo, next: PL.next, showMe: PL.showMe, state: PL.state };
  refresh();
})();

/* Teacher page mockup for the run of numbers (G07P1C03 kit).
 * One settings object drives everything: the run, parts on the board, how much to show, who does it.
 * The board is ST4J3's sums kit (kit/sums-kit.js) on ST4J1's column kit, both unchanged. */
(function () {
  'use strict';
  var SK = window.SumsKit, CK = window.ColumnKit, TP = window.TeacherPage, $ = TP.$;
  SK.artBase = '../../lib/sums-kit/media/';   // the river's painting, stones, monkey and the Rive runtime sit with SumsKit in content-kit/lib/sums-kit/media/ (the kit's default is vendor/)

  var EXAMPLES = [
    { start: '4.4', ch: [['add', '0.4']], shown: 4, blanks: 2, label: 'One change', frac: false },
    { start: '2.3', ch: [['add', '0.5']], shown: 5, blanks: 1, label: 'Steps of 0.5', frac: false },
    { start: '3.75', ch: [['take away', '0.25']], shown: 4, blanks: 2, label: 'Going down', frac: false },
    { start: '5.5', ch: [['add', '0.9'], ['take away', '0.01']], shown: 5, blanks: 2, label: 'Two changes take turns', frac: false },
    { start: '1.2', ch: [['add', '0.3']], shown: 4, blanks: 2, label: 'Fractions first', frac: true }
  ];

  var cfg = {
    start: '4.4', ch: [['add', '0.4'], ['take away', '0.01']], two: false, shown: 4, blanks: 2,
    parts: { scene: 'plain', comparePair: true, fadeWhileWorking: false, fractionsFirst: false },
    by: 'app',
    byLearner: { changes: true, next: true }
  };

  TP.sound([CK, SK]);   // the Sound switch (shared/teacher.js)

  /* ---------- the run: exact arithmetic ---------- */
  var NUM = /^\d{1,3}(\.\d{1,3})?$/;
  function dec(s) { var i = String(s).indexOf('.'); return i < 0 ? 0 : String(s).length - i - 1; }
  function norm(x) { return SK.norm(Number(x).toFixed(4)); }
  function changes() { return cfg.two ? cfg.ch.slice(0, 2) : cfg.ch.slice(0, 1); }
  function label(c) { return c[0] + ' ' + SK.norm(c[1]); }
  function run() {   // every term, shown and blank, as strings; null and a message if it cannot be drawn
    var cs = changes(), bad = '';
    if (!NUM.test(cfg.start)) bad = 'Start with a number like 4.4: up to 3 digits before the decimal and 3 after.';
    cs.forEach(function (c) { if (!bad && (!NUM.test(c[1]) || !(parseFloat(c[1]) > 0))) bad = 'A change is an amount like 0.4: more than 0, up to 3 decimal places.'; });
    if (bad) return { err: bad };
    var D = Math.max(dec(cfg.start), dec(cs[0][1]), cs[1] ? dec(cs[1][1]) : 0), sc = Math.pow(10, D), x = Math.round(parseFloat(cfg.start) * sc), t = [x];
    for (var i = 1; i < cfg.shown + cfg.blanks; i++) { var c = cs[(i - 1) % cs.length], a = Math.round(parseFloat(c[1]) * sc); x += c[0] === 'add' ? a : -a; t.push(x); }
    if (t.some(function (v) { return v < 0; })) return { err: 'The run goes below 0. Start higher, or take away less.' };
    if (t.some(function (v) { return v >= 1000 * sc; })) return { err: 'The run goes past 999. Start lower.' };
    return { terms: t.map(function (v) { return norm(v / sc); }), cs: cs };
  }
  function toFrac(s) {   // 4.4 -> "4 4/10", 0.25 -> "25/100"
    var p = String(s).split('.'); if (!p[1]) return s;
    var n = parseInt(p[1], 10), d = Math.pow(10, p[1].length); if (!n) return p[0];
    return (p[0] === '0' ? '' : p[0] + ' ') + n + '/' + d;
  }

  /* ---------- the board ---------- */
  var B = SK.board($('board')), data = null, intro = '', PL = null;   // PL: the step driver (shared/teacher.js)
  var MORPH = CK.MORPH;

  function setup(form) {
    var shown = data.terms.slice(0, cfg.shown), terms = cfg.parts.fractionsFirst ? shown.map(toFrac) : shown, c = { B: B, A: {}, word: null, tray: [] };
    if (cfg.parts.scene === 'train') {
      c.T = SK.train(B, { terms: terms, slots: cfg.blanks }); c.R = c.T.R; c.trayY = 410; c.T.offstage();   // Max sets it up: no track yet, the train waits off the right edge
    } else if (cfg.parts.scene === 'river') {   // the stones across the river; the monkey crosses once the path is whole. Options sit in the sky, clear of the stones and the take away labels
      c.V = SK.river(B, { terms: terms, gaps: cfg.blanks }); c.R = c.V.R; c.V.strip.style.display = 'none'; c.trayY = 70;
      c.R.colSize = { cw: 68, rh: 44, fs: 34 }; c.R.colYa = 112;   // the column's surface ends above the change labels (the kit's 76 / 52 at y 140 reached down over them)
      muteSceneWithColumn(c);
    } else {
      c.R = SK.run(B, { terms: terms, slots: cfg.blanks, y: 120, fs: 30 }); c.R.colCx = 462; c.R.colYa = 350; c.R.colSize = { cw: 70, rh: 56, fs: 40 }; c.trayY = 440;
    }
    c.R.hush = cfg.parts.fadeWhileWorking;
    var step = c.R.items.length > 1 ? c.R.items[1].x - c.R.items[0].x : 112, longest = Math.max.apply(null, data.cs.map(function (ch) { return label(ch).length; }));
    B.root.classList.toggle('tp-wrap', longest * (c.V ? 9.3 : 10.5) + (c.V ? 10 : 16) > step);   // the river's labels are smaller: they wrap only when long (add 0.125 on 8 stones)
    B.root.style.setProperty('--tp-labw', Math.max(70, step - 10) + 'px');
    return c;
  }
  function arc(c, i, text, ao) { return c.V ? c.V.change(i, text, ao) : c.R.arc(i, text, ao); }   // on the river an arc runs stone to stone, over or under the water
  async function fillIn(c, s, v) {   // an empty place gets its number: a card, a carriage, or on the river a stone
    if (!c.V) return c.R.fill(s, v);
    var e = c.V.put(s, v); B.sfx('pop');
    if (!CK.reduced() && e.animate) e.animate([{ opacity: 0, translate: '0 -24px' }, { opacity: 1, translate: '0 0' }], { duration: CK.ENTER, easing: 'ease-out' });
    await B.wait(CK.ENTER);
  }
  function muteSceneWithColumn(c) {   // the painting greys with everything else while a column stands (the kit keeps it sharp)
    var scene = B.root.querySelector('.sk-scene'); if (!scene) return;
    var mo = new MutationObserver(function () { var on = !!B.root.querySelector(':scope > .sk-muted:not(.sk-scene)'); if (scene.classList.contains('sk-muted') !== on) scene.classList.toggle('sk-muted', on); if (!scene.isConnected) mo.disconnect(); });
    mo.observe(B.root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  var NUMW = ['', 'one', 'two', 'three'];
  function question() { return cfg.blanks === 1 ? 'What comes next?' : 'What are the next ' + NUMW[cfg.blanks] + ' numbers?'; }
  var STEPS = { title: 'The steps', steps: ['Compare each number with the one before it.', 'Find the change between the two: add or take away, and how much.', 'Find the change for every pair; the changes that repeat are the pattern.', 'Repeat the changes in the same order to find what comes next.'] };
  async function trainIn(c) { await c.T.arrive(); await B.wait(300); await c.T.ask(question()); }
  async function stepsCard(c) { c.S = SK.stepsCard(B, STEPS, { cx: 462, y: 380, w: 640, compact: true }); await c.S.show(); }
  async function stepsAway(c) { if (c.S && c.S.el) { B.rm(c.S.el); c.S = null; await B.wait(CK.ENTER); } }
  async function compare(c, i, word) {
    if (c.V) return c.V.compare(i, word);
    await c.R.shadePair(i); var a = c.R.items[i], b = c.R.items[i + 1];
    c.word = B.mk('sk-more', word, (a.x + b.x) / 2, a.y - c.R.ch / 2 - 30, {}); B.sfx('pop'); await B.wait(CK.ENTER);
  }
  async function uncompare(c) { if (c.V) return c.V.uncompare(); if (c.word) { B.rm(c.word); c.word = null; } await c.R.unshade(); }
  async function sumInto(c, prev, s, ch) {   // the last number and the change go into a column; the answer travels into the empty place
    var R = c.R, it = R.items[s], el = it.el, A = c.A[prev], src = R.items[prev].el;
    if (c.V) { el = B.mk('sk-tok', '', it.x, it.y, { fs: 25 * c.V.sc(s) }); el.dataset.keep = '1'; src = src.querySelector('.sk-sn') || src; }   // the answer's digits land on the empty stone, then it becomes a stone
    else { el.className = 'ck-o sk-card' + R.tagged(s); el.innerHTML = ''; el.style.fontSize = R.o.fs + 'px'; }
    var ckSum = CK.sum, P;   // sumColumn takes no size: on the river the column is drawn at the run's smaller size, so its surface ends above the change labels
    if (c.V) CK.sum = function (b, so) { return ckSum(b, Object.assign({}, so, R.colSize)); };
    try { P = SK.sumColumn(B, { op: ch[0] === 'add' ? '+' : '-', a: { el: src, text: R.items[prev].v }, b: { el: A.lab, text: SK.norm(ch[1]) }, to: { el: el }, cx: R.colCx, ya: R.colYa, hush: R.hush, panel: R.hush }); }
    finally { CK.sum = ckSum; }
    await P.run();
    if (c.V) { var v = el.textContent; B.rm(el); c.V.put(s, v); B.sfx('tick'); return; }
    it.v = el.textContent; it.slot = false;
  }
  async function finish(c) { if (c.T) await c.T.moveOff(); else if (c.V) await c.V.walk(); else { B.sfx('solved'); await B.wait(400); } }

  /* ---------- steps (I show) ---------- */
  var andList = TP.andList;
  function buildSteps() {
    var out = [], t = data.terms, cs = data.cs, k = cs.length, n = cfg.shown, pairs = n - 1;
    var shownTxt = t.slice(0, n).map(cfg.parts.fractionsFirst ? toFrac : String);
    intro = shownTxt.join(', ') + ', ... What comes next?';
    var lab = function (i) { return label(cs[i % k]); };
    if (cfg.parts.scene === 'train') {   // Max sets it up (the kit's 2.0): the track, the train comes in, each carriage lights; the question; the steps
      out.push({ m: 'setup', line: 'The train comes in with the run on its carriages.', run: function (c) { return c.T.arrive(); } });
      out.push({ m: 'setup', line: question(), run: function (c) { return c.T.ask(question()); } }); out.push({ m: 'setup', line: 'The steps: compare, find the change, find the pattern, repeat it.', run: stepsCard, steps: true });
    }
    if (cfg.parts.fractionsFirst) out.push({ m: 'fractions', line: 'Write each number as a decimal: ' + toFrac(t[0]) + ' is ' + t[0] + '.', run: function (c) { return c.R.toDecimal({ labels: false }); } });
    for (var i = 0; i < Math.min(k, pairs); i++) (function (i) {
        var a = t[i], b = t[i + 1], more = parseFloat(b) > parseFloat(a), amt = SK.norm(cs[i % k][1]);
        if (cfg.parts.comparePair) out.push({ m: 'compare', line: 'Compare ' + a + ' and ' + b + ': ' + b + ' is ' + (more ? 'more' : 'less') + ', so the change is ' + (more ? 'add' : 'take away') + '.', run: function (c) { return compare(c, i, more ? 'more' : 'less'); } });
        out.push({ m: 'change', line: more ? b + ' - ' + a + ' = ' + amt + ': the change is add ' + amt + '.' : a + ' - ' + b + ' = ' + amt + ': the change is take away ' + amt + '.',
          run: async function (c) { await uncompare(c); var A = await arc(c, i, null, { dir: more ? 'above' : 'below' }); await SK.pairColumn(B, c.R, { i: i, arc: A }).run(); } });
      })(i);
      if (pairs > k) out.push({ m: 'pattern', line: k === 1 ? 'The same change each time: ' + label(cs[0]) + '.' : 'The changes keep taking turns: ' + label(cs[0]) + ', then ' + label(cs[1]) + '.',
        run: async function (c) { for (var j = k; j < pairs; j++) await arc(c, j, lab(j)); } });
    for (var j = 0; j < cfg.blanks; j++) (function (j) {
      var s = n + j, prev = s - 1, ch = cs[prev % k], pv = t[prev], v = t[s], amt = SK.norm(ch[1]);
      out.push({ m: 'next', line: 'Next: ' + pv + ', then ' + label(ch) + '.', run: async function (c) { c.A[prev] = await arc(c, prev, label(ch)); } });
      out.push({ m: 'next', line: pv + (ch[0] === 'add' ? ' + ' : ' - ') + amt + ' = ' + v + '.', run: function (c) { return sumInto(c, prev, s, ch); } });
    })(j);
    out.push({ m: 'answer', line: 'So the run goes on: ' + andList(t.slice(n)) + '.', run: finish });
    for (var q = 0; q < out.length - 1; q++) if (out[q].steps) (function (nx) { var r0 = nx.run; nx.run = async function (c) { await stepsAway(c); return r0(c); }; })(out[q + 1]);   // the steps card was a reminder: it leaves before the working starts
    return out;
  }

  /* ---------- learner steps (Learners answer) ---------- */
  var say = TP.say;
  function shift(x, f) { return norm(parseFloat(x) * f); }
  var shuffle = TP.shuffle;
  function changeOptions(i) {
    var cs = data.cs, ch = cs[i % cs.length], amt = SK.norm(ch[1]), opp = ch[0] === 'add' ? 'take away' : 'add', right = label(ch), w = [];
    if (cs.length > 1) w.push(label(cs[(i + 1) % cs.length]));
    w.push(opp + ' ' + amt, ch[0] + ' ' + shift(amt, 10), ch[0] + ' ' + shift(amt, .1));
    w = w.filter(function (x, k) { return x !== right && w.indexOf(x) === k; }).slice(0, 3);
    return { answer: right, options: shuffle([right].concat(w), i + 1) };
  }
  function nextOptions(prev, s) {
    var t = data.terms, ch = data.cs[prev % data.cs.length], pv = t[prev], right = t[s], a = parseFloat(ch[1]), p = parseFloat(pv), sg = ch[0] === 'add' ? 1 : -1, w = [];
    if (sg > 0) {   // 5.6 add 0.4 as 5.10: the tenths added with no carry
      var pp = pv.split('.'), qq = SK.norm(ch[1]).split('.');
      if (pp[1] && qq[1] && pp[1].length === qq[1].length && qq[0] === '0') { var sum = parseInt(pp[1], 10) + parseInt(qq[1], 10); if (sum >= Math.pow(10, pp[1].length)) w.push(pp[0] + '.' + sum); }
    }
    [p + sg * a * 10, p + sg * a / 10, p - sg * a].forEach(function (x) { if (x >= 0) w.push(norm(x)); });
    w = w.filter(function (x, k) { return x !== right && w.indexOf(x) === k; }).slice(0, 3);
    return { answer: right, options: shuffle([right].concat(w), s) };
  }
  var O = TP.options(B, CK);   // the options in the MCQ look, judged in shared/teacher.js
  function ask(c, q, wrongSay, onRight) { return O.ask(c, q, wrongSay, onRight, { keep: true }); }   // the right button is handed on: it flies into its place (or leaves)
  async function learnerFlow(c, live) {
    var t = data.terms, cs = data.cs, k = cs.length, n = cfg.shown, R = c.R;
    if (c.T && live()) { say('The train comes in.'); await trainIn(c); await B.wait(300); }
    if (cfg.parts.fractionsFirst) { say('First, each number as a decimal.'); await B.wait(500); await R.toDecimal({ labels: false }); }
    for (var i = 0; i < n - 1 && live(); i++) {
      var ch = cs[i % k], more = ch[0] === 'add';
      if (!cfg.byLearner.changes) { await arc(c, i, label(ch)); continue; }
      var A = await arc(c, i, null, { dir: more ? 'above' : 'below' });
      say('Which change takes ' + t[i] + ' to ' + t[i + 1] + '?');
      await ask(c, changeOptions(i), 'Not that one. Is it more or less, and by how much?', function (e) { B.rm(e); return A.say(label(ch)); });
      if (live()) { say('Right: ' + label(ch) + '.'); await B.wait(500); }
    }
    for (var j = 0; j < cfg.blanks && live(); j++) {
      var s = n + j, prev = s - 1, ch2 = cs[prev % k], v = t[s];
      await arc(c, prev, label(ch2));
      if (!cfg.byLearner.next) { say(t[prev] + ' ' + label(ch2) + ' gives ' + v + '.'); await fillIn(c, s, v); await B.wait(400); continue; }
      say('What comes after ' + t[prev] + '?');
      await ask(c, nextOptions(prev, s), 'Not that one. Work out ' + t[prev] + ' ' + label(ch2) + '.', async function (e) {
        var it = R.items[s]; e.disabled = true; B.sfx('whoosh', .5); e.style.left = it.x + 'px'; e.style.top = it.y + 'px'; await B.wait(MORPH); e.remove(); await fillIn(c, s, v);
      });
      if (live()) { say('Right: ' + t[prev] + ' ' + label(ch2) + ' is ' + v + '.'); await B.wait(500); }
    }
    if (live()) { say('All done. The run goes on: ' + andList(t.slice(n)) + '.'); await finish(c); }
  }

  /* ---------- driving: the step driver is shared (shared/teacher.js); the page gives its parts ---------- */
  function fracCheck() {   // fractions first only on cards and the train (a stone is too small for 4 4/10), and with up to 2 decimal places; settled before the steps are built
    var ok = cfg.parts.scene !== 'river' && !data.err && data.terms.slice(0, cfg.shown).every(function (s) { return dec(s) <= 2; });
    if (!ok && cfg.parts.fractionsFirst) { cfg.parts.fractionsFirst = false; $('pFrac').checked = false; }
    return ok;
  }
  TP.ideas([
    { id: 'one-change', idea: 'idea:pattern', label: 'One change each time', sub: 'Find the change between neighbours, then keep the run going', on: function () { return !$('two').checked; }, pick: function () { if ($('two').checked) $('two').click(); } },
    { id: 'two-changes', idea: 'idea:pattern', label: 'Two changes, taking turns', sub: 'The changes alternate: add 0.4, then take away 0.01', on: function () { return $('two').checked; }, pick: function () { if (!$('two').checked) $('two').click(); } }
  ]);
  PL = TP.player({
    cfg: cfg,
    /* the method's moments (How much to show), in a teacher's words */
    moments: function () { return [
      { key: 'setup', label: 'Stage setup: the board is set out (the train comes in; the question)' },
      { key: 'fractions', label: 'Each fraction written as a decimal' },
      { key: 'compare', label: 'Compare two neighbours' },
      { key: 'change', label: 'Find the change between them' },
      { key: 'pattern', label: 'The pattern of changes' },
      { key: 'next', label: 'Each next number worked out' },
      { key: 'answer', label: 'The run goes on' }
    ]; },
    B: B, CK: CK, by: function () { return cfg.by; },
    read: function () { data = run(); if (!data.err) fracCheck(); return data.err; },
    build: function () { return setup(); },
    steps: function () { return buildSteps(); },
    intro: function () { return intro; },
    learner: learnerFlow,
    paint: function (learner, P) {
      $('row1').hidden = !cfg.two;
      var fracOk = fracCheck();
      $('pFrac').disabled = !fracOk; $('pFracL').classList.toggle('dis', !fracOk);
      var h = 'Each new change is found by comparing two neighbours and working the difference in a column; each next number is worked in a column too.';
      $('fillnote').textContent = 'Learners tap ' + (cfg.parts.scene === 'river' ? 'an answer above the river' : 'a card below the run') + '. Try it yourself.';
      $('hSteps').textContent = learner ? 'Applies when you show. Learners tap a card for each answer.' : h + (P.steps.length ? ' This run: ' + P.steps.length + ' steps.' : '');
    }
  });

  /* ---------- settings panel ---------- */
  function segOn(seg, attr, v) { TP.segOn(seg, v, attr); }
  function syncPanel() {
    $('start').value = cfg.start; $('amt0').value = cfg.ch[0][1]; $('amt1').value = cfg.ch[1][1]; $('two').checked = cfg.two;
    segOn(document.querySelector('.seg[data-c="0"]'), 'd', cfg.ch[0][0]); segOn(document.querySelector('.seg[data-c="1"]'), 'd', cfg.ch[1][0]);
    $('shown').textContent = cfg.shown; $('nblanks').textContent = cfg.blanks; $('pFrac').checked = cfg.parts.fractionsFirst;
    Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) {
      var x = EXAMPLES[i], same = x.start === cfg.start && x.ch.length === changes().length && x.ch.every(function (c, k) { return c[0] === cfg.ch[k][0] && c[1] === cfg.ch[k][1]; }) && x.shown === cfg.shown && x.blanks === cfg.blanks;
      el.classList.toggle('on', same);
    });
  }
  function refresh() { syncPanel(); PL.goTo(0); }

  $('presets').innerHTML = EXAMPLES.map(function (x) {
    var r = x.ch.map(function (c) { return c[0] + ' ' + c[1]; }).join(', then ');
    return '<button type="button" class="preset"><b>' + x.start + ', ' + r + '</b><span>' + x.label + '</span></button>';
  }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (el, i) {
    el.onclick = function () {
      var x = EXAMPLES[i]; cfg.start = x.start; cfg.ch[0] = x.ch[0].slice(); if (x.ch[1]) cfg.ch[1] = x.ch[1].slice(); cfg.two = x.ch.length > 1; cfg.shown = x.shown; cfg.blanks = x.blanks; cfg.parts.fractionsFirst = x.frac; refresh();
    };
  });
  ['start', 'amt0', 'amt1'].forEach(function (id) {
    $(id).addEventListener('change', function () { var v = $(id).value.trim(); if (id === 'start') cfg.start = v; else cfg.ch[+id.slice(3)][1] = v; refresh(); });
    $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') $(id).blur(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.seg[data-c] button'), function (b) { b.onclick = function () { cfg.ch[+b.parentNode.dataset.c][0] = b.dataset.d; refresh(); }; });
  $('two').onchange = function () { cfg.two = $('two').checked; if (cfg.two && cfg.shown < 3) cfg.shown = 3; refresh(); };
  Array.prototype.forEach.call(document.querySelectorAll('.stepper button'), function (b) {
    b.onclick = function () {
      var key = b.parentNode.dataset.k, d = +b.dataset.s, lim = key === 'shown' ? [3, 7] : [1, 3], v = Math.max(lim[0], Math.min(lim[1], cfg[key] + d));
      if ((key === 'shown' ? v + cfg.blanks : cfg.shown + v) > maxStones()) return;
      cfg[key] = v; refresh();
    };
  });
  function maxStones() { return cfg.parts.scene === 'river' ? 8 : 9; }   // 8 stones fit across the river with every label clear
  function fitRun() { while (cfg.shown + cfg.blanks > maxStones()) { if (cfg.blanks > 1) cfg.blanks--; else cfg.shown--; } }
  // fading the rest while a column works: off by default on plain cards (review 2026-12-09), on for the train and the river
  [['segScene', function (v) { cfg.parts.scene = v; cfg.parts.fadeWhileWorking = v !== 'plain'; $('pHush').checked = cfg.parts.fadeWhileWorking; fitRun(); }], ['segBy', function (v) { cfg.by = v; }]].forEach(function (p) {
    Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.onclick = function () { p[1](b.dataset.v); segOn($(p[0]), 'v', b.dataset.v); refresh(); }; });
  });
  [['pPair', 'comparePair'], ['pHush', 'fadeWhileWorking'], ['pFrac', 'fractionsFirst']].forEach(function (p) { $(p[0]).onchange = function () { cfg.parts[p[1]] = $(p[0]).checked; refresh(); }; });
  [['bChange', 'changes'], ['bNext', 'next']].forEach(function (p) { $(p[0]).onchange = function () { cfg.byLearner[p[1]] = $(p[0]).checked; refresh(); }; });


  /* ---------- use this ---------- */
  function settings() {
    var o = { kit: 'G07P1C03', component: { type: 'g07p1c03-run-of-numbers', values: { start: cfg.start, changes: changes().map(label), shown: cfg.shown, blanks: cfg.blanks } }, parts: Object.assign({}, cfg.parts), by: 'by:' + cfg.by };
    if (cfg.by === 'learner') { o.learnerSteps = []; if (cfg.byLearner.changes) o.learnerSteps.push('changes'); if (cfg.byLearner.next) o.learnerSteps.push('next numbers'); }
    return o;
  }
  function plain() {
    var p = cfg.parts, on = [], cs = changes().map(label);
    if (p.comparePair) on.push('the compared pair lit'); if (p.fadeWhileWorking) on.push('the rest faded while a column works'); if (p.fractionsFirst) on.push('fractions first');
    var t = 'Run from ' + cfg.start + ', ' + cs.join(' then ') + ': ' + cfg.shown + ' numbers shown, ' + cfg.blanks + ' to find, on ' + ({ train: 'a train', river: 'stones across a river, the monkey crossing at the end' }[p.scene] || 'plain cards') + '. ';
    t += cfg.by === 'app' ? PL.steps.length + ' steps, shown by the teacher. ' : 'Learners answer ' + (settings().learnerSteps.join(' and ') || 'nothing') + '. ';
    return t + (on.length ? 'With ' + andList(on) + '.' : '');
  }
  TP.useThis(settings, plain);

  window.__teacher = { cfg: cfg, goTo: PL.goTo, next: PL.next, showMe: PL.showMe, state: PL.state };
  refresh();
})();

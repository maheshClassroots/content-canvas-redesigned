/* Teacher page player (G07P1C03 kit): what every component page shares. Each page keeps its own numbers, board, steps
 * and learner steps; this file runs the rest the same way everywhere. The structure is content-kit/KIT-STRUCTURE.md; the
 * words are Content Canvas's (see lib/teacher-page/teacher.js for the full list):
 *   TP.sound(kits)               the Sound switch over the kits' sfx
 *   TP.options(B, CK)            a learner step's answer: options (answer:choose, target:option) or a number typed in the
 *                                answer zone (answer:number, ringed in state:attention), judged here (ask)
 *   TP.ideas(list)               What it teaches: the component's ideas
 *   TP.player(o)                 the step driver: go to a step, Next, Back, Play to the end, Show me how, Start over, Try again; the step bar
 *   TP.useThis(settings, plain)  the "Use this" box: a plain sentence and the board spec as JSON, with Copy
 *   TP.$, TP.say, TP.segOn, TP.andList, TP.shuffle   small helpers
 * How much to show is the component's moments (Stage setup first): ticked = a step, unticked = lands at once. Who does it
 * is I show (by:app) or Learners answer (by:learner). Copy law: hyphens only. */
(function (w) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TP = { $: $ };

  TP.say = function (t) { $('say').textContent = t; };
  function isNum(v) { return /^-?(\d+\.?\d*|\.\d+)$/.test(String(v).trim()); }
  TP.isNum = isNum;
  TP.andList = function (l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; };
  TP.shuffle = function (list, seed) { var s = seed % list.length; return list.slice(s).concat(list.slice(0, s)); };   // a fixed turn of the list, so the right option is not always first
  TP.segOn = function (seg, v, attr) { Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.dataset[attr || 'v'] === v); }); };

  /* ---------- sound: every kit plays through its own sfx; the switch silences them all ---------- */
  TP.sound = function (kits) {
    var on = true;
    kits.forEach(function (K) { var f = K.sfx; K.sfx = function (n, a) { if (on) f(n, a); }; });
    $('sound').onchange = function () { on = $('sound').checked; };
  };

  /* ---------- the learner's options: one row of real buttons in the MCQ option look ---------- */
  TP.options = function (B, CK) {
    var O = {};
    O.tray = function (c, values, y, onTap) {
      var wd = Math.max(120, Math.max.apply(null, values.map(function (v) { return Math.round(v.length * 11 + 40); }))), gap = 14, total = values.length * wd + (values.length - 1) * gap, x = 462 - total / 2 + wd / 2, cards = [];
      values.forEach(function (v, i) {
        var e = document.createElement('button'); e.type = 'button'; e.className = 'ck-o tp-option'; e.dataset.state = 'default';
        e.style.left = (x + i * (wd + gap)) + 'px'; e.style.top = y + 'px'; e.style.width = wd + 'px'; e.textContent = v;
        e.addEventListener('click', function () { onTap(v, e); }); B.add(e); cards.push(e);
      });
      c.tray = cards; return cards;
    };
    O.clear = function (c, keep) { (c.tray || []).forEach(function (e) { if (e !== keep) B.rm(e); }); c.tray = []; };
    O.wiggle = function (e) { if (CK.reduced() || !e.animate) return; e.animate([{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 320 }); };
    /* q: {answer, options}. A wrong tap wiggles (css:wiggle), turns red (state:wrong), stays disabled and says the reply; the right one turns green, then the row leaves
     * and onRight runs. opt.y: the row's middle (else c.trayY); opt.keep: the right button stays and is handed to onRight(e), which takes it away. */
    O.ask = function (c, q, reply, onRight, opt) {
      opt = opt || {};
      var y = opt.y != null ? opt.y : c.trayY, num = q.options.every(isNum);
      if (num) return O.box(c, q, reply, onRight, opt, y);
      return new Promise(function (done) {
        var busy = false;
        O.tray(c, q.options, y, function (v, e) {
          if (busy) return;
          if (v !== q.answer) { O.wiggle(e); B.sfx('blocked'); e.dataset.state = 'wrong'; e.disabled = true; TP.say(reply); return; }
          busy = true; e.dataset.state = 'correct'; B.sfx('select');
          B.wait(450).then(function () { O.clear(c, opt.keep ? e : null); return onRight(e); }).then(done, done);
        });
      });
    };
    /* the answer zone, ringed in state:attention, where the options' row was: the number is typed (Enter or Check) */
    O.box = function (c, q, reply, onRight, opt, y) {
      return new Promise(function (done) {
        var wd = Math.max(150, Math.round(String(q.answer).length * 20 + 70)), busy = false;
        var ring = document.createElement('div'); ring.className = 'ck-o tp-zone'; ring.dataset.state = 'attention';
        ring.style.left = (462 - 52) + 'px'; ring.style.top = y + 'px'; ring.style.width = wd + 'px'; ring.style.height = '62px';
        var inp = document.createElement('input'); inp.className = 'tp-number'; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Answer'); inp.dataset.state = 'default';
        ring.appendChild(inp); ring._q = q; B.add(ring);
        var go = document.createElement('button'); go.type = 'button'; go.className = 'ck-o tp-option tp-check'; go.dataset.state = 'default';
        go.textContent = 'Check'; go.style.left = (462 - 52 + wd / 2 + 70) + 'px'; go.style.top = y + 'px'; go.style.width = '120px';
        B.add(go); c.tray = [ring, go];
        function right() {
          busy = true; inp.value = q.answer; inp.dataset.state = 'correct'; inp.readOnly = true; B.sfx('select');
          B.wait(500).then(function () {
            B.rm(go); ring.removeAttribute('data-state');
            if (opt.keep) { c.tray = []; inp.style.borderColor = 'transparent'; return onRight(ring); }
            O.clear(c); return onRight(ring);
          }).then(done, done);
        }
        function judge() {
          if (busy) return;
          var v = inp.value.trim(); if (!v) { inp.focus(); return; }
          if (!isNum(v) || Number(v) !== Number(q.answer)) { inp.dataset.state = 'wrong'; O.wiggle(inp); B.sfx('blocked'); TP.say(reply); inp.select(); return; }
          right();
        }
        go.addEventListener('click', judge);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') judge(); });
        inp.addEventListener('input', function () { if (inp.dataset.state === 'wrong') inp.dataset.state = 'default'; });
        try { inp.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
      });
    };
    return O;
  };


  /* ---------- What it teaches: the component's ideas, as cards under the player ----------
   * list: [{ id, idea, label, sub, on(), pick() }]; idea: the Canvas idea id or null; pick() changes the page's own settings */
  TP.ideas = function (list) {
    TP.ideaList = list;
    var pnl = document.querySelector('.panel'), g = document.createElement('div'); g.className = 'grp'; g.id = 'gIdea';
    g.innerHTML = '<div class="gh">What it teaches</div><div class="ideas"></div>';
    var under = document.getElementById('teaches');   // under the player (the page's .play column), else at the top of the panel
    if (under) under.appendChild(g); else pnl.insertBefore(g, pnl.querySelector('.grp'));
    function paint() {
      var box = g.querySelector('.ideas'); box.replaceChildren();
      list.forEach(function (x) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'idea' + (x.on() ? ' on' : '');
        b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = x.label; b.lastChild.textContent = x.sub || '';
        if (list.length > 1) b.onclick = function () { x.pick(); paint(); }; else b.disabled = true;
        box.appendChild(b);
      });
    }
    paint(); TP.paintIdeas = paint;
  };

  /* ---------- the step driver and the step bar ----------
   * o.B, o.CK                  the board and the column kit (forceReduced for an instant replay)
   * o.cfg                      the page's settings; cfg.atOnce[moment] is kept here (true: the moment lands at once)
   * o.by()                     who plays the steps: 'app' (I show) or 'learner' (Learners answer)
   * o.read()                   optional: reads the settings; returns an error message or ''
   * o.build(learner)           builds the board's start (called inside B.instant, after B.clear) and returns the page's context
   * o.steps(ctx)               the board's steps [{line, run(ctx), m}]; line: what the tutor says (board:line); m: its moment
   * o.moments()                the component's moments [{key, label}], in a teacher's words; 'setup' is added first if absent
   * o.intro()                  the line under the board before step 1
   * o.learner(ctx, live)       optional: the learner steps (by:learner) (live() is false once the page moved on)
   * o.showMe(ctx, live)        optional: the page's own Show me how (default: the detailed steps on a fresh board)
   * o.paint(learner, P)           the page's own bits of the settings panel (disabled parts), run on every repaint */
  TP.player = function (o) {
    var B = o.B, CK = o.CK, cfg = o.cfg; TP.howCfg = cfg;
    var P = { ctx: null, steps: [], pre: [], raw: [], cur: 0, playing: false, tok: 0, err: '' };
    var GAP = 650;
    cfg.atOnce = cfg.atOnce || {};
    var SETUP = { key: 'setup', label: 'Stage setup: the board is set out' };
    function moments() { var m = o.moments ? o.moments() : []; return m.some(function (x) { return x.key === 'setup'; }) ? m : [SETUP].concat(m); }
    var host = $('board');
    function setupIn() {   // the set-up board comes in: it fades up and settles (at once when reduced motion or landing at once)
      if (CK.reduced() || !host.animate) { host.style.opacity = ''; return Promise.resolve(); }
      var a = host.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'ease-out' });
      host.style.opacity = '';
      return a.finished.catch(function () {});
    }
    function build(learner) { B.clear(); B.instant(function () { P.ctx = o.build(learner); }); }
    /* ticked moments are steps; a step of an unticked moment lands at once, inside the next step (before the first: on the board) */
    function plan(raw) {
      P.raw = raw; P.pre = []; P.steps = [];
      var pend = [];
      raw.forEach(function (s) {
        if (s.m && cfg.atOnce[s.m]) { pend.push({ s: s, inst: true }); return; }
        if (!P.steps.length) { P.pre = pend.map(function (x) { return x.s; }); pend = []; }
        P.steps.push({ subs: pend.concat([{ s: s, inst: false }]), line: s.line }); pend = [];
      });
      if (pend.length) { if (P.steps.length) P.steps[P.steps.length - 1].subs = P.steps[P.steps.length - 1].subs.concat(pend); else P.pre = P.pre.concat(pend.map(function (x) { return x.s; })); }
    }
    async function quietly(fn) { CK.forceReduced(true); B.quiet = true; try { await fn(); } finally { B.quiet = false; CK.forceReduced(false); } }
    async function runRaw(s) { await B.run(function () { return s.run(P.ctx); }); }
    async function runStep(st, my, instant) {
      for (var k = 0; k < st.subs.length; k++) {
        var x = st.subs[k];
        if (x.inst || instant) await quietly(function () { return runRaw(x.s); }); else await runRaw(x.s);
        if (my !== P.tok) return false;
      }
      return true;
    }
    P.goTo = async function (i) {
      var my = ++P.tok; P.playing = false; P.cur = 0;
      P.err = o.read ? o.read() || '' : ''; if ($('err')) $('err').textContent = P.err;
      if (P.err) { B.clear(); P.steps = []; P.raw = []; P.paint(); return; }
      var learner = o.by() === 'learner';
      build(learner); host.style.opacity = '';
      var raw = o.steps(P.ctx);
      if (!learner && !raw.some(function (s) { return s.m === 'setup'; })) { raw = [{ m: 'setup', line: 'The board is set out: ' + o.intro(), run: setupIn }].concat(raw); host.style.opacity = '0'; }
      plan(raw);
      if (learner) { P.paint(); if (o.learner) { TP.say(o.intro()); B.run(function () { return o.learner(P.ctx, function () { return my === P.tok; }); }); } return; }
      if (P.pre.length) { await quietly(async function () { for (var k = 0; k < P.pre.length; k++) { await runRaw(P.pre[k]); if (my !== P.tok) return; } }); if (my !== P.tok) return; }
      for (var j = 0; j < i; j++) { if (!(await runStep(P.steps[j], my, true))) return; }
      P.cur = i; P.paint();
    };
    P.next = async function () {
      if (P.playing || P.cur >= P.steps.length) return;
      var my = P.tok; P.playing = true; P.paint();
      if (!(await runStep(P.steps[P.cur], my, false))) return;
      P.cur++; P.playing = false; P.paint();
    };
    P.playAll = async function () { var my = P.tok; while (P.cur < P.steps.length && my === P.tok) { await P.next(); if (P.cur < P.steps.length) await new Promise(function (r) { setTimeout(r, GAP); }); } };
    P.showMe = async function () {
      var my = ++P.tok, live = function () { return my === P.tok; };
      if (o.showMe) return B.run(function () { return o.showMe(P.ctx, live); });
      build(false); var list = o.steps(P.ctx);
      await B.run(async function () { for (var i = 0; i < list.length && live(); i++) { TP.say(list[i].line); await list[i].run(P.ctx); await B.wait(GAP); } });
    };
    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function present() { var have = {}; P.raw.forEach(function (s) { if (s.m) have[s.m] = true; }); return moments().filter(function (m) { return have[m.key]; }); }
    P.present = present;
    function how() {
      if (!$('how')) return;
      var learner = o.by() === 'learner';
      var h = learner ? '<p class="hint">Applies when you show.</p>' : '';
      var ms = present();
      if (ms.length) h += '<p class="hint">Ticked moments are steps; the others land at once. Untick Stage setup to start with the board already set up.</p><div class="moments">' + ms.map(function (m) { return '<label class="chk"><input type="checkbox" data-moment="' + m.key + '"' + (cfg.atOnce[m.key] ? '' : ' checked') + '> ' + esc(m.label) + '</label>'; }).join('') + '</div>';
      if (!learner && P.raw.length) h += '<p class="hint">These numbers: ' + P.steps.length + ' step' + (P.steps.length === 1 ? '' : 's') + '.</p>';
      $('how').innerHTML = h;
    }
    if ($('how')) $('how').addEventListener('change', function (e) { var t = e.target; if (t.dataset.moment) { cfg.atOnce[t.dataset.moment] = !t.checked; P.goTo(0); } });
    P.paint = function () {
      var learner = o.by() === 'learner', st = P.steps, cur = P.cur;
      $('showbar').hidden = learner; $('fillbar').hidden = !learner; $('say').classList.toggle('fill', learner); $('learnerParts').hidden = !learner;
      if (o.paint) o.paint(learner, P);
      how(); if (TP.paintIdeas) TP.paintIdeas();
      if (learner) { if (P.err) TP.say(''); return; }
      TP.say(P.err ? '' : P.playing ? st[cur].line : cur ? st[cur - 1].line : o.intro());
      $('count').textContent = st.length ? 'Step ' + cur + ' of ' + st.length : '';
      $('dots').innerHTML = st.map(function (_, i) { return '<i class="' + (i < cur ? 'done' : '') + (P.playing && i === cur ? ' now' : '') + '"></i>'; }).join('');
      $('back').disabled = P.playing || cur === 0;
      $('next').disabled = P.playing || cur >= st.length;
      $('all').disabled = P.playing || cur >= st.length;
      $('next').textContent = cur === 0 ? 'Start' : 'Next';
    };
    $('next').onclick = P.next;
    $('back').onclick = function () { if (!P.playing && P.cur > 0) P.goTo(P.cur - 1); };
    $('all').onclick = P.playAll;
    $('over').onclick = function () { P.goTo(0); };
    $('showme').onclick = P.showMe;
    $('again').onclick = function () { P.goTo(0); };
    P.state = function () { return { cur: P.cur, n: P.steps.length, pre: P.pre.length, playing: P.playing, say: $('say').textContent }; };
    P.plan = function () { return { pre: P.pre.length, steps: P.steps.map(function (x) { return x.subs.map(function (y) { return (y.inst ? '~' : '') + (y.s.m || '?'); }).join('+'); }) }; };
    TP.P = P;
    return P;
  };

  /* the board's steps for Use this, in Content Canvas's words: how many, the moments as steps or landing at once, who plays them */
  TP.howSettings = function (cfg) {
    var P = TP.P, ms = P.present();
    return { steps: P.steps.length,
      moments: { steps: ms.filter(function (m) { return !cfg.atOnce[m.key]; }).map(function (m) { return m.label; }),
        atOnce: ms.filter(function (m) { return cfg.atOnce[m.key]; }).map(function (m) { return m.label; }) } };
  };

  /* ---------- "Use this": the plain sentence and the settings to copy ---------- */
  TP.useThis = function (settings, plain) {
    $('use').onclick = function () { var st = settings(), id = (TP.ideaList || []).filter(function (x) { return x.on(); })[0]; if (id) st = Object.assign({ kit: st.kit, component: st.component, idea: { id: id.id, label: id.label, canvas: id.idea || null } }, st); if (TP.howCfg) { var by = st.by, ls = st.learnerSteps; delete st.by; delete st.learnerSteps; Object.assign(st, TP.howSettings(TP.howCfg)); st.by = by; if (ls) st.learnerSteps = ls; } $('plain').textContent = plain(); $('json').textContent = JSON.stringify(st, null, 2); $('modal').hidden = false; $('copy').textContent = 'Copy settings'; };
    $('close').onclick = function () { $('modal').hidden = true; };
    $('modal').onclick = function (e) { if (e.target === $('modal')) $('modal').hidden = true; };
    $('copy').onclick = function () { var t = $('json').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $('copy').textContent = 'Copied'; }, function () { $('copy').textContent = 'Select and copy above'; }); };
  };

  w.TeacherPage = TP;
})(window);

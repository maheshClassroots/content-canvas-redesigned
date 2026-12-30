/* Teacher page runtime: one for every chapter kit whose components play as a sequence of steps (G06C01, G07P2C04).
 * The structure is content-kit/KIT-STRUCTURE.md (settled 2026-12-10); the words are Content Canvas's (its vocabulary.json and
 * glossary.json), so a page, its spec and its Use this output say what Canvas says:
 *   component        a kit component instance: a type with its values (Canvas level:component); kit pieces are custom types
 *   values, params   the values a component takes (kind:param); the panel's Numbers are its params
 *   idea             what the component serves (idea:*); the panel's What it teaches lists the ideas, each tagged with its
 *                    Canvas idea id where Canvas has one
 *   presets          the kit's own examples (Or pick an example)
 *   parts            drawn parts of the component (kind:part); On the board lists the larger parts that can be hidden
 *   steps, line      the board's sequence (level:sequence): each step has a line (board:line), what the tutor says
 *   setup            the board set out before its steps (the composition at rest); "Stage setup" on the panel
 *   moments          no Canvas term: a named run of the component's steps, in a teacher's words (How much to show)
 *   atOnce           a step that lands at once, with no motion (Canvas's reduced-motion path), inside the next step
 *   by               who plays the steps (by:app: I show; by:learner: Learners answer)
 *   learnerSteps     steps the learner plays (board:step by:learner): line, answer, options, reply (after-wrong:reply)
 *   answer types     answer:number typed in the answer zone; answer:choose picked from options (target:option)
 *   answer zone      where the board will write the answer, ringed with state:attention while the learner answers
 *   states           default, attention, correct, wrong (state:*); a wrong answer wiggles (css:wiggle)
 *
 * spec = {
 *   id, kit, type                    the page id, the kit (G06C01) and the component type (as the relay names it)
 *   cfg                              the starting settings: cfg.idea, the values, the parts' keys, atOnce, byLearner
 *   ideas: [{ id, label, sub, idea }]   What it teaches; idea: the Canvas idea id, or null (one idea: shown, not a choice)
 *   onIdea(cfg)                      optional: what picking an idea sets (usually its first preset)
 *   params(cfg): [param]             Numbers; param = { key, label, type: 'text'|'select'|'seg'|'multi', values, labels, when }
 *   presets(cfg): [{ label, sub, set }]   the kit's presets for this idea; set is merged into cfg
 *   parts(cfg): [param]              On the board: the larger parts that can be hidden (type 'check')
 *   values(cfg)                      the component's values from the settings
 *   create(board, values)            the component instance: { steps: [{ id, line, pause }], next(), destroy(), raw }
 *                                    (TP.g6, TP.g7, TP.kitComponent make one from a chapter kit)
 *   moments(cfg): [{ key, label, re }]   'setup' first; a step belongs to the first moment whose re matches "id line".
 *                                    With no step of the component in 'setup', the page adds one: the board fades up.
 *   line(step, steps, cfg)           optional: the line for a teacher's step (default: its last component step's line)
 *   intro(cfg)                       the line under the board before step 1
 *   learnerSteps(cfg, component)     [{ before, key, line, answer, options, reply, zoneAt }] (several may share a step);
 *                                    a number answer is typed (answer:number); options make it answer:choose;
 *                                    zoneAt: the step to look for its answer zone from (default before)
 *   byLearner(cfg): [{ key, label }] which parts learners do (cfg.byLearner[key])
 *   plain(cfg)                       optional: the plain sentence for Use this
 * }
 * Nothing in a kit or in Content Canvas is changed: the answer zone is found by playing the component once, unseen.
 * Copy law: hyphens only. */
(function (w) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var M = w.TPMotion;
  var TP = { $: $ };
  var GAP = 650;
  var BY = [{ v: 'app', label: 'I show' }, { v: 'learner', label: 'Learners answer' }];   // who plays the steps (Canvas by:app, by:learner)

  TP.say = function (t) { $('say').textContent = t; };
  TP.andList = function (l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; };
  TP.sentence = function (t) { t = String(t || '').trim(); if (!t) return ''; t = t.charAt(0).toUpperCase() + t.slice(1); return /[.?!]$/.test(t) ? t : t + '.'; };
  TP.shuffle = function (list, seed) { var s = seed % list.length; return list.slice(s).concat(list.slice(0, s)); };   // a fixed turn of the list
  /* answer options: the right one and up to three others, distinct, in a fixed turn */
  TP.options = function (right, others, seed) {
    var out = [String(right)];
    others.forEach(function (o) { o = String(o); if (o && out.indexOf(o) < 0 && out.length < 4) out.push(o); });
    return TP.shuffle(out, seed || out.length + 1);
  };
  /* the point moved k places (a decimal string times 10^k), on the digits themselves: exact, and no kit needed */
  TP.shift = function (s, k) {
    var parts = String(s).trim().split('.'), i = parts[0] || '0', f = parts[1] || '', d = i + f, p = i.length + (+k);
    if (p < 0) { d = '0'.repeat(-p) + d; p = 0; }
    if (p > d.length) d = d + '0'.repeat(p - d.length);
    var a = d.slice(0, p).replace(/^0+(?=\d)/, '') || '0', b = d.slice(p).replace(/0+$/, '');
    return b ? a + '.' + b : a;
  };
  function isNum(s) { return /^-?(\d+\.?\d*|\.\d+)$/.test(String(s).trim()); }
  /* (2026-12-23) a leading minus belongs to the number ("-10", "−10" in a cell), so a negative answer finds its box; a minus
     after something else ("x − 3", "10 − 8") is an operation and is not taken */
  function nums(t) { var s = String(t).replace(/[\s,]/g, ''), n = s.match(/\d*\.\d+|\d+/g) || []; if (n.length && /^[-−]\.?\d/.test(s)) n[0] = '-' + n[0]; return n; }
  TP.isNum = isNum;

  /* the board's setup step, for a component with none of its own: the set-up board fades up (at once when replaying or
     with reduced motion) */
  function setupIn(board) {
    if (M.instant || M.still || !board.animate) { board.style.opacity = ''; return Promise.resolve('setup-in'); }
    board.style.opacity = '';
    var a = board.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'ease-out' });
    return a.finished.then(function () { return 'setup-in'; }, function () { return 'setup-in'; });
  }
  /* wraps a component instance { steps, next, destroy } so its sequence starts with the setup step */
  TP.withSetup = function (board, inst) {
    var first = true; board.style.opacity = '0';
    return { raw: inst.raw, steps: [{ id: 'setup-in', line: 'the board is set out', pause: false }].concat(inst.steps),
      next: function () { if (!first) return inst.next(); first = false; return setupIn(board); },
      destroy: function () { board.style.opacity = ''; inst.destroy(); } };
  };
  /* a chapter kit's component (window[kitName].create(type, board, values)) as a component instance: its stages are the
     sequence's steps, each { id, line }. off: values that switch the component's own learner turns off (the page asks). */
  TP.kitComponent = function (kitName, type, off) {
    return function (board, values) {
      var p = w[kitName].create(type, board, Object.assign({}, values, off || {}));
      return { raw: p, steps: p.stages().map(function (s) { return { id: s.id, line: s.name, pause: !!s.pause }; }),
        next: function () { return p.next(); }, destroy: function () { p.destroy(); } };
    };
  };
  TP.g6 = function (type, off) { return TP.kitComponent('G6Kit', type, off); };
  TP.g7 = function (type, off) { return TP.kitComponent('G7Kit', type, off); };

  /* the component's values: only those its params say apply to these values (the kit's own `when`) */
  TP.componentValues = function (def, v) {
    var out = {};
    Object.keys(def.params).forEach(function (k) { var p = def.params[k]; if (v[k] !== undefined && (!p.when || p.when(v))) out[k] = v[k]; });
    return out;
  };
  /* a kit preset as an example card: "ST1J1: odd numbers ..." -> label "odd numbers ...", sub "ST1J1" */
  TP.presetCard = function (p, set) {
    var m = p.label.match(/^(ST\w+): (.*)$/), t = m ? m[2] : p.label, cut = t, depth = 0;
    for (var i = 0; i < t.length - 1; i++) {   // the first ": " outside brackets ends the card's title
      if (t[i] === '(') depth++; else if (t[i] === ')') depth--;
      else if (depth === 0 && t[i] === ':' && t[i + 1] === ' ') { cut = t.slice(0, i); break; }
    }
    return { label: TP.sentence(cut).replace(/\.$/, ''), sub: (m ? m[1] : '') + (cut.length < t.length ? (m ? ': ' : '') + t.slice(cut.length + 2) : ''), set: set };
  };
  TP.ideaLabel = function (c) { var l = (TP.spec && TP.spec.ideas || []).filter(function (x) { return x.id === c.idea; })[0]; return l ? l.label.toLowerCase() : ''; };
  TP.range = function (a, b) { var o = []; for (var i = a; i <= b; i++) o.push(String(i)); return o; };
  TP.int = function (s) { return /^\d+$/.test(String(s).trim()) ? +s : NaN; };

  /* (2026-12-23) a teacher page that only previews a kit component: everything comes from the component's registry entry
     (kit.pieces[id].teacher: cfg, off, ideas, fields, examples, parts, values, moments, intro, asks, byLearner, plain); the
     page adds nothing of its own */
  TP.fromKit = function (kitName, id, kitLabel) {
    var K = w[kitName], def = K && K.pieces[id], t = def && def.teacher;
    if (!t) throw Error(kitName + ': ' + id + ' has no teacher entry in its registry');
    return TP.run({
      id: id, kit: kitLabel || kitName, type: String(kitLabel || kitName).toLowerCase() + '-' + id,
      cfg: JSON.parse(JSON.stringify(t.cfg)), ideas: t.ideas,
      onIdea: t.onIdea || function (c) { var ex = t.examples(c)[0]; if (ex) Object.assign(c, ex.set); },
      params: t.fields, presets: t.examples, parts: t.parts || function () { return []; }, values: t.values,
      /* the entry may wrap its own board (e.g. learner turns no value can switch off, played inside the step after them) */
      create: t.create ? function (board, values) {
        var p = t.create(board, values);
        return p && p.steps ? p : { raw: p, steps: p.stages().map(function (s) { return { id: s.id, line: s.name, pause: !!s.pause }; }),
          next: function () { return p.next(); }, destroy: function () { p.destroy(); } };
      } : TP.kitComponent(kitName, id, t.off),
      moments: t.moments, intro: t.intro,
      learnerSteps: function (c, comp) { return t.asks ? t.asks(c, comp && comp.steps) : []; },
      byLearner: t.byLearner || function () { return []; }, plain: t.plain, line: t.line
    });
  };

  TP.run = function (spec) {
    TP.spec = spec;
    var cfg = spec.cfg;
    cfg.byLearner = cfg.byLearner || {};
    cfg.atOnce = cfg.atOnce || {};
    if (!cfg.by) cfg.by = 'app';
    var host = $('host'), board = $('board'), CC = w.ContentCanvas;
    CC.mount(board.parentElement);
    if (CC.setTheme) CC.setTheme(host, 'light'); else host.dataset.theme = 'light';
    var P = { ad: null, steps: [], pre: [], mode: [], cur: 0, playing: false, tok: 0, err: '', mom: [] };

    /* ---------- moments ---------- */
    function momentOf(s) {
      if (s.id === 'setup-in') return 'setup';
      var ms = spec.moments(cfg);
      for (var i = 0; i < ms.length; i++) if (ms[i].re && ms[i].re.test(s.id + ' ' + s.line)) return ms[i].key;
      return '';
    }

    /* ---------- the component instance, and the board's steps ---------- */
    function build() {
      if (P.ad) { try { P.ad.destroy(); } catch (e) { /* already gone */ } }
      P.ad = null; board.replaceChildren(); P.err = ''; clearZone();
      try {
        var su = spec.moments(cfg).filter(function (m) { return m.key === 'setup'; })[0];
        P.ad = spec.create(board, spec.values(cfg));
        if (su && !P.ad.steps.some(function (s) { return su.re && su.re.test(s.id + ' ' + s.line); })) P.ad = TP.withSetup(board, P.ad);
      }
      catch (e) { P.err = e.message.replace(/^[\w-]+: /, ''); board.replaceChildren(); }
      $('err').textContent = P.err;
      plan();
    }
    function plan() {
      P.steps = []; P.pre = []; P.mom = []; P.mode = [];
      if (!P.ad) return;
      var seq = P.ad.steps;
      P.mom = seq.map(momentOf);
      var mode = seq.map(function (s, i) { return (P.mom[i] && cfg.atOnce[P.mom[i]]) ? 'instant' : 'step'; }), pend = [];
      seq.forEach(function (s, i) {
        if (mode[i] === 'instant') { pend.push(i); return; }
        if (!P.steps.length) { P.pre = pend; pend = []; }   // what lands before the first step is on the board when it opens
        P.steps.push(pend.concat([i])); pend = [];
      });
      if (pend.length) { if (P.steps.length) P.steps[P.steps.length - 1] = P.steps[P.steps.length - 1].concat(pend); else P.pre = P.pre.concat(pend); }
      P.steps = P.steps.map(function (idx) {
        var shown = idx.filter(function (i) { return mode[i] === 'step'; });
        var st = { idx: idx, inst: idx.map(function (i) { return mode[i] !== 'step'; }), ids: shown.map(function (i) { return seq[i].id; }) };
        st.line = TP.sentence(spec.line ? spec.line({ ids: st.ids, idx: shown }, seq, cfg) : seq[shown[shown.length - 1]].line);
        return st;
      });
      P.mode = mode;
    }
    /* a replay: every move lands at once, no waits; any animation still running is finished */
    async function instantly(fn) {
      // silent too: the unseen play that finds answer zones and a replay to a step make no sound (review 2026-12-12)
      // Canvas's own sounds setting is read when a sound is asked for, so a sound timed to play a moment later is not heard
      // after the replay either (__MAX_MUTED__ alone is read only when it plays)
      var CC = w.ContentCanvas, hs = CC && CC.host ? CC.host() : null, wasMuted = w.__MAX_MUTED__;
      M.instant = true; w.__MAX_MUTED__ = true; if (hs) CC.host({ sounds: [] });
      var drv = setInterval(function () { document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* gone */ } }); }, 20);
      try { await fn(); } finally { clearInterval(drv); M.instant = false; w.__MAX_MUTED__ = wasMuted; if (hs) CC.host({ sounds: hs.sounds }); }
    }
    async function playStep1(my) { if (my !== P.tok || !P.ad) return false; await P.ad.next(); return my === P.tok; }
    async function playPre(my) {
      if (!P.pre.length) return my === P.tok;
      var ok = true;
      await instantly(async function () { for (var k = 0; k < P.pre.length; k++) if (!(await playStep1(my))) { ok = false; return; } });
      return ok && my === P.tok;
    }
    async function playStep(st, my, before) {
      for (var k = 0; k < st.idx.length; k++) {
        if (st.inst[k]) { var ok = true; await instantly(async function () { ok = await playStep1(my); }); if (!ok) return false; continue; }
        if (before && !(await before(st.idx[k]))) return false;
        if (before) TP.say(TP.sentence(P.ad.steps[st.idx[k]].line));
        if (!(await playStep1(my))) return false;
      }
      return my === P.tok;
    }

    P.goTo = async function (i) {
      var my = ++P.tok; P.playing = false; P.loading = true; P.cur = 0; P.q = null; clearOpts(); clearZone();
      build(); panel();
      if (P.err) { P.loading = false; paint(); return; }
      if (cfg.by === 'learner') { paint(); if (!(await prepAsks(my))) return; }
      if (!(await playPre(my))) return;
      if (i > 0) {
        await instantly(async function () {
          for (var j = 0; j < i; j++) for (var k = 0; k < P.steps[j].idx.length; k++) if (!(await playStep1(my))) return;
        });
        if (my !== P.tok) return;
      }
      P.cur = i; P.loading = false; paint();
    };
    P.next = async function () {
      if (P.playing || P.loading || P.cur >= P.steps.length) return;
      var my = P.tok, st = P.steps[P.cur]; P.playing = true; paint();
      var before = cfg.by === 'learner' ? async function (i) {
        var asks = P.qs[i] || [];
        for (var a = 0; a < asks.length; a++) { await ask(asks[a], my); if (my !== P.tok) return false; }
        return true;
      } : null;
      if (!(await playStep(st, my, before))) return;
      P.cur++; P.playing = false; paint();
    };
    P.playAll = async function () {
      var my = P.tok;
      while (P.cur < P.steps.length && my === P.tok) { await P.next(); if (P.cur < P.steps.length) await new Promise(function (r) { setTimeout(r, GAP); }); }
    };

    /* ---------- the answer zone: where an answer will be drawn. Play the component once, unseen, and note what each step writes ---------- */
    function leaves() { return Array.prototype.filter.call(board.querySelectorAll('*'), function (e) { return e.childElementCount === 0 && e.textContent.trim(); }); }
    function shownEl(e) {
      for (var x = e; x && x !== board.parentElement; x = x.parentElement) { var cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; }
      var r = e.getBoundingClientRect(); return r.height > 0 && (r.width > 0 || e.textContent.trim() === ".");   // a point token can be drawn with no width
    }
    function snap() {
      var m = [], b = board.getBoundingClientRect();
      leaves().forEach(function (e) { if (!shownEl(e)) return; var r = e.getBoundingClientRect(); m.push({ e: e, t: e.textContent.trim(), x: (r.left - b.left) / b.width, y: (r.top - b.top) / b.height, w: r.width / b.width, h: r.height / b.height }); });
      return m;
    }
    /* each stage: everything shown after it, each marked new (n) unless the same text was already shown in the same place */
    async function probe(my) {
      var rec = [];
      host.style.opacity = '0';
      try {
        await instantly(async function () {
          var before = snap();
          for (var i = 0; i < P.ad.steps.length; i++) {
            if (!(await playStep1(my))) return;
            var now = snap();
            /* the places the component itself names for its answers (data-cc-answer="<stage id>"), where it has them */
            now.places = {}; var bb0 = board.getBoundingClientRect();
            Array.prototype.forEach.call(board.querySelectorAll('[data-cc-answer]'), function (e) { var r = e.getBoundingClientRect(); if (!r.width) return;
              now.places[e.getAttribute('data-cc-answer')] = { x: (r.left - bb0.left) / bb0.width, y: (r.top - bb0.top) / bb0.height, w: r.width / bb0.width, h: r.height / bb0.height, t: e.textContent.trim(), n: true, items: [] }; });
            now.forEach(function (it) { it.n = !before.some(function (o) { return o.t === it.t && Math.abs(o.x - it.x) < 0.004 && Math.abs(o.y - it.y) < 0.004; }); });
            rec.push(now); before = now;
          }
        });
      } finally { host.style.opacity = ''; }
      return rec;
    }
    function union(list) {
      var x0 = Math.min.apply(null, list.map(function (r) { return r.x; })), y0 = Math.min.apply(null, list.map(function (r) { return r.y; }));
      var x1 = Math.max.apply(null, list.map(function (r) { return r.x + r.w; })), y1 = Math.max.apply(null, list.map(function (r) { return r.y + r.h; }));
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, t: list.map(function (r) { return r.t; }).join(''), n: list.some(function (r) { return r.n; }), items: list };
    }
    /* items side by side on one line, close together, read as one number: rows top to bottom, runs left to right; a sign or
       a word item ("=", "-") ends a run, so the zone is the number alone */
    function runs(items) {
      var rows = [], bb = board.getBoundingClientRect(), k = bb.height / bb.width;
      items.slice().sort(function (a, b) { return (a.y + a.h / 2) - (b.y + b.h / 2); }).forEach(function (it) {
        // same line: the boxes overlap up and down (a point sits low, inside its digits' box)
        var row = rows.filter(function (r) { return Math.min(r.y1, it.y + it.h) - Math.max(r.y0, it.y) > 0.3 * Math.min(r.y1 - r.y0, it.h); })[0];
        if (row) { row.items.push(it); if (it.t !== '.') { row.y0 = Math.min(row.y0, it.y); row.y1 = Math.max(row.y1, it.y + it.h); } }
        else rows.push({ y0: it.y, y1: it.y + it.h, items: [it] });
      });
      var out = [];
      rows.forEach(function (r) {
        var cur = [];
        function cut() { while (cur.length && cur[0].t === '.') cur.shift(); while (cur.length && cur[cur.length - 1].t === '.') cur.pop(); if (cur.length) out.push(union(cur)); cur = []; }
        r.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (it) {
          if (!/[0-9.]/.test(it.t)) { cut(); return; }
          var p = cur[cur.length - 1];
          if (p && it.x - (p.x + p.w) > 1.0 * Math.max(p.h, it.h) * k) cut();   // a gap wider than about a digit
          cur.push(it);
        });
        cut();
      });
      return out;
    }
    function zoneFor(q, rec) {
      var ids = P.ad.steps.map(function (s) { return s.id; }), from = ids.indexOf(q.zoneAt || q.before);
      if (from < 0) return null;
      /* the component says where this answer is drawn: no guessing from the numbers on the board */
      for (var d = from; d < rec.length; d++) if (rec[d].places && rec[d].places[q.zoneAt || q.before]) return rec[d].places[q.zoneAt || q.before];
      if (!isNum(q.answer)) { var fresh = rec[from] ? rec[from].filter(function (it) { return it.n; }) : []; return fresh.length ? union(fresh) : null; }
      for (var k = from; k < rec.length; k++) {
        var shown = rec[k].filter(function (it) { return it.t.length <= 24; });   // numbers and short labels, not sentences
        // first a number written new at this stage, then a number with something new in it (a digit brought down)
        var cand = runs(shown.filter(function (it) { return it.n; })).concat(runs(shown).filter(function (r) { return r.n; }));
        for (var c = 0; c < cand.length; c++) { var n = nums(cand[c].t.replace(/^\.+|\.+$/g, '')); if (n.length === 1 && Number(n[0]) === Number(String(q.answer).replace(/^−/, "-"))) return cand[c]; }
      }
      return null;
    }

    /* ---------- learners answer ---------- */
    function clearOpts() { $('opts').replaceChildren(); }
    function clearZone() { var l = host.querySelector('.tp-layer'), z = l && l.querySelector('.tp-zone'); if (z && z._blank) z._blank.style.visibility = ''; if (l) l.remove(); }
    /* a state through Content Canvas (setState), silent: the page's own sounds are the board's */
    function setSt(e, st) { var CC = w.ContentCanvas; if (CC && CC.setState) { try { CC.setState(e, st, { sound: false }); return; } catch (x) { /* not a Canvas state here */ } } e.dataset.state = st; }
    function ring(zone) {
      clearZone(); if (!zone) return null;
      var layer = document.createElement('div'); layer.className = 'tp-layer'; host.appendChild(layer);
      var b = board.getBoundingClientRect(), hr = host.getBoundingClientRect(), pad = 4;
      var wd = Math.max(zone.w * b.width + 8, 40), ht = Math.max(zone.h * b.height, 30), cx = (zone.x + zone.w / 2) * b.width, cy = (zone.y + zone.h / 2) * b.height;
      var el = document.createElement('div'); el.className = 'tp-zone';
      var top = b.top + cy - ht / 2 - pad, bot = b.top + cy + ht / 2 + pad, lft = b.left + cx - wd / 2 - pad, rgt = lft + wd + 2 * pad;
      // a rule drawn across the top of the zone (a subtraction line) stays in sight: the ring starts just under it
      Array.prototype.forEach.call(board.querySelectorAll('line, hr'), function (ln) {
        if (!shownEl(ln) && ln.tagName !== 'line') return;
        var r = ln.getBoundingClientRect(); if (!r.width || r.height > 4 || getComputedStyle(ln).opacity < 0.05 || ln.closest('[hidden]')) return;
        var y = r.top + r.height / 2;
        if (r.right > lft && r.left < rgt && y > top && y < top + (bot - top) / 2) top = y + 3;
      });
      /* review 2026-12-12: the answer box is Content Canvas's input (a .cc-field with its .cc-input, 06 / Controls), and an
         empty box on the board where the answer goes becomes it: the field takes the box's own place and size, and the
         box (its "?") is hidden under it until the question closes */
      var px = b.left + cx, py = b.top + cy, hit = null;
      Array.prototype.forEach.call(board.querySelectorAll('[data-empty], .cc-blank, .g7k-blankbox, .g7k-qbox, .sk-slot'), function (e) {
        var r = e.getBoundingClientRect();
        if (r.left <= px && px <= r.right && r.top <= py && py <= r.bottom && shownEl(e) && (!hit || r.width < hit.getBoundingClientRect().width)) hit = e;
      });
      var br = hit && hit.getBoundingClientRect();
      if (br && br.width >= 24 && br.height >= 24) { lft = br.left; rgt = br.right; top = br.top; bot = br.bottom; el._blank = hit; el.dataset.r = getComputedStyle(hit).borderTopLeftRadius; hit.style.visibility = 'hidden'; }
      else if (bot - top < 30) bot = top + 30;   // no box: the answer's own spot, tall enough to type in
      el.className = 'tp-zone cc-field'; el.dataset.ccKind = 'control';
      el.style.left = (lft - hr.left) + 'px'; el.style.top = (top - hr.top) + 'px';
      el.style.width = (rgt - lft) + 'px'; el.style.height = (bot - top) + 'px'; el.style.boxSizing = 'border-box';
      setSt(el, 'attention'); el.dataset.fs = Math.round(Math.max(15, Math.min((bot - top) * 0.62, 40)));
      if (el.dataset.r) { el.style.borderRadius = el.dataset.r; el.style.setProperty('--cc-attn-r', el.dataset.r); }   // the box's own corner, so its ring follows it
      layer.appendChild(el);
      return el;
    }
    function wiggle(e) { if (e.animate && !M.still) e.animate([{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 320 }); }
    function btn(text, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; $('opts').appendChild(b); return b; }
    function numberInput(zoneEl) {
      var i = document.createElement('input'); i.className = 'tp-number' + (zoneEl ? ' cc-input' : ' tp-inline'); i.inputMode = 'decimal'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Answer'); i.dataset.state = 'default';
      if (zoneEl) { i.dataset.ccKind = 'control'; if (+zoneEl.dataset.fs < 34) i.style.fontSize = zoneEl.dataset.fs + 'px'; if (zoneEl.dataset.r) i.style.borderRadius = zoneEl.dataset.r; zoneEl.appendChild(i); } else $('opts').appendChild(i);
      return i;
    }
    function ask(q, my) {
      return new Promise(function (done) {
        TP.say(q.line); clearOpts();
        var zoneEl = ring(q.zone), busy = false;
        function finish() { P.q = null; paint(); setTimeout(function () { clearOpts(); clearZone(); done(); }, 550); }
        if (isNum(q.answer)) {
          var inp = numberInput(zoneEl), chk = btn('Check', 'btn main');
          // Show me how: the answer is written in, as if answered
          var mark = function (st) { inp.dataset.state = st; if (zoneEl) setSt(zoneEl, st === 'default' ? 'attention' : st); };
          P.q = { solve: function () { if (busy || my !== P.tok) return; busy = true; inp.value = String(q.answer); mark('correct'); inp.readOnly = true; finish(); } }; paint();
          var judge = function () {
            if (busy || my !== P.tok) return;
            var v = inp.value.trim();
            if (!v) { inp.focus(); return; }
            if (!isNum(v) || Number(v) !== Number(q.answer)) { mark('wrong'); wiggle(zoneEl || inp); TP.say(q.reply || 'Not that one. Look again.'); inp.select(); return; }
            busy = true; mark('correct'); inp.readOnly = true; finish();
          };
          chk.onclick = judge;
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') judge(); });
          inp.addEventListener('input', function () { if (inp.dataset.state === 'wrong') { mark('default'); TP.say(q.line); } });
          try { inp.focus({ preventScroll: true }); } catch (e) { /* not focusable yet */ }
          return;
        }
        var obs = [];
        P.q = { solve: function () { if (busy || my !== P.tok) return; busy = true; obs.forEach(function (o) { if (String(o.v) === String(q.answer)) o.b.dataset.state = 'correct'; }); finish(); } }; paint();
        q.options.forEach(function (v) {
          var b = btn(v, 'tp-option'); b.dataset.state = 'default'; obs.push({ v: v, b: b });
          b.onclick = function () {
            if (busy || my !== P.tok) return;
            if (String(v) !== String(q.answer)) { b.dataset.state = 'wrong'; b.disabled = true; TP.say(q.reply || 'Not that one. Look again.'); wiggle(b); return; }
            busy = true; b.dataset.state = 'correct'; finish();
          };
        });
      });
    }
    /* the questions for these settings, each with its answer zone, keyed by the stage it comes before; the unseen play that
       finds the zones is kept while the settings stay the same, so Back and Start over do not play it again */
    async function prepAsks(my) {
      P.qs = {}; P.asked = [];
      var list = (spec.learnerSteps(cfg, P.ad) || []).filter(function (q) { return cfg.byLearner[q.key]; });
      var ids = P.ad.steps.map(function (s) { return s.id; });
      list = list.filter(function (q) { var i = ids.indexOf(q.before); return i >= 0 && P.mode[i] === 'step'; });   // only at moments shown as steps
      if (list.length) {
        var key = JSON.stringify(cfg);
        if (P.recKey !== key) {
          P.recKey = null; P.rec = await probe(my); if (my !== P.tok) return false;
          P.recKey = key; build(); if (my !== P.tok) return false;
        }
        list.forEach(function (q) { q.zone = zoneFor(q, P.rec); });
      }
      P.asked = list;
      list.forEach(function (q) { var i = ids.indexOf(q.before); (P.qs[i] = P.qs[i] || []).push(q); });
      return my === P.tok;
    }
    /* Show me how: only while a learner answer is asked for; it answers that question and the step carries on */
    P.showMe = function () { if (P.q) P.q.solve(); };

    /* ---------- the step bar ---------- */
    function paint() {
      var fill = cfg.by === 'learner', st = P.steps, cur = P.cur;
      $('showbar').hidden = false; $('fillbar').hidden = !fill; $('say').classList.toggle('fill', fill && !!P.q);
      var note = document.querySelector('#fillbar .fillnote');
      if (note) note.textContent = P.q ? 'A learner answers on the board, or Show me how answers this step.' : 'Learners answer on the board when a step asks.';
      $('showme').disabled = !P.q; $('again').hidden = true;   // Start over, in the step bar, starts again
      if (P.err) { TP.say(''); return; }
      if (!P.q) TP.say(P.playing ? st[cur].line : cur ? st[cur - 1].line : spec.intro(cfg));
      $('count').textContent = st.length ? 'Step ' + cur + ' of ' + st.length : '';
      $('dots').innerHTML = st.map(function (_, i) { return '<i class="' + (i < cur ? 'done' : '') + (P.playing && i === cur ? ' now' : '') + '"></i>'; }).join('');
      var hold = P.playing || P.loading;
      $('back').disabled = hold || cur === 0;
      $('next').disabled = hold || cur >= st.length;
      $('all').disabled = hold || cur >= st.length;
      $('next').textContent = cur === 0 ? 'Start' : 'Next';
    }
    $('next').onclick = P.next;
    $('back').onclick = function () { if (!P.playing && !P.loading && P.cur > 0) P.goTo(P.cur - 1); };
    $('all').onclick = P.playAll;
    $('over').onclick = function () { P.goTo(0); };
    $('showme').onclick = P.showMe;
    $('again').onclick = function () { P.goTo(0); };

    /* ---------- the settings panel, drawn from the spec ---------- */
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function fieldHtml(f) {
      var v = cfg[f.key], labels = f.labels || f.values;
      if (f.type === 'check') return '<label class="chk"><input type="checkbox" data-k="' + f.key + '"' + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
      var lab = f.label ? '<span class="fl">' + esc(f.label) + '</span>' : '';
      if (f.type === 'seg') return (f.label && f.stack ? '<div class="sub-h">' + esc(f.label) + '</div>' : '') + '<div class="frow">' + (f.stack ? '' : lab) + '<div class="seg" role="group" aria-label="' + esc(f.label || f.key) + '">' +
        f.values.map(function (o, i) { return '<button type="button" data-k="' + f.key + '" data-v="' + esc(o) + '" class="' + (String(v) === String(o) ? 'on' : '') + '">' + esc(labels[i]) + '</button>'; }).join('') + '</div></div>';
      if (f.type === 'multi') { var on = String(v || '').split(','); return (f.label ? '<div class="sub-h">' + esc(f.label) + '</div>' : '') + '<div class="moments" data-order="' + esc(f.values.join(',')) + '">' +
        f.values.map(function (o, i) { return '<label class="chk"><input type="checkbox" data-multi="' + f.key + '" data-v="' + esc(o) + '"' + (on.indexOf(o) >= 0 ? ' checked' : '') + '> ' + esc(labels[i]) + '</label>'; }).join('') + '</div>'; }
      if (f.type === 'select') return '<div class="frow">' + lab + '<select class="fin" data-k="' + f.key + '">' +
        f.values.map(function (o, i) { return '<option value="' + esc(o) + '"' + (String(v) === String(o) ? ' selected' : '') + '>' + esc(labels[i]) + '</option>'; }).join('') + '</select></div>';
      return '<div class="frow">' + lab + '<input class="fin" data-k="' + f.key + '" inputmode="decimal" value="' + esc(v == null ? '' : v) + '" aria-label="' + esc(f.label) + '"></div>';
    }
    function list(fs) { return (fs || []).filter(function (f) { return !f.when || f.when(cfg); }).map(fieldHtml).join(''); }
    function present() {   // the moments these numbers have, in the method's order
      var have = {}; P.mom.forEach(function (k) { if (k) have[k] = true; });
      return spec.moments(cfg).filter(function (m) { return have[m.key]; });
    }
    function howHtml() {
      var h = '';
      var ms = present();
      if (ms.length) {
        h += '<p class="hint">Ticked moments are steps; the others land at once. Untick Stage setup to start with the board already set up.</p><div class="moments">' + ms.map(function (m) {
          return '<label class="chk"><input type="checkbox" data-moment="' + m.key + '"' + (cfg.atOnce[m.key] ? '' : ' checked') + '> ' + esc(m.label) + '</label>';
        }).join('') + '</div>';
      }
      var all = P.ad ? P.ad.steps.length : 0;
      if (all) h += '<p class="hint">These numbers: ' + P.steps.length + ' step' + (P.steps.length === 1 ? '' : 's') + (P.steps.length !== all ? ' (every move as a step would be ' + all + ')' : '') + '.</p>';
      return h;
    }
    function panel() {
      if (spec.ideas) {
        $('gIdea').hidden = false;
        var one = spec.ideas.length < 2;
        $('ideas').innerHTML = spec.ideas.map(function (x) { return '<button type="button" class="idea' + (cfg.idea === x.id || one ? ' on' : '') + '"' + (one ? ' disabled' : '') + ' data-idea="' + esc(x.id) + '"><b>' + esc(x.label) + '</b><span>' + esc(x.sub) + '</span></button>'; }).join('');
      }
      $('params').innerHTML = list(spec.params(cfg));
      var ex = spec.presets(cfg);
      $('presetsH').hidden = !ex.length;
      $('presets').innerHTML = ex.map(function (x, i) {
        var on = Object.keys(x.set).every(function (k) { return String(cfg[k]) === String(x.set[k]); });
        return '<button type="button" class="preset' + (on ? ' on' : '') + '" data-preset="' + i + '"><b>' + esc(x.label) + '</b><span>' + esc(x.sub || '') + '</span></button>';
      }).join('');
      var d = list(spec.parts(cfg));
      $('parts').innerHTML = d || '<p class="hint">Nothing to leave out for this one.</p>';
      $('how').innerHTML = howHtml();
      $('segBy').innerHTML = BY.map(function (f) { return '<button type="button" data-by="' + f.v + '" class="' + (cfg.by === f.v ? 'on' : '') + '">' + esc(f.label) + '</button>'; }).join('');
      var lp = spec.byLearner(cfg);
      $('learnerParts').innerHTML = lp.length ? '<div class="bh">Which parts learners do</div>' + lp.map(function (f) { return '<label class="chk"><input type="checkbox" data-by-learner="' + f.key + '"' + (cfg.byLearner[f.key] ? ' checked' : '') + '> ' + esc(f.label) + '</label>'; }).join('') +
        '<p class="hint">Asked only at moments shown as steps. Numbers are typed on the board, where they will be written.</p>'
        : '<div class="bh">No questions for this one: the board shows every move.</div>';
      $('learnerParts').hidden = cfg.by === 'app';
    }
    function coerce(k, v) { return v === 'true' ? true : v === 'false' ? false : v; }
    function refresh() { return P.goTo(0); }
    var pnl = document.querySelector('.panel');
    function onClick(e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.idea) { cfg.idea = b.dataset.idea; if (spec.onIdea) spec.onIdea(cfg); refresh(); return; }
      if (b.dataset.preset) { Object.assign(cfg, spec.presets(cfg)[+b.dataset.preset].set); refresh(); return; }
      if (b.dataset.by) { cfg.by = b.dataset.by; refresh(); return; }
      if (b.dataset.k) { cfg[b.dataset.k] = coerce(b.dataset.k, b.dataset.v); refresh(); }
    }
    // the panel, and What it teaches under the player (#teaches) where the page has it there
    [pnl, document.getElementById('teaches')].forEach(function (x) { if (x) x.addEventListener('click', onClick); });
    pnl.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.byLearner) { cfg.byLearner[t.dataset.byLearner] = t.checked; refresh(); return; }
      if (t.dataset.moment) { cfg.atOnce[t.dataset.moment] = !t.checked; refresh(); return; }
      if (t.dataset.multi) { var cur = String(cfg[t.dataset.multi] || '').split(',').filter(Boolean), val = t.dataset.v; cur = cur.filter(function (x) { return x !== val; }); if (t.checked) cur.push(val); var order = (t.closest('[data-order]').dataset.order || '').split(','); cfg[t.dataset.multi] = order.filter(function (x) { return cur.indexOf(x) >= 0; }).join(','); refresh(); return; }
      if (!t.dataset.k) return;
      cfg[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value.trim();
      refresh();
    });
    pnl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('fin')) e.target.blur(); });

    /* ---------- use this ---------- */
    /* in Content Canvas's words: the component (type and values), the idea it serves, its parts, the board's steps and who
       plays them; each learner step with its answer type (answer:number typed on the board, answer:choose an option) */
    function settings() {
      var ms = present(), id = (spec.ideas || []).filter(function (x) { return x.id === cfg.idea; })[0] || (spec.ideas || [])[0];
      var o = { kit: spec.kit, component: { type: spec.type || spec.id, values: spec.values(cfg) } };
      if (id) o.idea = { id: id.id, label: id.label, canvas: id.idea || null };
      var parts = {}; (spec.parts(cfg) || []).filter(function (f) { return !f.when || f.when(cfg); }).forEach(function (f) { parts[f.key] = !!cfg[f.key]; });
      if (Object.keys(parts).length) o.parts = parts;
      o.steps = P.steps.length;
      o.moments = { steps: ms.filter(function (m) { return !cfg.atOnce[m.key]; }).map(function (m) { return m.label; }),
        atOnce: ms.filter(function (m) { return cfg.atOnce[m.key]; }).map(function (m) { return m.label; }) };
      o.by = 'by:' + cfg.by;
      if (cfg.by === 'learner') {
        var all = P.ad ? spec.learnerSteps(cfg, P.ad) || [] : [];
        o.learnerSteps = spec.byLearner(cfg).filter(function (f) { return cfg.byLearner[f.key]; }).map(function (f) {
          var one = all.filter(function (q) { return q.key === f.key; })[0];
          return { key: f.key, label: f.label, answer: one && !isNum(one.answer) ? 'answer:choose' : 'answer:number' };
        });
      }
      return o;
    }
    function plain() {
      var s = settings(), t = spec.plain ? spec.plain(cfg) : document.querySelector('.intro h1').textContent + '.';
      t += ' ' + s.steps + ' step' + (s.steps === 1 ? '' : 's') + '.';
      if (s.moments.atOnce.length) t += ' Landing at once: ' + TP.andList(s.moments.atOnce).toLowerCase() + '.';
      t += cfg.by === 'app' ? ' Shown by the teacher.' : ' Learners answer ' + (s.learnerSteps.length ? TP.andList(s.learnerSteps.map(function (x) { return x.label; })).toLowerCase() : 'nothing') + ' before the board shows it.';
      return t;
    }
    $('use').onclick = function () { $('plain').textContent = plain(); $('json').textContent = JSON.stringify(settings(), null, 2); $('modal').hidden = false; $('copy').textContent = 'Copy settings'; };
    $('close').onclick = function () { $('modal').hidden = true; };
    $('modal').onclick = function (e) { if (e.target === $('modal')) $('modal').hidden = true; };
    $('copy').onclick = function () { var t = $('json').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $('copy').textContent = 'Copied'; }, function () { $('copy').textContent = 'Select and copy above'; }); };

    P.state = function () { return { cur: P.cur, n: P.steps.length, pre: P.pre.length, playing: P.playing, say: $('say').textContent, err: P.err, componentSteps: P.ad ? P.ad.steps.length : 0 }; };
    w.__teacher = { cfg: cfg, goTo: P.goTo, next: P.next, playAll: P.playAll, showMe: P.showMe, state: P.state, refresh: refresh,
      component: function () { return P.ad; }, plan: function () { return { pre: P.pre, steps: P.steps, mom: P.mom, mode: P.mode }; },
      asked: function () { return P.asked || []; }, settings: settings, plain: plain };
    refresh();
  };

  w.TeacherPage = TP;
})(window);

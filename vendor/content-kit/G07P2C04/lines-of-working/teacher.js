/* Teacher page for Lines of working (G07P2C04 kit).
 * The board is the kit's lines-of-working component (content-kit/lib/g07p2c04-kit/lines-of-working/), unchanged; four of its
 * methods play on the point line's board, so point-line.js is loaded too. Everything else is lib/teacher-page/teacher.js. Copy law: hyphens only. */
(function () {
  'use strict';
  var TP = window.TeacherPage, K = window.G7Kit, COMPONENT = K.pieces['lines-of-working'];

  function places(s) { return K.num.places(String(s)); }
  function primes(n) { var out = [], d = 2; n = +n; while (n > 1) { while (n % d === 0) { out.push(d); n /= d; } d++; } return out; }
  function ends(c) { return primes(c.denominator).every(function (p) { return p === 2 || p === 5; }); }
  function counting(c) { return c.idea === 'count places' || c.idea === 'count places variant'; }
  function pair(c) { return c.idea === 'pair 2s and 5s'; }
  function problem(c) { return pair(c) ? c.numerator + '/' + c.denominator : c.first + ' ' + (c.idea === 'estimate' ? c.operation : '×') + ' ' + c.second; }

  TP.run({
    id: 'lines-of-working', kit: 'G07P2C04', type: 'g07p2c04-lines-of-working',
    cfg: { idea: 'count places', first: '0.4', second: '0.03', numerator: '7', denominator: '20', operation: '×', roundFirst: '', roundSecond: '',
      history: 'smaller', reasonRound: false, reasonExact: false, byLearner: { places: true, answer: true, ends: true, rough: true } },
    ideas: [
      { id: 'count places', idea: 'idea:multiplication', label: 'Multiply by counting places', sub: 'Multiply as whole numbers, count the places, the point hops back' },
      { id: 'count places variant', idea: 'idea:multiplication', label: 'Counting places, each number on its own', sub: 'Each number counted on its own; the sum comes down as hops' },
      { id: 'fraction route', idea: 'idea:multiplication', label: 'Multiply through fractions', sub: 'Each decimal as a fraction; tops and bottoms multiply' },
      { id: 'pair 2s and 5s', idea: 'idea:factors', label: 'Does the decimal end?', sub: 'The bottom in primes: every 2 needs a 5 to make a 10' },
      { id: 'estimate', idea: null, label: 'Estimate first', sub: 'Round each number; the rough answer beside the exact one' }
    ],
    params: function (c) {
      if (pair(c)) return [{ key: 'numerator', label: 'Top' }, { key: 'denominator', label: 'Bottom' }];
      var f = [{ key: 'first', label: 'First' }];
      if (c.idea === 'estimate') f.push({ key: 'operation', label: 'Operation', type: 'seg', values: ['×', '÷'] });
      f.push({ key: 'second', label: 'Second' });
      if (c.idea === 'estimate') { f.push({ key: 'roundFirst', label: 'First, rounded' }); f.push({ key: 'roundSecond', label: 'Second, rounded' }); }
      return f;
    },
    onIdea: function (c) { var ex = this.presets(c)[0]; if (ex) Object.assign(c, { roundFirst: '', roundSecond: '' }, ex.set); },
    presets: function (c) {
      return COMPONENT.presets.filter(function (p) { return p.values.route === c.idea; }).map(function (p) {
        var m = p.label.match(/^(ST\w+(?: m\d+)?): ([^,]*)/), set = { idea: p.values.route };
        Object.keys(p.values).forEach(function (k) { if (k !== 'route') set[k] = String(p.values[k]); });
        return { label: m ? m[2] : p.label, sub: m ? m[1] : '', set: set };
      });
    },
    parts: function (c) {
      var est = function () { return c.idea === 'estimate'; };
      return [
        { key: 'history', label: 'Earlier lines', type: 'seg', values: ['smaller', 'muted only'], labels: ['Smaller', 'Muted'], when: est },
        { key: 'reasonRound', type: 'check', label: 'The rounded line gives its reason in brackets', when: est },
        { key: 'reasonExact', type: 'check', label: 'The exact line gives its reason in brackets', when: est }
      ];
    },
    values: function (c) {
      var v = { route: c.idea, first: c.first, second: c.second, numerator: +c.numerator, denominator: +c.denominator, operation: c.operation,
        roundFirst: c.roundFirst, roundSecond: c.roundSecond, history: c.history,
        reasons: [c.reasonRound ? 'round' : '', c.reasonExact ? 'exact' : ''].filter(Boolean).join(' ') }, out = { route: v.route };
      Object.keys(COMPONENT.params).forEach(function (k) { var p = COMPONENT.params[k]; if (k !== 'route' && (!p.when || p.when(v))) out[k] = v[k]; });
      return out;
    },
    create: TP.g7('lines-of-working'),
    moments: function () {
      return [
        { key: 'setup', label: 'Stage setup: the problem is written', re: /^write / },
        { key: 'whole', label: 'Multiply as whole numbers', re: /^(whole-numbers|keep|multiply) / },
        { key: 'fractions', label: 'Each decimal as a fraction; tops and bottoms', re: /^(as-fractions|tops-and-bottoms) / },
        { key: 'primes', label: 'The bottom in primes; 2s and 5s pair into 10s', re: /^(primes|pair|complete|copy|tens|as-tenths) / },
        { key: 'count', label: 'Count the places or the zeros', re: /^(count-places|count-zeros) / },
        { key: 'hops', label: 'The point comes in and hops back', re: /^(point-in|hop)/ },
        { key: 'settle', label: 'The number settles; idle zeros leave', re: /^(land|tidy) / },
        { key: 'round', label: 'Round each number: the rough answer', re: /^round / },
        { key: 'exact', label: 'The exact answer beside it', re: /^exact / },
        { key: 'verdict', label: 'Whether the decimal ends', re: /^verdict / },
        { key: 'answer', label: 'The answer', re: /^(answer|decimal|frame) / }
      ];
    },
    line: function (st, steps) {
      var ids = st.ids;
      if (ids.length > 1 && ids.every(function (id) { return /^hop/.test(id); })) return 'the point hops ' + ids.length + ' places left';
      return steps[st.idx[st.idx.length - 1]].line;
    },
    intro: function (c) {
      return pair(c) ? 'Does ' + problem(c) + ' make a decimal that ends?' : c.idea === 'estimate' ? 'About how much is ' + problem(c) + '?' : 'What is ' + problem(c) + '?';
    },
    learnerSteps: function (c, component) {
      var q = [], st = component.steps, has = function (id) { return st.some(function (s) { return s.id === id; }); };
      if (counting(c) || c.idea === 'fraction route') {
        var n = places(c.first) + places(c.second);
        if (counting(c)) q.push({ before: 'count-places', key: 'places', line: 'How many digits come after the points, in both numbers together?', answer: String(n), options: TP.options(n, [n + 1, n - 1 || n + 2, n + 2], n), reply: 'Count the digits after the point in each number, then add.' });
        else q.push({ before: 'count-zeros', key: 'places', line: 'How many zeros are in the bottom?', answer: String(n), options: TP.options(n, [n + 1, n - 1 || n + 2, n + 2], n), reply: 'Count the zeros in the bottom of the fraction.' });
        var ans = K.dec.mul(c.first, c.second);
        q.push({ before: 'answer', key: 'answer', line: 'So what is ' + problem(c) + '?', answer: ans, options: TP.options(ans, [TP.shift(ans, 1), TP.shift(ans, -1), TP.shift(ans, 2)], 2), reply: 'Count the places again: the answer has that many digits after its point.' });
      }
      if (pair(c)) {
        q.push({ before: 'verdict', key: 'ends', line: 'Will the decimal for ' + problem(c) + ' end?', answer: ends(c) ? 'It ends' : 'It never ends', options: ['It ends', 'It never ends'], reply: 'Look at the primes: can every one pair into a 10?' });
        if (has('decimal')) { var d = K.dec.div(c.numerator, c.denominator); q.push({ before: 'decimal', key: 'answer', line: 'So what is ' + problem(c) + ' as a decimal?', answer: d, options: TP.options(d, [TP.shift(d, 1), TP.shift(d, -1), TP.shift(d, 2)], 2), reply: 'Count the zeros in the bottom: the point hops that many places.' }); }
      }
      if (c.idea === 'estimate') {
        var r = st.filter(function (s) { return s.id === 'round'; })[0], m = r && r.line.match(/= (\S+)$/);
        if (m) q.push({ before: 'round', key: 'rough', line: 'Round each number. About how much is ' + problem(c) + '?', answer: m[1], options: TP.options(m[1], [TP.shift(m[1], 1), TP.shift(m[1], -1), TP.shift(m[1], 2)], 1), reply: 'Round each number first, then work it out.' });
      }
      return q;
    },
    byLearner: function (c) {
      if (pair(c)) return [{ key: 'ends', label: 'Whether it ends' }, { key: 'answer', label: 'The decimal' }];
      if (c.idea === 'estimate') return [{ key: 'rough', label: 'The rough answer' }];
      return [{ key: 'places', label: counting(c) ? 'How many places' : 'How many zeros in the bottom' }, { key: 'answer', label: 'The answer' }];
    },
    plain: function (c) { return 'Lines of working, ' + c.idea + ', for ' + problem(c) + '.'; }
  });
})();

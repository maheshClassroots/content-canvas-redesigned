/* Teacher page for Point line: the point hops (G07P2C04 kit).
 * The board is the kit's point-line component (content-kit/lib/g07p2c04-kit/point-line/point-line.js), unchanged.
 * Everything else is lib/teacher-page/teacher.js. Copy law: hyphens only. */
(function () {
  'use strict';
  var TP = window.TeacherPage, K = window.G7Kit, COMPONENT = K.pieces['point-line'];
  var UNIT = { km: 1000, m: 1, cm: 0.01, mm: 0.001, kg: 1000, g: 1, l: 1000, ml: 1 };
  var POW = ['1', '2', '3', '4'], POWL = ['10', '100', '1000', '10000'];
  var MEASURE = { km: 'length', m: 'length', cm: 'length', mm: 'length', kg: 'weight', g: 'weight', l: 'capacity', ml: 'capacity' };

  function p10(p) { return '1' + '0'.repeat(+p); }
  function op(c) { return c.operation === 'multiply' ? '×' : '÷'; }
  function unitPow(c) { return Math.round(Math.log10(UNIT[c.fromUnit] / UNIT[c.toUnit])); }
  function answer(c) {
    var D = K.dec;
    switch (c.idea) {
      case 'divide': return TP.shift(c.number, -c.power);
      case 'multiply': return TP.shift(c.number, +c.power);
      case 'units': return TP.shift(c.number, unitPow(c));
      case 'missing-number': return c.operation === 'divide' ? TP.shift(c.result, +c.power) : TP.shift(c.result, -c.power);
      case 'missing-divisor': return c.operation === 'divide' ? D.div(c.number, c.result) : D.div(c.result, c.number);
      default: return null;
    }
  }
  function problem(c) {
    switch (c.idea) {
      case 'divide': return c.number + ' ÷ ' + p10(c.power);
      case 'multiply': return c.number + ' × ' + p10(c.power);
      case 'units': return c.number + ' ' + c.fromUnit + ' in ' + c.toUnit;
      case 'clear-divisor': return c.number + ' ÷ ' + c.divisor;
      case 'missing-divisor': return c.number + ' ' + op(c) + ' ? = ' + c.result;
      case 'missing-number': return '? ' + op(c) + ' ' + p10(c.power) + ' = ' + c.result;
    }
    return '';
  }

  TP.run({
    id: 'point-line', kit: 'G07P2C04', type: 'g07p2c04-point-line',
    cfg: { idea: 'divide', number: '12', power: '3', fromUnit: 'km', toUnit: 'm', divisor: '0.13', result: '0.025', operation: 'divide',
      pointIn: true, askFirst: true, byLearner: { way: true, hops: true, predict: true, answer: true } },
    ideas: [
      { id: 'divide', idea: 'idea:division', label: 'Divide by 10, 100, 1000, 10000', sub: 'The point hops left, one place for each zero' },
      { id: 'multiply', idea: 'idea:multiplication', label: 'Multiply by 10, 100, 1000, 10000', sub: 'The point hops right, one place for each zero' },
      { id: 'units', idea: null, label: 'Change units', sub: 'km to m, g to kg: more or fewer first, then the hops' },
      { id: 'clear-divisor', idea: 'idea:division', label: 'Clear a decimal divisor', sub: 'Both points hop until the divisor is a whole number' },
      { id: 'missing-divisor', idea: 'idea:division', label: 'Find the missing divisor', sub: '25 ÷ ? = 0.025: count the hops' },
      { id: 'missing-number', idea: null, label: 'Find the hidden number', sub: '? ÷ 100 = 2.146: hop back' }
    ],
    params: function (c) {
      var f = [];
      if (c.idea !== 'missing-number') f.push({ key: 'number', label: 'Number' });
      if (c.idea === 'missing-divisor' || c.idea === 'missing-number') f.push({ key: 'operation', label: 'Operation', type: 'seg', values: ['divide', 'multiply'], labels: ['÷', '×'] });
      if (c.idea === 'divide' || c.idea === 'multiply' || c.idea === 'missing-number') f.push({ key: 'power', label: c.idea === 'multiply' || (c.idea === 'missing-number' && c.operation === 'multiply') ? 'Times' : 'Divided by', type: 'seg', values: POW, labels: POWL });
      if (c.idea === 'units') {
        var same = Object.keys(UNIT).filter(function (u) { return MEASURE[u] === MEASURE[c.fromUnit]; });
        f.push({ key: 'fromUnit', label: 'From', type: 'select', values: Object.keys(UNIT) });
        f.push({ key: 'toUnit', label: 'To', type: 'select', values: same });
      }
      if (c.idea === 'clear-divisor') f.push({ key: 'divisor', label: 'Divisor' });
      if (c.idea === 'missing-divisor' || c.idea === 'missing-number') f.push({ key: 'result', label: 'Answer' });
      return f;
    },
    onIdea: function (c) { var ex = this.presets(c)[0]; if (ex) Object.assign(c, ex.set); },
    presets: function (c) {
      return COMPONENT.presets.filter(function (p) { return p.values.mode === c.idea; }).map(function (p) {
        var m = p.label.match(/^(ST\w+ m\d+): (.*)$/), set = { idea: p.values.mode };
        Object.keys(p.values).forEach(function (k) { if (k !== 'mode') set[k] = String(p.values[k]); });
        return { label: m ? m[2] : p.label, sub: m ? m[1] : '', set: set };
      });
    },
    parts: function (c) {
      return [
        { key: 'pointIn', type: 'check', label: 'A whole number shows its point first (12 becomes 12.0)', when: function () { return c.idea === 'divide' || c.idea === 'multiply'; } },
        { key: 'askFirst', type: 'check', label: 'Ask "more or fewer?" before the hops', when: function () { return c.idea === 'units'; } }
      ];
    },
    values: function (c) {
      var v = { mode: c.idea, number: c.number, power: +c.power, fromUnit: c.fromUnit, toUnit: c.toUnit, askFirst: !!c.askFirst,
        divisor: c.divisor, result: c.result, operation: c.operation, pointIn: !!c.pointIn }, out = { mode: v.mode };
      Object.keys(COMPONENT.params).forEach(function (k) { var p = COMPONENT.params[k]; if (k !== 'mode' && (!p.when || p.when(v))) out[k] = v[k]; });
      return out;
    },
    create: TP.g7('point-line'),
    /* the method's moments, in a teacher's words; a stage is matched on "id name" */
    moments: function () {
      return [
        { key: 'setup', label: 'Stage setup: the problem appears', re: /^state / },
        { key: 'units', label: 'More or fewer, and the unit fact', re: /^(predict|unit-step) / },
        { key: 'point', label: 'The hidden point comes in (12 becomes 12.0)', re: /^point-in / },
        { key: 'copy', label: 'The number is copied down onto the line', re: /^copy-down / },
        { key: 'hops', label: 'Each hop of the point', re: /^hop/ },
        { key: 'settle', label: 'The number settles; idle zeros and points leave', re: /^(land|tidy) / },
        { key: 'answer', label: 'The answer goes up into the problem line', re: /^(result|frame) / }
      ];
    },
    line: function (st, steps) {
      var ids = st.ids;
      if (ids.length > 1 && ids.every(function (id) { return /^hop/.test(id); })) {
        var last = steps[st.idx[st.idx.length - 1]].line, way = /right/.test(last) ? 'right' : 'left';
        return (/^hop-both/.test(ids[0]) ? 'both points hop ' : 'the point hops ') + ids.length + ' places ' + way;
      }
      return steps[st.idx[st.idx.length - 1]].line;
    },
    intro: function (c) { return problem(c) + ': where does the point go?'; },
    learnerSteps: function (c, component) {
      var st = component.steps, q = [], hops = st.filter(function (s) { return /^hop/.test(s.id); }), first = hops[0], ans = answer(c), n = hops.length;
      if (c.idea === 'units' && c.askFirst) q.push({ before: 'predict', key: 'predict', line: 'Will there be more ' + c.toUnit + ' or fewer ' + c.toUnit + ' than ' + c.fromUnit + '?',
        answer: unitPow(c) > 0 ? 'More' : 'Fewer', options: ['More', 'Fewer'], reply: 'Not quite. Is a ' + c.toUnit + ' bigger or smaller than a ' + c.fromUnit + '?' });
      if (c.idea === 'divide' || c.idea === 'multiply' || c.idea === 'units') {
        var right = (c.idea === 'units' ? unitPow(c) > 0 : c.idea === 'multiply') ? 'Right' : 'Left';
        q.push({ before: 'copy-down', zoneAt: first ? first.id : null, key: 'way', line: 'Which way will the point hop?', answer: right, options: ['Left', 'Right'],
          reply: right === 'Left' ? 'Not that way. Dividing makes the number smaller.' : 'Not that way. The number gets bigger.' });
      }
      if (first) q.push({ before: first.id, key: 'hops', line: c.idea === 'clear-divisor' ? 'How many places must both points hop to make the divisor whole?' : 'How many places will the point hop?',
        answer: String(n), options: TP.options(n, [n + 1, n - 1 || n + 2, n + 2, n + 3], n), reply: c.idea === 'clear-divisor' ? 'Count the digits after the point in the divisor.' : 'Count the zeros.' });
      if (ans !== null) q.push({ before: 'result', key: 'answer', line: c.idea === 'missing-divisor' ? 'So what is the missing divisor?' : c.idea === 'missing-number' ? 'So what is the hidden number?' : 'So what is ' + problem(c) + '?',
        answer: ans, options: TP.options(ans, [TP.shift(ans, 1), TP.shift(ans, -1), TP.shift(ans, 2)], 2), reply: 'Look at where the point landed.' });
      return q;
    },
    byLearner: function (c) {
      var f = [];
      if (c.idea === 'units' && c.askFirst) f.push({ key: 'predict', label: 'More or fewer, first' });
      if (c.idea === 'divide' || c.idea === 'multiply' || c.idea === 'units') f.push({ key: 'way', label: 'Which way the point hops' });
      f.push({ key: 'hops', label: 'How many places it hops' });
      if (c.idea !== 'clear-divisor') f.push({ key: 'answer', label: c.idea === 'missing-divisor' ? 'The missing divisor' : c.idea === 'missing-number' ? 'The hidden number' : 'The answer' });
      return f;
    },
    plain: function (c) { return 'Point line, ' + problem(c) + '.'; }
  });
})();

/* Teacher page for Long division approach 2 (G07P2C04 kit).
 * The board is the kit's long-division-approach-2 component (content-kit/lib/g07p2c04-kit/long-division-approach-2/), unchanged.
 * Everything else is lib/teacher-page/teacher.js. Copy law: hyphens only.
 * Configuration (review 2026-12-10): the sharing picture on the right is optional; learners can answer every calculation
 * step of the written division (each share, the product, what is left, what comes down next) and the answer. */
(function () {
  'use strict';
  var TP = window.TeacherPage, LD = window.G07P2C04Kits['long-division-approach-2'];
  var NAME = { 4: 'ten-thousands', 3: 'thousands', 2: 'hundreds', 1: 'tens', 0: 'ones', '-1': 'tenths', '-2': 'hundredths', '-3': 'thousandths', '-4': 'ten-thousandths' };
  var ONE = { 4: 'ten-thousand', 3: 'thousand', 2: 'hundred', 1: 'ten', 0: 'one', '-1': 'tenth', '-2': 'hundredth', '-3': 'thousandth', '-4': 'ten-thousandth' };

  function problem(c) { return c.dividend + ' ÷ ' + c.divisor; }
  function nm(p) { return NAME[p] || ('place ' + p); }
  function amount(n, p) { return n + ' ' + (n === 1 ? (ONE[p] || nm(p)) : nm(p)); }
  function near(n, others, seed) { return TP.options(n, others.filter(function (x) { return x >= 0; }), seed); }

  /* the chapter's examples, with the page's own for "it repeats" (the component has no preset that stops on a repeat) */
  var EXTRA = [
    { label: '1 ÷ 3', sub: 'repeats', set: { idea: 'repeat', dividend: '1', divisor: '3' } },
    { label: '5 ÷ 6', sub: 'repeats', set: { idea: 'repeat', dividend: '5', divisor: '6' } },
    { label: '2 ÷ 7, to 3 places', sub: '3 places', set: { idea: 'places', dividend: '2', divisor: '7', places: '3' } }
  ];

  TP.run({
    id: 'long-division-approach-2', kit: 'G07P2C04', type: 'g07p2c04-long-division-approach-2',
    cfg: { idea: 'end', dividend: '1325', divisor: '4', places: '3', sharing: true, dialogue: true,
      byLearner: { share: true, product: true, left: true, bring: true, answer: true } },
    ideas: [
      { id: 'end', idea: 'idea:division', label: 'Divide until nothing is left', sub: 'The point and 0s let the sharing go on: 1325 ÷ 4 = 331.25' },
      { id: 'places', idea: 'idea:division', label: 'Divide to a number of places', sub: 'Stop after so many places: 10 ÷ 3 to 2 places is 3.33' },
      { id: 'repeat', idea: 'idea:division', label: 'Find where it repeats', sub: 'What is left comes back, so the digits come back: 1 ÷ 3' }
    ],
    params: function (c) {
      return [
        { key: 'dividend', label: 'Number' },
        { key: 'divisor', label: 'Divided by' },
        { key: 'places', label: 'Places', type: 'seg', values: ['1', '2', '3', '4'], when: function () { return c.idea === 'places'; } }
      ];
    },
    onIdea: function (c) { var ex = this.presets(c)[0]; if (ex) Object.assign(c, ex.set); },
    presets: function (c) {
      var all = LD.presets.map(function (p) {
        var m = p.label.match(/^(ST\w+ m\d+): (.*)$/), v = p.values;
        return { label: m ? m[2] : p.label, sub: m ? m[1] : '', set: { idea: v.stop || 'end', dividend: String(v.dividend), divisor: String(v.divisor), places: String(v.places || 3) } };
      }).concat(EXTRA);
      return all.filter(function (x) { return x.set.idea === c.idea; });
    },
    parts: function (c) {
      return [
        { key: 'sharing', type: 'check', label: 'The sharing picture on the right (12 groups or fewer)' },
        { key: 'dialogue', type: 'check', label: 'The sample dialogue along the bottom of the board' }
      ];
    },
    values: function (c) {
      var v = { dividend: c.dividend, divisor: +c.divisor, view: c.sharing ? 'sharing' : 'written only', stop: c.idea, dialogue: !!c.dialogue };
      if (c.idea === 'places') v.places = +c.places;
      return v;
    },
    create: function (board, v) {
      if (!/^\d*\.?\d+$/.test(String(v.dividend))) throw new Error('Type the number as a decimal, like 1325 or 9.5.');
      if (!(v.divisor >= 1 && v.divisor <= 999 && Math.floor(v.divisor) === v.divisor)) throw new Error('Divide by a counting number from 1 to 999 (clear a decimal divisor first with the point line).');
      if (v.view === 'sharing' && v.divisor > 12) throw new Error('The sharing picture holds 12 groups at most. Turn off the sharing picture to divide by ' + v.divisor + '.');
      var p;
      try { p = LD.create(board, v); }
      catch (e) { throw new Error(String(e.message).replace(/;? ?use the written only view/, '. Turn off the sharing picture for this one')); }
      return { raw: p, steps: p.stageNames().map(function (s) { return { id: s.id, line: s.name, pause: false }; }),
        next: function () { return p.next(); }, destroy: function () { p.destroy(); } };
    },
    /* the method's moments; a stage is matched on "id name" */
    moments: function () {
      return [
        { key: 'setup', label: 'Stage setup: the problem, the bracket, the number by place, the groups', re: /^(state|copy-down|sharing-in|groups-in) / },
        { key: 'few', label: 'A place too few to share (each group gets 0)', re: /^share-\S+ (.*too few|No )|^digit-\S+ Each group gets 0 / },
        { key: 'share', label: 'How many there are to share at each place', re: /^share-/ },
        { key: 'deal', label: 'The counters dealt into the groups', re: /^deal-/ },
        { key: 'digit', label: "Each group's share written above", re: /^digit-/ },
        { key: 'left', label: 'The product and what is left', re: /^(product|left)-/ },
        { key: 'regroup', label: 'What is left seen as the next place, and carried', re: /^(regroup|carry)-/ },
        { key: 'point', label: 'The point and the 0s that let the sharing go on', re: /^(point-in|add-zero) / },
        { key: 'answer', label: 'The answer', re: /^(nothing-left|result|frame) / }
      ];
    },
    /* One moment, by place: Setting out, Thousands, Hundreds, ..., The answer (the point and a 0 go with the place they open) */
    /* Recall: the setting out, then one step for each place, then the answer */
    intro: function (c) { return problem(c) + ': how much does each of the ' + c.divisor + ' groups get?'; },
    /* Learners answer, step by step on the written division; each question comes before the stage that would show it */
    learnerSteps: function (c, component) {
      var P = component.raw.plan, d = P.d, q = [], ids = component.steps.map(function (s) { return s.id; });
      function has(id) { return ids.indexOf(id) >= 0; }
      P.steps.forEach(function (s, i) {
        var n = nm(s.place), prev = P.steps[i - 1];
        // what comes down next: what was left, seen as this place, joined by this place's own digit
        var pn = prev ? nm(prev.place) : '', bb = prev ? ['regroup-' + pn, 'carry-' + pn, 'share-' + n].filter(has)[0] : null;
        if (prev && prev.r > 0 && bb) q.push({ before: bb, key: 'bring',
          line: amount(prev.r, prev.place) + ' left' + (s.dig ? ', and ' + amount(s.dig, s.place) + ' in the number' : '') + ': how many ' + n + ' are there to share now?',
          answer: String(s.working), options: near(s.working, [s.working + 1, prev.r * 10 === s.working ? s.working + 10 : prev.r * 10, s.working - 1, s.working + 10], i + 1),
          reply: s.dig ? 'See ' + amount(prev.r, prev.place) + ' as ' + n + ', then add the ' + amount(s.dig, s.place) + '.' : 'Each ' + (ONE[prev.place] || nm(prev.place)) + ' is 10 ' + n + '.' });
        if (s.write) q.push({ before: (has('deal-' + n) ? 'deal-' : 'digit-') + n, zoneAt: 'digit-' + n, key: 'share', line: 'How many ' + n + ' does each group get?',
          answer: String(s.q), options: near(s.q, [s.q + 1, s.q - 1, s.q + 2], i + 2), reply: d + ' groups: how many each, so that fewer than ' + d + ' are left?' });
        /* review 2026-12-11: the product and what is left are asked once the quotient part is settled (the digit-<place>
           stage has named each group's share and written the digit above the bracket), before the left-<place> stage
           that writes them; they were asked before digit-<place>, mid-share ("0 tens" in the pill, no tens named) */
        if (s.q > 0 && has('left-' + n)) {
          q.push({ before: 'product-' + n, zoneAt: 'product-' + n, key: 'product', line: 'Each of the ' + d + ' groups got ' + s.q + '. What is ' + d + ' × ' + s.q + '?',
            answer: String(d * s.q), options: near(d * s.q, [d * s.q + d, d * s.q - d, d * s.q + 1], i + 3), reply: 'Multiply: ' + d + ' groups of ' + s.q + '.' });
          q.push({ before: 'left-' + n, zoneAt: 'left-' + n, key: 'left', line: 'What is ' + s.working + ' - ' + (d * s.q) + '?',
            answer: String(s.r), options: near(s.r, [s.r + 1, s.r + d, s.r - 1], i + 4), reply: 'Take ' + (d * s.q) + ' away from ' + s.working + '.' });
        }
      });
      var res = component.steps.filter(function (s) { return s.id === 'result'; })[0], m = res && res.line.match(/= (.+)\.$/);
      if (m) q.push({ before: 'result', key: 'answer', line: 'So what is ' + problem(c) + '?', answer: m[1], options: TP.options(m[1], [TP.shift(m[1], 1), TP.shift(m[1], -1), TP.shift(m[1], 2)], 3), reply: 'Read the answer digits along the top, with the point where it was written.' });
      return q;
    },
    byLearner: function () {
      return [
        { key: 'share', label: 'How many each group gets, place by place' },
        { key: 'product', label: 'The product (4 × 3)' },
        { key: 'left', label: 'What is left (13 - 12)' },
        { key: 'bring', label: 'What comes down next (1 hundred left and 2 tens is 12 tens)' },
        { key: 'answer', label: 'The answer' }
      ];
    },
    plain: function (c) { return 'Long division approach 2, ' + problem(c) + ', ' + (c.idea === 'end' ? 'until nothing is left' : c.idea === 'places' ? 'to ' + c.places + ' places' : 'until it repeats') + (c.sharing ? ', with the sharing picture' : ', written only') + '.'; }
  });
})();

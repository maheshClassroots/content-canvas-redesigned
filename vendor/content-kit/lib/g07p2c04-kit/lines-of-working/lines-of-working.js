/* lines-of-working.js - C2 with B3, B4, B10 and B12 of the G07P2C04 chapter kit (kit-needs.v1). Copy law: hyphens only.

   A Content Canvas entry (DJ, 2026-11-27: bring the Canvas pieces this chapter uses into its kit, "as it is"). The board
   is Content Canvas's own `working` component, mounted with ContentCanvas.createComponent and played one step per stage
   with interact('step', {id, ops}). What this file adds is the chapter's part: it writes the working script for any
   numbers, by the one method each idea has (D211), so every journey writes it the same way.

   It speaks the kit's language (DJ's review rounds 3 and 4, k19-k38):
   - the point hops the point line's way (G7Kit.workingRow from point-line.js: digits in their slots, the point below on
     a dotted path, faint zeros, the landing pop, idle zeros leave): never Canvas's own hop (k37, k38);
   - every line that changes the numbers carries its reason in brackets, as Canvas label tokens that travel with the
     line (G7Kit.reason, k29);
   - a merge never shows the old and the new at once (G7Kit.calm, k28, k34); a new form is copied down first, then
     changed in place (k31);
   - earlier lines are drawn smaller so the line being worked stands out (G7Kit.history, k28; setting `history`).
   Loads after point-line.js (its hop) and point-line.css.

   Four routes:
   - count places (B3, ST2J2): the digits after each point are coloured and counted, the numbers multiplied as whole
     numbers, then the point hops back that many places;
   - fraction route (B4, ST2J1): each decimal becomes one fraction over 10, 100, 1000; tops multiply, bottoms multiply;
     back to a decimal by the hop;
   - pair 2s and 5s (B10, ST3J1, ST4J1): the bottom opens into primes, each 2 is underlined with a 5 (a 10); only 2s and
     5s: it ends; any other prime shakes and stays: it never ends;
   - estimate (B12, ST2J2, ST3J3, ST4J2): each number rounded, the rough answer beside the exact one as its check. */
(function (w) {
  'use strict';
  var K = w.G7Kit, D = K.dec, N = K.num, R = K.reason;
  var HUES = ['teal', 'orange', 'pink', 'grape', 'azure'];   // Canvas 2026-12-11: gold never names a group; orange takes its place
  var ROUTES = ['count places', 'count places variant', 'fraction route', 'pair 2s and 5s', 'estimate'];
  var notPair = function (v) { return v.route !== 'pair 2s and 5s'; };
  /* review: only the estimate is still Content Canvas's working; history and reasons apply to it alone (the other routes
     play on the point line's board, where a line changes where it stands and nothing is shrunk or bracketed) */
  var onCanvas = function (v) { return v.route === 'estimate'; };
  var WANT = [];                                                   // the lines the creator wants reasons on (set per script)
  function on(id) { return WANT.indexOf(id) >= 0; }
  function tail(id, p, text) { return on(id) ? ' ' + R(p, text).spec : ''; }

  var params = {
    route: { type: 'enum', values: ROUTES, default: 'count places', label: 'the method (one per idea: B3, B4, B10, B12)' },
    first: { type: 'decimal', positive: true, default: '0.4', label: 'the first number', when: notPair },
    second: { type: 'decimal', positive: true, default: '0.03', label: 'the second number', when: notPair },
    operation: { type: 'enum', values: ['×', '÷'], default: '×', label: 'the operation', when: function (v) { return v.route === 'estimate'; } },
    roundFirst: { type: 'string', maxLength: 10, default: '', label: 'the first number rounded (blank: to one significant figure)', when: function (v) { return v.route === 'estimate'; } },
    roundSecond: { type: 'string', maxLength: 10, default: '', label: 'the second number rounded (blank: to one significant figure)', when: function (v) { return v.route === 'estimate'; } },
    numerator: { type: 'integer', min: 1, max: 9999, default: 7, label: 'the top of the fraction', when: function (v) { return !notPair(v); } },
    denominator: { type: 'integer', min: 2, max: 9999, default: 20, label: 'the bottom of the fraction', when: function (v) { return !notPair(v); } },
    history: { type: 'enum', values: ['smaller', 'muted only'], default: 'smaller', label: 'earlier lines: drawn smaller so the line being worked stands out, or only muted (Content Canvas)', when: onCanvas },
    /* k39 (DJ): a reason in brackets is the creator's call, line by line, never on every line */
    reasons: { type: 'string', maxLength: 120, default: '', label: 'lines that show their reason in brackets, split by spaces: round exact (blank: none)', when: onCanvas }
  };

  /* ---- token specs ("a0=0 ap=~. a2=~4": id=text, ~ sits tight to the one before) ---- */
  function spec(s, p) {
    var out = [], ids = [], after = [], seen = false;
    String(s).split('').forEach(function (ch, i) {
      var id = ch === '.' ? p + 'p' : p + i;
      out.push(id + '=' + (i ? '~' : '') + ch); ids.push(id);
      if (ch === '.') seen = true; else if (seen) after.push(id);
    });
    return { spec: out.join(' '), ids: ids, after: after };
  }
  function digitsOnly(s) { return String(BigInt(String(s).replace('.', ''))); }    // 0.03 -> 3, 5.8 -> 58
  function pow10(k) { return '1' + '0'.repeat(k); }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function primes(n) { var out = [], p = 2; while (n > 1) { while (n % p === 0) { out.push(p); n /= p; } p += 1; } return out; }
  function oneSig(s) {
    var x = Number(s); if (!(x > 0)) return s;
    var e = Math.floor(Math.log10(x)), m = Math.round(x / Math.pow(10, e));
    return D.norm(String(+(m * Math.pow(10, e)).toPrecision(12)));
  }
  /* a line copied down loses the reason of the line above (copyDown copies every token) and gets its own */
  function swapReason(old, nu) { var ops = []; if (old) ops.push(['remove', old.ids]); if (nu) ops.push(['insert', nu.spec, {}]); return ops; }
  /* the point line's hop, as stages: the answer's digits with the point, each hop, the landing, the tidy, the frame */
  function rowSteps(digits, P, ans, why) {
    var row = { digits: digits, P: P, why: why }, out = [
      { id: 'point-in', name: 'the whole-number answer, the point at its end: ' + digits + '.', row: row, act: 'rowIn', pause: true }];
    for (var k = 1; k <= P; k += 1) out.push({ id: 'hop-' + k, name: 'hop ' + k + ': the point moves one place left, under the digits', row: row, act: 'hop', k: k });
    out.push({ id: 'land', name: 'the point lands', row: row, act: 'land' },
      { id: 'tidy', name: 'zeros and a point that do nothing leave', row: row, act: 'tidy' },
      { id: 'answer', name: 'the answer: ' + ans, row: row, act: 'frame' });
    return out;
  }

  /* ---- the four scripts: [{ id, name, ops | row, pause }] and the Canvas variant each plays on ---- */
  function countPlaces(a, b) {
    var pa = N.places(a), pb = N.places(b), P = pa + pb, A = digitsOnly(a), B = digitsOnly(b), prod = D.mul(A, B);
    var sa = spec(a, 'a'), sb = spec(b, 'b'), steps = [];
    /* k19, k21: written digit by digit from the start, so nothing morphs into itself */
    steps.push({ id: 'write', name: 'the multiplication is written: ' + a + ' × ' + b, ops: [['newline', sa.spec + ' m=× ' + sb.spec]] });
    var c = [];
    if (pa) c.push(['tint', sa.after, 'orange'], ['countBadge', sa.after]);   // Canvas 2026-12-11: a group's hue is never gold (was gold)
    if (pb) c.push(['tint', sb.after, 'teal'], ['countBadge', sb.after]);
    if (on('count-places')) c.push(['insert', R('rc', pa + ' + ' + pb + ' = ' + P + (P === 1 ? ' place' : ' places')).spec, {}]);
    steps.push({ id: 'count-places', name: 'the digits after each point are counted: ' + pa + ' + ' + pb + ' = ' + P, ops: c, pause: true });
    steps.push({ id: 'whole-numbers', name: 'multiplied without the points: ' + A + ' × ' + B + ' = ' + prod,
      ops: [['newline', 'c=' + A + ' x=× d=' + B + ' e== q=' + prod + tail('whole-numbers', 'rw', 'without the points')]] });
    var ans = D.mul(a, b);
    return { variant: 'equation', steps: steps.concat(rowSteps(prod, P, ans, on('point-in') ? P + (P === 1 ? ' place' : ' places') + ' back' : null)), answer: ans };
  }
  function fractionRoute(a, b) {
    var pa = N.places(a), pb = N.places(b), A = digitsOnly(a), B = digitsOnly(b), prod = D.mul(A, B), P = pa + pb;
    var r1 = R('r1', 'each as one fraction'), r2 = R('r2', 'tops ×, bottoms ×'), r3 = R('r3', 'multiplied'), shown = [];
    function drop() { var ids = []; shown.forEach(function (r) { ids = ids.concat(r.ids); }); shown = []; return ids.length ? [['remove', ids]] : []; }
    function add(id, r) { if (!on(id)) return []; shown.push(r); return [['insert', r.spec, {}]]; }
    var steps = [{ id: 'write', name: 'the multiplication is written: ' + a + ' × ' + b, ops: [['newline', 'a=' + a + ' m=× b=' + b]] }];
    /* k31: copied down first, then changed in place (the merge calm: the old has gone before the new comes) */
    var f = [['copyDown']].concat(K.merge(['a'], 'fa=[ na=' + A + ' / da=' + pow10(pa) + ' ]'));
    if (pb) f = f.concat(K.merge(['b'], 'fb=[ nb=' + B + ' / db=' + pow10(pb) + ' ]'));
    f = f.concat(add('as-fractions', r1));
    steps.push({ id: 'as-fractions', name: 'each decimal as one fraction: ' + A + '/' + pow10(pa) + (pb ? ' × ' + B + '/' + pow10(pb) : ' × ' + b), ops: f });
    steps.push({ id: 'tops-and-bottoms', name: 'tops together, bottoms together',
      ops: [['copyDown']].concat(drop(), [pb ? ['joinFrac', 'fa', 'm', 'fb', { ids: ['x1', 'x2'] }] : ['joinFrac', 'fa', 'm', 'b', { ids: ['x1'] }]], add('tops-and-bottoms', r2)) });
    var mm = [['copyDown']].concat(drop(), K.merge(['na', 'x1', pb ? 'nb' : 'b'], 'n=' + prod));
    if (pb) mm = mm.concat(K.merge(['da', 'x2', 'db'], 'd=' + pow10(P)));
    mm = mm.concat(add('multiply', r3));
    steps.push({ id: 'multiply', name: 'tops multiply, bottoms multiply: ' + prod + '/' + pow10(P), ops: mm, pause: true });
    var ans = D.mul(a, b);
    return { variant: 'expression', steps: steps.concat(rowSteps(prod, P, ans, on('point-in') ? 'over ' + pow10(P) + ': ' + P + (P === 1 ? ' place' : ' places') + ' back' : null)), answer: ans };
  }
  function pairTwosFives(n, d) {
    var ps = primes(d), twos = ps.filter(function (p) { return p === 2; }), fives = ps.filter(function (p) { return p === 5; });
    var others = ps.filter(function (p) { return p !== 2 && p !== 5; }), k = Math.min(twos.length, fives.length);
    var order = [], i;
    for (i = 0; i < k; i += 1) order.push(2, 5);
    order = order.concat(twos.slice(k), fives.slice(k), others);
    var parts = order.map(function (p, j) { return (j ? 'qx' + j + '=× ' : '') + 'q' + j + '=' + p; }).join(' ');
    var steps = [{ id: 'write', name: 'the fraction: ' + n + '/' + d, ops: [['newline', 'f=[ n=' + n + ' / d=' + d + ' ]']] }];
    steps.push({ id: 'primes', name: 'the bottom opens into primes: ' + order.join(' × '), ops: [['copyDown'], ['splitOpen', 'd', parts]].concat(on('primes') ? [['insert', R('rp', 'the bottom in primes').spec, {}]] : []), pause: true });
    var pr = [];
    for (i = 0; i < k; i += 1) pr.push(['tint', ['q' + 2 * i, 'q' + (2 * i + 1)], HUES[i % 5]], ['underline', ['q' + 2 * i, 'q' + (2 * i + 1)], HUES[i % 5]]);
    var ends = !others.length;
    if (k) steps.push({ id: 'pair', name: 'each 2 pairs with a 5 to make a 10: ' + k + (k === 1 ? ' pair' : ' pairs'), ops: pr });
    var oi = order.map(function (p, j) { return p !== 2 && p !== 5 ? 'q' + j : null; }).filter(Boolean);
    if (ends) {
      var m = Math.max(twos.length, fives.length), mult = Math.pow(10, m) / d, top = String(n * mult), dec = D.div(String(n), String(d));
      steps.push({ id: 'verdict', name: 'only 2s and 5s: it ends', ops: [['insert', R('rv', 'only 2s and 5s: it ends').spec, {}]] });
      steps.push({ id: 'as-tenths', name: 'made over ' + pow10(m) + ': ' + top + '/' + pow10(m), ops: [['newline', 'g=[ gn=' + top + ' / gd=' + pow10(m) + ' ]' + tail('as-tenths', 'rt', '× ' + mult + '/' + mult)]] });
      steps.push({ id: 'decimal', name: 'the decimal: ' + dec, ops: [['newline', 'v=' + dec + tail('decimal', 'rd', 'over ' + pow10(m))], ['answerFrame', ['v']]] });
      return { variant: 'expression', steps: steps, answer: dec };
    }
    steps.push({ id: 'verdict', name: 'a ' + others[0] + ' never pairs into a 10: it never ends', ops: [['shake', oi], ['insert', R('rv', 'a ' + others[0] + ' never pairs: it never ends').spec, {}]] });
    return { variant: 'expression', steps: steps, answer: 'never ends' };
  }
  function estimate(a, b, op, ra, rb) {
    var exact = op === '×' ? D.mul(a, b) : D.div(a, b), rough = op === '×' ? D.mul(ra, rb) : D.div(ra, rb);
    var steps = [{ id: 'write', name: 'the problem: ' + a + ' ' + op + ' ' + b, ops: [['newline', 'a=' + a + ' m=' + op + ' b=' + b]] }];
    steps.push({ id: 'round', name: 'each number rounded: about ' + ra + ' ' + op + ' ' + rb + ' = ' + rough, ops: [['newline', 'ra=' + ra + ' rm=' + op + ' rb=' + rb + ' re=≈ rr=' + rough + tail('round', 'rr', 'each rounded')]], pause: true });
    steps.push({ id: 'exact', name: 'the exact answer, ' + exact + ', sits near ' + rough + ': the point is in the right place', ops: [['newline', 'xa=' + a + ' xm=' + op + ' xb=' + b + ' xe== xr=' + exact + tail('exact', 'rx', 'near ' + rough)], ['tint', ['rr', 'xr'], 'gold'], ['answerFrame', ['xr']]] });
    return { variant: 'equation', steps: steps, answer: exact };
  }

  function script(v) {
    WANT = String(v.reasons || '').split(/[\s,]+/).filter(Boolean);
    if (v.route === 'pair 2s and 5s') {
      if (gcd(v.numerator, v.denominator) !== 1) throw Error('lines-of-working: ' + v.numerator + '/' + v.denominator + ' is not in its lowest terms; the 2s-and-5s test reads the bottom of a fraction in lowest terms');
      return pairTwosFives(v.numerator, v.denominator);
    }
    var a = D.norm(v.first), b = D.norm(v.second);
    if (v.route === 'count places' || v.route === 'count places variant') return countPlaces(a, b);
    if (v.route === 'fraction route') {
      if (!N.places(a) && !N.places(b)) throw Error('lines-of-working: the fraction route needs at least one decimal (both numbers are whole)');
      return fractionRoute(a, b);
    }
    var ra = String(v.roundFirst).trim() || oneSig(a), rb = String(v.roundSecond).trim() || oneSig(b);
    if (!/^\d+(\.\d+)?$/.test(ra) || !/^\d+(\.\d+)?$/.test(rb)) throw Error('lines-of-working: a rounded number is digits with at most one point');
    if (v.operation === '÷' && (D.div(a, b) === null || D.div(ra, rb) === null)) throw Error('lines-of-working: ' + a + ' ÷ ' + b + ' (or its estimate) does not end within 8 places; choose numbers that divide exactly, or round to friendlier ones');
    return estimate(a, b, v.operation, ra, rb);
  }
  /* review: 2s and 5s on the board: the bottom, once every left-over prime has its partner, must fit (at most 8 primes) */
  function pairFits(v) {
    var bp = primes(v.denominator), b2 = bp.filter(function (p) { return p === 2; }).length, b5 = bp.filter(function (p) { return p === 5; }).length;
    var shown = bp.filter(function (p) { return p !== 2 && p !== 5; }).length ? bp.length : 2 * Math.max(b2, b5);
    if (shown > 8) throw Error('lines-of-working: the bottom of ' + v.numerator + '/' + v.denominator + ' needs ' + shown + ' primes; the board fits 8 (at most 4 pairs of 2 and 5)');
  }
  function validate(v) {
    if (!K.workingRow) throw Error('lines-of-working: load point-line.js first (its hop is the one this entry uses)');
    script(v);
    if (v.route === 'pair 2s and 5s') pairFits(v);
  }

  function create(host, v, api) {
    /* v4 redesign (Mahesh, 2026-12-04): count places is played on the point line's board, in its language: the digits
       come down without their points and are multiplied on the operation's surface, only the product stays, the places
       are counted with pills on the problem line, the pills come down over the product and the point hops one place per
       pill, the answer goes up into the "?" (point-line.js, mode count-places). The other routes are Canvas's working. */
    if (v.route === 'count places' || v.route === 'count places variant') {
      /* round 14: the variant counts each number's places on its own, the sum a text pill that comes down as the hops */
      return K.pieces['point-line'].create(host, { mode: 'count-places', first: D.norm(v.first), second: D.norm(v.second), variant: v.route === 'count places variant' }, api);
    }
    /* v4 redesign 3 (Mahesh, 2026-12-04): 2s and 5s on the same board, the line changing where it stands (mode pair-25) */
    if (v.route === 'pair 2s and 5s') {
      if (gcd(v.numerator, v.denominator) !== 1) throw Error('lines-of-working: ' + v.numerator + '/' + v.denominator + ' is not in its lowest terms');
      pairFits(v);
      return K.pieces['point-line'].create(host, { mode: 'pair-25', numerator: v.numerator, denominator: v.denominator }, api);
    }
    /* v4 redesign 2 (Mahesh, 2026-12-04): the fraction route on the same board (point-line.js, mode fraction-route) */
    if (v.route === 'fraction route') {
      if (!N.places(D.norm(v.first)) && !N.places(D.norm(v.second))) throw Error('lines-of-working: the fraction route needs at least one decimal (both numbers are whole)');
      return K.pieces['point-line'].create(host, { mode: 'fraction-route', first: D.norm(v.first), second: D.norm(v.second) }, api);
    }
    var S = script(v);                                              // Canvas's working takes the kit's board area as it is
    K.calm(host);                                                   // before the mount: Canvas reads it once (k39)
    var cmp = api.CC.createComponent(host, { type: 'working', variant: S.variant, values: { layout: 'lines' } });
    var rows = {}, smaller = v.history !== 'muted only';
    function rowOf(st) { var k = st.row.digits + '/' + st.row.P; return rows[k] || (rows[k] = K.workingRow(host, api, cmp, 'pr', st.row.digits, st.row.P, st.row.why)); }
    return { stages: S.steps.map(function (st) {
      return { id: st.id, name: st.name, pause: !!st.pause, run: function () {
        if (!st.row) return K.step(host, cmp, st.id, st.ops, smaller);   // a new line: the old one shrinks with its copy, then the change (k39)
        if (st.act === 'rowIn') return K.alongside(host, function () { return rowOf(st).rowIn(); }, smaller);
        return st.act === 'hop' ? rowOf(st).hop(st.k) : rowOf(st)[st.act]();
      } };
    }) };
  }

  K.define('lines-of-working', {
    title: 'Lines of working (Content Canvas): count places, the fraction route, 2s and 5s, the estimate',
    what: 'Content Canvas\'s own working, scripted for this chapter, in the kit\'s language: each line\'s reason in brackets, the point hopped the point line\'s way, earlier lines smaller. Count places (on the point line\'s board): the digits come down without their points and are multiplied, only the product stays, the places are counted with pills on the problem line, the pills come down over the product and the point hops one place per pill, the answer goes up into the problem line. Fraction route (on the same board): each decimal as one fraction, its zeros typed as its decimal digits light, the bars join and tops and bottoms multiply, the top is copied to the right and the zeros of the bottom counted, the point hops one place per zero. 2s and 5s (on the same board): the bottom in primes, each 2 paired with a 5 and underlined, the verdict as a text pill; the line itself becomes a fraction over 10, 100 ... (a left-over prime gets its partner, each pair closes into 10) and the point hops to the decimal; any other prime never pairs, so the decimal never ends. Estimate: round each number, the rough answer beside the exact one.',
    params: params,
    validate: validate,
    presets: [
      { label: 'ST2J2 m1: 0.4 × 0.03, count places (Canvas\'s own example)', values: { route: 'count places', first: '0.4', second: '0.03' } },
      { label: 'ST2J2 m1: 5.8 × 1.24, count places', values: { route: 'count places', first: '5.8', second: '1.24' } },
      { label: 'ST2J2 m3: 1.65 × 3, count places', values: { route: 'count places', first: '1.65', second: '3' } },
      { label: 'ST2J2: 0.25 × 0.8 = 0.2, count places', values: { route: 'count places', first: '0.25', second: '0.8' } },
      { label: 'ST2J2 m1: 0.4 × 0.03, count places variant (each counted on its own, the sum as hops)', values: { route: 'count places variant', first: '0.4', second: '0.03' } },
      { label: 'ST2J2 m1: 5.8 × 1.24, count places variant', values: { route: 'count places variant', first: '5.8', second: '1.24' } },
      { label: 'ST2J1: 0.25 × 0.8, fraction route', values: { route: 'fraction route', first: '0.25', second: '0.8' } },
      { label: 'ST2J1: 5.8 × 1.24, fraction route', values: { route: 'fraction route', first: '5.8', second: '1.24' } },
      { label: 'ST2J1: 0.25 × 8, fraction route', values: { route: 'fraction route', first: '0.25', second: '8' } },
      { label: 'ST3J1: 7/20, 2s and 5s (ends)', values: { route: 'pair 2s and 5s', numerator: 7, denominator: 20 } },
      { label: 'ST3J1: 3/8, 2s and 5s (only 2s: ends)', values: { route: 'pair 2s and 5s', numerator: 3, denominator: 8 } },
      { label: 'ST4J1 m8: 1/7, 2s and 5s (never ends)', values: { route: 'pair 2s and 5s', numerator: 1, denominator: 7 } },
      { label: 'ST4J1 m8: 5/12, 2s and 5s (a 3: never ends)', values: { route: 'pair 2s and 5s', numerator: 5, denominator: 12 } },
      { label: 'ST2J2 m3: 1.65 × 3, estimate (about 1.5 × 3)', values: { route: 'estimate', first: '1.65', second: '3', operation: '×', roundFirst: '1.5', roundSecond: '3' } },
      { label: 'ST3J3 m2: 46.8 ÷ 13, estimate', values: { route: 'estimate', first: '46.8', second: '13', operation: '÷', roundFirst: '50', roundSecond: '10' } }
    ],
    create: create
  });
})(window);

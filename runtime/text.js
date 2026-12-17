// Notation (check:notation). Real minus U+2212, real times U+00D7, no bare point.
//
// Decisions (kept simple, also in mcp/README.md):
// - A hyphen is a minus when it comes before a digit (spaces allowed between)
//   and sits at the start, after a space, after an operator (+ - = < > U+00D7 /),
//   or after an open paren. So "-3", "5 - 2", "(-4)", "= -1" are minus signs.
// - A hyphen inside a word ("three-quarters", "x-axis") is never touched.
// - A hyphen between two digits with no spaces ("7-3"): in maths text it is a minus.
//   In prose it is a minus only when the same text has "=" (an equation);
//   otherwise it is left alone, since it may be a range ("pages 2-4").
// - "x", "X" or "*" between two numbers is times: "3 x 4", "3x4", "3*4".
// - A point with no digit before it ("0.5" written ".5") gets a leading 0.

export const MINUS = '−';
export const TIMES = '×';

const RULES = [
  { id: 'minus', want: MINUS, message: 'Use the minus sign U+2212, not a hyphen',
    re: /(^|[\s+\-=<>×/(−])-(?=\s*\d)/g, fix: (m, pre) => pre + MINUS },
  { id: 'minus-between', want: MINUS, message: 'Use the minus sign U+2212 between numbers',
    re: /(\d)-(?=\d)/g, fix: (m, d) => d + MINUS, when: (s, maths) => maths || s.includes('=') },
  { id: 'times', want: TIMES, message: 'Use the times sign U+00D7, not the letter x or *',
    re: /(\d\s*)[xX*](?=\s*\d)/g, fix: (m, pre) => pre + TIMES },
  { id: 'star', want: TIMES, message: 'No "*" in maths text; use U+00D7 for times',
    re: /()\*/g, fix: null, onlyMaths: true },
  { id: 'bare-point', want: '0.', message: 'Write a 0 before a bare point: 0.5, not .5',
    re: /(^|[^\w.])\.(?=\d)/g, fix: (m, pre) => pre + '0.' },
];

function applies(rule, s, maths) {
  if (rule.onlyMaths && !maths) return false;
  return !rule.when || rule.when(s, maths);
}

/** notate(str, { maths }) -> the string with real notation. */
export function notate(str, { maths = true } = {}) {
  if (typeof str !== 'string') return str;
  let s = str;
  for (const r of RULES) {
    if (!r.fix || !applies(r, s, maths)) continue;
    // Run twice so overlapping matches ("1-2-3") are all caught.
    s = s.replace(r.re, r.fix).replace(r.re, r.fix);
  }
  return s;
}

/** notationErrors(str, { maths }) -> [{ rule, at, found, message, fixed }]. Empty when clean. */
export function notationErrors(str, { maths = false } = {}) {
  if (typeof str !== 'string') return [];
  const out = [];
  for (const r of RULES) {
    if (!applies(r, str, maths)) continue;
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(str))) {
      const at = m.index + (m[1] || '').length;
      if (r.id === 'star' && out.some((e) => e.at === at)) continue;
      out.push({ rule: r.id, at, found: str[at], message: r.message });
      if (m[0].length === 0) r.re.lastIndex++;
    }
  }
  const fixed = notate(str, { maths });
  return out.sort((a, b) => a.at - b.at).map((e) => ({ ...e, fixed }));
}

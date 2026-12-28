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

// Stacked fractions: "3/4", and an expression over an expression when each side longer than a number is in brackets:
// "(1 × 1)/(4 × 3)", "(2 × 6)/3". A "?" may stand on either side ("?/12"). The brackets are not drawn.
const SIDE = '\\d+(?:~\\d*)?|\\?|\\([^()]+\\)';
const STACK = new RegExp(`(^|[^\\w/.)])(${SIDE})/(${SIDE})(?![\\w/(]|\\.\\d)`, 'g');
const open = (s) => s.replace(/^\(|\)$/g, '');
/** stacks(str) -> the string in pieces: "words" | { top, bottom } */
export function stacks(str) {
  const s = String(str ?? ''), out = [];
  let at = 0, m;
  STACK.lastIndex = 0;
  while ((m = STACK.exec(s))) {
    const start = m.index + m[1].length;
    if (start > at) out.push(s.slice(at, start));
    out.push({ top: open(m[2]), bottom: open(m[3]) });
    at = STACK.lastIndex = m.index + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}

/** readMaths(node) -> what a drawn node says, a stacked fraction written back as "a/b" */
const side = (n) => { const s = n.textContent.trim(); return /^\d+$/.test(s) ? s : `(${s})`; };
export const readMaths = (n) => [...n.childNodes].map((k) => (k.nodeType === 3 ? k.textContent : k.classList && k.classList.contains('ccr-frac') ? `${side(k.children[0])}/${side(k.children[2])}` : readMaths(k))).join('').trim();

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

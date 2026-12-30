// The tiny rule language (architecture §6). Safe: no eval, no Function.
// Grammar: numbers, strings, names (a.b allowed), true/false/null,
// + - * / %, < <= > >= == !=, && || !, parentheses,
// and the calls len(x), sum(x), min(a, b), max(a, b), int(x), each(list, 'field') (min and max also take a list).

const FUNCS = {
  len: (x) => (x == null ? 0 : x.length ?? 0),
  sum: (x) => (Array.isArray(x) ? x.reduce((a, b) => a + Number(b), 0) : Number(x)),
  min: (...a) => Math.min(...a.flat()),
  max: (...a) => Math.max(...a.flat()),
  each: (x, k) => (Array.isArray(x) ? x.map((o) => (o && typeof o === 'object' ? Number(o[k]) : NaN)) : []),
  int: (x) => Math.trunc(Number(x)),
};
const OPS = ['<=', '>=', '==', '!=', '&&', '||', '<', '>', '+', '-', '*', '/', '%', '!', '(', ')', ','];

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^[0-9]*\.?[0-9]+(e[+-]?[0-9]+)?/i.exec(src.slice(i));
      out.push({ t: 'num', v: Number(m[0]), at: i }); i += m[0].length; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; s += src[j++]; }
      if (j >= src.length) throw new Error(`expr: string not closed at ${i}`);
      out.push({ t: 'str', v: s, at: i }); i = j + 1; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/.exec(src.slice(i));
      out.push({ t: 'name', v: m[0], at: i }); i += m[0].length; continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new Error(`expr: unexpected "${c}" at ${i}`);
    out.push({ t: 'op', v: op, at: i }); i += op.length;
  }
  return out;
}

// Recursive descent: or > and > eq > cmp > add > mul > unary > primary.
function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (...vs) => peek() && peek().t === 'op' && vs.includes(peek().v);
  const expectOp = (v) => {
    if (!isOp(v)) throw new Error(`expr: expected "${v}" at ${peek() ? peek().at : 'end'}`);
    p++;
  };
  const bin = (next, ops) => () => {
    let left = next();
    while (isOp(...ops)) { const op = toks[p++].v; left = { k: 'bin', op, a: left, b: next() }; }
    return left;
  };
  const primary = () => {
    const tk = toks[p++];
    if (!tk) throw new Error('expr: unexpected end');
    if (tk.t === 'num' || tk.t === 'str') return { k: 'lit', v: tk.v };
    if (tk.t === 'op' && tk.v === '(') { const e = or(); expectOp(')'); return e; }
    if (tk.t === 'name') {
      if (tk.v === 'true') return { k: 'lit', v: true };
      if (tk.v === 'false') return { k: 'lit', v: false };
      if (tk.v === 'null') return { k: 'lit', v: null };
      if (isOp('(')) {
        if (!FUNCS[tk.v]) throw new Error(`expr: unknown function "${tk.v}"`);
        p++;
        const args = [];
        if (!isOp(')')) { args.push(or()); while (isOp(',')) { p++; args.push(or()); } }
        expectOp(')');
        return { k: 'call', f: tk.v, args };
      }
      return { k: 'ref', name: tk.v };
    }
    throw new Error(`expr: unexpected "${tk.v}" at ${tk.at}`);
  };
  const unary = () => {
    if (isOp('!', '-')) { const op = toks[p++].v; return { k: 'un', op, a: unary() }; }
    return primary();
  };
  const mul = bin(unary, ['*', '/', '%']);
  const add = bin(mul, ['+', '-']);
  const cmp = bin(add, ['<', '<=', '>', '>=']);
  const eq = bin(cmp, ['==', '!=']);
  const and = bin(eq, ['&&']);
  const or = bin(and, ['||']);
  const ast = or();
  if (p < toks.length) throw new Error(`expr: unexpected "${toks[p].v}" at ${toks[p].at}`);
  return ast;
}

function lookup(scope, name) {
  let v = scope;
  for (const k of name.split('.')) {
    if (v == null || !Object.prototype.hasOwnProperty.call(v, k)) return undefined;
    v = v[k];
  }
  return v;
}

function run(n, scope) {
  switch (n.k) {
    case 'lit': return n.v;
    case 'ref': return lookup(scope, n.name);
    case 'call': return FUNCS[n.f](...n.args.map((a) => run(a, scope)));
    case 'un': { const a = run(n.a, scope); return n.op === '!' ? !a : -a; }
    case 'bin': {
      if (n.op === '&&') return run(n.a, scope) && run(n.b, scope);
      if (n.op === '||') return run(n.a, scope) || run(n.b, scope);
      const a = run(n.a, scope), b = run(n.b, scope);
      switch (n.op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b;
        case '/': return a / b; case '%': return a % b;
        case '<': return a < b; case '<=': return a <= b; case '>': return a > b; case '>=': return a >= b;
        case '==': return a === b; case '!=': return a !== b;
      }
    }
  }
  throw new Error('expr: bad node');
}

/** compile(src) -> (scope) => value. Throws on a syntax error. */
export function compile(src) {
  const ast = parse(String(src));
  return (scope = {}) => run(ast, scope);
}

/** loosen(src, k) -> compile(src) with every upper limit k times higher: x <= 24 is read as x <= 24 * k. Only a number
 *  written on the right of < or <= is a limit; what must hold as it stands (>=, ==, a comparison of two names) is kept. */
export function loosen(src, k) {
  const wide = (n) => {
    const m = { ...n };
    if (n.a) m.a = wide(n.a);
    if (n.b) m.b = wide(n.b);
    if (n.args) m.args = n.args.map(wide);
    if (n.k === 'bin' && (n.op === '<' || n.op === '<=') && n.b.k === 'lit' && typeof n.b.v === 'number' && n.b.v > 0) m.b = { k: 'lit', v: n.b.v * k };
    return m;
  };
  const ast = wide(parse(String(src)));
  return (scope = {}) => run(ast, scope);
}

/** refs(src) -> the names the expression reads, in first-use order. */
export function refs(src) {
  const out = [];
  const walk = (n) => {
    if (n.k === 'ref' && !out.includes(n.name)) out.push(n.name);
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
    if (n.args) n.args.forEach(walk);
  };
  walk(parse(String(src)));
  return out;
}

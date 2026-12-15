// A small, strict parser for what students type: numbers, fractions, mixed
// numbers, variables, + - * / ^, parentheses, implicit multiplication, sqrt and pi.
import { Q } from './rational';

export type Node =
  | { t: 'num'; v: Q; lit: string }
  | { t: 'var'; name: string }
  | { t: 'add'; a: Node; b: Node }
  | { t: 'sub'; a: Node; b: Node }
  | { t: 'mul'; a: Node; b: Node; implicit?: boolean }
  | { t: 'div'; a: Node; b: Node }
  | { t: 'pow'; a: Node; b: Node }
  | { t: 'neg'; a: Node }
  | { t: 'sqrt'; a: Node }
  | { t: 'paren'; a: Node };

/** Normalize unicode and common ways kids type math. */
export function normalize(raw: string): string {
  let s = raw
    .replace(/[−–—]/g, '-') // minus signs and dashes
    .replace(/[×·∙✕⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/≤|=</g, '<=')
    .replace(/≥|=>/g, '>=')
    .replace(/\s*\btimes(?=\s|\d|\(|$)\s*/gi, '*') // "3 times 10^4"
    .replace(/\s+/g, ' ')
    .trim();
  // "x" used as a times sign between two numbers: 3 x 10^4 -> 3*10^4
  s = s.replace(/(\d)\s*x\s*(\d)/g, '$1*$2');
  return s;
}

type Tok = { k: 'num' | 'id' | 'op' | 'lp' | 'rp'; s: string };

function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const lit = s.slice(i, j);
      if (!/^(\d+\.?\d*|\.\d+)$/.test(lit)) throw new Error('Bad number ' + lit);
      out.push({ k: 'num', s: lit });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      // sqrt and pi are words; any other letter is a single-letter variable
      if (s.startsWith('sqrt', i)) {
        out.push({ k: 'id', s: 'sqrt' });
        i += 4;
      } else if (s.startsWith('pi', i)) {
        out.push({ k: 'id', s: 'pi' });
        i += 2;
      } else {
        out.push({ k: 'id', s: c });
        i++;
      }
      continue;
    }
    if ('+-*/^'.includes(c)) {
      out.push({ k: 'op', s: c });
      i++;
      continue;
    }
    if (c === '(' || c === '[') {
      out.push({ k: 'lp', s: '(' });
      i++;
      continue;
    }
    if (c === ')' || c === ']') {
      out.push({ k: 'rp', s: ')' });
      i++;
      continue;
    }
    throw new Error('Unexpected character ' + c);
  }
  return out;
}

/**
 * Grammar:
 *   expr   := term (('+'|'-') term)*
 *   term   := unary (('*'|'/') unary | implicit-unary)*
 *   unary  := '-' unary | '+' unary | power
 *   power  := atom ('^' unary)?
 *   atom   := num | id | sqrt atom | '(' expr ')'
 */
export function parse(input: string): Node {
  const raw = normalize(input);
  // mixed numbers like "2 3/4" -> (2+3/4); "-2 3/4" -> -(2+3/4)
  const mixed = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(raw);
  if (mixed) {
    const v = new Q(Number(mixed[2]) * Number(mixed[4]) + Number(mixed[3]), Number(mixed[4]));
    const node: Node = { t: 'num', v: mixed[1] ? v.neg() : v, lit: raw };
    return node;
  }
  const toks = tokenize(raw);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];

  function expr(): Node {
    let a = term();
    while (peek() && peek().k === 'op' && (peek().s === '+' || peek().s === '-')) {
      const op = next().s;
      const b = term();
      a = op === '+' ? { t: 'add', a, b } : { t: 'sub', a, b };
    }
    return a;
  }
  function startsAtom(t: Tok | undefined) {
    return !!t && (t.k === 'num' || t.k === 'id' || t.k === 'lp');
  }
  function term(): Node {
    let a = unary();
    for (;;) {
      const t = peek();
      if (t && t.k === 'op' && (t.s === '*' || t.s === '/')) {
        next();
        const b = unary();
        a = t.s === '*' ? { t: 'mul', a, b } : { t: 'div', a, b };
      } else if (startsAtom(t)) {
        if (t!.k === 'num' && a.t !== 'paren') {
          // "2 3" or "x2" is ambiguous; refuse instead of guessing
          throw new Error('Number after a term');
        }
        const b = power();
        a = { t: 'mul', a, b, implicit: true };
      } else break;
    }
    return a;
  }
  function unary(): Node {
    const t = peek();
    if (t && t.k === 'op' && t.s === '-') {
      next();
      return { t: 'neg', a: unary() };
    }
    if (t && t.k === 'op' && t.s === '+') {
      next();
      return unary();
    }
    return power();
  }
  function power(): Node {
    const a = atom();
    const t = peek();
    if (t && t.k === 'op' && t.s === '^') {
      next();
      const b = unary();
      return { t: 'pow', a, b };
    }
    return a;
  }
  function atom(): Node {
    const t = next();
    if (!t) throw new Error('Unexpected end');
    if (t.k === 'num') return { t: 'num', v: Q.fromDecimalString(t.s), lit: t.s };
    if (t.k === 'id') {
      if (t.s === 'sqrt') return { t: 'sqrt', a: power() };
      return { t: 'var', name: t.s };
    }
    if (t.k === 'lp') {
      const e = expr();
      const r = next();
      if (!r || r.k !== 'rp') throw new Error('Missing )');
      return { t: 'paren', a: e };
    }
    throw new Error('Unexpected ' + t.s);
  }
  const node = expr();
  if (p !== toks.length) throw new Error('Extra input');
  return node;
}

export function unparen(n: Node): Node {
  while (n.t === 'paren') n = n.a;
  return n;
}

/** Floating-point evaluation (used only for radicals, with tolerance). */
export function evalFloat(n: Node, vars: Record<string, number> = {}): number {
  switch (n.t) {
    case 'num':
      return n.v.toNumber();
    case 'var':
      if (n.name === 'pi') return Math.PI;
      if (!(n.name in vars)) throw new Error('Unknown variable ' + n.name);
      return vars[n.name];
    case 'add':
      return evalFloat(n.a, vars) + evalFloat(n.b, vars);
    case 'sub':
      return evalFloat(n.a, vars) - evalFloat(n.b, vars);
    case 'mul':
      return evalFloat(n.a, vars) * evalFloat(n.b, vars);
    case 'div':
      return evalFloat(n.a, vars) / evalFloat(n.b, vars);
    case 'pow':
      return Math.pow(evalFloat(n.a, vars), evalFloat(n.b, vars));
    case 'neg':
      return -evalFloat(n.a, vars);
    case 'sqrt':
      return Math.sqrt(evalFloat(n.a, vars));
    case 'paren':
      return evalFloat(n.a, vars);
  }
}

/** Collect variable names used (pi counts as a variable named "pi"). */
export function varsOf(n: Node, out = new Set<string>()): Set<string> {
  if (n.t === 'var') out.add(n.name);
  else if ('a' in n) {
    varsOf((n as any).a, out);
    if ('b' in n) varsOf((n as any).b, out);
  }
  return out;
}

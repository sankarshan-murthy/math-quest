// Answer specs and the checker that decides whether a student's input is right.
// Equivalent forms are accepted (3/4 = 0.75 = 6/8) unless the question asks for
// a specific form, in which case an equal-but-wrong-form answer gets a nudge,
// not a penalty.
import { Q, gcd } from './rational';
import { Node, parse, unparen, normalize, varsOf } from './parse';
import { toPoly, polyEq, Poly, monoKey, isConst } from './poly';
import type { Visual, PlaneBg } from '../skills/types';

export type NumForm = 'any' | 'simplest' | 'integer';
export type IneqOp = '<' | '>' | '<=' | '>=';

export type Answer =
  | { kind: 'num'; value: Q; form?: NumForm; unit?: string }
  | { kind: 'expr'; value: string; vars: string[]; form?: 'any' | 'combined' | 'factored' | 'posExp'; display?: string; complex?: boolean }
  | { kind: 'approx'; value: number; places: number; unit?: string }
  /** pics: optional picture for each option (same order), shown instead of plain buttons */
  | { kind: 'choice'; options: string[]; correct: number; pics?: Visual[] }
  | { kind: 'pair'; x: Q; y: Q }
  | { kind: 'set'; values: Q[] }
  | { kind: 'ineq'; v: string; op: IneqOp; value: Q }
  | { kind: 'radical'; coef: number; rad: number }
  | { kind: 'sci'; mant: Q; exp: number }
  | { kind: 'numberline'; value: Q; min: number; max: number; step: Q }
  | { kind: 'plotPoint'; x: number; y: number; bg?: PlaneBg }
  | { kind: 'plotLine'; m: Q; b: Q; bg?: PlaneBg }
  /** graph y = a(x - h)^2 + k: tap the vertex, then one more point */
  | { kind: 'plotParabola'; a: Q; h: number; k: number }
  /** place a shape's vertices in order (e.g. the image A'B'C' of a triangle) */
  | { kind: 'plotShape'; pts: { x: number; y: number }[]; labels: string[]; bg?: PlaneBg }
  | { kind: 'ineqLine'; op: IneqOp; value: number; min: number; max: number };

export type Result = { ok: boolean; form?: boolean; msg?: string };

const OK: Result = { ok: true };
const NO: Result = { ok: false };
const FORM = (msg: string): Result => ({ ok: false, form: true, msg });

function tryParse(s: string): Node | null {
  try {
    return parse(s);
  } catch {
    return null;
  }
}

/** Strip a leading "x =" so "x = 5" is accepted for 5. */
function stripLhs(s: string): string {
  return normalize(s).replace(/^[a-zA-Z]\s*=\s*/, '');
}

/** A plain number literal: 5, -2.5, 3/4, -3/4, 2 1/2. Returns null for anything else. */
export function numLiteral(s: string): { v: Q; isFrac: boolean; lowest: boolean; isDec: boolean } | null {
  const n0 = tryParse(s);
  if (!n0) return null;
  let n = unparen(n0);
  let sign = 1;
  if (n.t === 'neg') {
    sign = -1;
    n = unparen(n.a);
  }
  if (n.t === 'num') {
    const isDec = n.lit.includes('.');
    const mixed = n.lit.includes(' ');
    let lowest = true;
    if (mixed) {
      const parts = /(\d+)\/(\d+)$/.exec(n.lit)!;
      lowest = gcd(+parts[1], +parts[2]) === 1 && +parts[1] < +parts[2];
    }
    return { v: sign === 1 ? n.v : n.v.neg(), isFrac: mixed, lowest, isDec };
  }
  if (n.t === 'div') {
    let a = unparen(n.a);
    let b = unparen(n.b);
    if (a.t === 'neg') {
      sign = -sign;
      a = unparen(a.a);
    }
    if (b.t === 'neg') {
      sign = -sign;
      b = unparen(b.a);
    }
    if (a.t !== 'num' || b.t !== 'num' || !a.v.isInt() || !b.v.isInt() || b.v.n === 0) return null;
    if (a.lit.includes(' ') || b.lit.includes(' ')) return null;
    const v = a.v.div(b.v);
    return { v: sign === 1 ? v : v.neg(), isFrac: true, lowest: gcd(a.v.n, b.v.n) === 1 && b.v.n !== 1, isDec: false };
  }
  return null;
}

function checkNum(a: Extract<Answer, { kind: 'num' }>, input: string): Result {
  let s = stripLhs(input);
  if (a.unit) s = s.replace(new RegExp('\\s*' + a.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'), '');
  s = s.replace(/^\$/, '').replace(/%$/, '').replace(/,(?=\d{3}\b)/g, '');
  const lit = numLiteral(s);
  if (!lit) {
    // If they typed an expression that happens to be equal, nudge them.
    const node = tryParse(s);
    const p = node && toPoly(node);
    const c = p && isConst(p);
    if (c && c.eq(a.value)) return FORM('That works out to the right value, but please type a single number.');
    return NO;
  }
  if (!lit.v.eq(a.value)) return NO;
  if (a.form === 'integer' && !lit.v.isInt()) return NO;
  if (a.form === 'simplest' && lit.isFrac && !lit.lowest)
    return FORM('Right value! Now simplify the fraction to lowest terms.');
  return OK;
}

function isMonomialTerm(n: Node): boolean {
  n = unparen(n);
  switch (n.t) {
    case 'num':
    case 'var':
      return true;
    case 'neg':
      return isMonomialTerm(n.a);
    case 'mul':
    case 'div':
      return isMonomialTerm(n.a) && isMonomialTerm(n.b);
    case 'pow':
      return isMonomialTerm(n.a) && unparen(n.b).t !== 'var';
    default:
      return false;
  }
}

function topTerms(n: Node, out: Node[] = []): Node[] {
  n = unparen(n);
  if (n.t === 'add') {
    topTerms(n.a, out);
    topTerms(n.b, out);
  } else if (n.t === 'sub') {
    topTerms(n.a, out);
    out.push({ t: 'neg', a: n.b });
  } else out.push(n);
  return out;
}

function topFactors(n: Node, out: Node[] = []): Node[] {
  n = unparen(n);
  if (n.t === 'mul') {
    topFactors(n.a, out);
    topFactors(n.b, out);
  } else if (n.t === 'neg') {
    out.push({ t: 'num', v: new Q(-1), lit: '-1' });
    topFactors(n.a, out);
  } else out.push(n);
  return out;
}

function hasNegExponent(n: Node): boolean {
  if (n.t === 'pow') {
    const p = toPoly(n.b);
    const c = p && isConst(p);
    if (c && c.n < 0) return true;
  }
  return (
    ('a' in n && hasNegExponent((n as any).a)) || ('b' in n && hasNegExponent((n as any).b))
  );
}

function hasDivByVar(n: Node): boolean {
  if (n.t === 'div') {
    if (varsOf(n.b).size > 0) return true;
  }
  return ('a' in n && hasDivByVar((n as any).a)) || ('b' in n && hasDivByVar((n as any).b));
}

function contentGcd(p: Poly): number {
  let g = 0;
  for (const { c } of p.values()) {
    if (!c.isInt()) return 1;
    g = gcd(g, c.n);
  }
  return g;
}

function checkExpr(a: Extract<Answer, { kind: 'expr' }>, input: string): Result {
  input = fixCase(normalize(input), a.vars);
  const node = tryParse(stripLhsIfY(input));
  if (!node) return NO;
  for (const v of varsOf(node)) if (!a.vars.includes(v)) return { ok: false, msg: `Use only the variable${a.vars.length > 1 ? 's' : ''} ${a.vars.filter((x) => x !== 'pi').join(', ') || 'π'}.` };
  let p = toPoly(node);
  let want = toPoly(parse(a.value))!;
  if (a.complex) {
    p = p && reduceI(p);
    want = reduceI(want);
  }
  if (!p || !polyEq(p, want)) return NO;
  if (a.complex) {
    // standard form a + bi: at most one real term and one i term, no i powers or products left
    const terms = topTerms(node);
    const kinds = terms.map((t) => (varsOf(t).has('i') ? 'i' : 'r'));
    if (kinds.filter((k) => k === 'i').length > 1 || kinds.filter((k) => k === 'r').length > 1 || /i\s*\^|i\s*\*?\s*i|\)\s*\(/.test(normalize(input)))
      return FORM('Equivalent, but simplify to the form a + bi (remember i² = −1).');
    return OK;
  }
  const form = a.form || 'any';
  if (form === 'combined' || form === 'posExp') {
    const terms = topTerms(node);
    const keys = new Set<string>();
    for (const t of terms) {
      if (!isMonomialTerm(t)) return FORM('That is equivalent, but simplify it all the way (no parentheses left).');
      const tp = toPoly(t)!;
      if (tp.size > 1) return FORM('That is equivalent, but simplify it all the way.');
      const k = tp.size ? [...tp.keys()][0] : '0';
      if (keys.has(k)) return FORM('Equivalent, but combine your like terms.');
      keys.add(k);
    }
    if (terms.length > Math.max(1, want.size)) return FORM('Equivalent, but simplify it all the way.');
    if (form === 'posExp' && hasNegExponent(node)) return FORM('Equivalent, but write it using only positive exponents.');
    if (form === 'combined' && hasDivByVar(node) && !hasDivByVar(parse(a.value)))
      return FORM('Equivalent, but simplify it all the way.');
  }
  if (form === 'factored') {
    const factors = topFactors(node);
    if (factors.length < 2 && !(unparen(node).t === 'pow')) return FORM('That is equal, but it needs to be written in factored form.');
    for (const f of factors) {
      const fp = toPoly(f)!;
      const base = unparen(f).t === 'pow' ? toPoly((unparen(f) as any).a)! : fp;
      if (base.size > 1 && contentGcd(base) > 1)
        return FORM('Close! One of your factors still has a common factor you can pull out.');
      if (base.size > 1) {
        // each multi-term factor must be degree <= 1 (linear) to count as fully factored here
        let deg = 0;
        for (const { m } of base.values()) deg = Math.max(deg, Object.values(m).reduce((s, e) => s + e, 0));
        if (deg > 1) return FORM('Close! One of your factors can be factored further.');
      }
    }
  }
  return OK;
}

/** Replace i^2 by -1 (mod 4 cycle) in every monomial. */
export function reduceI(p: Poly): Poly {
  const out: Poly = new Map();
  for (const { m, c } of p.values()) {
    const e = m.i || 0;
    const r = ((e % 4) + 4) % 4;
    const mm = { ...m };
    delete mm.i;
    if (r % 2 === 1) mm.i = 1;
    const cc = r >= 2 ? c.neg() : c;
    const k = monoKey(mm);
    const cur = out.get(k);
    const nc = cur ? cur.c.add(cc) : cc;
    if (nc.n === 0) out.delete(k);
    else out.set(k, { m: mm, c: nc });
  }
  return out;
}

function checkApprox(a: Extract<Answer, { kind: 'approx' }>, input: string): Result {
  let s = stripLhs(input);
  if (a.unit) s = s.replace(new RegExp('\\s*' + a.unit + '\\s*$', 'i'), '');
  s = s.replace(/°$/, '');
  const lit = numLiteral(s);
  if (!lit) return NO;
  const tol = 0.5 * Math.pow(10, -a.places) + 1e-9;
  if (Math.abs(lit.v.toNumber() - a.value) <= tol) return OK;
  // close but not rounded to the requested place
  if (Math.abs(lit.v.toNumber() - a.value) <= 5 * tol) return FORM(`Very close! Check your rounding: round to the nearest ${a.places === 0 ? 'whole number' : a.places === 1 ? 'tenth' : 'hundredth'}.`);
  return NO;
}

function stripLhsIfY(s: string): string {
  const n = normalize(s);
  // answer written on the right: "A/l = w" means the same as "w = A/l"
  const rhs = /^([^=]+?)\s*=\s*([a-zA-Z])$/.exec(n);
  if (rhs && !/^([a-zA-Z]|[a-z]_?n|[a-z]\([a-z]\))$/.test(rhs[1].trim())) return rhs[1];
  return n.replace(/^([a-zA-Z]|[a-z]_?n|[a-z]\([a-z]\))\s*=\s*/, '');
}

const WORDS = new Set(['sqrt', 'pi', 'i']);
/**
 * Kids often type a capital X for x. Swap a letter's case when only the other
 * case is a variable in this question (so A and a stay distinct when both are used).
 */
export function fixCase(s: string, vars: string[]): string {
  return s.replace(/[A-Za-z]+/g, (run) => {
    if (WORDS.has(run.toLowerCase())) return run.toLowerCase();
    return [...run]
      .map((c) => {
        if (vars.includes(c)) return c;
        const sw = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
        return vars.includes(sw) ? sw : c;
      })
      .join('');
  });
}

function splitPair(s: string): [string, string] | null {
  const t = normalize(s).replace(/^\(/, '').replace(/\)$/, '');
  const parts = t.split(/[,;]/);
  if (parts.length !== 2) return null;
  return [parts[0].trim().replace(/^[a-z]\s*=\s*/, ''), parts[1].trim().replace(/^[a-z]\s*=\s*/, '')];
}

function checkPair(a: Extract<Answer, { kind: 'pair' }>, input: string): Result {
  const p = splitPair(input);
  if (!p) return { ok: false, msg: 'Type it as an ordered pair, like (3, -2).' };
  const x = numLiteral(p[0]);
  const y = numLiteral(p[1]);
  if (!x || !y) return NO;
  return x.v.eq(a.x) && y.v.eq(a.y) ? OK : NO;
}

function checkSet(a: Extract<Answer, { kind: 'set' }>, input: string): Result {
  const s = normalize(input).toLowerCase();
  if (/no (real )?solution|none|^∅$|^\{\}$/.test(s)) return a.values.length === 0 ? OK : NO;
  const parts = s
    .replace(/[{}]/g, '')
    .split(/,|;|\bor\b|\band\b/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => x.replace(/^[a-z]\s*=\s*/, ''));
  const vals: Q[] = [];
  for (const p of parts) {
    const l = numLiteral(p);
    if (!l) return NO;
    if (!vals.some((v) => v.eq(l.v))) vals.push(l.v);
  }
  if (vals.length !== a.values.length) {
    if (vals.length < a.values.length && vals.every((v) => a.values.some((w) => w.eq(v))))
      return FORM('So far so good, but there is more than one solution.');
    return NO;
  }
  return vals.every((v) => a.values.some((w) => w.eq(v))) ? OK : NO;
}

const FLIP: Record<IneqOp, IneqOp> = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };

/** Every way kids write inequality signs, as <, >, <=, >=. */
function ineqSymbols(input: string): string {
  return normalize(
    input
      .replace(/[＞﹥]/g, '>')
      .replace(/[＜﹤]/g, '<')
      .replace(/[⩾≧]/g, '>=')
      .replace(/[⩽≦]/g, '<=')
      .replace(/>_/g, '>=')
      .replace(/<_/g, '<='),
  )
    .toLowerCase()
    .replace(/\bis\b/g, ' ')
    .replace(/\b(greater than or equal to|more than or equal to|at least|no less than)\b/g, '>=')
    .replace(/\b(less than or equal to|at most|no more than)\b/g, '<=')
    .replace(/\b(greater than|more than|bigger than)\b/g, '>')
    .replace(/\b(less than|fewer than|smaller than)\b/g, '<')
    .replace(/\s+/g, ' ')
    .trim();
}

/** v is '' when no variable was written (just "> 3"). */
export function parseIneq(input: string): { v: string; op: IneqOp; value: Q } | null {
  // keep single spaces: "-2 1/2" is a mixed number
  const s = ineqSymbols(input);
  const m = /^(.*?)\s*(<=|>=|<|>)\s*(.+)$/.exec(s);
  if (!m) return null;
  const op = m[2] as IneqOp;
  // capital X is read as x (inequality answers only ever use one lowercase variable)
  if (/^[a-z]?$/.test(m[1])) {
    const l = numLiteral(m[3]);
    return l && { v: m[1], op, value: l.v };
  }
  if (/^[a-z]$/.test(m[3])) {
    const l = numLiteral(m[1]);
    return l && { v: m[3], op: FLIP[op], value: l.v };
  }
  return null;
}

function checkIneq(a: Extract<Answer, { kind: 'ineq' }>, input: string): Result {
  const r = parseIneq(input);
  if (!r) return { ok: false, msg: `Type an inequality like ${a.v} > 3 (use <= or >= for ≤ and ≥).` };
  const right = r.op === a.op && r.value.eq(a.value);
  if (right && r.v === '') return FORM(`Almost! Write the variable too, like ${a.v} ${a.op} ${a.value.toString()}.`);
  return right && r.v === a.v ? OK : NO;
}

function squarefree(n: number) {
  for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false;
  return true;
}

/** Parse k*sqrt(r) forms. Returns null if not of that shape. */
export function parseRadical(input: string): { coef: Q; rad: number } | null {
  const node = tryParse(input);
  if (!node) return null;
  let n = unparen(node);
  let sign = 1;
  if (n.t === 'neg') {
    sign = -1;
    n = unparen(n.a);
  }
  const lit = (x: Node): Q | null => {
    x = unparen(x);
    if (x.t === 'neg') {
      const v = lit(x.a);
      return v && v.neg();
    }
    return x.t === 'num' ? x.v : null;
  };
  const rad = (x: Node) => {
    x = unparen(x);
    if (x.t !== 'sqrt') return null;
    const v = lit(x.a);
    return v && v.isInt() && v.n >= 0 ? v.n : null;
  };
  let coef: Q | null = null;
  let r: number | null = null;
  if (n.t === 'num') {
    coef = n.v;
    r = 1;
  } else if (n.t === 'sqrt') {
    coef = new Q(1);
    r = rad(n);
  } else if (n.t === 'mul') {
    coef = lit(n.a);
    r = rad(n.b);
  }
  if (!coef || r === null) return null;
  return { coef: sign === 1 ? coef : coef.neg(), rad: r };
}

function checkRadical(a: Extract<Answer, { kind: 'radical' }>, input: string): Result {
  const r = parseRadical(stripLhs(input));
  if (!r) return NO;
  // value check: coef^2 * rad (with sign) must match
  const want = new Q(a.coef * a.coef * a.rad);
  const got = r.coef.mul(r.coef).mul(r.rad);
  if (!want.eq(got) || Math.sign(a.coef) !== r.coef.sign()) return NO;
  if (a.rad === 1) return r.rad === 1 || r.rad === 0 ? OK : FORM('Right value, but simplify the square root completely.');
  if (r.rad !== a.rad || !squarefree(r.rad)) return FORM('Right value! Now simplify the square root completely.');
  return OK;
}

function checkSci(a: Extract<Answer, { kind: 'sci' }>, input: string): Result {
  const s = normalize(input).replace(/e([+-]?\d+)$/i, '*10^$1');
  const node = tryParse(s);
  if (!node) return NO;
  const p = toPoly(node);
  const c = p && isConst(p);
  const want = a.mant.mul(new Q(10).pow(a.exp));
  if (!c || !c.eq(want)) return NO;
  // shape: m * 10^k with 1 <= |m| < 10
  const n = unparen(node);
  if (n.t !== 'mul') return FORM('Right value, but write it in scientific notation (like 3.2 × 10^5).');
  const m = numLiteral(normalize(input).split(/\*|x|×|e/i)[0]);
  if (!m || m.v.abs().lt(1) || !m.v.abs().lt(10)) return FORM('Right value, but the first number must be at least 1 and less than 10.');
  return OK;
}

export function check(a: Answer, input: unknown): Result {
  try {
    switch (a.kind) {
      case 'num':
        return checkNum(a, String(input));
      case 'expr':
        return checkExpr(a, String(input));
      case 'approx':
        return checkApprox(a, String(input));
      case 'choice':
        return Number(input) === a.correct ? OK : NO;
      case 'pair':
        return checkPair(a, String(input));
      case 'set':
        return checkSet(a, String(input));
      case 'ineq':
        return checkIneq(a, String(input));
      case 'radical':
        return checkRadical(a, String(input));
      case 'sci':
        return checkSci(a, String(input));
      case 'numberline': {
        const v = input as Q;
        return v instanceof Q && v.eq(a.value) ? OK : NO;
      }
      case 'plotPoint': {
        const p = input as { x: number; y: number };
        return p && p.x === a.x && p.y === a.y ? OK : NO;
      }
      case 'plotLine': {
        const pts = input as { x: number; y: number }[];
        if (!pts || pts.length !== 2) return { ok: false, msg: 'Plot exactly two points.' };
        if (pts[0].x === pts[1].x && pts[0].y === pts[1].y) return { ok: false, msg: 'Pick two different points.' };
        const on = (p: { x: number; y: number }) => a.m.mul(p.x).add(a.b).eq(p.y);
        return on(pts[0]) && on(pts[1]) ? OK : NO;
      }
      case 'ineqLine': {
        const g = input as { op: IneqOp; value: number };
        return g && g.op === a.op && g.value === a.value ? OK : NO;
      }
      case 'plotParabola':
        return checkParabola(a, input as { x: number; y: number }[]);
      case 'plotShape':
        return checkShape(a, input as { x: number; y: number }[]);
    }
  } catch {
    return NO;
  }
}

/** Human-readable correct answer (plain text / TeX) for feedback. */
export function answerTex(a: Answer): string {
  switch (a.kind) {
    case 'num': {
      const v = a.value;
      const both = !v.isInt() && v.isTerminating();
      return (both ? `${v.tex()} = ${v.toDecimalString()}` : v.tex()) + (a.unit ? `\\text{ ${a.unit}}` : '');
    }
    case 'approx':
      return `\\approx ${roundTo(a.value, a.places)}` + (a.unit ? `\\text{ ${a.unit}}` : '');
    case 'expr':
      if (a.display) return a.display;
      return polyDisplay(toPoly(parse(a.value))!, a.form === 'posExp');
    case 'choice':
      return mixedTex(a.options[a.correct]);
    case 'pair':
      return `(${a.x.tex()}, ${a.y.tex()})`;
    case 'set':
      return a.values.length ? a.values.map((v) => v.tex()).join(',\\ ') : '\\text{no solution}';
    case 'ineq':
      return `${a.v} ${opTex(a.op)} ${a.value.tex()}`;
    case 'radical':
      return a.rad === 1 ? String(a.coef) : `${a.coef === 1 ? '' : a.coef === -1 ? '-' : a.coef}\\sqrt{${a.rad}}`;
    case 'sci':
      return `${a.mant.isInt() ? a.mant.n : a.mant.toDecimalString()} \\times 10^{${a.exp}}`;
    case 'numberline':
      return a.value.tex();
    case 'plotPoint':
      return `(${a.x}, ${a.y})`;
    case 'plotLine':
      return `y = ${lineTex(a.m, a.b)}`;
    case 'ineqLine':
      return `x ${opTex(a.op)} ${a.value}`;
    case 'plotParabola':
      return vertexFormTex(a.a, a.h, a.k);
    case 'plotShape':
      return a.pts.map((p, i) => `${a.labels[i].replace(/′/g, "'")}(${p.x}, ${p.y})`).join(',\ ');
  }
}

/** y = a(x - h)^2 + k in TeX with clean signs. */
export function vertexFormTex(a: Q, h: number, k: number): string {
  const A = a.eq(1) ? '' : a.eq(-1) ? '-' : a.tex();
  const sq = h === 0 ? 'x^2' : `(x ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2`;
  return `y = ${A}${sq}${k === 0 ? '' : ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}`}`;
}

type XY = { x: number; y: number };

function checkParabola(a: Extract<Answer, { kind: 'plotParabola' }>, pts: XY[]): Result {
  if (!pts || pts.length !== 2) return { ok: false, msg: 'Tap the vertex, then one more point on the parabola.' };
  const [v, p] = pts;
  const on = (q: XY) => a.a.mul((q.x - a.h) ** 2).add(a.k).eq(q.y);
  if (v.x === a.h && v.y === a.k) {
    if (p.x === a.h) return { ok: false, msg: 'Your second point is straight above or below the vertex. Pick a point to the left or right.' };
    return on(p) ? OK : NO;
  }
  // right points, wrong order: no penalty
  if (p.x === a.h && p.y === a.k && on(v) && v.x !== a.h) return FORM('Both points are on the parabola! Tap the vertex FIRST, then the other point.');
  return NO;
}

function checkShape(a: Extract<Answer, { kind: 'plotShape' }>, pts: XY[]): Result {
  const n = a.pts.length;
  if (!pts || pts.length !== n) return { ok: false, msg: `Place all ${n} points.` };
  const same = (p: XY, q: XY) => p.x === q.x && p.y === q.y;
  if (pts.every((p, i) => same(p, a.pts[i]))) return OK;
  const key = (l: XY[]) => l.map((p) => `${p.x},${p.y}`).sort().join(' ');
  if (key(pts) === key(a.pts)) return FORM(`The shape is in the right spot, but the labels are mixed up. Which point is ${a.labels[0]}?`);
  return NO;
}

/** Clean TeX for a canonical polynomial: highest degree first, no 1x or 0x. */
export function polyDisplay(p: Poly, posExp = false): string {
  const terms = [...p.values()].sort((A, B) => {
    const da = Object.values(A.m).reduce((s, e) => s + e, 0);
    const db = Object.values(B.m).reduce((s, e) => s + e, 0);
    if (db !== da) return db - da;
    return monoKey(A.m) < monoKey(B.m) ? -1 : 1;
  });
  if (!terms.length) return '0';
  let out = '';
  terms.forEach(({ m, c }, i) => {
    const vars = Object.keys(m).sort((a, b) => (a === 'pi' ? 1 : b === 'pi' ? -1 : a < b ? -1 : 1));
    const pw = (v: string, e: number) => (v === 'pi' ? '\\pi' : v) + (e === 1 ? '' : `^{${e}}`);
    const num = vars.filter((v) => m[v] > 0 || !posExp).map((v) => pw(v, m[v])).join('');
    const den = posExp ? vars.filter((v) => m[v] < 0).map((v) => pw(v, -m[v])).join('') : '';
    const ac = c.abs();
    let body: string;
    if (den) {
      const top = (ac.n === 1 && num ? '' : String(ac.n)) + num;
      const bottom = (ac.d === 1 ? '' : String(ac.d)) + den;
      body = `\\dfrac{${top}}{${bottom}}`;
    } else if (!num) body = ac.tex();
    else body = (ac.eq(1) ? '' : ac.tex()) + num;
    const neg = c.n < 0;
    out += i === 0 ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
  });
  return out;
}

/** Option text that may mix words and $TeX$ (or be bare TeX) as one TeX string. */
export function mixedTex(s: string): string {
  if (!s.includes('$')) return /\\|\^|_/.test(s) ? s : `\\text{${s}}`;
  return s
    .split(/(\$[^$]*\$)/)
    .filter(Boolean)
    .map((part) => (part.startsWith('$') ? part.slice(1, -1) : `\\text{${part}}`))
    .join('');
}

export function roundTo(v: number, places: number): string {
  return (Math.round(v * 10 ** places) / 10 ** places).toFixed(places);
}

export function opTex(op: IneqOp) {
  return op === '<=' ? '\\le' : op === '>=' ? '\\ge' : op;
}

/** Turn our plain expression syntax into TeX for display. */
export function exprTex(s: string): string {
  return s
    .replace(/\*/g, '')
    .replace(/\^\(([^)]+)\)/g, '^{$1}')
    .replace(/\^(-?\d+)/g, '^{$1}')
    .replace(/pi/g, '\\pi ')
    .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/\+\s*-/g, '- ');
}

/** y = mx + b in TeX with clean signs. */
export function lineTex(m: Q, b: Q, x = 'x'): string {
  let s = '';
  if (m.n !== 0) s = coefTex(m, x);
  if (b.n !== 0) s += s ? (b.n > 0 ? ` + ${b.tex()}` : ` - ${b.abs().tex()}`) : b.tex();
  return s || '0';
}

/** Coefficient times variable: 1x -> x, -1x -> -x, 3/2 x -> \frac32 x */
export function coefTex(c: Q, x: string): string {
  if (c.eq(1)) return x;
  if (c.eq(-1)) return '-' + x;
  return c.tex() + x;
}

/** Signed term for building expressions: " + 3x", " - 2" */
export function termTex(c: Q | number, x = '', first = false): string {
  const cq = Q.of(c);
  if (cq.n === 0) return '';
  const body = x ? coefTex(cq.abs(), x) : cq.abs().tex();
  if (first) return (cq.n < 0 ? '-' : '') + body;
  return cq.n < 0 ? ` - ${body}` : ` + ${body}`;
}

/** Build "ax + by + c" TeX from ordered (coef, var) pairs, skipping zeros. */
export function polyTex(terms: [Q | number, string][]): string {
  let s = '';
  for (const [c, x] of terms) {
    if (Q.of(c).n === 0) continue;
    s += termTex(c, x, s === '');
  }
  return s || '0';
}

export { monoKey };

// Algebra 1 topics covered in MVWSD's accelerated 8.2 course: polynomials,
// factoring, quadratics, radicals, exponential functions, sequences,
// literal equations and absolute value.
import { Q, q, gcd } from '../engine/rational';
import { polyTex, lineTex } from '../engine/check';
import { Skill } from './types';
import { Rng, t, p, mc, dec, money } from './util';
import { simplifyRoot } from './grade8';
import { parabolaMatch, graphParabola } from './pictures';

const POLY = 'Polynomial Peak: Polynomials & Factoring';
const QUAD = 'Quadratic Quest: Quadratics & Radicals';
const FUNC = 'Function Forest: Exponentials, Sequences & More';

/** TeX for (x + a) with clean sign; a may be 0. */
function lin(a: number, b: number, v = 'x') {
  return polyTex([[a, v], [b, '']]);
}

export const polyAddSub: Skill = {
  id: 'a1-poly-add-sub',
  name: 'Adding & Subtracting Polynomials',
  unit: POLY,
  grade: 'A1',
  std: 'A-APR.A.1',
  gen(level, r) {
    const deg = level <= 2 ? 1 : 2;
    const A = [r.nz(-9, 9), r.nz(-9, 9), r.int(-9, 9)];
    const B = [r.int(-9, 9), r.nz(-9, 9), r.int(-9, 9)];
    if (deg === 1) {
      A[0] = 0;
      B[0] = 0;
    }
    const subtract = level >= 2 && (level >= 4 || r.bool());
    const S = A.map((a, i) => (subtract ? a - B[i] : a + B[i]));
    const pt = (c: number[]) => polyTex([[c[0], 'x^2'], [c[1], 'x'], [c[2], '']]);
    const value = `${S[0]}*x^2 + ${S[1]}*x + ${S[2]}`;
    return {
      prompt: `Simplify: ${t(`(${pt(A)}) ${subtract ? '-' : '+'} (${pt(B)})`)}`,
      answer: { kind: 'expr', value, vars: ['x'], form: 'combined' },
      hints: [...(subtract ? ['Subtracting a polynomial means changing the sign of EVERY term in the second one.'] : []), 'Combine like terms: x² with x², x with x, numbers with numbers.'],
      steps: [
        ...(subtract ? [t(`${pt(A)} ${polyTex([[-B[0], 'x^2'], [-B[1], 'x'], [-B[2], '']]).replace(/^(?!-)/, '+ ').replace(/^-/, '- ')}`)] : []),
        t(pt(S)),
      ],
      placeholder: 'e.g. 3x^2 - 2x + 5',
    };
  },
};

export const polyMul: Skill = {
  id: 'a1-poly-mul',
  name: 'Multiplying Polynomials',
  unit: POLY,
  grade: 'A1',
  std: 'A-APR.A.1',
  gen(level, r) {
    if (level === 1) {
      // monomial times binomial
      const k = r.nz(-6, 6), a = r.nz(-5, 5), b = r.nz(-9, 9);
      return {
        prompt: `Multiply: ${t(`${k === -1 ? '-' : k === 1 ? '' : k}x(${lin(a, b)})`)}`,
        answer: { kind: 'expr', value: `${k * a}*x^2 + ${k * b}*x`, vars: ['x'], form: 'combined' },
        hints: ['Distribute: multiply the outside term by each term inside.'],
        steps: [t(polyTex([[k * a, 'x^2'], [k * b, 'x']]))],
        placeholder: 'e.g. 3x^2 + 6x',
      };
    }
    // (ax + b)(cx + d)
    const a = level <= 3 ? 1 : r.nz(-4, 4), c = level <= 2 ? 1 : r.nz(-4, 4);
    const b = r.nz(-9, 9);
    let d = r.nz(-9, 9);
    const special = level === 5 && r.bool();
    if (special) d = r.bool() ? b : -b;
    const cc = special ? a : c;
    const X2 = a * cc, X1 = a * d + b * cc, X0 = b * d;
    return {
      prompt: `Multiply: ${t(`(${lin(a, b)})(${lin(cc, d)})`)}`,
      answer: { kind: 'expr', value: `${X2}*x^2 + ${X1}*x + ${X0}`, vars: ['x'], form: 'combined' },
      hints: ['Multiply every term in the first by every term in the second (FOIL: First, Outer, Inner, Last).', 'Then combine the middle terms.'],
      steps: [
        `First: ${t(polyTex([[a * cc, 'x^2']]))}, Outer: ${t(polyTex([[a * d, 'x']]))}, Inner: ${t(polyTex([[b * cc, 'x']]))}, Last: ${t(String(X0))}`,
        t(polyTex([[X2, 'x^2'], [X1, 'x'], [X0, '']])),
      ],
      placeholder: 'e.g. x^2 + 5x + 6',
    };
  },
};

export const factorGcf: Skill = {
  id: 'a1-factor-gcf',
  name: 'Factoring: Greatest Common Factor',
  unit: POLY,
  grade: 'A1',
  std: 'A-SSE.A.2',
  gen(level, r) {
    const g = r.int(2, 9);
    const withX = level >= 2;
    let a: number, b: number;
    do {
      a = r.nz(-7, 9);
      b = r.nz(-9, 9);
    } while (gcd(a, b) !== 1 || a < 0);
    const gx = withX ? (level >= 4 ? 'x^2' : 'x') : '';
    // g*gx*(a*x + b)
    const value = `${g}*${gx || '1'}*(${a}*x + ${b})`;
    const expanded = withX
      ? polyTex([[g * a, level >= 4 ? 'x^3' : 'x^2'], [g * b, level >= 4 ? 'x^2' : 'x']])
      : polyTex([[g * a, 'x'], [g * b, '']]);
    return {
      prompt: `Factor completely: ${t(expanded)}`,
      answer: { kind: 'expr', value, vars: ['x'], form: 'factored', display: `${g}${gx}(${lin(a, b)})` },
      hints: ['Find the largest number AND the highest power of x that divides every term.', 'Write it outside the parentheses and divide each term by it.'],
      steps: [`GCF = ${t(`${g}${gx}`)}`, t(`${expanded} = ${g}${gx}(${lin(a, b)})`)],
      placeholder: 'e.g. 3x(x + 4)',
    };
  },
};

export const factorTrinomial: Skill = {
  id: 'a1-factor-trinomial',
  name: 'Factoring Trinomials',
  unit: POLY,
  grade: 'A1',
  std: 'A-SSE.A.2',
  gen(level, r) {
    // (a x + m)(c x + n); level 1-3: a = c = 1; level 4-5: a*c > 1 with primitive factors
    let a = 1, c = 1;
    if (level >= 4) {
      a = r.int(1, 3);
      c = r.int(2, 5);
    }
    let m: number, n: number;
    do {
      m = level === 1 ? r.int(1, 9) : r.nz(-9, 9);
      n = level === 1 ? r.int(1, 9) : r.nz(-9, 9);
    } while (gcd(a, m) !== 1 || gcd(c, n) !== 1);
    const B = a * n + c * m, C = m * n, A = a * c;
    const tri = polyTex([[A, 'x^2'], [B, 'x'], [C, '']]);
    return {
      prompt: `Factor: ${t(tri)}`,
      answer: { kind: 'expr', value: `(${a}*x + ${m})*(${c}*x + ${n})`, vars: ['x'], form: 'factored', display: `(${lin(a, m)})(${lin(c, n)})` },
      hints: A === 1
        ? [`Find two numbers that MULTIPLY to ${C} and ADD to ${B}.`]
        : [`Multiply a·c = ${A * C}. Find two numbers that multiply to ${A * C} and add to ${B}.`, 'Split the middle term with those numbers, then factor by grouping.'],
      steps: A === 1
        ? [t(`${m} \\times ${p(n)} = ${C},\\quad ${m} + ${p(n)} = ${B}`), t(`${tri} = (${lin(1, m)})(${lin(1, n)})`)]
        : [t(`a \\cdot c = ${A * C};\\; ${a * n} \\times ${p(c * m)} = ${A * C},\\; ${a * n} + ${p(c * m)} = ${B}`), t(`${tri} = (${lin(a, m)})(${lin(c, n)})`)],
      placeholder: 'e.g. (x + 2)(x - 5)',
    };
  },
};

export const factorSpecial: Skill = {
  id: 'a1-factor-special',
  name: 'Factoring Special Products',
  unit: POLY,
  grade: 'A1',
  std: 'A-SSE.A.2',
  gen(level, r) {
    const a = level <= 2 ? 1 : r.int(1, 5);
    let b = r.int(1, 10);
    while (gcd(a, b) !== 1) b++;
    const diff = level === 1 || level === 3 || (level >= 4 && r.bool());
    if (diff) {
      const tex = polyTex([[a * a, 'x^2'], [-b * b, '']]);
      return {
        prompt: `Factor: ${t(tex)}`,
        answer: { kind: 'expr', value: `(${a}*x + ${b})*(${a}*x - ${b})`, vars: ['x'], form: 'factored', display: `(${lin(a, b)})(${lin(a, -b)})` },
        hints: ['This is a difference of squares: A² − B² = (A + B)(A − B).'],
        steps: [t(`${tex} = (${a === 1 ? '' : a}x)^2 - ${b}^2`), t(`= (${lin(a, b)})(${lin(a, -b)})`)],
        placeholder: 'e.g. (x + 3)(x - 3)',
      };
    }
    const s = r.sign();
    const tex = polyTex([[a * a, 'x^2'], [2 * a * b * s, 'x'], [b * b, '']]);
    return {
      prompt: `Factor: ${t(tex)}`,
      answer: { kind: 'expr', value: `(${a}*x + ${s * b})^2`, vars: ['x'], form: 'factored', display: `(${lin(a, s * b)})^2` },
      hints: ['Is the first term a perfect square? The last term? Is the middle term 2 × (their roots)?', 'A² ± 2AB + B² = (A ± B)²'],
      steps: [t(`A = ${a === 1 ? '' : a}x,\\; B = ${b},\\; 2AB = ${2 * a * b}x`), t(`${tex} = (${lin(a, s * b)})^2`)],
      placeholder: 'e.g. (x - 4)^2',
    };
  },
};

export const quadSolve: Skill = {
  id: 'a1-quad-solve',
  name: 'Solving Quadratics',
  unit: QUAD,
  grade: 'A1',
  std: 'A-REI.B.4',
  gen(level, r) {
    if (level === 1) {
      // (x - m)(x - n) = 0 given factored
      const m = r.int(-9, 9), n = r.int(-9, 9);
      return {
        prompt: `Solve: ${t(`(${lin(1, -m)})(${lin(1, -n)}) = 0`)}. List all solutions separated by commas.`,
        answer: { kind: 'set', values: m === n ? [q(m)] : [q(m), q(n)] },
        hints: ['Zero Product Property: if a product is 0, one of the factors must be 0.'],
        steps: [t(`${lin(1, -m)} = 0 \\Rightarrow x = ${m}`), t(`${lin(1, -n)} = 0 \\Rightarrow x = ${n}`)],
        placeholder: 'e.g. 3, -2',
      };
    }
    if (level <= 3) {
      const m = r.int(-9, 9), n = r.int(-9, 9);
      let B = -(m + n), C = m * n;
      // level 3: move a term across: x^2 + Bx = -C
      const tri = level === 2 ? `${polyTex([[1, 'x^2'], [B, 'x'], [C, '']])} = 0` : `${polyTex([[1, 'x^2'], [B, 'x']])} = ${-C}`;
      if (level === 3 && C === 0) return quadSolve.gen(level, r);
      return {
        prompt: `Solve by factoring: ${t(tri)}. List all solutions separated by commas.`,
        answer: { kind: 'set', values: m === n ? [q(m)] : [q(m), q(n)] },
        hints: [...(level === 3 ? ['First get 0 on one side.'] : []), 'Factor, then set each factor equal to 0.'],
        steps: [t(`${polyTex([[1, 'x^2'], [B, 'x'], [C, '']])} = 0`), t(`(${lin(1, -m)})(${lin(1, -n)}) = 0`), t(`x = ${m}${m === n ? '' : ` \\text{ or } x = ${n}`}`)],
        placeholder: 'e.g. 3, -2',
      };
    }
    if (level === 4) {
      // a != 1: (a x - m)(x - n) = 0 -> x = m/a, n
      const a = r.int(2, 5);
      let m = r.nz(-9, 9);
      while (gcd(a, m) !== 1) m++;
      const n = r.int(-6, 6);
      const A = a, B = -(a * n + m), C = m * n;
      return {
        prompt: `Solve: ${t(`${polyTex([[A, 'x^2'], [B, 'x'], [C, '']])} = 0`)}. List all solutions separated by commas (fractions are OK).`,
        answer: { kind: 'set', values: [q(m, a), q(n)] },
        hints: [`Factor using the a·c method (a·c = ${A * C}).`, 'Then set each factor to 0.'],
        steps: [t(`(${lin(a, -m)})(${lin(1, -n)}) = 0`), t(`x = ${q(m, a).tex()} \\text{ or } x = ${n}`)],
        placeholder: 'e.g. 3/2, -4',
      };
    }
    // discriminant / number of real solutions
    const a = r.nz(-3, 3), b = r.int(-8, 8), c = r.int(-8, 8);
    const D = b * b - 4 * a * c;
    return {
      prompt: `How many real solutions does ${t(`${polyTex([[a, 'x^2'], [b, 'x'], [c, '']])} = 0`)} have?`,
      answer: { kind: 'choice', options: ['Two', 'One', 'None'], correct: D > 0 ? 0 : D === 0 ? 1 : 2 },
      hints: ['Use the discriminant: b² − 4ac.', 'Positive → two solutions, zero → one, negative → no real solutions.'],
      steps: [t(`b^2 - 4ac = ${p(b)}^2 - 4(${a})(${c}) = ${D}`), D > 0 ? 'Positive, so two real solutions.' : D === 0 ? 'Zero, so exactly one real solution.' : 'Negative, so no real solutions.'],
    };
  },
};

export const quadFormula: Skill = {
  id: 'a1-quad-formula',
  name: 'The Quadratic Formula',
  unit: QUAD,
  grade: 'A1',
  std: 'A-REI.B.4b',
  gen(level, r) {
    // level 1-3: rational roots via formula (answer set); level 4-5 x = h ± k√d, answer as choice
    if (level <= 3) {
      const a = level === 1 ? 1 : r.int(1, 4);
      const m = r.nz(-8, 8), n = r.int(-8, 8);
      // a(x - m/?) ... keep roots integer: a(x-m)(x-n)
      const B = -a * (m + n), C = a * m * n;
      const D = B * B - 4 * a * C;
      return {
        prompt: `Use the quadratic formula to solve ${t(`${polyTex([[a, 'x^2'], [B, 'x'], [C, '']])} = 0`)}. List all solutions separated by commas.`,
        answer: { kind: 'set', values: m === n ? [q(m)] : [q(m), q(n)] },
        hints: ['x = (−b ± √(b² − 4ac)) / (2a)', `Here a = ${a}, b = ${B}, c = ${C}.`],
        steps: [t(`b^2 - 4ac = ${p(B)}^2 - 4(${a})(${p(C)}) = ${D}`), t(`x = \\dfrac{${-B} \\pm \\sqrt{${D}}}{${2 * a}} = \\dfrac{${-B} \\pm ${Math.sqrt(D)}}{${2 * a}}`), t(`x = ${m}${m === n ? '' : `,\\; ${n}`}`)],
        placeholder: 'e.g. 3, -2',
      };
    }
    // irrational roots: x^2 + bx + c with D not a perfect square, b even for clean simplification
    let b: number, c: number, D: number;
    do {
      b = 2 * r.int(-5, 5);
      c = r.int(-9, 9);
      D = b * b - 4 * c;
    } while (D <= 0 || Number.isInteger(Math.sqrt(D)));
    // x = (-b ± sqrt(D))/2 = -b/2 ± sqrt(D/4) since b even -> D divisible by 4
    const h = -b / 2;
    const [k, rad] = simplifyRoot(D / 4);
    const rt = `${k === 1 ? '' : k}\\sqrt{${rad}}`;
    const correct = `${h === 0 ? '' : h} \\pm ${rt}`;
    const [k2, rad2] = simplifyRoot(D);
    const wrong = [
      `${-h === 0 ? '' : -h} \\pm ${rt}`,
      `${h === 0 ? '' : h} \\pm ${k2 === 1 ? '' : k2}\\sqrt{${rad2}}`,
      `${b === 0 ? '' : -b} \\pm ${rt}`,
      `${h === 0 ? '' : h} \\pm ${k === 1 ? '' : k}\\sqrt{${rad + 1}}`,
    ];
    return {
      prompt: `Solve with the quadratic formula: ${t(`${polyTex([[1, 'x^2'], [b, 'x'], [c, '']])} = 0`)}`,
      answer: mc(r, t(`x = ${correct}`), wrong.map((w) => t(`x = ${w}`))),
      hints: ['x = (−b ± √(b² − 4ac)) / (2a)', 'Simplify the square root, then divide every term by 2a.'],
      steps: [t(`b^2 - 4ac = ${b * b} - 4(1)(${p(c)}) = ${D}`), t(`x = \\dfrac{${-b} \\pm \\sqrt{${D}}}{2} = \\dfrac{${-b} \\pm ${k2 === 1 ? '' : k2}\\sqrt{${rad2}}}{2} = ${correct}`)],
    };
  },
};

export const vertexForm: Skill = {
  id: 'a1-vertex',
  name: 'Graphs of Quadratics: Vertex & Axis',
  unit: QUAD,
  grade: 'A1',
  std: 'F-IF.C.7a, F-IF.C.8a',
  gen(level, r) {
    if (level <= 3 && r.bool(0.3)) return parabolaMatch(r, level);
    if (level >= 2 && r.bool(0.3)) return graphParabola(r, level);
    const h = r.int(-6, 6), k = r.int(-8, 8), a = level <= 2 ? r.pick([1, -1]) : r.nz(-3, 3);
    if (level <= 2) {
      return {
        prompt: `What is the vertex of ${t(`y = ${a === -1 ? '-' : ''}(${lin(1, -h)})^2 ${k >= 0 ? '+' : '-'} ${Math.abs(k)}`)}? Type it as (x, y).`,
        answer: { kind: 'pair', x: q(h), y: q(k) },
        hints: ['Vertex form is y = a(x − h)² + k, and the vertex is (h, k).', 'Careful with the sign of h: (x − 3) means h = 3, (x + 3) means h = −3.'],
        steps: [t(`h = ${h},\\; k = ${k}`), `Vertex: ${t(`(${h}, ${k})`)}`],
        placeholder: '(x, y)',
      };
    }
    // standard form: y = ax^2 + bx + c with vertex (h, k)
    const b = -2 * a * h, c = a * h * h + k;
    const askAxis = level === 3;
    return {
      prompt: askAxis
        ? `What is the axis of symmetry of ${t(`y = ${polyTex([[a, 'x^2'], [b, 'x'], [c, '']])}`)}? Type x = ...`
        : `Find the vertex of ${t(`y = ${polyTex([[a, 'x^2'], [b, 'x'], [c, '']])}`)}. Type it as (x, y).`,
      answer: askAxis ? { kind: 'num', value: q(h) } : { kind: 'pair', x: q(h), y: q(k) },
      hints: ['The axis of symmetry is x = −b / (2a).', ...(askAxis ? [] : ['Plug that x back into the equation to find y.'])],
      steps: [t(`x = \\dfrac{-b}{2a} = \\dfrac{${-b}}{${2 * a}} = ${h}`), ...(askAxis ? [] : [t(`y = ${a}(${h})^2 + ${p(b)}(${h}) + ${p(c)} = ${k}`)])],
      placeholder: askAxis ? 'x = ...' : '(x, y)',
    };
  },
};

export const radicals: Skill = {
  id: 'a1-radicals',
  name: 'Simplifying Radicals',
  unit: QUAD,
  grade: 'A1',
  std: 'N-RN.A.2',
  gen(level, r) {
    if (level <= 3) {
      const rad = r.pick([2, 3, 5, 6, 7, 10, 11]);
      const k = r.int(2, level === 1 ? 5 : 10);
      const outer = level === 3 ? r.int(2, 5) : 1;
      const n = k * k * rad;
      return {
        prompt: `Simplify: ${t(`${outer === 1 ? '' : outer}\\sqrt{${n}}`)}`,
        answer: { kind: 'radical', coef: outer * k, rad },
        hints: [`Find the largest perfect square that divides ${n}.`, `${n} = ${k * k} × ${rad}`],
        steps: [t(`\\sqrt{${n}} = \\sqrt{${k * k}}\\cdot\\sqrt{${rad}} = ${k}\\sqrt{${rad}}`), ...(outer > 1 ? [t(`${outer} \\cdot ${k}\\sqrt{${rad}} = ${outer * k}\\sqrt{${rad}}`)] : [])],
        placeholder: 'e.g. 3√2 or 3sqrt(2)',
      };
    }
    if (level === 4) {
      // product sqrt(a)*sqrt(b)
      const a = r.int(2, 15), b = r.int(2, 15);
      const [k, rad] = simplifyRoot(a * b);
      return {
        prompt: `Multiply and simplify: ${t(`\\sqrt{${a}} \\cdot \\sqrt{${b}}`)}`,
        answer: { kind: 'radical', coef: k, rad },
        hints: ['√a · √b = √(ab). Then simplify.'],
        steps: [t(`\\sqrt{${a * b}}${rad === a * b ? '' : ` = ${rad === 1 ? k : `${k}\\sqrt{${rad}}`}`}`)],
        placeholder: 'e.g. 3√2',
      };
    }
    // add like radicals: a√(m^2 r) + b√(n^2 r)
    const rad = r.pick([2, 3, 5, 6, 7]);
    const m = r.int(1, 4), n = r.int(2, 5);
    const a = r.int(1, 4), b = r.nz(-4, 4);
    const total = a * m + b * n;
    if (total === 0) return radicals.gen(level, r);
    return {
      prompt: `Simplify: ${t(`${a === 1 ? '' : a}\\sqrt{${m * m * rad}} ${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}\\sqrt{${n * n * rad}}`)}`,
      answer: { kind: 'radical', coef: total, rad },
      hints: ['Simplify each radical first.', 'Then combine like radicals (same number under the root), just like like terms.'],
      steps: [t(`${a}\\cdot${m}\\sqrt{${rad}} ${b > 0 ? '+' : '-'} ${Math.abs(b)}\\cdot${n}\\sqrt{${rad}} = ${total}\\sqrt{${rad}}`)],
      placeholder: 'e.g. 7√3',
    };
  },
};

export const exponential: Skill = {
  id: 'a1-exponential',
  name: 'Exponential Functions',
  unit: FUNC,
  grade: 'A1',
  std: 'F-LE.A.1-2, F-IF.C.8b',
  gen(level, r) {
    if (level <= 2) {
      const a = r.int(1, 10), b = level === 1 ? r.pick([2, 3]) : r.pick([2, 3, 4, 5]);
      const x = level === 1 ? r.int(0, 4) : r.int(-2, 4);
      const val = q(a).mul(q(b).pow(x));
      return {
        prompt: `If ${t(`f(x) = ${a === 1 ? '' : a}\\cdot ${b}^x`)}, find ${t(`f(${x})`)}.`.replace('\\cdot ', a === 1 ? '' : '\\cdot '),
        answer: { kind: 'num', value: val },
        hints: ['Do the exponent FIRST, then multiply.', ...(x < 0 ? ['A negative exponent means one over: b⁻² = 1/b².'] : [])],
        steps: [t(`${b}^{${x}} = ${q(b).pow(x).tex()}`), t(`${a} \\cdot ${q(b).pow(x).tex()} = ${val.tex()}`)],
      };
    }
    if (level === 3) {
      // growth or decay?
      const growth = r.bool();
      const base = growth ? r.pick(['1.05', '2', '1.5', '3', '1.2', '\\tfrac{5}{4}']) : r.pick(['0.95', '0.5', '\\tfrac12', '0.8', '\\tfrac{2}{3}', '0.25']);
      const a = r.int(2, 500);
      return {
        prompt: `Does ${t(`y = ${a}(${base})^x`)} show exponential growth or decay?`,
        answer: { kind: 'choice', options: ['Growth', 'Decay'], correct: growth ? 0 : 1 },
        hints: ['If the base b is greater than 1 → growth. If 0 < b < 1 → decay.'],
        steps: [`The base is ${t(base)}, which is ${growth ? 'greater than 1, so it is growth' : 'between 0 and 1, so it is decay'}.`],
      };
    }
    if (level === 4) {
      // percent rate from model
      const growth = r.bool();
      const pct = r.pick([2, 3, 5, 8, 10, 12, 15, 20, 25]);
      const b = q(growth ? 100 + pct : 100 - pct, 100);
      const a = r.int(2, 90) * 100;
      return {
        prompt: `A model is ${t(`y = ${a}(${dec(b)})^t`)}. By what percent does y ${growth ? 'increase' : 'decrease'} each time period? (Enter the number, like 5)`,
        answer: { kind: 'num', value: q(pct) },
        hints: ['Write the base as 1 + r (growth) or 1 − r (decay).'],
        steps: [t(`${dec(b)} = 1 ${growth ? '+' : '-'} ${dec(q(pct, 100))}`), `So the rate is ${pct}% ${growth ? 'growth' : 'decay'}.`],
        placeholder: 'percent',
      };
    }
    // word problem with exact doubling / halving
    const start = r.int(2, 20) * 10;
    const doubles = r.bool();
    const period = r.int(2, 6);
    const n = r.int(2, 5);
    const val = doubles ? q(start).mul(2 ** n) : q(start, 2 ** n);
    const thing = doubles ? 'A bacteria colony' : 'A sample of a medicine in the body';
    return {
      prompt: `${thing} starts at ${start} ${doubles ? 'cells' : 'mg'} and ${doubles ? 'doubles' : 'is cut in half'} every ${period} hours. How many ${doubles ? 'cells' : 'mg'} after ${period * n} hours?`,
      answer: { kind: 'num', value: val },
      hints: [`How many ${period}-hour periods are in ${period * n} hours?`, `Then use ${doubles ? 'start × 2^n' : 'start × (½)^n'}.`],
      steps: [t(`n = ${period * n} \\div ${period} = ${n}`), t(`${start} \\times ${doubles ? '2' : '\\left(\\tfrac12\\right)'}^{${n}} = ${val.isTerminating() ? dec(val) : val.tex()}`)],
    };
  },
};

export const sequences: Skill = {
  id: 'a1-sequences',
  name: 'Arithmetic & Geometric Sequences',
  unit: FUNC,
  grade: 'A1',
  std: 'F-BF.A.2, F-LE.A.2',
  gen(level, r) {
    const geometric = level >= 3 && r.bool(level === 5 ? 0.6 : 0.4);
    if (geometric) {
      const a = r.nz(-5, 5), ratio = r.pick([2, 3, -2, -3]);
      const terms = [0, 1, 2, 3].map((i) => a * ratio ** i);
      const n = level === 5 ? r.int(6, 8) : 5;
      const val = a * ratio ** (n - 1);
      return {
        prompt: `Find the ${ordinal(n)} term of the geometric sequence: ${t(terms.join(',\\ ') + ',\\ \\ldots')}`,
        answer: { kind: 'num', value: q(val) },
        hints: ['Find the common ratio: divide a term by the one before it.', `${ordinal(n)} term = first term × ratio^(n − 1)`],
        steps: [t(`r = ${terms[1]} \\div ${p(terms[0])} = ${ratio}`), t(`a_{${n}} = ${a} \\cdot ${p(ratio)}^{${n - 1}} = ${val}`)],
      };
    }
    const a = r.int(-20, 20), d = r.nz(-9, 9);
    const terms = [0, 1, 2, 3].map((i) => a + i * d);
    if (level <= 2) {
      const n = level === 1 ? 5 : r.int(8, 15);
      const val = a + (n - 1) * d;
      return {
        prompt: `Find the ${ordinal(n)} term of the arithmetic sequence: ${t(terms.join(',\\ ') + ',\\ \\ldots')}`,
        answer: { kind: 'num', value: q(val) },
        hints: ['Find the common difference d: subtract a term from the one after it.', 'nth term = first term + (n − 1) × d'],
        steps: [t(`d = ${terms[1]} - ${p(terms[0])} = ${d}`), t(`a_{${n}} = ${a} + (${n} - 1)(${d}) = ${val}`)],
      };
    }
    // explicit formula
    return {
      prompt: `Write an explicit formula ${t('a_n')} for the arithmetic sequence ${t(terms.join(',\\ ') + ',\\ \\ldots')}. Use n as the variable (simplified, like 3n + 2).`,
      answer: { kind: 'expr', value: `${d}*n + ${a - d}`, vars: ['n'] },
      hints: ['a_n = a₁ + (n − 1)d', 'Distribute and combine like terms.'],
      steps: [t(`a_n = ${a} + (n - 1)(${d})`), t(`a_n = ${polyTex([[d, 'n'], [a - d, '']])}`)],
      placeholder: 'e.g. 3n + 2',
    };
  },
};

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export const literalEq: Skill = {
  id: 'a1-literal',
  name: 'Literal Equations (Solve for a Variable)',
  unit: FUNC,
  grade: 'A1',
  std: 'A-CED.A.4',
  gen(level, r) {
    const bank = [
      { eq: 'A = lw', for: 'w', ans: 'A/l', tex: '\\dfrac{A}{l}', vars: ['A', 'l'], step: 'Divide both sides by l.' },
      { eq: 'd = rt', for: 't', ans: 'd/r', tex: '\\dfrac{d}{r}', vars: ['d', 'r'], step: 'Divide both sides by r.' },
      { eq: 'P = 2l + 2w', for: 'l', ans: '(P - 2*w)/2', tex: '\\dfrac{P - 2w}{2}', vars: ['P', 'w'], step: 'Subtract 2w from both sides, then divide by 2.' },
      { eq: 'y = mx + b', for: 'b', ans: 'y - m*x', tex: 'y - mx', vars: ['y', 'm', 'x'], step: 'Subtract mx from both sides.' },
      { eq: 'y = mx + b', for: 'x', ans: '(y - b)/m', tex: '\\dfrac{y - b}{m}', vars: ['y', 'b', 'm'], step: 'Subtract b, then divide by m.' },
      { eq: 'V = lwh', for: 'h', ans: 'V/(l*w)', tex: '\\dfrac{V}{lw}', vars: ['V', 'l', 'w'], step: 'Divide both sides by lw.' },
      { eq: 'A = \\tfrac12 bh', for: 'h', ans: '2*A/b', tex: '\\dfrac{2A}{b}', vars: ['A', 'b'], step: 'Multiply both sides by 2, then divide by b.' },
      { eq: '2x + 3y = 12', for: 'y', ans: '4 - (2/3)*x', tex: '-\\tfrac{2}{3}x + 4', vars: ['x'], step: 'Subtract 2x from both sides, then divide every term by 3.' },
      { eq: '4x - 2y = 10', for: 'y', ans: '2*x - 5', tex: '2x - 5', vars: ['x'], step: 'Subtract 4x, then divide every term by −2.' },
      { eq: 'ax + b = c', for: 'x', ans: '(c - b)/a', tex: '\\dfrac{c - b}{a}', vars: ['a', 'b', 'c'], step: 'Subtract b, then divide by a.' },
    ];
    const pool = level <= 2 ? bank.slice(0, 4) : level <= 3 ? bank.slice(2, 8) : bank.slice(4);
    const item = r.pick(pool);
    return {
      prompt: `Solve ${t(item.eq)} for ${t(item.for)}. (Letters are case-sensitive.)`,
      answer: { kind: 'expr', value: item.ans, vars: item.vars, display: `${item.for} = ${item.tex}` },
      hints: ['Treat the other letters like numbers.', 'Undo operations in reverse order to isolate the variable.'],
      steps: [item.step, t(`${item.for} = ${item.tex}`)],
      placeholder: `${item.for} = ...`,
    };
  },
};

export const absValue: Skill = {
  id: 'a1-abs-value',
  name: 'Absolute Value Equations',
  unit: FUNC,
  grade: 'A1',
  std: 'A-REI.B.3, A-CED.A.1',
  gen(level, r) {
    if (level === 1) {
      const n = r.int(-10, 10);
      return {
        prompt: `Evaluate: ${t(`\\lvert ${n} \\rvert`)}`,
        answer: { kind: 'num', value: q(Math.abs(n)) },
        hints: ['Absolute value is the distance from 0, so it is never negative.'],
        steps: [t(`\\lvert ${n} \\rvert = ${Math.abs(n)}`)],
      };
    }
    // a|x + b| + c = d
    const a = level >= 4 ? r.int(2, 4) : 1;
    const b = r.int(-8, 8);
    const c = level >= 3 ? r.int(-8, 8) : 0;
    const k = level === 5 && r.bool(0.25) ? -r.int(1, 6) : r.int(0, 9);
    const d = a * k + c;
    const sols = k < 0 ? [] : k === 0 ? [q(-b)] : [q(k - b), q(-k - b)];
    const lhs = `${a === 1 ? '' : a}\\lvert ${lin(1, b)} \\rvert${c ? (c > 0 ? ' + ' + c : ' - ' + -c) : ''}`;
    return {
      prompt: `Solve: ${t(`${lhs} = ${d}`)}. List all solutions separated by commas, or type "no solution".`,
      answer: { kind: 'set', values: sols },
      hints: ['Isolate the absolute value first.', 'Then split into two equations: (inside) = +value and (inside) = −value.', 'An absolute value can never equal a negative number.'],
      steps: [
        t(`\\lvert ${lin(1, b)} \\rvert = ${k}`),
        k < 0 ? 'An absolute value cannot be negative, so there is no solution.' : k === 0 ? t(`${lin(1, b)} = 0 \\Rightarrow x = ${-b}`) : t(`${lin(1, b)} = ${k} \\text{ or } ${lin(1, b)} = ${-k} \\Rightarrow x = ${k - b} \\text{ or } x = ${-k - b}`),
      ],
      placeholder: 'e.g. 4, -10',
    };
  },
};

export const linearModels: Skill = {
  id: 'a1-linear-models',
  name: 'Linear Word Problems',
  unit: FUNC,
  grade: 'A1',
  std: 'A-CED.A.1, F-LE.A.2',
  gen(level, r) {
    const fee = r.int(2, 30), rate = r.int(2, 15);
    const n = r.int(2, 12);
    const total = fee + rate * n;
    const what = r.pick([
      { co: 'A gym', fee: 'sign-up fee', per: 'month', thing: 'months' },
      { co: 'A bike rental', fee: 'base fee', per: 'hour', thing: 'hours' },
      { co: 'A phone plan', fee: 'one-time fee', per: 'month', thing: 'months' },
    ]);
    if (level <= 2) {
      return {
        prompt: `${what.co} charges a ${t(money(q(fee)))} ${what.fee} plus ${t(money(q(rate)))} per ${what.per}. How much does it cost for ${n} ${what.thing}? (dollars)`,
        answer: { kind: 'num', value: q(total) },
        hints: ['Total = fee + rate × number.'],
        steps: [t(`${fee} + ${rate}(${n}) = ${total}`)],
      };
    }
    if (level <= 4) {
      return {
        prompt: `${what.co} charges a ${t(money(q(fee)))} ${what.fee} plus ${t(money(q(rate)))} per ${what.per}. ${r.pick(['Maya', 'Leo', 'Sam'])} paid ${t(money(q(total)))} in all. How many ${what.thing}?`,
        answer: { kind: 'num', value: q(n) },
        hints: ['Write an equation: fee + rate·x = total.', 'Subtract the fee, then divide by the rate.'],
        steps: [t(`${fee} + ${rate}x = ${total}`), t(`${rate}x = ${total - fee}`), t(`x = ${n}`)],
      };
    }
    // when are two plans equal?
    let fee2 = r.int(0, 40), rate2 = r.int(2, 15);
    if (rate2 === rate) rate2 += r.int(1, 4);
    const x = (fee2 - fee) / (rate - rate2);
    if (!Number.isInteger(x) || x <= 0) {
      fee2 = fee + (rate - rate2) * r.int(2, 10);
      if (fee2 < 0) return linearModels.gen(level, r);
    }
    const X = (fee2 - fee) / (rate - rate2);
    return {
      prompt: `Plan A: ${t(money(q(fee)))} plus ${t(money(q(rate)))} per ${what.per}. Plan B: ${t(money(q(fee2)))} plus ${t(money(q(rate2)))} per ${what.per}. After how many ${what.thing} do the plans cost the same?`,
      answer: { kind: 'num', value: q(X) },
      hints: ['Write an expression for each plan and set them equal.'],
      steps: [t(`${fee} + ${rate}x = ${fee2} + ${rate2}x`), t(`${polyTex([[rate - rate2, 'x']])} = ${fee2 - fee}`), t(`x = ${X}`)],
    };
  },
};

export const algebra1Skills = [polyAddSub, polyMul, factorGcf, factorTrinomial, factorSpecial, quadSolve, quadFormula, vertexForm, radicals, exponential, sequences, literalEq, absValue, linearModels];
void Rng;
void Q;
void lineTex;

// Grade 8 Common Core: exponents, roots, scientific notation, linear equations,
// slope and lines, functions, systems, transformations, Pythagorean theorem, volume.
import { Q, q, gcd } from '../engine/rational';
import { polyTex, lineTex } from '../engine/check';
import { Skill, Question } from './types';
import { Rng, t, p, mc, dec } from './util';
import { lineMatch, slopeKind, transformMatch, parallelPairName, functionGraphMatch, drawImage } from './pictures';

const POW = 'Power Plant: Exponents & Roots';
const LIN = 'Line Lab: Linear Equations & Functions';
const GEO = 'Transform Tower: Geometry';

export const exponentRules: Skill = {
  id: 'g8-exponents',
  name: 'Integer Exponents',
  unit: POW,
  grade: '8',
  std: '8.EE.A.1',
  gen(level, r) {
    if (level <= 3) {
      // numeric: b^m * b^n, b^m / b^n, (b^m)^n, b^-n, b^0
      const b = r.pick([2, 3, 4, 5, 10]);
      const kind = level === 1 ? r.int(0, 1) : level === 2 ? r.int(0, 3) : r.int(2, 4);
      let tex: string, e: number, steps: string[];
      if (kind === 0) {
        const m = r.int(1, 4), n = r.int(1, 3);
        e = m + n;
        tex = `${b}^{${m}} \\cdot ${b}^{${n}}`;
        steps = [`Same base: add the exponents. ${t(`${b}^{${m}+${n}} = ${b}^{${e}}`)}`];
      } else if (kind === 1) {
        const n = r.int(1, 3), m = n + r.int(0, 3);
        e = m - n;
        tex = `\\dfrac{${b}^{${m}}}{${b}^{${n}}}`;
        steps = [`Same base: subtract the exponents. ${t(`${b}^{${m}-${n}} = ${b}^{${e}}`)}`];
      } else if (kind === 2) {
        const m = r.int(-2, 3), n = r.pick([0, 2, -1]);
        e = m * n;
        tex = `(${b}^{${m}})^{${n}}`;
        steps = [`Power of a power: multiply the exponents. ${t(`${b}^{${m} \\cdot ${p(n)}} = ${b}^{${e}}`)}`];
      } else if (kind === 3) {
        e = -r.int(1, 3);
        tex = `${b}^{${e}}`;
        steps = [`A negative exponent means "one over": ${t(`${b}^{${e}} = \\dfrac{1}{${b}^{${-e}}}`)}`];
      } else {
        const m = r.int(-4, 2), n = r.int(-3, 3);
        e = m + n;
        tex = `${b}^{${m}} \\cdot ${b}^{${n}}`;
        steps = [`Same base: add the exponents. ${t(`${b}^{${m} + ${p(n)}} = ${b}^{${e}}`)}`];
      }
      if (Math.abs(e) > 6 || (b === 10 && Math.abs(e) > 4) || (b >= 4 && Math.abs(e) > 4)) return exponentRules.gen(level, r);
      const val = q(b).pow(e);
      steps.push(t(`${b}^{${e}} = ${val.tex()}`));
      return {
        prompt: `Evaluate: ${t(tex)}. Give an exact number (use a fraction if needed).`,
        answer: { kind: 'num', value: val },
        hints: ['Same base when multiplying → add exponents. Dividing → subtract. Power to a power → multiply.', 'Anything (except 0) to the power 0 is 1. A negative exponent flips it into a fraction.'],
        steps,
      };
    }
    // variable expressions: (a x^m y^n)(b x^p y^q) or quotient, answer with positive exponents
    const a = r.int(1, 6), b = r.int(1, 6);
    const m = r.int(-3, 5), n = r.int(1, 4), pp = r.int(-3, 4), qq = r.int(-2, 3);
    if (level === 4) {
      const X = m + pp, Y = n + qq;
      const value = `${a * b}*x^(${X})*y^(${Y})`;
      return {
        prompt: `Simplify, using only positive exponents: ${t(`(${mono(a, m, n)})(${mono(b, pp, qq)})`)}`,
        answer: { kind: 'expr', value, vars: ['x', 'y'], form: 'posExp' },
        hints: ['Multiply the numbers. Then add exponents of x, and add exponents of y.', 'Move any negative-exponent factor to the denominator to make it positive.'],
        steps: [t(`${a}\\cdot${b} = ${a * b}`), t(`x^{${m}+${p(pp)}} = x^{${X}},\\; y^{${n}+${p(qq)}} = y^{${Y}}`), `Answer: ${t(posExpTex(q(a * b), X, Y))}`],
        placeholder: 'e.g. 6x^5/y^2',
      };
    }
    // power of a monomial: (a x^m y^n)^k  with k in {2, 3, -1, -2}
    const k = r.pick([2, 3, -1, -2]);
    const a2 = r.int(1, 3);
    const m2 = r.int(-2, 3), n2 = r.int(1, 3);
    const coef = q(a2).pow(k);
    const X = m2 * k, Y = n2 * k;
    const value = `${coef.tex().includes('frac') ? `(${coef.n}/${coef.d})` : coef.n}*x^(${X})*y^(${Y})`;
    return {
      prompt: `Simplify, using only positive exponents: ${t(`(${mono(a2, m2, n2)})^{${k}}`)}`,
      answer: { kind: 'expr', value, vars: ['x', 'y'], form: 'posExp' },
      hints: ['Raise EVERY factor inside to the power: the number too.', 'Power to a power: multiply exponents.'],
      steps: [t(`${a2}^{${k}} = ${coef.tex()}`), t(`x^{${m2}\\cdot${p(k)}} = x^{${X}},\\; y^{${n2}\\cdot${p(k)}} = y^{${Y}}`), `Answer: ${t(posExpTex(coef, X, Y))}`],
      placeholder: 'e.g. y^4/(9x^2)',
    };
  },
};

function mono(a: number, m: number, n: number) {
  const xs = m === 0 ? '' : m === 1 ? 'x' : `x^{${m}}`;
  const ys = n === 0 ? '' : n === 1 ? 'y' : `y^{${n}}`;
  return `${a === 1 && (xs || ys) ? '' : a}${xs}${ys}`;
}

function posExpTex(c: Q, X: number, Y: number) {
  const top: string[] = [];
  const bot: string[] = [];
  if (c.n !== 1 || (X <= 0 && Y <= 0)) top.push(String(c.n));
  if (c.d !== 1) bot.push(String(c.d));
  const pw = (v: string, e: number) => (e === 1 ? v : `${v}^{${e}}`);
  if (X > 0) top.push(pw('x', X));
  if (X < 0) bot.push(pw('x', -X));
  if (Y > 0) top.push(pw('y', Y));
  if (Y < 0) bot.push(pw('y', -Y));
  const T = top.join('') || '1';
  return bot.length ? `\\dfrac{${T}}{${bot.join('')}}` : T;
}

export const sciNotation: Skill = {
  id: 'g8-sci-notation',
  name: 'Scientific Notation',
  unit: POW,
  grade: '8',
  std: '8.EE.A.3, 8.EE.A.4',
  gen(level, r) {
    const mant = () => q(r.int(10, 99), 10); // 1.0 .. 9.9
    if (level <= 2) {
      // standard -> scientific
      const m = mant();
      const e = level === 1 ? r.int(2, 7) : r.pick([-5, -4, -3, -2, 3, 4, 5, 6, 8]);
      const val = m.mul(q(10).pow(e));
      return {
        prompt: `Write ${t(standard(val))} in scientific notation.`,
        answer: { kind: 'sci', mant: m, exp: e },
        hints: ['Move the decimal point so there is exactly ONE nonzero digit before it.', 'Count how many places you moved it. Big numbers → positive exponent, small numbers → negative.'],
        steps: [t(`${standard(val)} = ${dec(m)} \\times 10^{${e}}`)],
        placeholder: 'e.g. 3.2 x 10^5',
      };
    }
    if (level === 3) {
      // scientific -> standard
      const m = mant();
      const e = r.pick([-4, -3, -2, 2, 3, 4, 5]);
      const val = m.mul(q(10).pow(e));
      return {
        prompt: `Write ${t(`${dec(m)} \\times 10^{${e}}`)} in standard form.`,
        answer: { kind: 'num', value: val },
        hints: [e > 0 ? `Move the decimal ${e} places to the right.` : `Move the decimal ${-e} places to the left.`],
        steps: [t(`${dec(m)} \\times 10^{${e}} = ${standard(val)}`)],
      };
    }
    // multiply / divide
    const a = q(r.int(1, 9) * (level === 5 ? 10 : 1) + (level === 5 ? r.int(0, 9) : 0), level === 5 ? 10 : 1);
    const b = q(r.int(1, 9));
    const e1 = r.int(-4, 6), e2 = r.int(-4, 4);
    const divide = r.bool();
    let raw: Q, rawE: number, tex: string;
    if (divide) {
      // pick so a/b terminates: use a = b * k
      const k = q(r.int(11, 95), 10);
      const A = k.mul(b);
      if (A.mul(10).isInt() === false || A.toNumber() >= 100) return sciNotation.gen(level, r);
      raw = A.div(b);
      rawE = e1 - e2;
      tex = `\\dfrac{${dec(A)} \\times 10^{${e1}}}{${dec(b)} \\times 10^{${e2}}}`;
      if (!(A.toNumber() < 10)) return sciNotation.gen(level, r);
    } else {
      raw = a.mul(b);
      rawE = e1 + e2;
      tex = `(${dec(a)} \\times 10^{${e1}})(${dec(b)} \\times 10^{${e2}})`;
    }
    // normalize raw * 10^rawE
    let m = raw, e = rawE;
    while (m.abs().cmp(10) >= 0) {
      m = m.div(10);
      e++;
    }
    while (m.abs().lt(1)) {
      m = m.mul(10);
      e--;
    }
    return {
      prompt: `${divide ? 'Divide' : 'Multiply'} and write the answer in scientific notation: ${t(tex)}`,
      answer: { kind: 'sci', mant: m, exp: e },
      hints: [divide ? 'Divide the decimal parts, and SUBTRACT the exponents.' : 'Multiply the decimal parts, and ADD the exponents.', 'If the decimal part is 10 or more (or less than 1), adjust it and the exponent.'],
      steps: [
        divide ? t(`${dec(raw.mul(b))} \\div ${dec(b)} = ${dec(raw)},\\quad 10^{${e1} - ${p(e2)}} = 10^{${rawE}}`) : t(`${dec(a)} \\times ${dec(b)} = ${dec(raw)},\\quad 10^{${e1} + ${p(e2)}} = 10^{${rawE}}`),
        ...(m.eq(raw) ? [] : [t(`${dec(raw)} \\times 10^{${rawE}} = ${dec(m)} \\times 10^{${e}}`)]),
      ],
      placeholder: 'e.g. 3.2 x 10^5',
    };
  },
};

/** Exact standard-form string for a terminating rational, with thousands separators omitted. */
function standard(v: Q): string {
  return dec(v);
}

export const roots: Skill = {
  id: 'g8-roots',
  name: 'Square Roots & Cube Roots',
  unit: POW,
  grade: '8',
  std: '8.EE.A.2, 8.NS.A.2',
  gen(level, r) {
    if (level === 1) {
      const n = r.int(1, 15);
      return {
        prompt: `Evaluate: ${t(`\\sqrt{${n * n}}`)}`,
        answer: { kind: 'num', value: q(n) },
        hints: [`What number times itself equals ${n * n}?`],
        steps: [t(`${n} \\times ${n} = ${n * n}`), t(`\\sqrt{${n * n}} = ${n}`)],
      };
    }
    if (level === 2) {
      const n = r.nz(-6, 6);
      return {
        prompt: `Evaluate: ${t(`\\sqrt[3]{${n ** 3}}`)}`,
        answer: { kind: 'num', value: q(n) },
        hints: [`What number cubed (times itself three times) equals ${n ** 3}?`, 'Cube roots of negative numbers are negative.'],
        steps: [t(`${p(n)}^3 = ${n ** 3}`), t(`\\sqrt[3]{${n ** 3}} = ${n}`)],
      };
    }
    if (level === 3) {
      // estimate: between which two integers
      let n: number;
      do n = r.int(2, 150);
      while (Number.isInteger(Math.sqrt(n)));
      const lo = Math.floor(Math.sqrt(n));
      const opts = [`${lo} \\text{ and } ${lo + 1}`, `${lo - 1} \\text{ and } ${lo}`, `${lo + 1} \\text{ and } ${lo + 2}`, `${Math.floor(n / 2)} \\text{ and } ${Math.floor(n / 2) + 1}`];
      return {
        prompt: `${t(`\\sqrt{${n}}`)} is between which two whole numbers?`,
        answer: mc(r, opts[0], opts.slice(1).filter((_, i) => i !== 0 || lo - 1 >= 0)),
        hints: ['Find the perfect squares just below and just above ' + n + '.'],
        steps: [t(`${lo}^2 = ${lo * lo} < ${n} < ${(lo + 1) ** 2} = ${lo + 1}^2`), `So ${t(`\\sqrt{${n}}`)} is between ${lo} and ${lo + 1}.`],
      };
    }
    // solve x^2 = k  or x^3 = k
    const cube = level === 5 && r.bool();
    const n = r.int(1, cube ? 5 : 12);
    if (cube) {
      const s = r.sign() * n;
      return {
        prompt: `Solve: ${t(`x^3 = ${s ** 3}`)}`,
        answer: { kind: 'num', value: q(s) },
        hints: ['Take the cube root of both sides.'],
        steps: [t(`x = \\sqrt[3]{${s ** 3}} = ${s}`)],
      };
    }
    const c = level === 5 ? r.int(2, 5) : 1;
    return {
      prompt: `Solve: ${t(`${c === 1 ? '' : c}x^2 = ${c * n * n}`)}. Give ALL solutions, separated by a comma.`,
      answer: { kind: 'set', values: [q(n), q(-n)] },
      hints: [...(c > 1 ? [`Divide both sides by ${c} first.`] : []), 'Take the square root of both sides. Remember there are TWO square roots: positive and negative.'],
      steps: [...(c > 1 ? [t(`x^2 = ${n * n}`)] : []), t(`x = \\pm\\sqrt{${n * n}} = \\pm ${n}`)],
      placeholder: 'e.g. 5, -5',
    };
  },
};

export const rationalIrrational: Skill = {
  id: 'g8-irrational',
  name: 'Rational vs. Irrational Numbers',
  unit: POW,
  grade: '8',
  std: '8.NS.A.1',
  gen(level, r) {
    const rationals = ['\\sqrt{49}', '\\tfrac{2}{3}', '0.\\overline{6}', '-5', '\\sqrt{\\tfrac{9}{16}}', '3.25', '\\sqrt{0.25}', '\\sqrt[3]{27}', '0', '\\tfrac{22}{7}', '0.121212\\ldots', '-\\sqrt{100}', '1.\\overline{3}', '\\sqrt{144}'];
    const irrationals = ['\\sqrt{2}', '\\pi', '\\sqrt{50}', '\\sqrt{12}', '-\\sqrt{7}', '\\sqrt[3]{10}', '2\\pi', '\\sqrt{0.5}', '\\tfrac{\\pi}{2}', '\\sqrt{99}', '3 + \\sqrt{5}', '0.1010010001\\ldots'];
    const wantIrr = r.bool();
    const correct = r.pick(wantIrr ? irrationals : rationals);
    const pool = r.shuffle(wantIrr ? rationals : irrationals);
    return {
      prompt: `Which number is ${wantIrr ? 'IRRATIONAL' : 'RATIONAL'}?`,
      answer: mc(r, correct, pool),
      hints: ['A rational number can be written as a fraction of two integers. Repeating decimals are rational!', 'Square roots of non-perfect squares, π, and non-repeating, non-ending decimals are irrational.'],
      steps: [`${t(correct)} is ${wantIrr ? 'irrational: it cannot be written as a fraction of integers' : 'rational: it can be written as a fraction of integers'}.`],
    };
  },
};

export const multiStepEq: Skill = {
  id: 'g8-multistep-eq',
  name: 'Multi-Step Equations',
  unit: LIN,
  grade: '8',
  std: '8.EE.C.7',
  gen(level, r) {
    if (level === 5 && r.bool(0.4)) {
      // number of solutions
      const a = r.nz(-6, 6), b = r.nz(-9, 9);
      const kind = r.int(0, 2); // 0 one, 1 none, 2 infinite
      const c = kind === 0 ? a + r.nz(-3, 3) : a;
      const d = kind === 1 ? b + r.nz(-5, 5) : kind === 2 ? b : r.int(-9, 9);
      const k = r.pick([2, 3]);
      // present as k(ax + b)/k style: lhs = k*a x + k*b, rhs = c*k x + d*k
      const L = polyTex([[k * a, 'x'], [k * b, '']]);
      const R = `${k}(${polyTex([[c, 'x'], [d, '']])})`;
      return {
        prompt: `How many solutions does this equation have? ${t(`${L} = ${R}`)}`,
        answer: { kind: 'choice', options: ['Exactly one', 'No solution', 'Infinitely many'], correct: kind },
        hints: ['Simplify both sides. Compare the x-coefficients and the constants.'],
        steps: [
          t(`${L} = ${polyTex([[k * c, 'x'], [k * d, '']])}`),
          kind === 0 ? 'The x-coefficients are different, so there is exactly one solution.' : kind === 1 ? 'Same x-coefficients but different constants: no solution.' : 'Both sides are identical: infinitely many solutions.',
        ],
      };
    }
    const x = level >= 4 ? q(r.nz(-24, 24), r.pick([1, 1, 2, 3])) : q(r.int(-10, 10));
    // a(x + b) + c = d x + e
    let a = level >= 3 ? r.nz(-6, 6) : 1;
    let dd = r.nz(-8, 8);
    let aa = r.nz(-8, 8);
    if (aa * a === dd) dd += 1;
    if (dd === 0) dd = 2;
    if (aa * a === dd) aa += 1;
    const b = level >= 3 ? r.nz(-9, 9) : 0;
    const c = r.int(-15, 15);
    // a(aa x + b) + c = dd x + e  ->  e = a*aa*x + a*b + c - dd*x
    const e = x.mul(a * aa).add(a * b + c).sub(x.mul(dd));
    if (!e.isInt()) return multiStepEq.gen(level, r);
    const lhs = level >= 3 ? `${a === 1 ? '' : a === -1 ? '-' : a}(${polyTex([[aa, 'x'], [b, '']])})${c ? (c > 0 ? ' + ' + c : ' - ' + -c) : ''}` : polyTex([[aa, 'x'], [c, '']]);
    const rhs = polyTex([[dd, 'x'], [e, '']]);
    const A = a * aa - dd, B = e.n - a * b - c;
    return {
      prompt: `Solve for x: ${t(`${lhs} = ${rhs}`)}`,
      answer: { kind: 'num', value: x },
      hints: [...(level >= 3 ? ['Distribute first.'] : []), 'Get all x-terms on one side and numbers on the other.', 'Then divide by the x-coefficient.'],
      steps: [
        ...(level >= 3 ? [t(`${polyTex([[a * aa, 'x'], [a * b + c, '']])} = ${rhs}`)] : []),
        t(`${polyTex([[A, 'x']])} = ${B}`),
        t(`x = ${B} \\div ${p(A)} = ${x.tex()}`),
      ],
    };
  },
};

export const slope: Skill = {
  id: 'g8-slope',
  name: 'Slope',
  unit: LIN,
  grade: '8',
  std: '8.EE.B.5, 8.EE.B.6',
  gen(level, r) {
    if (level <= 2 && r.bool(0.3)) return slopeKind(r);
    let x1: number, y1: number, x2: number, y2: number;
    do {
      x1 = r.int(-6, 6);
      y1 = r.int(-6, 6);
      x2 = r.int(-6, 6);
      y2 = r.int(-6, 6);
    } while (x1 === x2 || (level <= 2 && Math.abs(y2 - y1) % Math.abs(x2 - x1) !== 0) || (level === 1 && y1 === y2));
    const m = q(y2 - y1, x2 - x1);
    const fromGraph = level <= 2;
    return {
      prompt: fromGraph ? 'What is the slope of the line through the two points shown?' : `Find the slope of the line through ${t(`(${x1}, ${y1})`)} and ${t(`(${x2}, ${y2})`)}.`,
      answer: { kind: 'num', value: m },
      visual: fromGraph ? { type: 'plane', min: -7, max: 7, points: [{ x: x1, y: y1, label: 'A' }, { x: x2, y: y2, label: 'B' }], lines: [{ m: m.toNumber(), b: y1 - m.toNumber() * x1 }] } : undefined,
      hints: ['Slope = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁).', 'Uphill (left to right) is positive, downhill is negative.'],
      steps: [t(`m = \\dfrac{${y2} - ${p(y1)}}{${x2} - ${p(x1)}} = \\dfrac{${y2 - y1}}{${x2 - x1}} = ${m.tex()}`)],
    };
  },
};

export const graphLine: Skill = {
  id: 'g8-graph-line',
  name: 'Graphing Lines',
  unit: LIN,
  grade: '8',
  std: '8.F.A.3, 8.EE.B.6',
  gen(level, r) {
    if (level <= 3 && r.bool(0.3)) return lineMatch(r, level);
    const d = level <= 2 ? 1 : r.pick([1, 2, 3]);
    const m = q(r.nz(-3 * d, 3 * d), d);
    let b = q(r.int(-4, 4));
    // keep the second lattice point (x = denominator) on the -10..10 grid
    while (Math.abs(b.add(m.mul(m.d)).n) > 9) b = q(r.int(-4, 4));
    let eq = `y = ${lineTex(m, b)}`;
    let steps = [`The y-intercept is ${b.n}, so plot ${t(`(0, ${b.n})`)}.`, `The slope is ${t(m.tex())}: from there go ${m.d === 1 ? `over 1, ${m.n > 0 ? 'up' : 'down'} ${Math.abs(m.n)}` : `right ${m.d}, ${m.n > 0 ? 'up' : 'down'} ${Math.abs(m.n)}`}.`];
    if (level >= 4) {
      // standard form Ax + By = C with B != 0, solve for y
      const B = r.pick([1, 2, 3, -1, -2]);
      // y = m x + b  ->  -mB x + B y = bB ; need integers: scale by m.d
      const k = m.d;
      const A = -m.n * (B * k) / m.d;
      const Bc = B * k;
      const C = b.n * B * k;
      const g = gcd(gcd(Math.abs(A), Math.abs(Bc)), Math.abs(C)) || 1;
      eq = `${polyTex([[A / g, 'x'], [Bc / g, 'y']])} = ${C / g}`;
      steps = [`Solve for y: ${t(`y = ${lineTex(m, b)}`)}`, ...steps];
    }
    return {
      prompt: `Graph the line ${t(eq)}. Click two points on the line.`,
      answer: { kind: 'plotLine', m, b },
      hints: ['Start at the y-intercept (where x = 0).', 'Use the slope (rise over run) to find a second point.'],
      steps,
    };
  },
};

export const writeLine: Skill = {
  id: 'g8-write-line',
  name: 'Writing Linear Equations',
  unit: LIN,
  grade: '8',
  std: '8.F.B.4',
  gen(level, r) {
    const m = level <= 2 ? q(r.nz(-5, 5)) : q(r.nz(-6, 6), r.pick([1, 2, 3]));
    const b = q(r.int(-8, 8));
    const value = `(${m.toString()})*x + (${b.toString()})`;
    const ans = `y = ${lineTex(m, b)}`;
    if (level === 1) {
      return {
        prompt: `Write the equation of the line with slope ${t(m.tex())} and y-intercept ${t(b.tex())}, in the form y = mx + b.`,
        answer: { kind: 'expr', value, vars: ['x'], display: ans },
        hints: ['Plug the slope in for m and the y-intercept in for b.'],
        steps: [t(ans)],
        placeholder: 'y = ...',
      };
    }
    // two points
    let x1 = r.int(-5, 5), x2 = r.int(-5, 5);
    while (x2 === x1) x2 = r.int(-5, 5);
    if (!m.isInt()) {
      x1 = m.d * r.int(-2, 2);
      x2 = x1 + m.d * r.pick([1, 2]);
    }
    const y1 = m.mul(x1).add(b), y2 = m.mul(x2).add(b);
    const table = level >= 4 && r.bool();
    return {
      prompt: table ? 'Write the equation y = mx + b for the linear function in the table.' : `Write the equation of the line through ${t(`(${x1}, ${y1.tex()})`)} and ${t(`(${x2}, ${y2.tex()})`)} in the form y = mx + b.`,
      answer: { kind: 'expr', value, vars: ['x'], display: ans },
      visual: table ? { type: 'table', headers: ['x', 'y'], rows: [[x1, y1.toString()], [x2, y2.toString()], [x2 + (x2 - x1), m.mul(2 * x2 - x1).add(b).toString()]] } : undefined,
      hints: ['First find the slope m = (y₂ − y₁)/(x₂ − x₁).', 'Then plug one point into y = mx + b and solve for b.'],
      steps: [t(`m = \\dfrac{${y2.tex()} - ${p(y1)}}{${x2} - ${p(x1)}} = ${m.tex()}`), t(`${y1.tex()} = ${m.tex()}(${x1}) + b \\Rightarrow b = ${b.tex()}`), t(ans)],
      placeholder: 'y = ...',
    };
  },
};

export const functions: Skill = {
  id: 'g8-functions',
  name: 'Functions',
  unit: LIN,
  grade: '8',
  std: '8.F.A.1, 8.F.A.2',
  gen(level, r) {
    if (level <= 2) {
      const a = r.nz(-5, 5), b = r.int(-9, 9), x = r.int(-6, 6);
      const quad = level === 2;
      const c = r.nz(-3, 3);
      const val = quad ? c * x * x + a * x + b : a * x + b;
      const f = quad ? polyTex([[c, 'x^2'], [a, 'x'], [b, '']]) : polyTex([[a, 'x'], [b, '']]);
      return {
        prompt: `If ${t(`f(x) = ${f}`)}, find ${t(`f(${x})`)}.`,
        answer: { kind: 'num', value: q(val) },
        hints: [`Replace every x with ${t(p(x))}.`],
        steps: [t(`f(${x}) = ${quad ? `${c}${p(x)}^2 ${a < 0 ? '-' : '+'} ${Math.abs(a)}${p(x)} ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : `${a}${p(x)} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`} = ${val}`)],
      };
    }
    if (level === 3 && r.bool(0.5)) return functionGraphMatch(r);
    if (level === 3) {
      // is it a function?
      const xs = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 4);
      const isFn = r.bool();
      const pairs = xs.map((x) => [x, r.int(-5, 5)]);
      if (!isFn) pairs.push([pairs[r.int(0, 3)][0], 7 + r.int(0, 2)]);
      else pairs.push([5, pairs[r.int(0, 3)][1]]); // repeated y is fine
      const rows = r.shuffle(pairs);
      return {
        prompt: 'Does this table represent y as a FUNCTION of x?',
        answer: { kind: 'choice', options: ['Yes, it is a function', 'No, it is not a function'], correct: isFn ? 0 : 1 },
        visual: { type: 'table', headers: ['x', 'y'], rows },
        hints: ['A function gives exactly ONE output for each input.', 'Look for an x-value that appears twice with different y-values.'],
        steps: [isFn ? 'Every x-value has only one y-value (repeated y-values are OK), so it IS a function.' : 'One x-value is paired with two different y-values, so it is NOT a function.'],
      };
    }
    // rate of change / initial value from table
    const m = q(r.nz(-6, 6), r.pick([1, 1, 2]));
    const b = q(r.int(-10, 10));
    const start = r.int(-2, 2) * m.d;
    const xs = [0, 1, 2, 3].map((i) => start + i * m.d * r.pick([1]));
    const rows = xs.map((x) => [x, m.mul(x).add(b).toString()]);
    const askInit = level === 5 && r.bool();
    return {
      prompt: askInit ? 'This table shows a linear function. What is its initial value (the y-value when x = 0)?' : 'This table shows a linear function. What is its rate of change?',
      answer: { kind: 'num', value: askInit ? b : m },
      visual: { type: 'table', headers: ['x', 'y'], rows },
      hints: ['Rate of change = (change in y) ÷ (change in x).', ...(askInit ? ['Then work backwards (or forwards) to x = 0.'] : [])],
      steps: [t(`\\dfrac{\\Delta y}{\\Delta x} = \\dfrac{${m.mul(m.d).toString()}}{${m.d}} = ${m.tex()}`), ...(askInit ? [t(`b = y - mx = ${rows[0][1]} - ${p(m)}(${xs[0]}) = ${b.n}`)] : [])],
    };
  },
};

export const systems: Skill = {
  id: 'g8-systems',
  name: 'Systems of Equations',
  unit: LIN,
  grade: '8',
  std: '8.EE.C.8',
  gen(level, r) {
    const x = r.int(-6, 6), y = r.int(-6, 6);
    if (level === 1) {
      // y = m1 x + b1, y = m2 x + b2, graphed
      const m1 = r.nz(-3, 3);
      let m2 = r.nz(-3, 3);
      if (m2 === m1) m2 = -m1;
      const b1 = y - m1 * x, b2 = y - m2 * x;
      if (Math.abs(b1) > 7 || Math.abs(b2) > 7 || Math.abs(x) > 6) return systems.gen(level, r);
      return {
        prompt: `The graph shows ${t(`y = ${lineTex(q(m1), q(b1))}`)} and ${t(`y = ${lineTex(q(m2), q(b2))}`)}. What is the solution of the system? Type it as (x, y).`,
        answer: { kind: 'pair', x: q(x), y: q(y) },
        visual: { type: 'plane', min: -8, max: 8, lines: [{ m: m1, b: b1, color: '#5b8cff' }, { m: m2, b: b2, color: '#ff6b9a' }] },
        hints: ['The solution is where the two lines cross.'],
        steps: [`The lines intersect at ${t(`(${x}, ${y})`)}.`, `Check: ${t(`${m1}(${x}) + ${p(b1)} = ${y}`)} and ${t(`${m2}(${x}) + ${p(b2)} = ${y}`)} ✓`],
        placeholder: '(x, y)',
      };
    }
    if (level <= 3) {
      // substitution: y = mx + b and ax + cy = d
      const m = r.nz(-4, 4), b = y - m * x;
      const a = r.nz(-5, 5);
      let c = r.nz(-4, 4);
      if (a + c * m === 0) c = c + 1 === 0 ? 2 : c + 1;
      const d = a * x + c * y;
      return {
        prompt: `Solve the system: ${t(`y = ${lineTex(q(m), q(b))}`)} and ${t(`${polyTex([[a, 'x'], [c, 'y']])} = ${d}`)}. Type the answer as (x, y).`,
        answer: { kind: 'pair', x: q(x), y: q(y) },
        hints: ['Substitute the first equation for y into the second.', 'Solve for x, then plug x back in to find y.'],
        steps: [
          t(`${polyTex([[a, 'x']])} ${c < 0 ? '-' : '+'} ${Math.abs(c)}(${lineTex(q(m), q(b))}) = ${d}`),
          t(`${polyTex([[a + c * m, 'x'], [c * b, '']])} = ${d}`),
          t(`x = ${x}`),
          t(`y = ${m}(${x}) + ${p(b)} = ${y}`),
        ],
        placeholder: '(x, y)',
      };
    }
    // elimination: a1 x + b1 y = c1, a2 x + b2 y = c2 with nonzero determinant
    let a1, b1, a2, b2;
    do {
      a1 = r.nz(-6, 6);
      b1 = r.nz(-6, 6);
      a2 = r.nz(-6, 6);
      b2 = r.nz(-6, 6);
    } while (a1 * b2 - a2 * b1 === 0 || (level === 4 && Math.abs(b1) !== Math.abs(b2) && Math.abs(a1) !== Math.abs(a2)));
    const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
    return {
      prompt: `Solve the system: ${t(`${polyTex([[a1, 'x'], [b1, 'y']])} = ${c1}`)} and ${t(`${polyTex([[a2, 'x'], [b2, 'y']])} = ${c2}`)}. Type the answer as (x, y).`,
      answer: { kind: 'pair', x: q(x), y: q(y) },
      hints: ['Multiply one or both equations so a variable has opposite (or equal) coefficients.', 'Add or subtract the equations to eliminate it.'],
      steps: [
        `Eliminate y: multiply the first equation by ${b2} and the second by ${b1}, then subtract.`,
        t(`${polyTex([[a1 * b2 - a2 * b1, 'x']])} = ${c1 * b2 - c2 * b1}`),
        t(`x = ${x}`),
        `Substitute back: ${t(`${polyTex([[a1, 'x'], [b1, 'y']])} = ${c1} \\Rightarrow y = ${y}`)}`,
      ],
      placeholder: '(x, y)',
    };
  },
};

export const transformations: Skill = {
  id: 'g8-transformations',
  name: 'Transformations',
  unit: GEO,
  grade: '8',
  std: '8.G.A.1-4',
  gen(level, r) {
    if (level >= 2 && level <= 4 && r.bool(0.25)) return transformMatch(r, level);
    if (level <= 4 && r.bool(0.3)) return drawImage(r, level);
    const x = r.nz(-5, 5), y = r.nz(-5, 5);
    type T = { name: string; f: (x: number, y: number) => [number, number]; rule: string };
    const dx = r.nz(-4, 4), dy = r.nz(-4, 4);
    const k = r.pick([2, 3]);
    const all: T[] = [
      { name: `a translation ${Math.abs(dx)} unit${Math.abs(dx) > 1 ? 's' : ''} ${dx > 0 ? 'right' : 'left'} and ${Math.abs(dy)} unit${Math.abs(dy) > 1 ? 's' : ''} ${dy > 0 ? 'up' : 'down'}`, f: (a, b) => [a + dx, b + dy], rule: `(x, y) \\to (x ${dx > 0 ? '+' : '-'} ${Math.abs(dx)}, y ${dy > 0 ? '+' : '-'} ${Math.abs(dy)})` },
      { name: 'a reflection across the x-axis', f: (a, b) => [a, -b], rule: '(x, y) \\to (x, -y)' },
      { name: 'a reflection across the y-axis', f: (a, b) => [-a, b], rule: '(x, y) \\to (-x, y)' },
      { name: 'a rotation of 180° about the origin', f: (a, b) => [-a, -b], rule: '(x, y) \\to (-x, -y)' },
      { name: 'a rotation of 90° counterclockwise about the origin', f: (a, b) => [-b, a], rule: '(x, y) \\to (-y, x)' },
      { name: 'a rotation of 90° clockwise about the origin', f: (a, b) => [b, -a], rule: '(x, y) \\to (y, -x)' },
      { name: `a dilation by a scale factor of ${k} centered at the origin`, f: (a, b) => [k * a, k * b], rule: `(x, y) \\to (${k}x, ${k}y)` },
      { name: 'a reflection across the line y = x', f: (a, b) => [b, a], rule: '(x, y) \\to (y, x)' },
    ];
    const pool = level === 1 ? all.slice(0, 1) : level === 2 ? all.slice(0, 3) : level === 3 ? all.slice(0, 6) : all;
    const T = r.pick(pool);
    let [X, Y] = T.f(x, y);
    if (Math.abs(X) > 9 || Math.abs(Y) > 9) {
      return transformations.gen(level, r);
    }
    const plot = level <= 3 && r.bool();
    let steps = [t(T.rule), t(`(${x}, ${y}) \\to (${X}, ${Y})`)];
    let prompt = `Point A is at ${t(`(${x}, ${y})`)}. Where is its image A′ after ${T.name}?`;
    if (level === 5) {
      // composition with a translation
      const T2 = all[r.int(1, 5)];
      const [X2, Y2] = T2.f(X, Y);
      if (Math.abs(X2) > 9 || Math.abs(Y2) > 9) return transformations.gen(level, r);
      prompt = `Point A is at ${t(`(${x}, ${y})`)}. It goes through ${T.name}, THEN ${T2.name}. Where does it end up?`;
      steps = [t(`(${x}, ${y}) \\to (${X}, ${Y})`) + ' after the first move', t(`(${X}, ${Y}) \\to (${X2}, ${Y2})`) + ' after the second'];
      X = X2;
      Y = Y2;
    }
    return {
      prompt: plot ? prompt + ' Click to plot A′.' : prompt + ' Type it as (x, y).',
      answer: plot ? { kind: 'plotPoint', x: X, y: Y } : { kind: 'pair', x: q(X), y: q(Y) },
      visual: plot ? undefined : { type: 'plane', min: -10, max: 10, points: [{ x, y, label: 'A' }] },
      hints: [`Rule: ${t(T.rule)}`],
      steps,
      placeholder: '(x, y)',
    };
  },
};

export const triangleAngles: Skill = {
  id: 'g8-triangle-angles',
  name: 'Angles in Triangles & Parallel Lines',
  unit: GEO,
  grade: '8',
  std: '8.G.A.5',
  gen(level, r) {
    if (level <= 2) {
      const a = r.int(20, 100), b = r.int(20, 160 - a - 0);
      const c = 180 - a - b;
      if (c <= 5) return triangleAngles.gen(level, r);
      const exterior = level === 2 && r.bool();
      return {
        prompt: exterior
          ? `Two interior angles of a triangle are ${a}° and ${b}°. What is the measure of the exterior angle at the third vertex?`
          : `Two angles of a triangle measure ${a}° and ${b}°. What is the third angle?`,
        answer: { kind: 'num', value: q(exterior ? a + b : c) },
        visual: { type: 'angles', kind: 'triangle', labels: [`${a}°`, `${b}°`, exterior ? '' : '?'] },
        hints: [exterior ? 'An exterior angle equals the sum of the two REMOTE interior angles.' : 'The angles of a triangle add to 180°.'],
        steps: [exterior ? t(`${a}^\\circ + ${b}^\\circ = ${a + b}^\\circ`) : t(`180^\\circ - ${a}^\\circ - ${b}^\\circ = ${c}^\\circ`)],
      };
    }
    if (level === 3 && r.bool(0.4)) return parallelPairName(r);
    if (level === 3) {
      // parallel lines: relationship type
      const ang = r.int(30, 150);
      const rel = r.pick([
        { name: 'corresponding', same: true },
        { name: 'alternate interior', same: true },
        { name: 'alternate exterior', same: true },
        { name: 'same-side (consecutive) interior', same: false },
      ]);
      const ans = rel.same ? ang : 180 - ang;
      return {
        prompt: `Two parallel lines are cut by a transversal. Two angles are ${rel.name} angles. One measures ${ang}°. What does the other measure?`,
        answer: { kind: 'num', value: q(ans) },
        visual: { type: 'angles', kind: 'parallel', labels: [`${ang}°`] },
        hints: ['Corresponding, alternate interior, and alternate exterior angles are EQUAL.', 'Same-side interior angles are SUPPLEMENTARY (add to 180°).'],
        steps: [rel.same ? `${rel.name[0].toUpperCase() + rel.name.slice(1)} angles are equal: ${ans}°.` : t(`180^\\circ - ${ang}^\\circ = ${ans}^\\circ`)],
      };
    }
    // algebra in triangles: (ax + b), (cx + d), (ex + f) sum 180
    const x = r.int(4, 25);
    const a = r.int(1, 4), c = r.int(1, 4), e = r.int(1, 3);
    const b = r.int(-10, 20), d = r.int(-10, 20);
    const f = 180 - (a + c + e) * x - b - d;
    const A = a * x + b, B = c * x + d, C = e * x + f;
    if (A <= 0 || B <= 0 || C <= 0) return triangleAngles.gen(level, r);
    const ask = level === 5 ? 'Find the measure of the LARGEST angle.' : 'Find x.';
    const largest = Math.max(A, B, C);
    return {
      prompt: `The angles of a triangle measure ${t(`(${polyTex([[a, 'x'], [b, '']])})^\\circ`)}, ${t(`(${polyTex([[c, 'x'], [d, '']])})^\\circ`)}, and ${t(`(${polyTex([[e, 'x'], [f, '']])})^\\circ`)}. ${ask}`,
      answer: { kind: 'num', value: q(level === 5 ? largest : x) },
      hints: ['Add the three expressions and set the total equal to 180.', ...(level === 5 ? ['Then plug x into each expression.'] : [])],
      steps: [
        t(`${polyTex([[a + c + e, 'x'], [b + d + f, '']])} = 180`),
        t(`${a + c + e}x = ${180 - b - d - f} \\Rightarrow x = ${x}`),
        ...(level === 5 ? [`Angles: ${A}°, ${B}°, ${C}°. The largest is ${largest}°.`] : []),
      ],
    };
  },
};

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29], [9, 40, 41], [12, 16, 20], [15, 20, 25], [10, 24, 26]];

export const pythagorean: Skill = {
  id: 'g8-pythagorean',
  name: 'Pythagorean Theorem',
  unit: GEO,
  grade: '8',
  std: '8.G.B.6-8',
  gen(level, r) {
    if (level <= 2) {
      const [a, b, c] = r.pick(TRIPLES);
      const findHyp = level === 1 || r.bool();
      return {
        prompt: findHyp ? `A right triangle has legs ${a} and ${b}. How long is the hypotenuse?` : `A right triangle has a leg of ${a} and a hypotenuse of ${c}. How long is the other leg?`,
        answer: { kind: 'num', value: q(findHyp ? c : b) },
        visual: { type: 'rightTriangle', a: String(a), b: findHyp ? String(b) : '?', c: findHyp ? '?' : String(c) },
        hints: ['a² + b² = c², where c is the hypotenuse (the side across from the right angle).'],
        steps: findHyp ? [t(`${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}`), t(`c = \\sqrt{${c * c}} = ${c}`)] : [t(`${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}`), t(`b = \\sqrt{${b * b}} = ${b}`)],
      };
    }
    if (level === 3) {
      // converse: is it a right triangle?
      const [a, b, c] = r.pick(TRIPLES);
      const right = r.bool();
      const c2 = right ? c : c + r.pick([-1, 1]);
      return {
        prompt: `Is a triangle with sides ${a}, ${b}, and ${c2} a right triangle?`,
        answer: { kind: 'choice', options: ['Yes', 'No'], correct: a * a + b * b === c2 * c2 ? 0 : 1 },
        hints: ['Check whether (short side)² + (middle side)² = (long side)².'],
        steps: [t(`${a}^2 + ${b}^2 = ${a * a + b * b}`), t(`${c2}^2 = ${c2 * c2}`), a * a + b * b === c2 * c2 ? 'They match, so YES.' : 'They do not match, so NO.'],
      };
    }
    if (level === 4) {
      // non-triple, simplified radical answer
      let a: number, b: number, s: number;
      do {
        a = r.int(1, 9);
        b = r.int(1, 9);
        s = a * a + b * b;
      } while (Number.isInteger(Math.sqrt(s)));
      const [k, rad] = simplifyRoot(s);
      return {
        prompt: `A right triangle has legs ${a} and ${b}. Find the exact length of the hypotenuse as a simplified square root.`,
        answer: { kind: 'radical', coef: k, rad },
        visual: { type: 'rightTriangle', a: String(a), b: String(b), c: '?' },
        hints: ['a² + b² = c²', 'Simplify the square root by pulling out perfect-square factors.'],
        steps: [t(`c^2 = ${a * a} + ${b * b} = ${s}`), t(`c = \\sqrt{${s}}${k > 1 ? ` = ${k}\\sqrt{${rad}}` : ''}`)],
        placeholder: 'e.g. 2√13 or 2sqrt(13)',
      };
    }
    // distance between points
    const [a, b, c] = r.pick(TRIPLES.filter((t3) => t3[2] <= 15));
    const x1 = r.int(-6, 3), y1 = r.int(-6, 3);
    const sx = r.sign(), sy = r.sign();
    const swap = r.bool();
    const dx = (swap ? b : a) * sx, dy = (swap ? a : b) * sy;
    return {
      prompt: `Find the distance between ${t(`(${x1}, ${y1})`)} and ${t(`(${x1 + dx}, ${y1 + dy})`)}.`,
      answer: { kind: 'num', value: q(c) },
      hints: ['Draw a right triangle: the horizontal and vertical distances are the legs.'],
      steps: [`Horizontal: ${Math.abs(dx)}, vertical: ${Math.abs(dy)}`, t(`d = \\sqrt{${Math.abs(dx)}^2 + ${Math.abs(dy)}^2} = \\sqrt{${c * c}} = ${c}`)],
    };
  },
};

export function simplifyRoot(n: number): [number, number] {
  let k = 1, rad = n;
  for (let f = 2; f * f <= rad; f++) {
    while (rad % (f * f) === 0) {
      rad /= f * f;
      k *= f;
    }
  }
  return [k, rad];
}

export const volume: Skill = {
  id: 'g8-volume',
  name: 'Volume: Cylinders, Cones & Spheres',
  unit: GEO,
  grade: '8',
  std: '8.G.C.9',
  gen(level, r): Question {
    const kind = level === 1 ? 'cylinder' : level === 2 ? r.pick(['cylinder', 'cone']) : r.pick(['cylinder', 'cone', 'sphere']);
    const rad = r.int(1, level <= 3 ? 6 : 10);
    if (kind === 'cylinder') {
      const h = r.int(2, 12);
      const useD = level >= 3 && r.bool();
      const V = rad * rad * h;
      return {
        prompt: `A cylinder has a ${useD ? 'diameter' : 'radius'} of ${useD ? 2 * rad : rad} cm and a height of ${h} cm. Find its volume in terms of π.`,
        answer: { kind: 'expr', value: `${V}*pi`, vars: ['pi'] },
        visual: { type: 'solid', kind: 'cylinder', labels: { [useD ? 'd' : 'r']: String(useD ? 2 * rad : rad), h: String(h) } },
        hints: [...(useD ? ['Radius = diameter ÷ 2.'] : []), 'V = πr²h'],
        steps: [...(useD ? [t(`r = ${rad}`)] : []), t(`V = \\pi (${rad})^2(${h}) = ${V}\\pi`)],
        placeholder: 'e.g. 48pi',
      };
    }
    if (kind === 'cone') {
      let h = r.int(2, 12);
      if ((rad * rad * h) % 3 !== 0) h = 3 * r.int(1, 4);
      const V = (rad * rad * h) / 3;
      return {
        prompt: `A cone has a radius of ${rad} in and a height of ${h} in. Find its volume in terms of π.`,
        answer: { kind: 'expr', value: `${V}*pi`, vars: ['pi'] },
        visual: { type: 'solid', kind: 'cone', labels: { r: String(rad), h: String(h) } },
        hints: ['A cone is one third of a cylinder: V = ⅓πr²h'],
        steps: [t(`V = \\tfrac13 \\pi (${rad})^2 (${h}) = \\tfrac13 \\cdot ${rad * rad * h}\\pi = ${V}\\pi`)],
        placeholder: 'e.g. 12pi',
      };
    }
    const r3 = level >= 4 ? r.pick([3, 6, 9, 3, 6]) : r.pick([3, 6]);
    const V = q(4 * r3 ** 3, 3);
    return {
      prompt: `A sphere has a radius of ${r3} m. Find its volume in terms of π.`,
      answer: { kind: 'expr', value: `${V.toString()}*pi`, vars: ['pi'] },
      visual: { type: 'solid', kind: 'sphere', labels: { r: String(r3) } },
      hints: ['V = (4/3)πr³'],
      steps: [t(`V = \\tfrac43 \\pi (${r3})^3 = \\tfrac43 \\cdot ${r3 ** 3} \\pi = ${V.tex()}\\pi`)],
      placeholder: 'e.g. 36pi',
    };
  },
};

export const grade8Skills = [exponentRules, sciNotation, roots, rationalIrrational, multiStepEq, slope, graphLine, writeLine, functions, systems, transformations, triangleAngles, pythagorean, volume];
void Rng;

// Grade 7 (Math 7 / 7.2): rational numbers, proportions, percents, expressions,
// equations & inequalities, geometry, probability, statistics.
import { Q, q, gcd } from '../engine/rational';
import { polyTex } from '../engine/check';
import { Skill, Question } from './types';
import { Rng, t, p, money, NAMES, dec } from './util';
import { anglePairName } from './pictures';

const NUM = 'Number Ninjas: Rational Numbers';
const PROP = 'Ratio Rapids: Proportions & Percents';
const EXPR = 'Expression Engine: Expressions & Equations';
const GEO7 = 'Shape Shop: Geometry';
const DATA = 'Chance Canyon: Probability & Statistics';

/** A random "nice" rational for a given level: integers, then decimals, then fractions. */
function niceRational(r: Rng, level: number, max = 12): Q {
  if (level <= 2) return q(r.nz(-max, max));
  if (level === 3) return q(r.nz(-max * 10, max * 10), 10);
  const d = r.pick([2, 3, 4, 5, 6, 8]);
  return q(r.nz(-2 * d, 2 * d), d);
}

export const intAddSub: Skill = {
  id: 'g7-add-sub',
  name: 'Adding & Subtracting Integers and Rationals',
  unit: NUM,
  grade: '7',
  std: '7.NS.A.1',
  gen(level, r) {
    const a = niceRational(r, level);
    const b = niceRational(r, level);
    const op = r.bool() ? '+' : '-';
    let ans = op === '+' ? a.add(b) : a.sub(b);
    let tex = `${a.tex()} ${op} ${p(b)}`;
    const steps: string[] = [];
    if (op === '-') steps.push(`Subtracting is adding the opposite: ${t(`${a.tex()} - ${p(b)} = ${a.tex()} + ${p(b.neg())}`)}`);
    if (level === 5) {
      const c = niceRational(r, 4);
      tex += ` - ${p(c)}`;
      const partial = ans;
      ans = ans.sub(c);
      steps.push(`Left to right: ${t(`${a.tex()} ${op} ${p(b)} = ${partial.tex()}`)}`, `Then ${t(`${partial.tex()} - ${p(c)} = ${ans.tex()}`)}`);
    } else {
      if (level >= 4 && a.d !== b.d) {
        const L = (a.d * b.d) / gcd(a.d, b.d);
        const fa = new Q(a.n * (L / a.d), 1).n, fb = b.n * (L / b.d);
        steps.push(`Use the common denominator ${L}: ${t(`\\tfrac{${fa}}{${L}} ${op} \\left(\\tfrac{${fb}}{${L}}\\right)`)}`);
      }
      steps.push(t(`${tex} = ${ans.tex()}`));
    }
    const isInt = level <= 2;
    return {
      prompt: `Calculate: ${t(tex)}`,
      answer: { kind: 'num', value: ans, form: level >= 4 ? 'simplest' : 'any' },
      hints: [
        'Adding a negative is like moving left on the number line.',
        'Subtracting a number is the same as adding its opposite.',
        ...(isInt ? [] : ['Line up decimal points, or use a common denominator for fractions.']),
      ],
      steps,
      visual: level === 1 && Math.abs(a.n) + Math.abs(b.n) <= 14 ? { type: 'numberline', min: -15, max: 15, step: 1, points: [{ v: a.toNumber(), label: 'start' }] } : undefined,
      placeholder: level >= 4 ? 'fraction like -7/6' : undefined,
    };
  },
};

export const mulDiv: Skill = {
  id: 'g7-mul-div',
  name: 'Multiplying & Dividing Rationals',
  unit: NUM,
  grade: '7',
  std: '7.NS.A.2',
  gen(level, r) {
    let a: Q, b: Q;
    if (level <= 2) {
      a = q(r.nz(-12, 12));
      b = q(r.nz(-12, 12));
    } else if (level === 3) {
      a = q(r.nz(-9, 9) * 10 + r.int(0, 9), 10);
      if (a.n === 0) a = q(3, 10);
      b = q(r.nz(-9, 9));
    } else {
      a = q(r.nz(-9, 9), r.pick([2, 3, 4, 5, 6, 7, 8, 9]));
      b = q(r.nz(-9, 9), r.pick([2, 3, 4, 5, 6, 7, 8, 9]));
    }
    const div = level === 2 || (level >= 4 && r.bool());
    let ans: Q, tex: string;
    if (div) {
      if (level === 2) {
        // integer division with integer result
        const prod = a.mul(b);
        tex = `${prod.tex()} \\div ${p(b)}`;
        ans = a;
      } else {
        tex = `${a.tex()} \\div ${p(b)}`;
        ans = a.div(b);
      }
    } else {
      tex = `${a.tex()} \\times ${p(b)}`;
      ans = a.mul(b);
    }
    const signNote = ans.n === 0 ? 'The answer is 0.' : ans.n > 0 ? 'Same signs give a positive answer.' : 'Different signs give a negative answer.';
    return {
      prompt: `Calculate: ${t(tex)}`,
      answer: { kind: 'num', value: ans, form: level >= 4 ? 'simplest' : 'any' },
      hints: ['First decide the sign: same signs → positive, different signs → negative.', ...(level >= 4 ? ['To divide by a fraction, multiply by its reciprocal.'] : [])],
      steps: [signNote, t(`${tex} = ${ans.tex()}`)],
    };
  },
};

export const numberLinePlace: Skill = {
  id: 'g7-number-line',
  name: 'Rationals on the Number Line',
  unit: NUM,
  grade: '7',
  std: '6.NS.C.6, 7.NS.A.1',
  gen(level, r) {
    const d = level <= 1 ? 1 : level === 2 ? 2 : r.pick([2, 4, 3, 5]);
    const span = level <= 2 ? 6 : 3;
    let n = r.int(-span * d, span * d);
    if (level >= 3 && n % d === 0) n = n > 0 ? n - 1 : n + 1;
    const v = q(n, d);
    const showMixed = level >= 4 && r.bool();
    const decimalOk = v.isTerminating() && level >= 3 && r.bool();
    const label = decimalOk ? dec(v) : showMixed ? v.mixedTex() : v.tex();
    return {
      prompt: `Place ${t(label)} on the number line. Click (or tap) its exact spot.`,
      answer: { kind: 'numberline', value: v, min: -span, max: span, step: q(1, d) },
      hints: [`Each small tick on this line is ${t(q(1, d).tex())}.`, v.n < 0 ? 'Negative numbers go to the LEFT of 0.' : 'Positive numbers go to the RIGHT of 0.'],
      steps: [`${t(label + ' = ' + v.tex())}`, `Count ${Math.abs(n)} tick${Math.abs(n) === 1 ? '' : 's'} of ${t(q(1, d).tex())} ${v.n < 0 ? 'left' : 'right'} from 0.`],
    };
  },
};

export const proportional: Skill = {
  id: 'g7-proportional',
  name: 'Proportional Relationships',
  unit: PROP,
  grade: '7',
  std: '7.RP.A.2',
  gen(level, r) {
    const k = level <= 2 ? q(r.int(2, 9)) : q(r.int(1, 9), r.pick([2, 4, 5]));
    const xs = r.shuffle([1, 2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 4).sort((a, b) => a - b).map((x) => x * (k.isInt() ? 1 : k.d));
    const rows = xs.map((x) => [x, dec(k.mul(x))]);
    if (level >= 4 && r.bool()) {
      // Is it proportional?
      const broken = r.bool();
      const shift = r.nz(1, 3);
      const rows2 = xs.map((x) => [x, dec(k.mul(x).add(broken ? shift : 0))]);
      return {
        prompt: 'Is the relationship between x and y in this table proportional?',
        answer: { kind: 'choice', options: ['Yes', 'No'], correct: broken ? 1 : 0 },
        visual: { type: 'table', headers: ['x', 'y'], rows: rows2 },
        hints: ['In a proportional relationship, y ÷ x is the same for every row.'],
        steps: [
          ...rows2.map(([x, y]) => t(`${y} \\div ${x} = ${Q.fromDecimalString(String(y)).div(Number(x)).tex()}`)),
          broken ? 'The ratios are not all equal, so it is NOT proportional.' : 'Every ratio is the same, so it IS proportional.',
        ],
      };
    }
    return {
      prompt: level === 5
        ? `y is proportional to x. When ${t('x = ' + xs[0])}, ${t('y = ' + dec(k.mul(xs[0])))}. Find y when ${t('x = ' + xs[3])}.`
        : 'The table shows a proportional relationship. What is the constant of proportionality (k in y = kx)?',
      answer: { kind: 'num', value: level === 5 ? k.mul(xs[3]) : k },
      visual: level === 5 ? undefined : { type: 'table', headers: ['x', 'y'], rows },
      hints: ['The constant of proportionality is k = y ÷ x.', ...(level === 5 ? ['Find k first, then multiply.'] : [])],
      steps: level === 5
        ? [t(`k = ${dec(k.mul(xs[0]))} \\div ${xs[0]} = ${k.tex()}`), t(`y = ${k.tex()} \\times ${xs[3]} = ${dec(k.mul(xs[3]))}`)]
        : [t(`k = \\dfrac{y}{x} = \\dfrac{${rows[0][1]}}{${rows[0][0]}} = ${k.tex()}`), `Check another row: ${t(`${rows[1][1]} \\div ${rows[1][0]} = ${k.tex()}`)} ✓`],
    };
  },
};

export const percent: Skill = {
  id: 'g7-percent',
  name: 'Percents: Tax, Tip, Discount & Change',
  unit: PROP,
  grade: '7',
  std: '7.RP.A.3',
  gen(level, r) {
    const kind = level === 1 ? 0 : level === 2 ? r.int(0, 1) : level === 3 ? r.int(1, 2) : r.int(2, 4);
    const pct = r.pick(level <= 2 ? [10, 20, 25, 50, 75] : [5, 8, 12, 15, 18, 20, 25, 30, 35, 40, 60]);
    const P = q(pct, 100);
    switch (kind) {
      case 0: {
        const base = r.int(2, 30) * 4 * (pct === 75 || pct === 25 ? 1 : 5);
        const ans = P.mul(base);
        return {
          prompt: `What is ${pct}% of ${base}?`,
          answer: { kind: 'num', value: ans },
          hints: [`${pct}% means ${pct} out of 100, or ${t(dec(P))}.`],
          steps: [t(`${pct}\\% \\text{ of } ${base} = ${dec(P)} \\times ${base} = ${dec(ans)}`)],
        };
      }
      case 1: {
        // discount, price in whole dollars -> sale price exact cents
        const price = r.int(8, 120);
        const off = P.mul(price);
        const sale = q(price).sub(off);
        return {
          prompt: `A jacket costs ${t(money(q(price)))}. It is on sale for ${pct}% off. What is the sale price in dollars?`,
          answer: { kind: 'num', value: sale },
          hints: ['Find the discount amount first.', 'Then subtract it from the original price.'],
          steps: [`Discount: ${t(`${dec(P)} \\times ${price} = ${money(off)}`)}`, `Sale price: ${t(`${money(q(price))} - ${money(off)} = ${money(sale)}`)}`],
          placeholder: 'dollars, e.g. 42.50',
        };
      }
      case 2: {
        // percent increase / decrease
        const orig = r.int(2, 40) * 5;
        const up = r.bool();
        const pct2 = r.pick([10, 20, 25, 40, 50, 60, 75]);
        const delta = q(pct2, 100).mul(orig);
        if (!delta.isInt()) return percent.gen(level, r);
        const nw = up ? orig + delta.n : orig - delta.n;
        return {
          prompt: `A number changes from ${orig} to ${nw}. What is the percent ${up ? 'increase' : 'decrease'}? (Enter just the number, like 25)`,
          answer: { kind: 'num', value: q(pct2) },
          hints: ['Percent change = (amount of change) ÷ (ORIGINAL amount) × 100.'],
          steps: [`Change: ${t(`${Math.abs(nw - orig)}`)}`, t(`\\dfrac{${Math.abs(nw - orig)}}{${orig}} = ${dec(q(pct2, 100))} = ${pct2}\\%`)],
          placeholder: 'percent, e.g. 25',
        };
      }
      case 3: {
        // tax + tip on a bill in cents
        const billC = q(r.int(48, 320) * 25, 100); // bills in quarters keep the tip exact to the cent
        const tip = r.pick([15, 20, 25]);
        const total = billC.mul(q(100 + tip, 100));
        if (!total.mul(100).isInt()) return percent.gen(level, r);
        return {
          prompt: `A dinner bill is ${t(money(billC))}. The family leaves a ${tip}% tip. What is the total, including the tip, in dollars?`,
          answer: { kind: 'num', value: total },
          hints: [`The tip is ${tip}% of the bill.`, `Total = bill + tip, or bill × ${dec(q(100 + tip, 100))}.`],
          steps: [`Tip: ${t(`${dec(q(tip, 100))} \\times ${money(billC)} = ${money(billC.mul(q(tip, 100)))}`)}`, `Total: ${t(`${money(billC)} + ${money(billC.mul(q(tip, 100)))} = ${money(total)}`)}`],
          placeholder: 'dollars, e.g. 41.40',
        };
      }
      default: {
        // find the whole
        const part = P.mul(r.int(2, 20) * 20);
        if (!part.isInt()) return percent.gen(level, r);
        const whole = part.div(P);
        return {
          prompt: `${part.n} is ${pct}% of what number?`,
          answer: { kind: 'num', value: whole },
          hints: [`Write an equation: ${t(`${dec(P)} \\times n = ${part.n}`)}.`],
          steps: [t(`${dec(P)} \\, n = ${part.n}`), t(`n = ${part.n} \\div ${dec(P)} = ${dec(whole)}`)],
        };
      }
    }
  },
};

export const simpleInterest: Skill = {
  id: 'g7-interest',
  name: 'Simple Interest',
  unit: PROP,
  grade: '7',
  std: '7.RP.A.3',
  gen(level, r) {
    const P = r.int(2, 50) * 100;
    const rate = level <= 2 ? r.pick([2, 3, 4, 5, 6]) : r.pick([1.5, 2.5, 3.5, 4.5]);
    const years = r.int(2, level <= 3 ? 5 : 10);
    const R = Q.fromDecimalString(String(rate)).div(100);
    const I = R.mul(P).mul(years);
    const askTotal = level >= 3 && r.bool();
    const ans = askTotal ? I.add(P) : I;
    return {
      prompt: `${r.pick(NAMES)} puts ${t(money(q(P)))} in a savings account that earns ${rate}% simple interest per year. ${askTotal ? `How much money is in the account after ${years} years?` : `How much interest is earned in ${years} years?`} (dollars)`,
      answer: { kind: 'num', value: ans },
      hints: ['Simple interest: I = P × r × t, with r written as a decimal.', ...(askTotal ? ['The total is the original amount PLUS the interest.'] : [])],
      steps: [t(`I = ${P} \\times ${dec(R)} \\times ${years} = ${money(I)}`), ...(askTotal ? [t(`\\text{Total} = ${money(q(P))} + ${money(I)} = ${money(ans)}`)] : [])],
      placeholder: 'dollars',
    };
  },
};

export const scaleDrawing: Skill = {
  id: 'g7-scale',
  name: 'Scale Drawings',
  unit: PROP,
  grade: '7',
  std: '7.G.A.1',
  gen(level, r) {
    const s = r.pick(level <= 2 ? [2, 5, 10, 20, 50] : [4, 6, 12, 15, 25, 40]);
    const cm = level <= 2 ? q(r.int(2, 15)) : q(r.int(3, 30), 2);
    const real = cm.mul(s);
    const reverse = level >= 3 && r.bool();
    return {
      prompt: reverse
        ? `On a map, 1 cm represents ${s} km. Two towns are ${dec(real)} km apart. How far apart are they on the map, in cm?`
        : `On a map, 1 cm represents ${s} km. Two towns are ${dec(cm)} cm apart on the map. What is the actual distance in km?`,
      answer: { kind: 'num', value: reverse ? cm : real },
      hints: ['Set up a proportion: 1 cm / ' + s + ' km.', reverse ? 'Divide the real distance by ' + s + '.' : 'Multiply the map distance by ' + s + '.'],
      steps: reverse ? [t(`${dec(real)} \\div ${s} = ${dec(cm)} \\text{ cm}`)] : [t(`${dec(cm)} \\times ${s} = ${dec(real)} \\text{ km}`)],
    };
  },
};

export const likeTerms: Skill = {
  id: 'g7-like-terms',
  name: 'Simplifying Expressions',
  unit: EXPR,
  grade: '7',
  std: '7.EE.A.1',
  gen(level, r) {
    // a(bx + c) + dx + e  ->  (ab + d)x + (ac + e)
    const a = level <= 1 ? 1 : level <= 3 ? r.int(2, 6) : r.nz(-6, 6);
    const b = r.nz(-5, 9), c = r.nz(-9, 9), d = r.nz(-8, 8), e = level <= 2 ? 0 : r.nz(-9, 9);
    const X = a * b + d, C = a * c + e;
    const inner = polyTex([[b, 'x'], [c, '']]);
    let tex: string;
    if (level <= 1) tex = polyTex([[b, 'x'], [c, ''], [d, 'x']]);
    else tex = `${a === -1 ? '-' : a === 1 ? '' : a}(${inner})` + polyTex([[d, 'x'], [e, '']]).replace(/^(?!-)/, ' + ').replace(/^-/, ' - ');
    const ansTex = polyTex([[X, 'x'], [C, '']]);
    const value = `${X}*x + ${C}`;
    return {
      prompt: `Simplify: ${t(tex)}`,
      answer: { kind: 'expr', value, vars: ['x'], form: 'combined' },
      hints: [...(level > 1 ? ['Distribute first: multiply the number outside by EACH term inside the parentheses.'] : []), 'Then combine like terms: x-terms together, numbers together.'],
      steps: level <= 1
        ? [`x-terms: ${t(`${polyTex([[b, 'x'], [d, 'x']]).replace(/x(?= [+-])/, 'x')} = ${polyTex([[X, 'x']])}`)}`, `Answer: ${t(ansTex)}`]
        : [
            `Distribute: ${t(polyTex([[a * b, 'x'], [a * c, '']]) + polyTex([[d, 'x'], [e, '']]).replace(/^(?!-)/, ' + ').replace(/^-/, ' - '))}`,
            `Combine x-terms: ${t(`${a * b} + ${p(d)} = ${X}`)}; numbers: ${t(`${a * c} + ${p(e)} = ${C}`)}`,
            `Answer: ${t(ansTex)}`,
          ],
      placeholder: 'e.g. 5x - 3',
    };
  },
};

/** Build a linear equation question px + q = r or p(x + q) = r with solution x. */
export const twoStepEq: Skill = {
  id: 'g7-two-step-eq',
  name: 'Two-Step Equations',
  unit: EXPR,
  grade: '7',
  std: '7.EE.B.4a',
  gen(level, r) {
    let x: Q;
    if (level <= 2) x = q(level === 1 ? r.int(1, 12) : r.nz(-12, 12));
    else if (level === 3) x = q(r.nz(-30, 30), r.pick([2, 4, 5]));
    else x = q(r.nz(-12, 12));
    if (level <= 3) {
      const P = level === 1 ? r.int(2, 9) : r.nz(-9, 9) || 2;
      const Pq = P === 1 || P === -1 ? 2 * P : P;
      const qq = r.nz(-20, 20);
      const rr = x.mul(Pq).add(qq);
      return {
        prompt: `Solve for x: ${t(`${polyTex([[Pq, 'x'], [qq, '']])} = ${rr.tex()}`)}`,
        answer: { kind: 'num', value: x },
        hints: [`Undo the ${qq > 0 ? 'addition' : 'subtraction'} first: ${qq > 0 ? 'subtract' : 'add'} ${Math.abs(qq)} on both sides.`, `Then divide both sides by ${Pq}.`],
        steps: [t(`${Pq}x = ${rr.tex()} ${qq > 0 ? '-' : '+'} ${Math.abs(qq)} = ${rr.sub(qq).tex()}`), t(`x = ${rr.sub(qq).tex()} \\div ${p(Pq)} = ${x.tex()}`)],
      };
    }
    if (level === 4) {
      // p(x + q) = r
      const P = r.pick([2, 3, 4, 5, 6, -2, -3, -4]);
      const qq = r.nz(-9, 9);
      const rr = x.add(qq).mul(P);
      return {
        prompt: `Solve for x: ${t(`${P}(${polyTex([[1, 'x'], [qq, '']])}) = ${rr.tex()}`)}`,
        answer: { kind: 'num', value: x },
        hints: [`Divide both sides by ${P} first (or distribute).`],
        steps: [t(`x ${qq > 0 ? '+' : '-'} ${Math.abs(qq)} = ${rr.tex()} \\div ${p(P)} = ${rr.div(P).tex()}`), t(`x = ${rr.div(P).tex()} ${qq > 0 ? '-' : '+'} ${Math.abs(qq)} = ${x.tex()}`)],
      };
    }
    // fraction coefficient: (a/b)x + c = d
    const b = r.pick([2, 3, 4, 5]);
    const a = r.nz(-5, 5);
    const coef = q(a, b);
    const xx = q(r.nz(-6, 6) * b);
    const c = r.nz(-10, 10);
    const d = coef.mul(xx).add(c);
    return {
      prompt: `Solve for x: ${t(`${polyTex([[coef, 'x'], [c, '']])} = ${d.tex()}`)}`,
      answer: { kind: 'num', value: xx },
      hints: [`Undo ${t(c > 0 ? '+' + c : String(c))} first.`, `Then multiply both sides by the reciprocal ${t(coef.inv().tex())}.`],
      steps: [t(`${polyTex([[coef, 'x']])} = ${d.sub(c).tex()}`), t(`x = ${d.sub(c).tex()} \\times ${p(coef.inv())} = ${xx.tex()}`)],
    };
  },
};

const OPS = ['<', '>', '<=', '>='] as const;
const FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' } as const;
const OPTEX = { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' } as const;

export const twoStepIneq: Skill = {
  id: 'g7-two-step-ineq',
  name: 'Two-Step Inequalities',
  unit: EXPR,
  grade: '7',
  std: '7.EE.B.4b',
  gen(level, r) {
    const x = r.int(-8, 8);
    const P = level <= 2 ? r.int(2, 6) : r.pick([2, 3, 4, 5, -2, -3, -4, -5]);
    const qq = r.nz(-12, 12);
    const op = r.pick(OPS);
    const rr = P * x + qq;
    const finalOp = P < 0 ? FLIP[op] : op;
    const graph = level === 2 || level === 4;
    const q0: Question = {
      prompt: `Solve ${t(`${polyTex([[P, 'x'], [qq, '']])} ${OPTEX[op]} ${rr}`)}${graph ? ' and graph the solution on the number line.' : '. Pick the sign, then type the number.'}`,
      answer: graph ? { kind: 'ineqLine', op: finalOp, value: x, min: -10, max: 10 } : { kind: 'ineq', v: 'x', op: finalOp, value: q(x) },
      hints: [
        `${qq > 0 ? 'Subtract' : 'Add'} ${Math.abs(qq)} on both sides, then divide by ${P}.`,
        ...(P < 0 ? ['Watch out: dividing by a NEGATIVE number flips the inequality sign!'] : []),
        ...(graph ? ['Use an open circle for < or >, and a closed (filled) circle for ≤ or ≥.'] : []),
      ],
      steps: [
        t(`${P}x ${OPTEX[op]} ${rr} ${qq > 0 ? '-' : '+'} ${Math.abs(qq)} = ${rr - qq}`),
        t(`x ${OPTEX[finalOp]} ${rr - qq} \\div ${p(P)} = ${x}`) + (P < 0 ? ' (the sign flipped because we divided by a negative)' : ''),
        ...(graph ? [`${finalOp.length === 2 ? 'Closed' : 'Open'} circle at ${x}, shading to the ${finalOp[0] === '>' ? 'right' : 'left'}.`] : []),
      ],
    };
    return q0;
  },
};

export const angles: Skill = {
  id: 'g7-angles',
  name: 'Angle Relationships',
  unit: GEO7,
  grade: '7',
  std: '7.G.B.5',
  gen(level, r) {
    if (level <= 2 && r.bool(0.3)) return anglePairName(r);
    const kind = r.pick(['linear', 'vertical', 'complement'] as const);
    const total = kind === 'linear' ? 180 : kind === 'complement' ? 90 : 0;
    if (level <= 2) {
      const a = kind === 'complement' ? r.int(10, 80) : r.int(20, 160);
      const ans = kind === 'vertical' ? a : total - a;
      return {
        prompt:
          kind === 'linear'
            ? `Two angles form a straight line (they are supplementary). One angle is ${a}°. What is the other angle?`
            : kind === 'complement'
              ? `Two angles are complementary. One is ${a}°. What is the other?`
              : `Two lines cross. One of the angles formed is ${a}°. What is the angle VERTICAL (opposite) to it?`,
        answer: { kind: 'num', value: q(ans) },
        visual: { type: 'angles', kind, labels: [`${a}°`, '?'] },
        hints: [kind === 'linear' ? 'Supplementary angles add to 180°.' : kind === 'complement' ? 'Complementary angles add to 90°.' : 'Vertical angles are equal.'],
        steps: [kind === 'vertical' ? `Vertical angles are equal, so the angle is ${a}°.` : t(`${total}^\\circ - ${a}^\\circ = ${ans}^\\circ`)],
      };
    }
    // algebra: (ax + b) and (cx + d)
    const x = r.int(3, 20);
    const a = r.int(1, 5), c = r.int(1, 5);
    let b: number, d: number;
    if (kind === 'vertical') {
      // ax + b = cx + d, a != c
      const c2 = a === c ? c + 1 : c;
      b = r.int(-10, 30);
      d = (a - c2) * x + b;
      const A1 = a * x + b;
      if (A1 <= 0 || A1 >= 180) return angles.gen(level, r);
      return {
        prompt: `Two lines intersect. Vertical angles measure ${t(`(${polyTex([[a, 'x'], [b, '']])})^\\circ`)} and ${t(`(${polyTex([[c2, 'x'], [d, '']])})^\\circ`)}. Find x.`,
        answer: { kind: 'num', value: q(x) },
        visual: { type: 'angles', kind: 'vertical', labels: [`(${polyTex([[a, 'x'], [b, '']])})°`, `(${polyTex([[c2, 'x'], [d, '']])})°`] },
        hints: ['Vertical angles are equal, so set the expressions equal.'],
        steps: [t(`${polyTex([[a, 'x'], [b, '']])} = ${polyTex([[c2, 'x'], [d, '']])}`), t(`${polyTex([[a - c2, 'x']])} = ${d - b}`), t(`x = ${x}`)],
      };
    }
    // a x + b + c x + d = total
    b = r.int(-10, 20);
    d = total - (a + c) * x - b;
    const A1 = a * x + b, A2 = c * x + d;
    if (A1 <= 0 || A2 <= 0) return angles.gen(level, r);
    return {
      prompt: `Two angles are ${kind === 'linear' ? 'supplementary' : 'complementary'}. They measure ${t(`(${polyTex([[a, 'x'], [b, '']])})^\\circ`)} and ${t(`(${polyTex([[c, 'x'], [d, '']])})^\\circ`)}. ${level >= 4 ? 'Find the measure of the first angle, in degrees.' : 'Find x.'}`,
      answer: { kind: 'num', value: q(level >= 4 ? A1 : x) },
      visual: { type: 'angles', kind, labels: [`(${polyTex([[a, 'x'], [b, '']])})°`, `(${polyTex([[c, 'x'], [d, '']])})°`] },
      hints: [`The two angles add up to ${total}°.`, ...(level >= 4 ? ['After finding x, plug it back in to get the angle.'] : [])],
      steps: [
        t(`${polyTex([[a, 'x'], [b, '']])} + ${polyTex([[c, 'x'], [d, '']])} = ${total}`),
        t(`${a + c}x ${b + d >= 0 ? '+' : '-'} ${Math.abs(b + d)} = ${total}`),
        t(`x = ${x}`),
        ...(level >= 4 ? [t(`${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${A1}^\\circ`)] : []),
      ],
    };
  },
};

export const circles: Skill = {
  id: 'g7-circles',
  name: 'Circles: Area & Circumference',
  unit: GEO7,
  grade: '7',
  std: '7.G.B.4',
  gen(level, r) {
    const useD = level >= 2 && r.bool();
    const rad = r.int(1, level <= 2 ? 10 : 20);
    const area = level >= 3 ? r.bool() : level === 2;
    const ans = area ? `${rad * rad}*pi` : `${2 * rad}*pi`;
    if (level === 5) {
      // reverse: given area k*pi find radius
      return {
        prompt: `A circle has an area of ${t(`${rad * rad}\\pi`)} square units. What is its radius?`,
        answer: { kind: 'num', value: q(rad) },
        hints: ['Area = πr². Set πr² equal to the area and divide both sides by π.'],
        steps: [t(`\\pi r^2 = ${rad * rad}\\pi`), t(`r^2 = ${rad * rad}`), t(`r = ${rad}`)],
      };
    }
    return {
      prompt: `A circle has a ${useD ? 'diameter' : 'radius'} of ${useD ? 2 * rad : rad} units. Find its ${area ? 'area' : 'circumference'}. Give your answer in terms of π (type pi or use the π button).`,
      answer: { kind: 'expr', value: ans, vars: ['pi'] },
      visual: { type: 'circle', label: String(useD ? 2 * rad : rad), kind: useD ? 'd' : 'r' },
      hints: [...(useD ? ['The radius is half the diameter.'] : []), area ? 'Area = πr²' : 'Circumference = 2πr (or πd)'],
      steps: [
        ...(useD ? [t(`r = ${2 * rad} \\div 2 = ${rad}`)] : []),
        area ? t(`A = \\pi r^2 = \\pi (${rad})^2 = ${rad * rad}\\pi`) : t(`C = 2\\pi r = 2\\pi(${rad}) = ${2 * rad}\\pi`),
      ],
      placeholder: 'e.g. 16pi',
    };
  },
};

export const areaVolume: Skill = {
  id: 'g7-area-volume',
  name: 'Area, Surface Area & Volume',
  unit: GEO7,
  grade: '7',
  std: '7.G.B.6',
  gen(level, r) {
    const kind = level <= 1 ? 0 : level === 2 ? r.int(0, 1) : level === 3 ? r.int(1, 2) : r.int(2, 3);
    if (kind === 0) {
      const b = r.int(2, 20), h = r.int(2, 20);
      const A = q(b * h, 2);
      return {
        prompt: `A triangle has a base of ${b} cm and a height of ${h} cm. What is its area in square cm?`,
        answer: { kind: 'num', value: A },
        hints: ['Area of a triangle = ½ × base × height.'],
        steps: [t(`A = \\tfrac{1}{2}(${b})(${h}) = ${dec(A)}`)],
      };
    }
    if (kind === 1) {
      const b1 = r.int(2, 15), b2 = r.int(2, 15), h = r.int(2, 12);
      const A = q((b1 + b2) * h, 2);
      return {
        prompt: `A trapezoid has parallel bases of ${b1} m and ${b2} m and a height of ${h} m. What is its area in square meters?`,
        answer: { kind: 'num', value: A },
        hints: ['Area of a trapezoid = ½ × (base₁ + base₂) × height.'],
        steps: [t(`A = \\tfrac{1}{2}(${b1} + ${b2})(${h}) = \\tfrac{1}{2}(${b1 + b2})(${h}) = ${dec(A)}`)],
      };
    }
    const l = r.int(2, 12), w = r.int(2, 12), h = r.int(2, 12);
    if (kind === 2) {
      return {
        prompt: `A rectangular prism is ${l} in long, ${w} in wide and ${h} in tall. What is its volume in cubic inches?`,
        answer: { kind: 'num', value: q(l * w * h) },
        visual: { type: 'solid', kind: 'prism', labels: { l: String(l), w: String(w), h: String(h) } },
        hints: ['Volume = length × width × height.'],
        steps: [t(`V = ${l} \\times ${w} \\times ${h} = ${l * w * h}`)],
      };
    }
    const SA = 2 * (l * w + l * h + w * h);
    return {
      prompt: `A rectangular prism is ${l} in long, ${w} in wide and ${h} in tall. What is its total surface area in square inches?`,
      answer: { kind: 'num', value: q(SA) },
      visual: { type: 'solid', kind: 'prism', labels: { l: String(l), w: String(w), h: String(h) } },
      hints: ['A box has 6 faces in 3 matching pairs.', 'SA = 2(lw + lh + wh)'],
      steps: [t(`lw = ${l * w},\\; lh = ${l * h},\\; wh = ${w * h}`), t(`SA = 2(${l * w} + ${l * h} + ${w * h}) = ${SA}`)],
    };
  },
};

export const probability: Skill = {
  id: 'g7-probability',
  name: 'Probability',
  unit: DATA,
  grade: '7',
  std: '7.SP.C.5-8',
  gen(level, r) {
    if (level <= 2) {
      const red = r.int(1, 9), blue = r.int(1, 9), green = level === 2 ? r.int(1, 9) : 0;
      const total = red + blue + green;
      const target = r.pick(green ? ['red', 'blue', 'green'] : ['red', 'blue']);
      const count = target === 'red' ? red : target === 'blue' ? blue : green;
      const P = q(count, total);
      return {
        prompt: `A bag has ${red} red, ${blue} blue${green ? `, and ${green} green` : ''} marbles. You pick one without looking. What is the probability it is ${target}? (fraction)`,
        answer: { kind: 'num', value: P },
        hints: ['Probability = (number of ways to get what you want) ÷ (total number of outcomes).'],
        steps: [t(`P(\\text{${target}}) = \\dfrac{${count}}{${total}}${P.d !== total ? ' = ' + P.tex() : ''}`)],
        placeholder: 'fraction, e.g. 3/8',
      };
    }
    if (level === 3) {
      // two dice sum
      const s = r.int(2, 12);
      const ways = 6 - Math.abs(7 - s);
      const P = q(ways, 36);
      return {
        prompt: `You roll two fair six-sided dice. What is the probability that the sum is ${s}?`,
        answer: { kind: 'num', value: P },
        hints: ['There are 6 × 6 = 36 equally likely outcomes.', `Count the pairs that add to ${s}.`],
        steps: [`Pairs that sum to ${s}: ${pairsSum(s)}`, t(`P = \\dfrac{${ways}}{36}${P.d !== 36 ? ' = ' + P.tex() : ''}`)],
        placeholder: 'fraction',
      };
    }
    if (level === 4) {
      // independent: coin and die, or two spins
      const k = r.int(1, 5);
      const heads = r.bool();
      const P = q(1, 2).mul(q(k, 6));
      return {
        prompt: `You flip a fair coin and roll a fair six-sided die. What is the probability of getting ${heads ? 'heads' : 'tails'} AND a number less than ${k + 1}?`,
        answer: { kind: 'num', value: P },
        hints: ['For independent events, multiply the probabilities.'],
        steps: [t(`P(\\text{${heads ? 'heads' : 'tails'}}) = \\tfrac{1}{2}`), t(`P(\\text{less than } ${k + 1}) = \\tfrac{${k}}{6}`), t(`\\tfrac12 \\times \\tfrac{${k}}{6} = ${P.tex()}`)],
        placeholder: 'fraction',
      };
    }
    // without replacement
    const a = r.int(2, 7), b = r.int(2, 7);
    const n = a + b;
    const P = q(a, n).mul(q(a - 1, n - 1));
    return {
      prompt: `A box has ${a} chocolate and ${b} vanilla cookies. You take one, eat it, then take another. What is the probability BOTH are chocolate?`,
      answer: { kind: 'num', value: P },
      hints: ['After you eat the first cookie, there is one fewer cookie AND one fewer chocolate.'],
      steps: [t(`\\dfrac{${a}}{${n}} \\times \\dfrac{${a - 1}}{${n - 1}} = \\dfrac{${a * (a - 1)}}{${n * (n - 1)}} = ${P.tex()}`)],
      placeholder: 'fraction',
    };
  },
};

function pairsSum(s: number) {
  const out: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const j = s - i;
    if (j >= 1 && j <= 6) out.push(`(${i},${j})`);
  }
  return out.join(', ');
}

export const statistics: Skill = {
  id: 'g7-stats',
  name: 'Mean, Median, Range & MAD',
  unit: DATA,
  grade: '7',
  std: '6.SP.B.5, 7.SP.B.3',
  gen(level, r) {
    const n = level <= 2 ? r.int(5, 7) : r.int(5, 8);
    let vals: number[];
    const measure = level <= 1 ? r.pick(['mean', 'median', 'range'] as const) : level <= 3 ? r.pick(['mean', 'median'] as const) : r.pick(['mean', 'MAD'] as const);
    for (;;) {
      vals = Array.from({ length: n }, () => r.int(1, 20));
      const sum = vals.reduce((s, v) => s + v, 0);
      if (measure === 'mean' && level <= 3 && sum % n !== 0) continue;
      if (measure === 'MAD' && sum % n !== 0) continue;
      break;
    }
    const sorted = vals.slice().sort((a, b) => a - b);
    const sum = vals.reduce((s, v) => s + v, 0);
    const mean = q(sum, n);
    let ans: Q;
    let steps: string[];
    if (measure === 'mean') {
      ans = mean;
      steps = [t(`\\text{sum} = ${vals.join(' + ')} = ${sum}`), t(`\\text{mean} = ${sum} \\div ${n} = ${mean.isTerminating() ? dec(mean) : mean.tex()}`)];
    } else if (measure === 'median') {
      const m = n % 2 ? q(sorted[(n - 1) / 2]) : q(sorted[n / 2 - 1] + sorted[n / 2], 2);
      ans = m;
      steps = [`In order: ${sorted.join(', ')}`, n % 2 ? `The middle value is ${m.n}.` : `Two middle values: ${sorted[n / 2 - 1]} and ${sorted[n / 2]}, their average is ${dec(m)}.`];
    } else if (measure === 'range') {
      ans = q(sorted[n - 1] - sorted[0]);
      steps = [t(`${sorted[n - 1]} - ${sorted[0]} = ${ans.n}`)];
    } else {
      const devs = vals.map((v) => Math.abs(v - mean.n));
      ans = q(devs.reduce((s, v) => s + v, 0), n);
      steps = [
        t(`\\text{mean} = ${sum} \\div ${n} = ${mean.n}`),
        `Distances from the mean: ${devs.join(', ')}`,
        t(`\\text{MAD} = ${devs.reduce((s, v) => s + v, 0)} \\div ${n} = ${ans.isTerminating() ? dec(ans) : ans.tex()}`),
      ];
    }
    return {
      prompt: `Find the ${measure === 'MAD' ? 'mean absolute deviation (MAD)' : measure} of this data: ${vals.join(', ')}`,
      answer: { kind: 'num', value: ans },
      visual: level <= 2 ? { type: 'dots', values: vals, min: 0, max: 20 } : undefined,
      hints: [
        measure === 'mean' ? 'Add all the values, then divide by how many there are.'
          : measure === 'median' ? 'Put the values in order and find the middle. With an even count, average the two middle values.'
            : measure === 'range' ? 'Range = largest − smallest.'
              : 'Find the mean, then the distance of each value from the mean, then average those distances.',
      ],
      steps,
    };
  },
};

export const grade7Skills = [intAddSub, mulDiv, numberLinePlace, proportional, percent, simpleInterest, scaleDrawing, likeTerms, twoStepEq, twoStepIneq, angles, circles, areaVolume, probability, statistics];

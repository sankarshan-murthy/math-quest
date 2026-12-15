// Grade 6 foundations (core for Math 6.1 and 6.2, review for later courses)
import { Q, q, gcd, lcm } from '../engine/rational';
import { Skill } from './types';
import { t, money, NAMES } from './util';
import { RATIO_UNIT, NUMBER_UNIT, VARIABLE_UNIT } from './grade6more';

export const unitRate: Skill = {
  id: 'g6-unit-rate',
  name: 'Unit Rates',
  unit: RATIO_UNIT,
  grade: '6',
  std: '6.RP.A.2, 6.RP.A.3',
  gen(level, r) {
    const name = r.pick(NAMES);
    if (level <= 2) {
      // whole-number unit rate
      const rate = r.int(2, level === 1 ? 9 : 25);
      const n = r.int(3, level === 1 ? 6 : 12);
      const ctx = r.pick([
        { what: 'pages', verb: 'reads', per: 'hours', one: 'hour' },
        { what: 'miles', verb: 'bikes', per: 'hours', one: 'hour' },
        { what: 'words', verb: 'types', per: 'minutes', one: 'minute' },
        { what: 'laps', verb: 'swims', per: 'days', one: 'day' },
      ]);
      const total = rate * n;
      return {
        prompt: `${name} ${ctx.verb} ${total} ${ctx.what} in ${n} ${ctx.per} at a steady pace. How many ${ctx.what} per ${ctx.one}?`,
        answer: { kind: 'num', value: q(rate) },
        hints: ['A unit rate is the amount for 1 of something.', `Divide the ${ctx.what} by the number of ${ctx.per}.`],
        steps: [`Unit rate $= \\dfrac{${total}\\text{ ${ctx.what}}}{${n}\\text{ ${ctx.per}}}$`, `$${total} \\div ${n} = ${rate}$`, `So ${rate} ${ctx.what} per ${ctx.one}.`],
      };
    }
    if (level <= 4) {
      // price per item, exact cents
      const cents = r.int(level === 3 ? 25 : 12, level === 3 ? 250 : 199);
      const n = r.int(3, level === 3 ? 8 : 16);
      const total = q(cents * n, 100);
      const item = r.pick(['pencils', 'granola bars', 'stickers', 'notebooks', 'apples']);
      return {
        prompt: `A pack of ${n} ${item} costs ${t(money(total))}. What is the price of one? (Answer in dollars, like 1.25)`,
        answer: { kind: 'num', value: q(cents, 100) },
        hints: ['Price for one = total price ÷ number of items.'],
        steps: [`${t(money(total) + ' \\div ' + n)}`, `${t('= ' + money(q(cents, 100)))} per item`],
        placeholder: 'dollars, e.g. 1.25',
      };
    }
    // better buy
    const a = r.int(3, 8);
    const b = a + r.int(2, 6);
    let pa = r.int(20, 90);
    let pb = r.int(20, 90);
    // ensure unit prices differ
    while (q(pa, a).eq(q(pb, b))) pb++;
    const ua = q(pa, a);
    const ub = q(pb, b);
    const totalA = q(pa * 10, 100); // dimes so totals look like money
    const totalB = q(pb * 10, 100);
    const better = ua.lt(ub) ? 0 : 1;
    return {
      prompt: `Store A sells ${a} juice boxes for ${t(money(totalA))}. Store B sells ${b} juice boxes for ${t(money(totalB))}. Which is the better buy (lower price per box)?`,
      answer: { kind: 'choice', options: ['Store A', 'Store B'], correct: better },
      hints: ['Find the price of ONE juice box at each store, then compare.'],
      steps: [
        `Store A: ${t(money(totalA) + ' \\div ' + a + ' \\approx ' + '\\$' + (totalA.toNumber() / a).toFixed(3))} per box`,
        `Store B: ${t(money(totalB) + ' \\div ' + b + ' \\approx ' + '\\$' + (totalB.toNumber() / b).toFixed(3))} per box`,
        `Store ${better === 0 ? 'A' : 'B'} has the lower price per box.`,
      ],
    };
  },
};

export const fractionDivision: Skill = {
  id: 'g6-frac-div',
  name: 'Dividing Fractions',
  unit: NUMBER_UNIT,
  grade: '6',
  std: '6.NS.A.1',
  gen(level, r) {
    let a: Q, b: Q;
    if (level === 1) {
      a = q(r.int(1, 6));
      b = q(1, r.int(2, 6));
    } else if (level === 2) {
      a = q(r.int(1, 7), r.int(2, 9));
      b = q(r.int(1, 7), r.int(2, 9));
    } else if (level === 3) {
      a = q(r.int(1, 3)).add(q(r.int(1, 3), 4));
      b = q(r.int(1, 5), r.int(2, 6));
    } else {
      a = q(r.int(1, 4)).add(q(r.int(1, 4), r.int(5, 8)));
      b = q(r.int(1, 3)).add(q(r.int(1, 2), r.int(3, 5)));
    }
    const ans = a.div(b);
    const prompt = level === 5
      ? `A ribbon is ${t(a.mixedTex())} yards long. How many pieces, each ${t(b.mixedTex())} yards long, can be cut from it? (Give the exact amount, even if it is not a whole number.)`
      : `Divide: ${t(a.mixedTex() + ' \\div ' + b.mixedTex())}`;
    return {
      prompt,
      answer: { kind: 'num', value: ans, form: 'simplest' },
      hints: ['Write any mixed numbers as improper fractions first.', 'Dividing by a fraction is the same as multiplying by its reciprocal (flip it).'],
      steps: [
        `${t(a.tex() + ' \\div ' + b.tex())}`,
        `${t('= ' + a.tex() + ' \\times ' + b.inv().tex())} (multiply by the reciprocal)`,
        `${t('= ' + ans.tex())}${ans.isInt() || Math.abs(ans.n) < ans.d ? '' : t('\\; = ' + ans.mixedTex())}`,
      ],
      placeholder: 'fraction like 7/4, or a mixed number 1 3/4',
    };
  },
};

export const gcfLcm: Skill = {
  id: 'g6-gcf-lcm',
  name: 'GCF & LCM',
  unit: NUMBER_UNIT,
  grade: '6',
  std: '6.NS.B.4',
  gen(level, r) {
    const max = [12, 24, 48, 72, 100][level - 1];
    const doGcf = r.bool();
    let a = 0, b = 0;
    do {
      const g = r.int(2, Math.max(2, Math.floor(max / 6)));
      a = g * r.int(1, Math.floor(max / g));
      b = g * r.int(1, Math.floor(max / g));
    } while (a === b || a < 2 || b < 2 || (!doGcf && lcm(a, b) > 12 * max));
    const ans = doGcf ? gcd(a, b) : lcm(a, b);
    return {
      prompt: doGcf ? `Find the greatest common factor (GCF) of ${a} and ${b}.` : `Find the least common multiple (LCM) of ${a} and ${b}.`,
      answer: { kind: 'num', value: q(ans), form: 'integer' },
      hints: doGcf
        ? ['List the factors of each number.', 'Pick the biggest factor they share.']
        : ['List multiples of the larger number.', 'Pick the first one the smaller number also divides into.'],
      steps: doGcf
        ? [`Factors of ${a}: ${factors(a).join(', ')}`, `Factors of ${b}: ${factors(b).join(', ')}`, `The greatest common factor is ${ans}.`]
        : [`Multiples of ${Math.max(a, b)}: ${multiplesUpTo(Math.max(a, b), ans).join(', ')}`, `${ans} is the first one divisible by ${Math.min(a, b)}.`, `LCM = ${ans}`],
    };
  },
};

function factors(n: number) {
  const f: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) f.push(i);
  return f;
}
function multiplesUpTo(n: number, lim: number) {
  const m: number[] = [];
  for (let k = n; k <= lim; k += n) m.push(k);
  return m;
}

export const orderOfOps: Skill = {
  id: 'g6-order-ops',
  name: 'Order of Operations & Exponents',
  unit: VARIABLE_UNIT,
  grade: '6',
  std: '6.EE.A.1',
  gen(level, r) {
    // Each template computes its value with exact arithmetic and lists the steps.
    const T = level <= 2 ? r.int(0, 1) : level <= 4 ? r.int(1, 3) : r.int(2, 4);
    const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 6), d = r.int(1, 5);
    let tex = '', val = 0, steps: string[] = [];
    switch (T) {
      case 0: // a + b * c
        val = a + b * c;
        tex = `${a} + ${b} \\times ${c}`;
        steps = [`Multiply first: ${t(b + ' \\times ' + c + ' = ' + b * c)}`, `Then add: ${t(a + ' + ' + b * c + ' = ' + val)}`];
        break;
      case 1: // (a + b) * c - d
        val = (a + b) * c - d;
        tex = `(${a} + ${b}) \\times ${c} - ${d}`;
        steps = [`Parentheses: ${t(a + ' + ' + b + ' = ' + (a + b))}`, `Multiply: ${t(a + b + ' \\times ' + c + ' = ' + (a + b) * c)}`, `Subtract: ${t((a + b) * c + ' - ' + d + ' = ' + val)}`];
        break;
      case 2: // a^2 + b * c
        val = a * a + b * c;
        tex = `${a}^2 + ${b} \\times ${c}`;
        steps = [`Exponent: ${t(a + '^2 = ' + a * a)}`, `Multiply: ${t(b + ' \\times ' + c + ' = ' + b * c)}`, `Add: ${t(a * a + ' + ' + b * c + ' = ' + val)}`];
        break;
      case 3: { // (a + b)^2 / c'  with exact division
        const s = a + b;
        const divs = factors(s * s).filter((x) => x > 1 && x < s * s);
        const e = r.pick(divs.length ? divs : [1]);
        val = (s * s) / e;
        tex = `(${a} + ${b})^2 \\div ${e}`;
        steps = [`Parentheses: ${t(a + ' + ' + b + ' = ' + s)}`, `Exponent: ${t(s + '^2 = ' + s * s)}`, `Divide: ${t(s * s + ' \\div ' + e + ' = ' + val)}`];
        break;
      }
      default: { // a * (b + c)^2 - d^3 ... keep positive or negative, both fine
        val = a * (b + c) * (b + c) - d * d * d;
        tex = `${a}(${b} + ${c})^2 - ${d}^3`;
        steps = [
          `Parentheses: ${t(b + ' + ' + c + ' = ' + (b + c))}`,
          `Exponents: ${t((b + c) + '^2 = ' + (b + c) * (b + c))} and ${t(d + '^3 = ' + d * d * d)}`,
          `Multiply: ${t(a + ' \\times ' + (b + c) * (b + c) + ' = ' + a * (b + c) * (b + c))}`,
          `Subtract: ${t(a * (b + c) * (b + c) + ' - ' + d * d * d + ' = ' + val)}`,
        ];
      }
    }
    return {
      prompt: `Evaluate: ${t(tex)}`,
      answer: { kind: 'num', value: q(val) },
      hints: ['Remember the order: Parentheses, Exponents, Multiply/Divide (left to right), Add/Subtract (left to right).'],
      steps,
    };
  },
};

export const evaluateExpr: Skill = {
  id: 'g6-evaluate',
  name: 'Evaluating Expressions',
  unit: VARIABLE_UNIT,
  grade: '6',
  std: '6.EE.A.2c',
  gen(level, r) {
    const x = level <= 2 ? r.int(1, 9) : r.nz(-6, 6);
    const y = level <= 2 ? r.int(1, 9) : r.nz(-6, 6);
    const a = r.int(2, 9), b = r.int(1, 9);
    let tex: string, val: number, steps: string[];
    const px = (v: number) => (v < 0 ? `(${v})` : String(v));
    if (level <= 1) {
      tex = `${a}x + ${b}`;
      val = a * x + b;
      steps = [`Substitute ${t('x = ' + x)}: ${t(a + ' \\cdot ' + px(x) + ' + ' + b)}`, t(`= ${a * x} + ${b} = ${val}`)];
    } else if (level <= 3) {
      tex = `${a}x - ${b}y`;
      val = a * x - b * y;
      steps = [`Substitute: ${t(a + ' \\cdot ' + px(x) + ' - ' + b + ' \\cdot ' + px(y))}`, t(`= ${a * x} - ${px(b * y)} = ${val}`)];
    } else {
      tex = `x^2 - ${a}y + ${b}`;
      val = x * x - a * y + b;
      steps = [`Substitute: ${t(px(x) + '^2 - ' + a + ' \\cdot ' + px(y) + ' + ' + b)}`, t(`= ${x * x} - ${px(a * y)} + ${b}`), t(`= ${val}`)];
    }
    return {
      prompt: level === 1 ? `Evaluate ${t(tex)} when ${t('x = ' + x)}.` : `Evaluate ${t(tex)} when ${t('x = ' + x)} and ${t('y = ' + y)}.`,
      answer: { kind: 'num', value: q(val) },
      hints: ['Replace each letter with its number, using parentheses around negatives.', 'Then follow the order of operations.'],
      steps,
    };
  },
};

export const grade6Skills = [unitRate, fractionDivision, gcfLcm, orderOfOps, evaluateExpr];

// More 6th grade skills, so Math 6.1 and 6.2 (MVWSD) have a full course.
// Each follows the California / Common Core grade 6 standards listed in `std`.
import { Q, q, gcd } from '../engine/rational';
import { polyTex } from '../engine/check';
import { Skill } from './types';
import { t, mc, mcFixed, dec, money, NAMES, p as par } from './util';

export const RATIO_UNIT = 'Ratio Rodeo: Ratios, Rates & Percents';
export const NUMBER_UNIT = 'Fraction Falls: Fractions, Decimals & Factors';
export const INTEGER_UNIT = 'Negative Nebula: Integers & the Coordinate Plane';
export const VARIABLE_UNIT = 'Variable Village: Expressions & Equations';
export const AREA_UNIT = 'Area Arcade: Area, Surface Area & Volume';
export const DATA_UNIT = 'Data Dock: Statistics';

export const ratios: Skill = {
  id: 'g6-ratios',
  name: 'Ratios & Ratio Tables',
  unit: RATIO_UNIT,
  grade: '6',
  std: '6.RP.A.1, 6.RP.A.3a',
  gen(level, r) {
    const ctx = r.pick([
      { a: 'red beads', b: 'blue beads' },
      { a: 'cups of flour', b: 'cups of sugar' },
      { a: 'dogs', b: 'cats' },
      { a: 'boys', b: 'girls' },
      { a: 'songs', b: 'podcasts' },
    ]);
    let a = 0, b = 0;
    do {
      a = r.int(1, level <= 2 ? 6 : 9);
      b = r.int(1, level <= 2 ? 6 : 9);
    } while (a === b || gcd(a, b) !== 1);
    const k = r.int(2, level <= 2 ? 6 : 12);
    if (level === 1) {
      return {
        prompt: `For every ${a} ${ctx.a} there ${b === 1 ? 'is' : 'are'} ${b} ${ctx.b}. If there are ${a * k} ${ctx.a}, how many ${ctx.b} are there?`,
        answer: { kind: 'num', value: q(b * k), form: 'integer' },
        hints: [`How many groups of ${a} fit into ${a * k}?`, `Each group comes with ${b} ${ctx.b}.`],
        steps: [`${t(`${a * k} \\div ${a} = ${k}`)} groups`, `${t(`${k} \\times ${b} = ${b * k}`)} ${ctx.b}`],
      };
    }
    if (level === 2) {
      return {
        prompt: `Fill in the ratio table: ${t(`${a} : ${b} = ${a * k} : \\,?`)}`,
        answer: { kind: 'num', value: q(b * k), form: 'integer' },
        hints: ['Equivalent ratios multiply both parts by the same number.', `What do you multiply ${a} by to get ${a * k}?`],
        steps: [`${t(`${a} \\times ${k} = ${a * k}`)}`, `So multiply the other part by ${k} too: ${t(`${b} \\times ${k} = ${b * k}`)}`],
      };
    }
    if (level === 3) {
      const total = (a + b) * k;
      return {
        prompt: `The ratio of ${ctx.a} to ${ctx.b} is ${t(`${a} : ${b}`)}. There are ${total} in all. How many are ${ctx.b}?`,
        answer: { kind: 'num', value: q(b * k), form: 'integer' },
        hints: [`Each group has ${a} + ${b} = ${a + b} things.`, `How many groups make ${total}?`],
        steps: [`One group: ${t(`${a} + ${b} = ${a + b}`)}`, `Groups: ${t(`${total} \\div ${a + b} = ${k}`)}`, `${ctx.b}: ${t(`${b} \\times ${k} = ${b * k}`)}`],
      };
    }
    if (level === 4) {
      // a:b with a common factor, scaled to a value that is not a multiple of a
      const g = r.int(2, 4);
      const A = a * g, B = b * g;
      const C = a * k;
      return {
        prompt: `The ratio ${t(`${A} : ${B}`)} is equivalent to ${t(`${C} : \\,?`)}. Find the missing number.`,
        answer: { kind: 'num', value: q(b * k), form: 'integer' },
        hints: [`Simplify ${A} : ${B} first.`, 'Then scale the simple ratio up.'],
        steps: [`${t(`${A} : ${B} = ${a} : ${b}`)} (divide both by ${g})`, `${t(`${C} \\div ${a} = ${k}`)}`, `${t(`${b} \\times ${k} = ${b * k}`)}`],
      };
    }
    // level 5: compare by the difference
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const more = hi === a ? ctx.a : ctx.b;
    const fewer = hi === a ? ctx.b : ctx.a;
    const diff = (hi - lo) * k;
    return {
      prompt: `The ratio of ${ctx.a} to ${ctx.b} is ${t(`${a} : ${b}`)}. There are ${diff} more ${more} than ${fewer}. How many ${ctx.a} and ${ctx.b} are there in all?`,
      answer: { kind: 'num', value: q((a + b) * k), form: 'integer' },
      hints: [`In each group there ${hi - lo === 1 ? 'is' : 'are'} ${hi - lo} more ${more}.`, `How many groups give ${diff} more?`],
      steps: [`Each group: ${t(`${hi} - ${lo} = ${hi - lo}`)} more ${more}`, `Groups: ${t(`${diff} \\div ${hi - lo} = ${k}`)}`, `In all: ${t(`(${a} + ${b}) \\times ${k} = ${(a + b) * k}`)}`],
    };
  },
};

export const percentOf: Skill = {
  id: 'g6-percent',
  name: 'Percent of a Number',
  unit: RATIO_UNIT,
  grade: '6',
  std: '6.RP.A.3c',
  gen(level, r) {
    if (level === 1) {
      const pc = r.pick([10, 25, 50, 20]);
      const n = (100 / gcd(100, pc)) * r.int(1, 12);
      const v = (pc * n) / 100;
      return {
        prompt: `What is ${pc}% of ${n}?`,
        answer: { kind: 'num', value: q(v) },
        hints: [`${pc}% means ${pc} out of every 100, or ${t(q(pc, 100).tex())}.`],
        steps: [`${t(`${pc}\\% = ${q(pc, 100).tex()}`)}`, `${t(`${q(pc, 100).tex()} \\times ${n} = ${v}`)}`],
      };
    }
    if (level === 2) {
      const pc = 5 * r.int(1, 19);
      const n = 20 * r.int(1, 15);
      const v = q(pc * n, 100);
      return {
        prompt: `What is ${pc}% of ${n}?`,
        answer: { kind: 'num', value: v },
        hints: ['Find 1% (divide by 100) or 10% first, then build up.', `${pc}% of a number = ${t(`\\tfrac{${pc}}{100}`)} × the number.`],
        steps: [`${t(`\\tfrac{${pc}}{100} \\times ${n} = ${dec(v)}`)}`],
      };
    }
    if (level === 3) {
      // find the whole: part is pc% of what?
      const pc = r.pick([10, 20, 25, 40, 50, 75, 5, 15]);
      const whole = (100 / gcd(100, pc)) * r.int(1, 10);
      const part = (pc * whole) / 100;
      return {
        prompt: `${part} is ${pc}% of what number?`,
        answer: { kind: 'num', value: q(whole) },
        hints: [`${pc}% of the number is ${part}. Find 1% first, or use a ratio table.`, `${t(`\\tfrac{${pc}}{100} = \\tfrac{${part}}{?}`)}`],
        steps: [`1% of the number is ${t(`${part} \\div ${pc} = ${dec(q(part, pc))}`)}`, `100% is ${t(`${dec(q(part, pc))} \\times 100 = ${whole}`)}`],
      };
    }
    if (level === 4) {
      // part out of whole as a percent
      const whole = r.pick([20, 25, 40, 50, 80, 200, 250]);
      const pc = r.int(1, 19) * 5;
      const part = (pc * whole) / 100;
      if (!Number.isInteger(part)) return percentOf.gen(4, r);
      const name = r.pick(NAMES);
      return {
        prompt: `${name} got ${part} out of ${whole} points on a quiz. What percent is that? (Type the number, like 40)`,
        answer: { kind: 'num', value: q(pc) },
        hints: ['A percent is a rate out of 100.', `Make the fraction ${t(`\\tfrac{${part}}{${whole}}`)} have a denominator of 100.`],
        steps: [`${t(`\\tfrac{${part}}{${whole}} = \\tfrac{${pc}}{100}`)}`, `So it is ${pc}%.`],
        placeholder: 'percent, e.g. 40',
      };
    }
    // level 5: decimal results
    const pc = r.pick([15, 35, 45, 12, 8, 6, 30, 65]);
    const n = r.int(11, 99);
    const v = q(pc * n, 100);
    return {
      prompt: `A jacket costs ${t(money(q(n)))}. The sales tax is ${pc}%. How many dollars is the tax?`,
      answer: { kind: 'num', value: v },
      hints: ['Tax = percent × price.', `${pc}% as a decimal is ${dec(q(pc, 100))}.`],
      steps: [`${t(`${dec(q(pc, 100))} \\times ${n} = ${dec(v)}`)}`, `The tax is ${t('\\$' + dec(v))}.`],
      placeholder: 'dollars, e.g. 4.95',
    };
  },
};

/** A decimal with up to `places` digits after the point, as an exact fraction. */
function decimal(r: { int: (a: number, b: number) => number }, max: number, places: number): Q {
  const scale = 10 ** places;
  return q(r.int(1, max * scale), scale);
}

export const decimals: Skill = {
  id: 'g6-decimals',
  name: 'Decimal Operations',
  unit: NUMBER_UNIT,
  grade: '6',
  std: '6.NS.B.3',
  gen(level, r) {
    let a: Q, b: Q, tex: string, ans: Q, steps: string[], hints: string[];
    if (level <= 2) {
      a = decimal(r, 99, 2);
      b = decimal(r, 50, level === 1 ? 1 : 2);
      if (level === 2 && a.lt(b)) [a, b] = [b, a];
      if (level === 2 && a.eq(b)) a = a.add(1);
      const op = level === 1 ? '+' : '-';
      ans = op === '+' ? a.add(b) : a.sub(b);
      tex = `${dec(a)} ${op} ${dec(b)}`;
      hints = ['Line up the decimal points. Fill empty places with zeros.'];
      steps = [`Line up the points: ${t(`${dec(a)} ${op} ${dec(b)}`)}`, t(`= ${dec(ans)}`)];
    } else if (level === 3) {
      a = decimal(r, 30, 1);
      b = decimal(r, 9, r.int(1, 2));
      ans = a.mul(b);
      tex = `${dec(a)} \\times ${dec(b)}`;
      hints = ['Multiply as if there were no decimal points.', 'Then count the decimal places in both numbers, and put that many in the answer.'];
      steps = [`Multiply the whole numbers: ${t(`${a.mul(10).toNumber()} \\times ${b.mul(b.d).toNumber()}`)}`, t(`${tex} = ${dec(ans)}`)];
    } else if (level === 4) {
      b = decimal(r, 9, 1);
      ans = decimal(r, 40, 1);
      a = b.mul(ans);
      tex = `${dec(a)} \\div ${dec(b)}`;
      hints = ['Move the decimal point in the divisor to make it a whole number.', 'Move the point in the other number the same number of places.'];
      const B = b.mul(10), A = a.mul(10);
      steps = [`Multiply both by 10: ${t(`${dec(A)} \\div ${dec(B)}`)}`, t(`= ${dec(ans)}`)];
    } else {
      a = decimal(r, 20, 1);
      b = decimal(r, 9, 1);
      const c = decimal(r, 9, 2);
      ans = a.mul(b).add(c);
      tex = `${dec(a)} \\times ${dec(b)} + ${dec(c)}`;
      hints = ['Multiply first, then add.', 'Line up the decimal points to add.'];
      steps = [t(`${dec(a)} \\times ${dec(b)} = ${dec(a.mul(b))}`), t(`${dec(a.mul(b))} + ${dec(c)} = ${dec(ans)}`)];
    }
    return { prompt: `Calculate: ${t(tex)}`, answer: { kind: 'num', value: ans }, hints, steps, placeholder: 'decimal, e.g. 12.75' };
  },
};

export const integers: Skill = {
  id: 'g6-integers',
  name: 'Integers & Absolute Value',
  unit: INTEGER_UNIT,
  grade: '6',
  std: '6.NS.C.5, 6.NS.C.6a, 6.NS.C.7',
  gen(level, r) {
    if (level === 1) {
      const n = r.nz(-30, 30);
      const abs = r.bool();
      return abs
        ? {
            prompt: `What is the absolute value ${t(`|${n}|`)}?`,
            answer: { kind: 'num', value: q(Math.abs(n)) },
            hints: ['Absolute value is the distance from 0 on the number line.', 'Distance is never negative.'],
            steps: [`${n} is ${Math.abs(n)} steps from 0, so ${t(`|${n}| = ${Math.abs(n)}`)}.`],
          }
        : {
            prompt: `What is the opposite of ${t(String(n))}?`,
            answer: { kind: 'num', value: q(-n) },
            hints: ['The opposite is the same distance from 0 on the other side.'],
            steps: [`The opposite of ${t(String(n))} is ${t(String(-n))}.`],
          };
    }
    if (level === 2) {
      let a = r.int(-20, 20), b = r.int(-20, 20);
      if (r.bool(0.2)) b = a;
      if (a >= 0 && b >= 0) a = -a - 1;
      const correct = a < b ? 0 : a > b ? 1 : 2;
      return {
        prompt: `Compare: ${t(`${a} \;\\square\; ${b}`)}. Which symbol goes in the box?`,
        answer: mcFixed(['<', '>', '='], correct),
        hints: ['On a number line, numbers get bigger as you move right.', 'A negative number with a bigger absolute value is farther left, so it is smaller.'],
        steps: [`${t(String(a))} is ${a < b ? 'to the left of' : a > b ? 'to the right of' : 'the same as'} ${t(String(b))}, so ${t(`${a} ${['<', '>', '='][correct]} ${b}`)}.`],
      };
    }
    if (level === 3) {
      const a = r.int(1, 15);
      let b = r.int(1, 15);
      const pos = r.bool();
      if (!pos && b === a) b = a === 15 ? 14 : a + 1;
      const left = -a, right = pos ? b : -b;
      const la = Math.abs(left), lb = Math.abs(right);
      const correct = la > lb ? 0 : la < lb ? 1 : 2;
      return {
        prompt: `Which is greater: ${t(`|${left}|`)} or ${t(`|${right}|`)}?`,
        answer: mcFixed([`$|${left}|$`, `$|${right}|$`, 'They are equal'], correct),
        hints: ['Find each absolute value first.'],
        steps: [`${t(`|${left}| = ${la}`)} and ${t(`|${right}| = ${lb}`)}`, correct === 2 ? 'They are equal.' : `${t(`|${correct === 0 ? left : right}|`)} is greater.`],
      };
    }
    if (level === 4) {
      const vals = new Set<number>();
      while (vals.size < 4) vals.add(r.int(-25, 25));
      const arr = [...vals];
      const least = Math.min(...arr);
      const city = r.pick(['Fairbanks', 'Duluth', 'Fargo', 'Bismarck']);
      const temps = arr.map((v) => `${v}°F`);
      return {
        prompt: `The low temperatures in ${city} on four days were ${temps.join(', ')}. Which was the coldest?`,
        answer: mc(r, `${least}°F`, arr.filter((v) => v !== least).map((v) => `${v}°F`)),
        hints: ['Colder means lower: farther left on the number line.'],
        steps: [`From coldest to warmest: ${[...arr].sort((x, y) => x - y).map((v) => `${v}°F`).join(', ')}`, `The coldest is ${least}°F.`],
      };
    }
    const below = r.int(5, 60), above = r.int(5, 80);
    return {
      prompt: `A diver is at ${t(`${-below}`)} feet (below sea level). A bird is flying at ${t(String(above))} feet. How many feet apart are they?`,
      answer: { kind: 'num', value: q(below + above), form: 'integer' },
      hints: ['Sea level is 0. How far is each one from 0?', 'They are on opposite sides of 0, so add the distances.'],
      steps: [`Diver: ${t(`|${-below}| = ${below}`)} feet from 0`, `Bird: ${above} feet from 0`, `Apart: ${t(`${below} + ${above} = ${below + above}`)} feet`],
    };
  },
};

const QUADS = ['I', 'II', 'III', 'IV'];
export const coordPlane: Skill = {
  id: 'g6-coord',
  name: 'The Coordinate Plane',
  unit: INTEGER_UNIT,
  grade: '6',
  std: '6.NS.C.6b-c, 6.NS.C.8',
  gen(level, r) {
    if (level <= 2) {
      const x = level === 1 ? r.int(1, 8) : r.nz(-8, 8);
      const y = level === 1 ? r.int(1, 8) : r.nz(-8, 8);
      return {
        prompt: `Plot the point ${t(`(${x}, ${y})`)}.`,
        answer: { kind: 'plotPoint', x, y },
        hints: ['The first number tells you how far to go left or right.', 'The second number tells you how far to go up or down.'],
        steps: [`Start at the origin ${t('(0, 0)')}.`, `Move ${Math.abs(x)} ${x > 0 ? 'right' : 'left'}, then ${Math.abs(y)} ${y > 0 ? 'up' : 'down'}.`],
      };
    }
    if (level === 3) {
      const x = r.nz(-9, 9), y = r.nz(-9, 9);
      const qd = x > 0 ? (y > 0 ? 0 : 3) : y > 0 ? 1 : 2;
      return {
        prompt: `Which quadrant is the point ${t(`(${x}, ${y})`)} in?`,
        answer: mcFixed(QUADS.map((s) => `Quadrant ${s}`), qd),
        hints: ['Quadrant I is top right. The quadrants go counterclockwise: I, II, III, IV.', 'Check the sign of x (left or right) and of y (up or down).'],
        steps: [`x is ${x > 0 ? 'positive (right)' : 'negative (left)'} and y is ${y > 0 ? 'positive (up)' : 'negative (down)'}.`, `That is Quadrant ${QUADS[qd]}.`],
      };
    }
    if (level === 4) {
      const x = r.nz(-8, 8), y = r.nz(-8, 8);
      const axis = r.bool() ? 'x' : 'y';
      const X = axis === 'y' ? -x : x, Y = axis === 'x' ? -y : y;
      return {
        prompt: `Reflect ${t(`(${x}, ${y})`)} across the ${axis}-axis. Where does it land? Plot it.`,
        answer: { kind: 'plotPoint', x: X, y: Y, bg: { points: [{ x, y, label: 'P' }] } },
        hints: [axis === 'x' ? 'Reflecting across the x-axis flips up and down.' : 'Reflecting across the y-axis flips left and right.', `Only the ${axis === 'x' ? 'y' : 'x'}-coordinate changes sign.`],
        steps: [`Change the sign of the ${axis === 'x' ? 'y' : 'x'}-coordinate: ${t(`(${x}, ${y}) \\to (${X}, ${Y})`)}`],
      };
    }
    // distance between points with the same x or same y
    const same = r.int(-7, 7);
    let a = r.nz(-9, 9), b = r.nz(-9, 9);
    while (a === b) b = r.nz(-9, 9);
    const horiz = r.bool();
    const P = horiz ? `(${a}, ${same})` : `(${same}, ${a})`;
    const R = horiz ? `(${b}, ${same})` : `(${same}, ${b})`;
    const d = Math.abs(a - b);
    const opposite = a * b < 0;
    return {
      prompt: `How far apart are the points ${t(P)} and ${t(R)}?`,
      answer: { kind: 'num', value: q(d), form: 'integer' },
      hints: [`Both points have the same ${horiz ? 'y' : 'x'}-coordinate, so they are on a ${horiz ? 'horizontal' : 'vertical'} line.`, opposite ? 'They are on opposite sides of an axis: add the absolute values.' : 'They are on the same side: subtract the absolute values.'],
      steps: [
        opposite ? t(`|${a}| + |${b}| = ${Math.abs(a)} + ${Math.abs(b)} = ${d}`) : t(`\\big| |${a}| - |${b}| \\big| = ${d}`),
        `They are ${d} units apart.`,
      ],
      visual: { type: 'plane', min: -10, max: 10, points: horiz ? [{ x: a, y: same, label: 'A' }, { x: b, y: same, label: 'B' }] : [{ x: same, y: a, label: 'A' }, { x: same, y: b, label: 'B' }] },
    };
  },
};

export const writeExpr: Skill = {
  id: 'g6-equiv-expr',
  name: 'Writing & Equivalent Expressions',
  unit: VARIABLE_UNIT,
  grade: '6',
  std: '6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4',
  gen(level, r) {
    if (level <= 2) {
      const a = r.int(2, 12), b = r.int(2, 20);
      const forms = level === 1
        ? [
            { words: `${b} more than x`, value: `x + ${b}`, tex: `x + ${b}` },
            { words: `x decreased by ${b}`, value: `x - ${b}`, tex: `x - ${b}` },
            { words: `the product of ${a} and x`, value: `${a}*x`, tex: `${a}x` },
            { words: `x divided by ${a}`, value: `x/${a}`, tex: `\\dfrac{x}{${a}}` },
          ]
        : [
            { words: `${b} less than ${a} times x`, value: `${a}*x - ${b}`, tex: `${a}x - ${b}` },
            { words: `${a} times the sum of x and ${b}`, value: `${a}*(x + ${b})`, tex: `${a}(x + ${b})` },
            { words: `the quotient of x and ${a}, plus ${b}`, value: `x/${a} + ${b}`, tex: `\\dfrac{x}{${a}} + ${b}` },
            { words: `${b} more than the product of ${a} and x`, value: `${a}*x + ${b}`, tex: `${a}x + ${b}` },
          ];
      const f = r.pick(forms);
      return {
        prompt: `Write an expression for: "${f.words}"`,
        answer: { kind: 'expr', value: f.value, vars: ['x'], display: f.tex },
        hints: ['"More than" and "sum" mean add. "Less than" and "decreased by" mean subtract.', '"Product" and "times" mean multiply. "Quotient" means divide.'],
        steps: [`"${f.words}" is ${t(f.tex)}`],
        placeholder: 'e.g. 3x + 5',
      };
    }
    if (level === 3) {
      const a = r.int(2, 9), b = r.int(1, 9), c = r.int(1, 9);
      const tex = `${a}(${b === 1 ? '' : b}x + ${c})`;
      const ans = polyTex([[a * b, 'x'], [a * c, '']]);
      return {
        prompt: `Simplify: ${t(tex)}`,
        answer: { kind: 'expr', value: `${a * b}*x + ${a * c}`, vars: ['x'], form: 'combined' },
        hints: ['Use the distributive property: multiply the outside number by EACH term inside.'],
        steps: [t(`${a} \\cdot ${b === 1 ? '' : b}x + ${a} \\cdot ${c} = ${ans}`)],
        placeholder: 'e.g. 6x + 15',
      };
    }
    if (level === 4) {
      const a = r.int(1, 9), b = r.int(1, 15), c = r.int(1, 9), d = r.int(1, 9);
      const tex = polyTex([[a, 'x'], [b, '']]) + ' + ' + polyTex([[c, 'x'], [d, '']]);
      const ans = polyTex([[a + c, 'x'], [b + d, '']]);
      return {
        prompt: `Simplify: ${t(tex)}`,
        answer: { kind: 'expr', value: `${a + c}*x + ${b + d}`, vars: ['x'], form: 'combined' },
        hints: ['Combine like terms: x-terms with x-terms, numbers with numbers.'],
        steps: [`x-terms: ${t(`${a} + ${c} = ${a + c}`)}; numbers: ${t(`${b} + ${d} = ${b + d}`)}`, `Answer: ${t(ans)}`],
        placeholder: 'e.g. 7x + 12',
      };
    }
    // factor out the greatest common factor
    const g = r.int(2, 9);
    let a = 0, b = 0;
    do {
      a = r.int(1, 9);
      b = r.int(1, 9);
    } while (gcd(a, b) !== 1);
    const expanded = polyTex([[g * a, 'x'], [g * b, '']]);
    const inner = polyTex([[a, 'x'], [b, '']]);
    return {
      prompt: `Factor completely: ${t(expanded)}`,
      answer: { kind: 'expr', value: `${g}*(${a}*x + ${b})`, vars: ['x'], form: 'factored', display: `${g}(${inner})` },
      hints: [`Find the greatest common factor of ${g * a} and ${g * b}.`, 'Write it outside the parentheses, and divide each term by it.'],
      steps: [`GCF of ${g * a} and ${g * b} is ${g}.`, t(`${expanded} = ${g}(${inner})`)],
      placeholder: 'e.g. 4(2x + 3)',
    };
  },
};

export const oneStep: Skill = {
  id: 'g6-one-step',
  name: 'One-Step Equations & Inequalities',
  unit: VARIABLE_UNIT,
  grade: '6',
  std: '6.EE.B.5, 6.EE.B.7, 6.EE.B.8',
  gen(level, r) {
    if (level === 1) {
      const x = r.int(1, 30), a = r.int(1, 30);
      const plus = r.bool();
      const rhs = plus ? x + a : x - a;
      if (!plus && rhs < 0) return oneStep.gen(1, r);
      return {
        prompt: `Solve for x: ${t(`x ${plus ? '+' : '-'} ${a} = ${rhs}`)}`,
        answer: { kind: 'num', value: q(x) },
        hints: [plus ? `Undo adding ${a}: subtract ${a} from both sides.` : `Undo subtracting ${a}: add ${a} to both sides.`],
        steps: [t(`x = ${rhs} ${plus ? '-' : '+'} ${a} = ${x}`)],
      };
    }
    if (level === 2) {
      const x = r.int(1, 15), a = r.int(2, 12);
      return {
        prompt: `Solve for x: ${t(`${a}x = ${a * x}`)}`,
        answer: { kind: 'num', value: q(x) },
        hints: [`${a}x means ${a} times x. Undo it by dividing both sides by ${a}.`],
        steps: [t(`x = ${a * x} \\div ${a} = ${x}`)],
      };
    }
    if (level === 3) {
      const b = r.int(2, 15), a = r.int(2, 9);
      return {
        prompt: `Solve for x: ${t(`\\frac{x}{${a}} = ${b}`)}`,
        answer: { kind: 'num', value: q(a * b) },
        hints: [`x is divided by ${a}. Undo it by multiplying both sides by ${a}.`],
        steps: [t(`x = ${b} \\times ${a} = ${a * b}`)],
      };
    }
    if (level === 4) {
      if (r.bool()) {
        const a = q(r.int(1, 40), 4), x = q(r.int(1, 60), 4);
        const rhs = x.add(a);
        return {
          prompt: `Solve for x: ${t(`x + ${dec(a)} = ${dec(rhs)}`)}`,
          answer: { kind: 'num', value: x },
          hints: [`Subtract ${dec(a)} from both sides. Line up the decimal points.`],
          steps: [t(`x = ${dec(rhs)} - ${dec(a)} = ${dec(x)}`)],
        };
      }
      let n = 0, d = 0;
      do {
        n = r.int(1, 5);
        d = r.int(2, 6);
      } while (gcd(n, d) !== 1 || n === d);
      const k = r.int(1, 8);
      const x = q(d * k), rhs = q(n * k);
      return {
        prompt: `Solve for x: ${t(`\\frac{${n}}{${d}}x = ${rhs.tex()}`)}`,
        answer: { kind: 'num', value: x },
        hints: [`Multiply both sides by the reciprocal, ${t(`\\frac{${d}}{${n}}`)}.`],
        steps: [t(`x = ${rhs.tex()} \\times \\frac{${d}}{${n}} = ${x.tex()}`)],
      };
    }
    // write an inequality from words
    const n = r.int(8, 60);
    const ctx = r.pick([
      { words: `A ride says riders must be at least ${n} inches tall.`, v: 'h', what: 'heights h that can ride', op: '\\ge' },
      { words: `A backpack can hold at most ${n} pounds.`, v: 'w', what: 'weights w the backpack can hold', op: '\\le' },
      { words: `You need more than ${n} points to win the game.`, v: 'p', what: 'scores p that win', op: '>' },
      { words: `The elevator holds fewer than ${n} people.`, v: 'n', what: 'numbers of people n that fit', op: '<' },
    ]);
    const all = ['\\ge', '\\le', '>', '<'];
    return {
      prompt: `${ctx.words} Which inequality shows the ${ctx.what}?`,
      answer: mc(r, `$${ctx.v} ${ctx.op} ${n}$`, all.filter((o) => o !== ctx.op).map((o) => `$${ctx.v} ${o} ${n}$`)),
      hints: ['"At least" means that number or more (≥). "At most" means that number or less (≤).', '"More than" is > and "fewer than" is <: the number itself does not count.'],
      steps: [`${ctx.words.split(' ').slice(-4).join(' ')} → ${t(`${ctx.v} ${ctx.op} ${n}`)}`],
    };
  },
};

export const area6: Skill = {
  id: 'g6-area',
  name: 'Area of Triangles & Polygons',
  unit: AREA_UNIT,
  grade: '6',
  std: '6.G.A.1, 6.G.A.3',
  gen(level, r) {
    if (level === 1) {
      const b = r.int(2, 20), h = r.int(2, 15);
      const para = r.bool();
      return {
        prompt: `A ${para ? 'parallelogram' : 'rectangle'} has a base of ${b} cm and a height of ${h} cm. What is its area in square centimeters?`,
        answer: { kind: 'num', value: q(b * h) },
        hints: ['Area = base × height.', para ? 'For a parallelogram, the height goes straight up from the base (not the slanted side).' : 'Count the rows of squares times the squares in each row.'],
        steps: [t(`A = ${b} \\times ${h} = ${b * h}`) + ' square cm'],
      };
    }
    if (level === 2) {
      const b = r.int(2, 20), h = r.int(2, 16);
      const A = q(b * h, 2);
      return {
        prompt: `A triangle has a base of ${b} inches and a height of ${h} inches. What is its area in square inches?`,
        answer: { kind: 'num', value: A },
        hints: ['A triangle is half of a parallelogram with the same base and height.', `Area = ${t('\\tfrac{1}{2} \\times b \\times h')}`],
        steps: [t(`A = \\tfrac{1}{2} \\times ${b} \\times ${h} = ${dec(A)}`) + ' square inches'],
        visual: { type: 'figure', w: 220, h: 140, polys: [{ pts: [[20, 120], [200, 120], [140, 20]] }], segs: [{ a: [140, 20], b: [140, 120], dashed: true }], angles: [{ at: [140, 120], p: [140, 20], q: [200, 120], right: true }], labels: [{ at: [110, 136], text: `${b} in`, anchor: 'middle' }, { at: [146, 75], text: `${h} in`, anchor: 'start' }] },
      };
    }
    if (level === 3) {
      const b1 = r.int(2, 12), b2 = b1 + r.int(1, 10), h = r.int(2, 12);
      const A = q((b1 + b2) * h, 2);
      return {
        prompt: `A trapezoid has parallel sides of ${b1} m and ${b2} m, and a height of ${h} m. What is its area in square meters?`,
        answer: { kind: 'num', value: A },
        hints: ['Two copies of a trapezoid make a parallelogram.', `Area = ${t('\\tfrac{1}{2}(b_1 + b_2)h')}`],
        steps: [t(`A = \\tfrac{1}{2}(${b1} + ${b2}) \\times ${h}`), t(`= \\tfrac{1}{2} \\times ${b1 + b2} \\times ${h} = ${dec(A)}`) + ' square meters'],
      };
    }
    if (level === 4) {
      // house shape: rectangle w x h with a triangle roof of height t on top
      const w = 2 * r.int(2, 8), hh = r.int(2, 10), th = r.int(2, 8);
      const rect = w * hh, tri = (w * th) / 2;
      return {
        prompt: `A shape is made of a rectangle ${w} ft wide and ${hh} ft tall, with a triangle on top. The triangle has the same ${w} ft base and is ${th} ft tall. What is the total area in square feet?`,
        answer: { kind: 'num', value: q(rect + tri) },
        hints: ['Split the shape into a rectangle and a triangle.', 'Find each area, then add them.'],
        steps: [`Rectangle: ${t(`${w} \\times ${hh} = ${rect}`)}`, `Triangle: ${t(`\\tfrac{1}{2} \\times ${w} \\times ${th} = ${tri}`)}`, `Total: ${t(`${rect} + ${tri} = ${rect + tri}`)} square feet`],
        visual: { type: 'figure', w: 200, h: 180, polys: [{ pts: [[40, 170], [160, 170], [160, 90], [100, 30], [40, 90]] }], segs: [{ a: [40, 90], b: [160, 90], dashed: true }], labels: [{ at: [100, 186], text: `${w} ft`, anchor: 'middle' }, { at: [166, 132], text: `${hh} ft`, anchor: 'start' }, { at: [100, 74], text: `${th} ft`, anchor: 'middle' }] },
      };
    }
    // triangle on the coordinate plane with a horizontal base
    const x1 = r.int(-8, 2), x2 = x1 + r.int(2, 8), y1 = r.int(-8, 2), y2 = y1 + r.nz(2, 8), x3 = r.int(-8, 8);
    const base = x2 - x1, ht = Math.abs(y2 - y1);
    const A = q(base * ht, 2);
    return {
      prompt: `Find the area of the triangle with vertices ${t(`A(${x1}, ${y1})`)}, ${t(`B(${x2}, ${y1})`)} and ${t(`C(${x3}, ${y2})`)}, in square units.`,
      answer: { kind: 'num', value: A },
      hints: ['Side AB is horizontal. Use it as the base: count its length.', 'The height is the vertical distance from C to the line through A and B.'],
      steps: [`Base ${t(`AB = ${x2} - ${par(x1)} = ${base}`)}`, `Height ${t(`= |${y2} - ${par(y1)}| = ${ht}`)}`, t(`A = \\tfrac{1}{2} \\times ${base} \\times ${ht} = ${dec(A)}`)],
      visual: { type: 'plane', min: -10, max: 10, polygon: [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x3, y: y2 }], points: [{ x: x1, y: y1, label: 'A' }, { x: x2, y: y1, label: 'B' }, { x: x3, y: y2, label: 'C' }] },
    };
  },
};

export const volume6: Skill = {
  id: 'g6-volume',
  name: 'Volume & Surface Area of Prisms',
  unit: AREA_UNIT,
  grade: '6',
  std: '6.G.A.2, 6.G.A.4',
  gen(level, r) {
    if (level === 1) {
      const l = r.int(2, 12), w = r.int(2, 10), h = r.int(2, 10);
      return {
        prompt: `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. What is its volume in cubic centimeters?`,
        answer: { kind: 'num', value: q(l * w * h) },
        hints: ['Volume = length × width × height.'],
        steps: [t(`V = ${l} \\times ${w} \\times ${h} = ${l * w * h}`) + ' cubic cm'],
        visual: { type: 'solid', kind: 'prism', labels: { l: `${l} cm`, w: `${w} cm`, h: `${h} cm` } },
      };
    }
    if (level === 2) {
      const s = r.int(2, 12);
      return {
        prompt: `A cube has edges ${s} inches long. What is its surface area in square inches?`,
        answer: { kind: 'num', value: q(6 * s * s) },
        hints: ['A cube has 6 faces, and each one is a square.', `Each face has area ${t(`${s} \\times ${s}`)}.`],
        steps: [`One face: ${t(`${s} \\times ${s} = ${s * s}`)}`, `Six faces: ${t(`6 \\times ${s * s} = ${6 * s * s}`)} square inches`],
      };
    }
    if (level === 3) {
      const l = q(r.int(2, 8)).add(q(1, 2)), w = q(r.int(1, 6)), h = q(r.int(1, 4), 2).add(r.int(1, 3));
      const V = l.mul(w).mul(h);
      return {
        prompt: `A prism is ${t(l.mixedTex())} ft long, ${t(w.mixedTex())} ft wide and ${t(h.mixedTex())} ft tall. What is its volume in cubic feet?`,
        answer: { kind: 'num', value: V },
        hints: ['Volume = length × width × height, even with fractions.', 'Write mixed numbers as improper fractions first.'],
        steps: [t(`V = ${l.tex()} \\times ${w.tex()} \\times ${h.tex()}`), t(`= ${V.tex()}${V.isInt() ? '' : ' = ' + V.mixedTex()}`) + ' cubic feet'],
        placeholder: 'fraction or mixed number, e.g. 22 1/2',
      };
    }
    if (level === 4) {
      const l = r.int(2, 12), w = r.int(2, 10), h = r.int(2, 10);
      const SA = 2 * (l * w + l * h + w * h);
      return {
        prompt: `What is the surface area of a rectangular prism that is ${l} m long, ${w} m wide and ${h} m tall, in square meters?`,
        answer: { kind: 'num', value: q(SA) },
        hints: ['Unfold the prism into a net: there are 3 pairs of matching rectangles.', 'SA = 2(lw + lh + wh)'],
        steps: [`Faces: ${t(`${l} \\times ${w} = ${l * w}`)}, ${t(`${l} \\times ${h} = ${l * h}`)}, ${t(`${w} \\times ${h} = ${w * h}`)}`, t(`SA = 2(${l * w} + ${l * h} + ${w * h}) = ${SA}`) + ' square meters'],
        visual: { type: 'solid', kind: 'prism', labels: { l: `${l} m`, w: `${w} m`, h: `${h} m` } },
      };
    }
    // how many 1/2-inch cubes fill a box
    const L = r.int(1, 6), W = r.int(1, 5), H = r.int(1, 4);
    const lq = q(L * 2 + 1, 2), wq = q(W), hq = q(H * 2 + 1, 2);
    const cubes = lq.mul(2).mul(wq.mul(2)).mul(hq.mul(2));
    return {
      prompt: `How many cubes with ${t('\\tfrac{1}{2}')}-inch edges fill a box that is ${t(lq.mixedTex())} in by ${t(wq.mixedTex())} in by ${t(hq.mixedTex())} in?`,
      answer: { kind: 'num', value: cubes, form: 'integer' },
      hints: ['How many half-inch cubes fit along each edge?', 'Multiply the three counts (or divide the volume by the volume of one little cube, 1/8).'],
      steps: [`Along each edge: ${t(`${lq.mul(2).n}`)}, ${t(`${wq.mul(2).n}`)} and ${t(`${hq.mul(2).n}`)} cubes`, t(`${lq.mul(2).n} \\times ${wq.mul(2).n} \\times ${hq.mul(2).n} = ${cubes.n}`) + ' cubes'],
    };
  },
};

function median(xs: number[]): Q {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? q(s[(n - 1) / 2]) : q(s[n / 2 - 1] + s[n / 2], 2);
}

export const stats6: Skill = {
  id: 'g6-stats',
  name: 'Statistics: Mean, Median & IQR',
  unit: DATA_UNIT,
  grade: '6',
  std: '6.SP.A.1, 6.SP.B.5c',
  gen(level, r) {
    if (level === 1) {
      const good = r.pick([
        'How many hours do students in my class sleep on a school night?',
        'How tall are the 6th graders at my school?',
        'How many books did each person in my family read this year?',
        'What are the ages of the players on the soccer team?',
      ]);
      const bad = r.shuffle(['How tall is the school flagpole?', 'What day is it today?', 'How many legs does a spider have?', 'What is my teacher\'s name?']).slice(0, 3);
      return {
        prompt: 'Which one is a statistical question (one with answers that vary)?',
        answer: mc(r, good, bad),
        hints: ['A statistical question collects many answers that are not all the same.'],
        steps: [`"${good}" has many different answers, so it is statistical.`],
      };
    }
    const n = level === 3 ? 6 : level === 4 ? 8 : 5;
    const xs = Array.from({ length: n }, () => r.int(1, 30));
    const sorted = [...xs].sort((a, b) => a - b);
    if (level === 2) {
      // make the sum a multiple of n so the mean is whole
      const extra = (n - (xs.reduce((a, b) => a + b, 0) % n)) % n;
      xs[0] += extra;
      const sum = xs.reduce((a, b) => a + b, 0);
      return {
        prompt: `Find the mean of: ${xs.join(', ')}`,
        answer: { kind: 'num', value: q(sum, n) },
        hints: ['Mean = add all the values, then divide by how many there are.'],
        steps: [t(`${xs.join(' + ')} = ${sum}`), t(`${sum} \\div ${n} = ${sum / n}`)],
      };
    }
    if (level === 3) {
      const m = median(xs);
      return {
        prompt: `Find the median of: ${xs.join(', ')}`,
        answer: { kind: 'num', value: m },
        hints: ['Put the numbers in order first.', 'With an even number of values, the median is halfway between the two middle ones.'],
        steps: [`In order: ${sorted.join(', ')}`, `Middle two: ${sorted[2]} and ${sorted[3]}`, t(`(${sorted[2]} + ${sorted[3]}) \\div 2 = ${dec(m)}`)],
      };
    }
    if (level === 4) {
      const lo = sorted.slice(0, 4), hi = sorted.slice(4);
      const q1 = median(lo), q3 = median(hi);
      const iqr = q3.sub(q1);
      return {
        prompt: `Find the interquartile range (IQR) of: ${xs.join(', ')}`,
        answer: { kind: 'num', value: iqr },
        hints: ['Put the numbers in order and split them into a lower half and an upper half.', 'Q1 is the median of the lower half, Q3 is the median of the upper half. IQR = Q3 − Q1.'],
        steps: [`In order: ${sorted.join(', ')}`, `Lower half ${lo.join(', ')}: ${t(`Q_1 = ${dec(q1)}`)}`, `Upper half ${hi.join(', ')}: ${t(`Q_3 = ${dec(q3)}`)}`, t(`IQR = ${dec(q3)} - ${dec(q1)} = ${dec(iqr)}`)],
      };
    }
    // missing value for a given mean
    const known = xs.slice(0, 4);
    const mean = r.int(Math.ceil(Math.max(...known) / 2) + 2, 30);
    const missing = mean * 5 - known.reduce((a, b) => a + b, 0);
    if (missing < 0) return stats6.gen(5, r);
    return {
      prompt: `The mean of five numbers is ${mean}. Four of them are ${known.join(', ')}. What is the fifth number?`,
      answer: { kind: 'num', value: q(missing) },
      hints: ['If the mean of 5 numbers is ' + mean + ', their total is 5 × ' + mean + '.', 'Subtract the four numbers you know from the total.'],
      steps: [`Total: ${t(`5 \\times ${mean} = ${mean * 5}`)}`, `Known: ${t(`${known.join(' + ')} = ${known.reduce((a, b) => a + b, 0)}`)}`, `Fifth: ${t(`${mean * 5} - ${known.reduce((a, b) => a + b, 0)} = ${missing}`)}`],
    };
  },
};

export const grade6MoreSkills = [ratios, percentOf, decimals, integers, coordPlane, writeExpr, oneStep, area6, volume6, stats6];

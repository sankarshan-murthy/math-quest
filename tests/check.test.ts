import { check, Answer } from '../src/engine/check';
import { q, Q } from '../src/engine/rational';

const ok = (a: Answer, s: any) => expect(check(a, s).ok, `${JSON.stringify(s)} should be accepted`).toBe(true);
const no = (a: Answer, s: any) => expect(check(a, s).ok, `${JSON.stringify(s)} should be rejected`).toBe(false);

describe('rational', () => {
  it('normalizes', () => {
    expect(q(6, -8).toString()).toBe('-3/4');
    expect(q(0, -5).n).toBe(0);
    expect(Object.is(q(0, -5).n, -0)).toBe(false);
    expect(Q.fromDecimalString('-2.375').toString()).toBe('-19/8');
    expect(q(-19, 8).toDecimalString()).toBe('-2.375');
    expect(q(1, 20).toDecimalString()).toBe('0.05');
    expect(q(1, 3).isTerminating()).toBe(false);
  });
});

describe('number answers', () => {
  const a: Answer = { kind: 'num', value: q(3, 4) };
  it('accepts equivalent forms', () => {
    ['3/4', '0.75', '6/8', '.75', 'x = 3/4', ' 3 / 4 ', '(3/4)'].forEach((s) => ok(a, s));
  });
  it('rejects wrong ones', () => {
    ['4/3', '0.7', '-3/4', '3', '', 'abc', '3/0'].forEach((s) => no(a, s));
  });
  it('mixed numbers and negatives', () => {
    const b: Answer = { kind: 'num', value: q(-11, 4) };
    ['-11/4', '-2 3/4', '-2.75', '11/-4', '−2.75'].forEach((s) => ok(b, s));
    no(b, '2 3/4');
  });
  it('simplest form nudges', () => {
    const c: Answer = { kind: 'num', value: q(3, 4), form: 'simplest' };
    const r = check(c, '6/8');
    expect(r.ok).toBe(false);
    expect(r.form).toBe(true);
    ok(c, '0.75');
  });
  it('does not accept the question typed back', () => {
    const r = check({ kind: 'num', value: q(5) }, '2+3');
    expect(r.ok).toBe(false);
    expect(r.form).toBe(true);
  });
  it('units, percent, commas', () => {
    ok({ kind: 'num', value: q(1200), unit: 'cm' }, '1,200 cm');
    ok({ kind: 'num', value: q(15) }, '15%');
    ok({ kind: 'num', value: q(15) }, '$15');
  });
});

describe('expression answers', () => {
  it('equivalence', () => {
    const a: Answer = { kind: 'expr', value: '2*x+6', vars: ['x'] };
    ['2x+6', '6+2x', '2(x+3)', 'x+x+6', '2*x + 6', '(2x)+6'].forEach((s) => ok(a, s));
    ['2x+5', '2y+6', 'x+6'].forEach((s) => no(a, s));
  });
  it('combined form', () => {
    const a: Answer = { kind: 'expr', value: '2*x+6', vars: ['x'], form: 'combined' };
    ok(a, '2x+6');
    ok(a, '6+2x');
    expect(check(a, '2(x+3)').form).toBe(true);
    expect(check(a, 'x+x+6').form).toBe(true);
  });
  it('factored form', () => {
    const a: Answer = { kind: 'expr', value: '(x+2)*(x+3)', vars: ['x'], form: 'factored' };
    ok(a, '(x+2)(x+3)');
    ok(a, '(x+3)(x+2)');
    expect(check(a, 'x^2+5x+6').form).toBe(true);
    no(a, '(x+1)(x+6)');
    const g: Answer = { kind: 'expr', value: '2*x*(x+2)', vars: ['x'], form: 'factored' };
    ok(g, '2x(x+2)');
    expect(check(g, 'x(2x+4)').form).toBe(true);
    const sq: Answer = { kind: 'expr', value: '(x-3)^2', vars: ['x'], form: 'factored' };
    ok(sq, '(x-3)^2');
    ok(sq, '(x-3)(x-3)');
  });
  it('exponents', () => {
    const a: Answer = { kind: 'expr', value: 'x^(-2)', vars: ['x'], form: 'posExp' };
    ok(a, '1/x^2');
    expect(check(a, 'x^-2').form).toBe(true);
    no(a, 'x^2');
    ok({ kind: 'expr', value: '6*x^5*y^2', vars: ['x', 'y'], form: 'combined' }, '6x^5y^2');
  });
  it('pi answers', () => {
    const a: Answer = { kind: 'expr', value: '12*pi', vars: ['pi'] };
    ['12π', '12pi', '12 pi', 'π*12', '12*π'].forEach((s) => ok(a, s));
    no(a, '37.68');
  });
  it('y = prefix', () => {
    ok({ kind: 'expr', value: '2*x-1', vars: ['x'] }, 'y = 2x - 1');
  });
});

describe('other answer kinds', () => {
  it('pairs', () => {
    const a: Answer = { kind: 'pair', x: q(3), y: q(-2) };
    ['(3,-2)', '3, -2', '( 3 , −2 )', 'x=3, y=-2'].forEach((s) => ok(a, s));
    no(a, '(-2,3)');
  });
  it('sets', () => {
    const a: Answer = { kind: 'set', values: [q(2), q(-5)] };
    ['2, -5', '-5,2', 'x = 2 or x = -5', '{2, -5}'].forEach((s) => ok(a, s));
    expect(check(a, '2').form).toBe(true);
    no(a, '2, 5');
    ok({ kind: 'set', values: [] }, 'no solution');
  });
  it('inequalities', () => {
    const a: Answer = { kind: 'ineq', v: 'x', op: '>=', value: q(-3) };
    ['x >= -3', 'x≥-3', '-3 <= x', 'x>=-3'].forEach((s) => ok(a, s));
    ['x > -3', 'x <= -3', 'x >= 3'].forEach((s) => no(a, s));
  });
  it('radicals', () => {
    const a: Answer = { kind: 'radical', coef: 3, rad: 2 };
    ['3√2', '3sqrt(2)', '3 sqrt 2', '3*sqrt(2)'].forEach((s) => ok(a, s));
    expect(check(a, 'sqrt(18)').form).toBe(true);
    no(a, '2√3');
    no(a, '4.24');
    ok({ kind: 'radical', coef: 1, rad: 5 }, '√5');
    ok({ kind: 'radical', coef: 7, rad: 1 }, '7');
  });
  it('scientific notation', () => {
    const a: Answer = { kind: 'sci', mant: q(32, 10), exp: 5 };
    ['3.2 x 10^5', '3.2*10^5', '3.2 × 10^5', '3.2e5'].forEach((s) => ok(a, s));
    expect(check(a, '32 x 10^4').form).toBe(true);
    no(a, '3.2 x 10^6');
    const b: Answer = { kind: 'sci', mant: q(-45, 10), exp: -3 };
    ok(b, '-4.5 x 10^-3');
    ok(b, '-4.5 × 10^(-3)');
  });
  it('graph line', () => {
    const a: Answer = { kind: 'plotLine', m: q(2, 3), b: q(-1) };
    ok(a, [{ x: 0, y: -1 }, { x: 3, y: 1 }]);
    no(a, [{ x: 0, y: -1 }, { x: 3, y: 2 }]);
  });
});

describe('kid reports (Dec 2026)', () => {
  it('reads a capital X as x when only x is used', () => {
    const f: Answer = { kind: 'expr', value: '(x+2)(x+8)', vars: ['x'], form: 'factored' };
    expect(check(f, '(X+8)(x+2)').ok).toBe(true);
    expect(check(f, '(X+8)(X+2)').ok).toBe(true);
    const iq: Answer = { kind: 'ineq', v: 'x', op: '>=', value: new Q(-1) };
    for (const s of ['X≥-1', 'X>=-1', 'X≥ -1', '-1 <= X']) expect(check(iq, s).ok).toBe(true);
    expect(check(iq, 'X<=-1').ok).toBe(false);
    expect(check({ kind: 'ineq', v: 'x', op: '>', value: new Q(3) }, 'X>3 ').ok).toBe(true); // unsent report found on the iPad
  });
  it('keeps letters case-sensitive when both cases are variables', () => {
    const a: Answer = { kind: 'expr', value: 'A/a', vars: ['A', 'a'] };
    expect(check(a, 'a/A').ok).toBe(false);
    expect(check(a, 'A/a').ok).toBe(true);
    const b: Answer = { kind: 'expr', value: 'A/l', vars: ['A', 'l'] };
    expect(check(b, 'a/L').ok).toBe(true); // only one case of each letter is used here
  });
  it('accepts the word "times"', () => {
    const sci: Answer = { kind: 'sci', mant: new Q(3), exp: 4 };
    expect(check(sci, '3 times10^4').ok).toBe(true);
    expect(check(sci, '3.0 times10^4').ok).toBe(true);
    expect(check(sci, '3 times 10^4').ok).toBe(true);
  });
  it('accepts the solved variable on the right side', () => {
    const a: Answer = { kind: 'expr', value: 'A/l', vars: ['A', 'l'] };
    expect(check(a, 'A/l=w').ok).toBe(true);
    expect(check(a, 'w=A/l').ok).toBe(true);
    expect(check(a, 'A/l').ok).toBe(true);
  });
});

describe('inequalities written many ways', () => {
  const gt3: Answer = { kind: 'ineq', v: 'x', op: '>', value: new Q(3) };
  const ge: Answer = { kind: 'ineq', v: 'x', op: '>=', value: new Q(-1) };
  const lt: Answer = { kind: 'ineq', v: 'x', op: '<', value: q(-5, 2) };
  it('accepts equivalent forms', () => {
    for (const s of ['x>3', 'x > 3', 'X>3', '3<x', '3 < X', ' x>3 ', 'x>3.0', 'x>6/2', 'x>(3)', 'x＞3', 'x is greater than 3', 'x > three'.replace('three', '3')]) ok(gt3, s);
    for (const s of ['x>=-1', 'x≥-1', 'x ≥ −1', 'x=>-1', '-1<=x', '-1≤x', 'x ⩾ -1', 'x≧-1', 'x>_-1', 'x >= - 1', 'X≥ -1', 'x is at least -1', 'x is greater than or equal to -1']) ok(ge, s);
    for (const s of ['x<-5/2', 'x<-2.5', 'x < -2 1/2', '-2.5>x', 'x<−5/2', 'x is less than -2.5']) ok(lt, s);
  });
  it('rejects wrong answers', () => {
    for (const s of ['x<3', 'x>=3', 'x>4', '3>x', 'y>3']) no(gt3, s);
    for (const s of ['x>-1', 'x<=-1', 'x≥1']) no(ge, s);
  });
  it('nudges (no penalty) when the variable is missing', () => {
    const r = check(gt3, '> 3');
    expect(r.ok).toBe(false);
    expect(r.form).toBe(true);
  });
});

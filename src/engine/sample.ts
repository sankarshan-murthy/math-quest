// A natural typed form of a correct answer. Used by the tests, and exposed on
// window for automated browser checks.
import { Answer } from './check';
import { parse } from './parse';
import { toPoly, Poly } from './poly';

function polyToInput(p: Poly, posExp: boolean): string {
  const terms: string[] = [];
  for (const { m, c } of p.values()) {
    const num: string[] = [];
    const den: string[] = [];
    for (const v of Object.keys(m).sort()) {
      const e = m[v];
      if (e > 0) num.push(e === 1 ? v : `${v}^${e}`);
      else if (posExp) den.push(-e === 1 ? v : `${v}^${-e}`);
      else num.push(`${v}^(${e})`);
    }
    let coef = c.toString();
    if (c.d !== 1) coef = `(${coef})`;
    let term = [coef, ...num].join('*');
    if (den.length) term += '/(' + den.join('*') + ')';
    terms.push(term);
  }
  return terms.join(' + ') || '0';
}

/** A natural typed form of the correct answer (what a kid would enter). */
export function studentInput(a: Answer): unknown {
  switch (a.kind) {
    case 'num':
      return a.value.isTerminating() && !a.value.isInt() && a.form !== 'simplest' ? a.value.toDecimalString() : a.value.toString();
    case 'expr': {
      if (a.form === 'factored') return a.value;
      const p = toPoly(parse(a.value))!;
      return polyToInput(p, true);
    }
    case 'choice':
      return a.correct;
    case 'approx':
      return (Math.round(a.value * 10 ** a.places) / 10 ** a.places).toFixed(a.places);
    case 'pair':
      return `(${a.x}, ${a.y})`;
    case 'set':
      return a.values.length ? a.values.map(String).join(', ') : 'no solution';
    case 'ineq':
      return `${a.v} ${a.op} ${a.value}`;
    case 'radical':
      return a.rad === 1 ? String(a.coef) : `${a.coef}sqrt(${a.rad})`;
    case 'sci':
      return `${a.mant.isInt() ? a.mant.n : a.mant.toDecimalString()} x 10^${a.exp}`;
    case 'numberline':
      return a.value;
    case 'plotPoint':
      return { x: a.x, y: a.y };
    case 'plotLine': {
      // two lattice points on the line
      const d = a.m.d;
      return [
        { x: 0, y: a.b.toNumber() },
        { x: d, y: a.m.mul(d).add(a.b).toNumber() },
      ];
    }
    case 'ineqLine':
      return { op: a.op, value: a.value };
    case 'plotParabola': {
      // a lattice point next to the vertex: x = h + denominator of a
      const dx = a.a.d;
      return [
        { x: a.h, y: a.k },
        { x: a.h + dx, y: a.a.mul(dx * dx).add(a.k).toNumber() },
      ];
    }
    case 'plotShape':
      return a.pts.map((p) => ({ ...p }));
  }
}


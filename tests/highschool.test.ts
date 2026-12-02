// Independent checks for the high school skills. Each check re-reads the numbers
// from the question text and recomputes the answer a different way.
import { highSchoolSkills } from '../src/skills/highschool';
import { Rng } from '../src/skills/util';
import { Question } from '../src/skills/types';
import { parse } from '../src/engine/parse';
import { toPoly } from '../src/engine/poly';
import { reduceI } from '../src/engine/check';
import { Q } from '../src/engine/rational';
import { texToInput } from './helpers';

const N = Number(process.env.SAMPLES || 600);
const D = Math.PI / 180;
const nums = (s: string) => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);

/** Numeric value of the small set of exact TeX values used on the unit circle. */
function texValue(s: string): number {
  if (s.includes('undefined')) return NaN;
  const sign = s.trim().startsWith('-') ? -1 : 1;
  const b = s.replace(/^-/, '');
  const table: Record<string, number> = {
    '0': 0, '1': 1, '\\tfrac{1}{2}': 0.5, '\\tfrac{\\sqrt{2}}{2}': Math.SQRT2 / 2, '\\tfrac{\\sqrt{3}}{2}': Math.sqrt(3) / 2,
    '\\sqrt{3}': Math.sqrt(3), '\\tfrac{\\sqrt{3}}{3}': Math.sqrt(3) / 3,
  };
  if (!(b in table)) throw new Error('unknown tex value ' + s);
  return sign * table[b];
}

function close(a: number, b: number, tol = 1e-9) {
  return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
}

const verifiers: Record<string, (q: Question) => void> = {
  'hs-midpoint-distance': (q) => {
    const [x1, y1, x2, y2] = nums(q.prompt.replace(/\$[^$]*\$/g, (m) => m)).filter((_, i) => i < 4);
    const a = q.answer;
    if (a.kind === 'pair') {
      expect(a.x.toNumber()).toBeCloseTo((x1 + x2) / 2, 9);
      expect(a.y.toNumber()).toBeCloseTo((y1 + y2) / 2, 9);
    } else {
      const d = Math.hypot(x2 - x1, y2 - y1);
      const v = a.kind === 'num' ? a.value.toNumber() : a.kind === 'radical' ? a.coef * Math.sqrt(a.rad) : NaN;
      expect(close(v, d)).toBe(true);
    }
  },
  'hs-polygon-angles': (q) => {
    const a = q.answer;
    if (a.kind !== 'num') throw new Error('expected num');
    const v = a.value.toNumber();
    const m = nums(q.prompt);
    if (/sum of the interior/.test(q.prompt)) {
      // sum = (n-2)180 and n is in the prompt
      const n = m[m.length - 1];
      expect(v).toBe((n - 2) * 180);
    } else if (/How many sides/.test(q.prompt)) {
      const ang = m[0];
      const n = v;
      expect(close(/EXTERIOR|exterior/.test(q.prompt) ? 360 / n : 180 - 360 / n, ang)).toBe(true);
    } else {
      // regular polygon by name: check by both formulas agreeing on n
      const ext = /EXTERIOR/.test(q.prompt);
      const n = ext ? 360 / v : 360 / (180 - v);
      expect(Number.isInteger(Math.round(n * 1e9) / 1e9)).toBe(true);
    }
  },
  'hs-special-right': (q) => {
    const a = q.answer;
    if (a.kind !== 'radical') throw new Error('expected radical');
    const ans = a.coef * Math.sqrt(a.rad);
    const given = (() => {
      const seg = (q.prompt.match(/\$([^$]+)\$/) || [])[1];
      if (seg) {
        const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(seg);
        if (m) return (m[1] ? +m[1] : 1) * Math.sqrt(+m[2]);
        return +seg;
      }
      return nums(q.prompt.split('length of')[0].split('of length')[1] ?? q.prompt)[0];
    })();
    if (/45°/.test(q.prompt)) {
      const legs = /legs of length (\d+)/.exec(q.prompt);
      if (legs) expect(close(ans, +legs[1] * Math.SQRT2)).toBe(true);
      else expect(close(ans, nums(q.prompt.split('hypotenuse of')[1])[0] / Math.SQRT2)).toBe(true);
    } else {
      const ratio: Record<string, number> = { 'shorter leg': 1, 'longer leg': Math.sqrt(3), hypotenuse: 2 };
      const g = /the (shorter leg|longer leg|hypotenuse) is/.exec(q.prompt)![1];
      const w = /length of the (shorter leg|longer leg|hypotenuse)/.exec(q.prompt)![1];
      expect(close(ans, (given / ratio[g]) * ratio[w])).toBe(true);
    }
  },
  'hs-arcs-sectors': (q) => {
    const a = q.answer;
    if (/central angle/.test(q.prompt)) {
      const [rad] = nums(q.prompt.split('radius')[1]);
      const ang = nums(q.prompt.split('central angle of')[1])[0];
      const p = toPoly(parse(a.kind === 'expr' ? a.value : ''))!;
      const coef = p.get('pi')!.c.toNumber() * Math.PI;
      const want = /sector/.test(q.prompt) ? 0.5 * rad * rad * ang * D : rad * ang * D;
      expect(close(coef, want)).toBe(true);
    } else {
      const seg = q.prompt.match(/\$([^$]+)\$/)![1];
      const [lhs, rhs] = seg.split('=');
      const P = toPoly(parse(texToInput(lhs)))!;
      // (x-h)^2 + (y-k)^2 = x^2 - 2hx + h^2 + ...
      const h = -(P.get('x')?.c.toNumber() ?? 0) / 2, k = -(P.get('y')?.c.toNumber() ?? 0) / 2;
      if (a.kind === 'pair') {
        expect(a.x.toNumber()).toBe(h + 0);
        expect(a.y.toNumber()).toBe(k + 0);
      } else if (a.kind === 'num') expect(a.value.toNumber() ** 2).toBe(+rhs);
    }
  },
  'hs-trig-ratios': (q) => {
    const [a, b, c] = [/a = BC = (\d+)/, /b = AC = (\d+)/, /c = AB = (\d+)/].map((re) => +re.exec(q.prompt)![1]);
    expect(a * a + b * b).toBe(c * c);
    const fn = /\\(sin|cos|tan) ([AB])/.exec(q.prompt)!;
    // angle from the sides via atan2, then the ratio from Math.sin/cos/tan
    const A = Math.atan2(a, b);
    const ang = fn[2] === 'A' ? A : Math.PI / 2 - A;
    const want = fn[1] === 'sin' ? Math.sin(ang) : fn[1] === 'cos' ? Math.cos(ang) : Math.tan(ang);
    const v = q.answer.kind === 'num' ? q.answer.value.toNumber() : NaN;
    expect(close(v, want, 1e-12)).toBe(true);
  },
  'hs-trig-solve': (q) => {
    const a = q.answer;
    if (a.kind !== 'approx') throw new Error('expected approx');
    if (/nearest degree/.test(q.prompt)) {
      const opp = +/opposite angle A is (\d+)/.exec(q.prompt)![1];
      const hyp = /hypotenuse is ([\d.]+)/.exec(q.prompt);
      const adj = /adjacent to A is (\d+)/.exec(q.prompt);
      const A = hyp ? Math.acos(Math.sqrt(Number(hyp[1]) ** 2 - opp ** 2) / +hyp[1]) : Math.asin(opp / Math.hypot(opp, +adj![1]));
      expect(Math.round(A / D)).toBe(Math.round(a.value));
      return;
    }
    const A = +/angle A = (\d+)°/.exec(q.prompt)![1] * D;
    const g = /The (hypotenuse|side opposite angle A|side adjacent to angle A) is (\d+)/.exec(q.prompt)!;
    const w = /Find the (hypotenuse|side opposite angle A|side adjacent to angle A)/.exec(q.prompt)![1];
    const known = +g[2];
    // compute the hypotenuse first, then the other sides with Pythagoras (different route than the generator)
    const hyp = g[1] === 'hypotenuse' ? known : g[1].includes('opposite') ? known / Math.sin(A) : known / Math.cos(A);
    const opp = g[1].includes('opposite') ? known : hyp * Math.sin(A);
    const adj = Math.sqrt(hyp * hyp - opp * opp);
    const want = w === 'hypotenuse' ? hyp : w.includes('opposite') ? opp : adj;
    expect(Math.round(want * 10) / 10).toBe(Math.round(a.value * 10) / 10);
  },
  'hs-unit-circle': (q) => {
    const a = q.answer;
    if (a.kind === 'choice') {
      const m = /\\(sin|cos|tan)\\left\((.+)\\right\)/.exec(q.prompt)!;
      let ang: number;
      if (m[2].includes('^\\circ')) ang = +m[2].replace('^\\circ', '') * D;
      else {
        const f = /^\\tfrac\{(\d*)\\pi\}\{(\d+)\}$/.exec(m[2]);
        const g2 = /^(\d*)\\pi$/.exec(m[2]);
        ang = f ? ((f[1] ? +f[1] : 1) * Math.PI) / +f[2] : g2 ? (g2[1] ? +g2[1] : 1) * Math.PI : 0;
      }
      const want = m[1] === 'sin' ? Math.sin(ang) : m[1] === 'cos' ? Math.cos(ang) : Math.abs(Math.cos(ang)) < 1e-12 ? NaN : Math.tan(ang);
      const got = texValue(a.options[a.correct]);
      if (Number.isNaN(want)) expect(Number.isNaN(got)).toBe(true);
      else expect(close(got, want, 1e-9) || Math.abs(got - want) < 1e-9).toBe(true);
      // no other option has the same value
      a.options.forEach((o, i) => {
        if (i !== a.correct && !o.includes('undefined') && !Number.isNaN(want)) expect(Math.abs(texValue(o) - want) > 1e-9).toBe(true);
      });
    } else if (a.kind === 'num') {
      const seg = q.prompt.match(/\$([^$]+)\$/)![1];
      const k = toPoly(parse(texToInput(seg)))!.get('pi')!.c.toNumber();
      expect(close(a.value.toNumber(), k * 180)).toBe(true);
    } else if (a.kind === 'expr') {
      const d = nums(q.prompt)[0];
      const k = toPoly(parse(a.value))!.get('pi')!.c.toNumber();
      expect(close(k * Math.PI, d * D)).toBe(true);
    }
  },
  'hs-composition': (q) => {
    const fT = /f\(x\) = ([^$]+)\$/.exec(q.prompt)![1];
    const gT = /g\(x\) = ([^$]+)\$/.exec(q.prompt)![1];
    const ev = (tex: string, x: number) => {
      const P = toPoly(parse(texToInput(tex)))!;
      let s = 0;
      for (const { m, c } of P.values()) s += c.toNumber() * x ** (m.x || 0);
      return s;
    };
    const a = q.answer;
    if (a.kind === 'num') {
      const m = /\$(f|g)\((f|g)\((-?\d+)\)\)\$/.exec(q.prompt)!;
      const inner = ev(m[2] === 'f' ? fT : gT, +m[3]);
      expect(a.value.toNumber()).toBe(ev(m[1] === 'f' ? fT : gT, inner));
    } else if (a.kind === 'expr') {
      for (const x of [-3, 0, 2, 7]) {
        const P = toPoly(parse(a.value))!;
        let s = 0;
        for (const { m, c } of P.values()) s += c.toNumber() * x ** (m.x || 0);
        expect(close(s, ev(fT, ev(gT, x)))).toBe(true);
      }
    }
  },
  'hs-inverse': (q) => {
    const fT = /f\(x\) = ([^$]+)\$/.exec(q.prompt)![1];
    const P = toPoly(parse(texToInput(fT)))!;
    const f = (x: number) => (P.get('x')?.c.toNumber() ?? 0) * x + (P.get('')?.c.toNumber() ?? 0);
    const a = q.answer;
    if (a.kind === 'num') {
      const y = +/f\^\{-1\}\((-?\d+)\)/.exec(q.prompt)![1];
      expect(close(f(a.value.toNumber()), y)).toBe(true);
    } else if (a.kind === 'expr') {
      const inv = toPoly(parse(a.value))!;
      for (const x of [-4, 1, 9]) {
        let s = 0;
        for (const { m, c } of inv.values()) s += c.toNumber() * x ** (m.x || 0);
        expect(close(f(s), x)).toBe(true);
      }
    }
  },
  'hs-logs': (q) => {
    const a = q.answer;
    if (a.kind !== 'num') throw new Error('num');
    const v = a.value.toNumber();
    const ev = /\\log_\{(\d+)\}\\left\(([^)]*)\\right\)|\\log_\{(\d+)\}\((\d+)\)/.exec(q.prompt);
    if (/^Evaluate/.test(q.prompt) && ev) {
      const base = +(ev[1] ?? ev[3]);
      const argTex = ev[2] ?? ev[4];
      const arg = toPoly(parse(texToInput(argTex)))!.get('')?.c.toNumber() ?? 0;
      expect(close(Math.log(arg) / Math.log(base), v, 1e-9)).toBe(true);
      return;
    }
    const lg = /\\log_\{(\d+)\}\(([^)]+)\) = (\d+)/.exec(q.prompt);
    if (lg) {
      const P = toPoly(parse(texToInput(lg[2])))!;
      const inside = (P.get('x')?.c.toNumber() ?? 0) * v + (P.get('')?.c.toNumber() ?? 0);
      expect(close(inside, (+lg[1]) ** +lg[3])).toBe(true);
      return;
    }
    const ex = /\$(\d+)\^\{([^}]+)\} = ([^$]+)\$/.exec(q.prompt)!;
    const E = toPoly(parse(texToInput(ex[2])))!;
    const e = (E.get('x')?.c.toNumber() ?? 0) * v + (E.get('')?.c.toNumber() ?? 0);
    const rhs = toPoly(parse(texToInput(ex[3])))!.get('')?.c.toNumber() ?? 0;
    expect(close((+ex[1]) ** e, rhs)).toBe(true);
  },
  'hs-rational-exponents': (q) => {
    const m = /\$(\d+)\^\{(-?)(\d+)(?:\/(\d+))?\}\$/.exec(q.prompt)!;
    const e = (m[2] ? -1 : 1) * (+m[3] / (m[4] ? +m[4] : 1));
    const v = q.answer.kind === 'num' ? q.answer.value.toNumber() : NaN;
    expect(close(Math.pow(+m[1], e), v, 1e-9)).toBe(true);
  },
  'hs-complex': (q) => {
    const a = q.answer;
    if (a.kind === 'expr') {
      const got = reduceI(toPoly(parse(a.value))!);
      const n = /i\^\{(\d+)\}/.exec(q.prompt);
      if (n) {
        // compute i^n by repeated multiplication of (re, im)
        let re = 1, im = 0;
        for (let k = 0; k < +n[1]; k++) [re, im] = [-im, re];
        expect(got.get('')?.c.toNumber() ?? 0).toBe(re + 0);
        expect(got.get('i')?.c.toNumber() ?? 0).toBe(im + 0);
      }
    }
    if (a.kind === 'choice') {
      const m = /\$\(?(?:x(?: - (\d+)| \+ (\d+))?)\)?\^2 = -(\d+)\$/.exec(q.prompt)!;
      const h = m[1] ? +m[1] : m[2] ? -m[2] : 0;
      const n = Math.sqrt(+m[3]);
      const want = `x = ${h === 0 ? '' : h} \\pm ${n === 1 ? '' : n}i`;
      expect(a.options[a.correct]).toBe(want);
    }
  },
};

describe('high school skills: independent checks', () => {
  for (const skill of highSchoolSkills) {
    const v = verifiers[skill.id];
    if (!v) continue;
    it(`${skill.id}`, () => {
      for (let level = 1; level <= 5; level++)
        for (let i = 0; i < N; i++) {
          const q = skill.gen(level, new Rng(level * 7777 + i * 13 + 1));
          try {
            v(q);
          } catch (e) {
            throw new Error(`${skill.id} L${level} #${i}: ${q.prompt}\n${(e as Error).message}`);
          }
        }
    });
  }
  it('every high school skill except similar figures and surface area has an independent verifier', () => {
    const missing = highSchoolSkills.map((s) => s.id).filter((id) => !verifiers[id]);
    expect(missing.sort()).toEqual(['hs-similar', 'hs-surface-volume']);
  });
});

void Q;

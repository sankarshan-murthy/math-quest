// Independent checks for the 8.2 geometry skills: each re-reads the givens from
// the question text and works the answer out a different way.
import { geometry82Skills } from '../src/skills/geometry82';
import { Rng } from '../src/skills/util';
import { Question } from '../src/skills/types';
import { parse } from '../src/engine/parse';
import { toPoly } from '../src/engine/poly';
import { check } from '../src/engine/check';

const N = Number(process.env.SAMPLES || 600);
const num = (s: string) => {
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(s.trim()) || /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(s.trim());
  if (!m) throw new Error('not a number: ' + s);
  if (m.length === 4) return (m[1] === '-' ? -1 : 1) * (+m[2] / +m[3]);
  return m[2] ? +m[1] / +m[2] : +m[1];
};
const chosen = (q: Question) => (q.answer.kind === 'choice' ? q.answer.options[q.answer.correct] : '');
const val = (q: Question) => (q.answer.kind === 'num' ? q.answer.value.toNumber() : NaN);
const pair = (q: Question) => (q.answer.kind === 'pair' ? [q.answer.x.toNumber(), q.answer.y.toNumber()] : [NaN, NaN]);
/** Solve  a1 x + b1 = a2 x + b2  from TeX strings like "3x - 4" */
function lin(e: string): [number, number] {
  const P = toPoly(parse(e.replace(/\s/g, '')))!;
  return [P.get('x')?.c.toNumber() ?? 0, P.get('')?.c.toNumber() ?? 0];
}
const solveEq = (e1: string, e2: string) => {
  const [a, b] = lin(e1), [c, d] = lin(e2);
  return (d - b) / (a - c);
};
/** Parse "y = <tex>" into [m, b] */
function line(tex: string): [number, number] {
  const s = tex.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\s/g, '');
  const P = toPoly(parse(s))!;
  return [P.get('x')?.c.toNumber() ?? 0, P.get('')?.c.toNumber() ?? 0];
}
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

const verifiers: Record<string, (q: Question) => void> = {
  'hs-congruence': (q) => {
    if (q.answer.kind === 'num') {
      const m = /= \(?([^)$]+?)\)?(?:\^\\circ)?\$ and \$[^=]+= \(?([^)$]+?)\)?(?:\^\\circ)?\$/.exec(q.prompt)!;
      const x = solveEq(m[1], m[2]);
      if (/Find x/.test(q.prompt)) expect(close(val(q), x)).toBe(true);
      else {
        const [a, b] = lin(m[2]);
        expect(close(val(q), a * x + b)).toBe(true);
      }
      return;
    }
    const corr = /\\triangle (\w+) \\cong \\triangle (\w+)\$\. Which (side|angle) is congruent to \$\\(?:overline|angle) ?\{?(\w+)\}?\$/.exec(q.prompt);
    if (corr) {
      const [, n1, n2, , part] = corr;
      const want = [...part].map((ch) => n2[n1.indexOf(ch)]).join('');
      const got = chosen(q).replace(/[^A-Z]/g, '');
      expect(got === want || got === [...want].reverse().join('')).toBe(true);
      return;
    }
    const sides = [...q.prompt.matchAll(/\\overline\{([A-C]{2})\} \\cong/g)].map((m) => m[1]);
    const angs = [...q.prompt.matchAll(/\\angle ([A-C]) \\cong/g)].map((m) => m[1]);
    const right = /right angles/.test(q.prompt);
    let want: string;
    if (right) want = sides.includes('AB') && sides.length === 2 ? 'HL' : '?';
    else if (sides.length === 3) want = 'SSS';
    else if (angs.length === 3) want = 'Not enough information';
    else if (sides.length === 2) want = sides.every((s) => s.includes(angs[0])) ? 'SAS' : 'Not enough information';
    else want = angs.every((a) => sides[0].includes(a)) ? 'ASA' : 'AAS';
    expect(chosen(q)).toBe(want);
  },
  'hs-dilations': (q) => {
    const P = /P\((-?\d+), (-?\d+)\)/.exec(q.prompt);
    const kM = /scale factor of \$([^$]+)\$/.exec(q.prompt);
    if (/is dilated, and its image/.test(q.prompt)) {
      const [len] = /(\d+) cm long is/.exec(q.prompt)!.slice(1).map(Number);
      const img = num(/image is \$([^$]+)\$/.exec(q.prompt)![1]);
      expect(close(val(q), img / len)).toBe(true);
      return;
    }
    if (/The line/.test(q.prompt)) {
      const [m, b] = line(/\$y = ([^$]+)\$/.exec(q.prompt)![1]);
      const k = num(kM![1]);
      // take two points on the line, dilate them, read the line through the images
      const p1 = [k * 0, k * b], p2 = [k * 1, k * (m + b)];
      const M = (p2[1] - p1[1]) / (p2[0] - p1[0]), B = p1[1] - M * p1[0];
      const a = q.answer;
      if (a.kind !== 'expr') throw new Error('expr');
      const Pa = toPoly(parse(a.value))!;
      expect(close(Pa.get('x')!.c.toNumber(), M)).toBe(true);
      expect(close(Pa.get('')?.c.toNumber() ?? 0, B)).toBe(true);
      return;
    }
    const k = num(/scale factor \$([^$]+)\$|scale factor of \$([^$]+)\$/.exec(q.prompt)!.slice(1).find(Boolean)!);
    if (/Find the center/.test(q.prompt)) {
      const im = /P'\(([^,]+), ([^)]+)\)/.exec(q.prompt)!;
      const [cx, cy] = pair(q);
      expect(close(cx + k * (+P![1] - cx), num(im[1]))).toBe(true);
      expect(close(cy + k * (+P![2] - cy), num(im[2]))).toBe(true);
      return;
    }
    const C = /center \$C\((-?\d+), (-?\d+)\)\$/.exec(q.prompt);
    const c = C ? [+C[1], +C[2]] : [0, 0];
    const [x, y] = pair(q);
    expect(close(x, c[0] + k * (+P![1] - c[0]))).toBe(true);
    expect(close(y, c[1] + k * (+P![2] - c[1]))).toBe(true);
  },
  'hs-triangle-similarity': (q) => {
    if (q.answer.kind === 'choice') {
      const deg = [...q.prompt.matchAll(/= (\d+)\^\\circ/g)].map((m) => +m[1]);
      if (/has sides/.test(q.prompt)) {
        const s1 = /has sides ([\d, ]+)\./.exec(q.prompt)![1].split(',').map(Number);
        const s2 = [...q.prompt.split('DEF')[1].matchAll(/\$(\d+|\\frac\{\d+\}\{\d+\})\$/g)].map((m) => num(m[1])).slice(-3);
        const r = s2.map((v, i) => v / s1[i]);
        expect(chosen(q)).toBe(close(r[0], r[1]) && close(r[1], r[2]) ? 'SSS~' : 'Not similar');
      } else if (/AB = /.test(q.prompt)) {
        const g = (k: string) => num(new RegExp(k + ' = ([^$]+)\\$').exec(q.prompt)![1]);
        expect(chosen(q)).toBe(close(g('DE') / g('AB'), g('DF') / g('AC')) && deg[0] === deg[1] ? 'SAS~' : 'Not similar');
      } else {
        const [A, B, D, F] = deg;
        const t1 = [A, B, 180 - A - B].sort(), t2 = [D, F, 180 - D - F].sort();
        expect(chosen(q)).toBe(t1.join() === t2.join() ? 'AA~' : 'Not similar');
      }
      return;
    }
    const g = (k: string) => {
      const m = new RegExp('\\$' + k + ' = ([^$]+)\\$').exec(q.prompt);
      return m ? m[1] : null;
    };
    if (/Find x/.test(q.prompt)) {
      // a/(DB) = b/(EC): check the stored x satisfies it
      const x = val(q);
      const ev = (e: string) => { const [a, b] = lin(e); return a * x + b; };
      expect(close(num(g('AD')!) * ev(g('EC')!), num(g('AE')!) * ev(g('DB')!))).toBe(true);
      expect(ev(g('DB')!) > 0 && ev(g('EC')!) > 0).toBe(true);
    } else if (/Find \$DE\$/.test(q.prompt)) {
      const AD = num(g('AD')!), DB = num(g('DB')!), BC = num(g('BC')!);
      expect(close(val(q), (BC * AD) / (AD + DB))).toBe(true);
    } else {
      const AD = num(g('AD')!), DB = num(g('DB')!), AE = num(g('AE')!);
      // AE/AC = AD/AB
      const AC = (AE * (AD + DB)) / AD;
      expect(close(val(q), AC - AE)).toBe(true);
    }
  },
  'hs-cross-sections': (q) => {
    if (/multiplied by/.test(q.prompt)) {
      const [V, k] = [+/volume of (\d+)/.exec(q.prompt)![1], +/multiplied by (\d+)/.exec(q.prompt)![1]];
      expect(val(q)).toBe(V * k * k * k);
    } else if (/spun around its (\d+)-unit side/.test(q.prompt)) {
      const [w, h] = /(\d+) units wide and (\d+) units tall/.exec(q.prompt)!.slice(1).map(Number);
      expect(check(q.answer, `${w * w * h}pi`).ok).toBe(true);
      expect(check(q.answer, `${w * h * h}pi`).ok).toBe(w === h);
    } else if (/right triangle with legs/.test(q.prompt)) {
      const [r1, h] = /legs (\d+) and (\d+)/.exec(q.prompt)!.slice(1).map(Number);
      expect(close(Number(q.answer.kind === 'expr' && toPoly(parse(q.answer.value))!.get('pi')!.c.toNumber()), (r1 * r1 * h) / 3)).toBe(true);
    }
  },
  'g-partition': (q) => {
    const a = q.answer;
    if (a.kind !== 'plotPoint' || !a.bg?.segments) throw new Error('expected a point on a drawn segment');
    const { a: A, b: B } = a.bg.segments[0];
    const [m, n] = /midpoint/.test(q.prompt)
      ? [1, 1]
      : /AP : PB/.test(q.prompt)
        ? /AP : PB = (\d+) : (\d+)/.exec(q.prompt)!.slice(1).map(Number)
        : ((f) => [f[0], f[1] - f[0]])(/\\tfrac\{(\d+)\}\{(\d+)\}/.exec(q.prompt)!.slice(1).map(Number));
    const AP = Math.hypot(a.x - A.x, a.y - A.y), PB = Math.hypot(B.x - a.x, B.y - a.y);
    expect(close(AP + PB, Math.hypot(B.x - A.x, B.y - A.y))).toBe(true);
    expect(close(AP * n, PB * m)).toBe(true);
    expect(Number.isInteger(a.x) && Number.isInteger(a.y)).toBe(true);
  },
  'hs-coord-geometry': (q) => {
    const lines = [...q.prompt.matchAll(/\$y = ([^$]+)\$/g)].map((m) => line(m[1]));
    if (/What is the slope/.test(q.prompt)) {
      const [m] = lines[0];
      expect(close(val(q) * (/PERP/.test(q.prompt) ? m : 1), /PERP/.test(q.prompt) ? -1 : m)).toBe(true);
    } else if (/parallel, perpendicular, or neither/.test(q.prompt)) {
      const [[m1, b1], [m2, b2]] = lines;
      expect(m1 === m2 && b1 === b2).toBe(false);
      expect(chosen(q)).toBe(close(m1, m2) ? 'Parallel' : close(m1 * m2, -1) ? 'Perpendicular' : 'Neither');
    } else if (/Write the equation/.test(q.prompt)) {
      const [x0, y0] = /through \$\((-?\d+), (-?\d+)\)\$/.exec(q.prompt)!.slice(1).map(Number);
      const [m] = lines[0];
      const a = q.answer;
      if (a.kind !== 'expr') throw new Error('expr');
      const P = toPoly(parse(a.value))!;
      const M = P.get('x')!.c.toNumber(), B = P.get('')?.c.toNumber() ?? 0;
      expect(close(M * x0 + B, y0)).toBe(true);
      expect(close(/perpendicular/.test(q.prompt) ? M * m : M, /perpendicular/.test(q.prompt) ? -1 : m)).toBe(true);
    } else if (/AP : PB/.test(q.prompt)) {
      const [ax, ay, bx, by] = [...q.prompt.matchAll(/\((-?\d+), (-?\d+)\)/g)].flatMap((m) => [+m[1], +m[2]]);
      const [m, n] = /AP : PB = (\d+) : (\d+)/.exec(q.prompt)!.slice(1).map(Number);
      const [px, py] = pair(q);
      // P is on segment AB and AP/PB = m/n by distances
      const AP = Math.hypot(px - ax, py - ay), PB = Math.hypot(bx - px, by - py);
      expect(close(AP + PB, Math.hypot(bx - ax, by - ay))).toBe(true);
      expect(close(AP * n, PB * m)).toBe(true);
    } else {
      const P = [...q.prompt.matchAll(/\((-?\d+), (-?\d+)\)/g)].map((m) => [+m[1], +m[2]]);
      const side = (i: number) => [P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]];
      const s = [0, 1, 2, 3].map(side);
      // parallelogram check
      expect(s[0][0] + s[2][0]).toBe(0);
      expect(s[0][1] + s[2][1]).toBe(0);
      const right = s[0][0] * s[1][0] + s[0][1] * s[1][1] === 0;
      const rh = Math.hypot(...s[0]) === Math.hypot(...s[1]);
      const diagEq = Math.hypot(P[2][0] - P[0][0], P[2][1] - P[0][1]) === Math.hypot(P[3][0] - P[1][0], P[3][1] - P[1][1]);
      expect(right).toBe(diagEq); // a parallelogram with equal diagonals is a rectangle
      expect(chosen(q).split(' ')[0]).toBe(right && rh ? 'Square' : right ? 'Rectangle' : rh ? 'Rhombus' : 'Parallelogram');
      for (const [x, y] of P) expect(Math.abs(x) <= 9 && Math.abs(y) <= 9).toBe(true);
    }
  },
  'hs-circle-angles': (q) => {
    const n = (re: RegExp) => +re.exec(q.prompt)![1];
    const p = q.prompt;
    if (/Arc AB measures/.test(p)) expect(val(q) * 2).toBe(n(/measures (\d+)°/));
    else if (/Inscribed angle/.test(p)) expect(val(q)).toBe(2 * n(/measures (\d+)°/));
    else if (/is a diameter/.test(p)) expect(val(q) + n(/= (\d+)\^\\circ/) + 90).toBe(180);
    else if (/Find x/.test(p) && /inscribed in a circle/.test(p)) {
      const m = [...p.matchAll(/= \(([^)]+)\)\^\\circ/g)].map((x) => lin(x[1]));
      const x = val(q);
      expect(close(m[0][0] * x + m[0][1] + m[1][0] * x + m[1][1], 180)).toBe(true);
      expect(m.every(([a, b]) => a * x + b > 0 && a * x + b < 180)).toBe(true);
    } else if (/inscribed in a circle/.test(p)) expect(val(q) + n(/= (\d+)\^\\circ/)).toBe(180);
    else if (/tangent segments/.test(p)) {
      const m = [...p.matchAll(/P[AB] = ([^$]+)\$/g)].map((x) => x[1]);
      expect(close(val(q), solveEq(m[0], m[1]))).toBe(true);
    } else if (/is tangent to circle O/.test(p)) {
      const OP = n(/OP = (\d+)/);
      const other = /radius is (\d+)/.test(p) ? n(/radius is (\d+)/) : n(/PA = (\d+)/);
      expect(val(q) ** 2 + other ** 2).toBe(OP * OP);
    } else if (/Two chords/.test(p)) {
      const [a1, a2] = [...p.matchAll(/arc of (\d+)°/g)].map((x) => +x[1]);
      expect(val(q) * 2).toBe(a1 + a2);
    } else if (/tangent and a chord/.test(p)) expect(val(q) * 2).toBe(n(/arc of (\d+)°/));
    else {
      // x^2 + y^2 + Dx + Ey + F = 0
      const eq = /\$(x\^2[^$]*) = 0\$/.exec(p)![1];
      const P = toPoly(parse(eq.replace(/\s/g, '')))!;
      const D = P.get('x')?.c.toNumber() ?? 0, E = P.get('y')?.c.toNumber() ?? 0, F = P.get('')?.c.toNumber() ?? 0;
      const h = -D / 2, k = -E / 2, r2 = h * h + k * k - F;
      if (q.answer.kind === 'pair') expect(pair(q)).toEqual([h, k]);
      else expect(val(q) ** 2).toBe(r2);
    }
  },
};

describe('8.2 geometry: independent checks', () => {
  for (const skill of geometry82Skills) {
    const v = verifiers[skill.id];
    if (!v) continue;
    it(skill.id, () => {
      for (let level = 1; level <= 5; level++)
        for (let i = 0; i < N; i++) {
          const q = skill.gen(level, new Rng(level * 9173 + i * 31 + 7));
          try {
            v(q);
          } catch (e) {
            throw new Error(`${skill.id} L${level} #${i}: ${q.prompt}\nanswer: ${JSON.stringify(q.answer)}\n${(e as Error).message}`);
          }
        }
    });
  }
  it('only the fact-bank skills (proof reasons, constructions) lack a computed check', () => {
    expect(geometry82Skills.map((s) => s.id).filter((id) => !verifiers[id]).sort()).toEqual(['hs-constructions', 'hs-proof-reasons']);
  });
});

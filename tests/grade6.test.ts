// Independent checks for the 6th grade skills added for Math 6.1 / 6.2:
// each test reads the numbers back out of the prompt and works the answer out
// a different way from the generator.
import { describe, it, expect } from 'vitest';
import { SKILL_BY_ID } from '../src/skills';
import { Rng } from '../src/skills/util';
import { Question } from '../src/skills/types';

const N = Number(process.env.SAMPLES || 400);
const nums = (s: string) => (s.replace(/\\tfrac\{1\}\{2\}/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number);
const val = (qn: Question): number => {
  const a = qn.answer;
  if (a.kind === 'num') return a.value.toNumber();
  if (a.kind === 'choice') return a.correct;
  throw new Error('unexpected answer kind ' + a.kind);
};
function each(id: string, level: number, f: (qn: Question) => void) {
  for (let i = 0; i < N; i++) f(SKILL_BY_ID[id].gen(level, new Rng(i * 7919 + level * 13)));
}
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9);

describe('grade 6: independent checks', () => {
  it('ratios: answer keeps the ratio', () => {
    each('g6-ratios', 1, (qn) => {
      const [a, b, A] = nums(qn.prompt);
      close(val(qn) / A, b / a);
    });
    each('g6-ratios', 3, (qn) => {
      const [a, b, total] = nums(qn.prompt);
      close(val(qn), (total * b) / (a + b));
    });
    each('g6-ratios', 5, (qn) => {
      const [a, b, diff] = nums(qn.prompt);
      // total T split a:b differs by diff
      const T = val(qn);
      close(Math.abs((T * a) / (a + b) - (T * b) / (a + b)), diff);
    });
  });
  it('percent: part = percent x whole', () => {
    each('g6-percent', 2, (qn) => {
      const [pc, n] = nums(qn.prompt);
      close(val(qn), (pc / 100) * n);
    });
    each('g6-percent', 3, (qn) => {
      const [part, pc] = nums(qn.prompt);
      close((val(qn) * pc) / 100, part);
    });
    each('g6-percent', 4, (qn) => {
      const [part, whole] = nums(qn.prompt);
      close(val(qn), (100 * part) / whole);
    });
  });
  it('integers: diver and bird distance, coldest day', () => {
    each('g6-integers', 5, (qn) => {
      const [below, above] = nums(qn.prompt);
      close(val(qn), above - below);
    });
    each('g6-integers', 4, (qn) => {
      const temps = nums(qn.prompt.split('were')[1]);
      const a = qn.answer as { options: string[]; correct: number };
      expect(parseInt(a.options[a.correct])).toBe(Math.min(...temps));
    });
  });
  it('coordinate plane: quadrant and distance', () => {
    each('g6-coord', 3, (qn) => {
      const [x, y] = nums(qn.prompt);
      const quad = x > 0 && y > 0 ? 'I' : x < 0 && y > 0 ? 'II' : x < 0 && y < 0 ? 'III' : 'IV';
      const a = qn.answer as { options: string[]; correct: number };
      expect(a.options[a.correct]).toBe('Quadrant ' + quad);
    });
    each('g6-coord', 5, (qn) => {
      const [x1, y1, x2, y2] = nums(qn.prompt);
      close(val(qn), Math.hypot(x2 - x1, y2 - y1));
    });
  });
  it('area: shoelace formula agrees on the coordinate triangle', () => {
    each('g6-area', 5, (qn) => {
      const [x1, y1, x2, y2, x3, y3] = nums(qn.prompt);
      const shoelace = Math.abs(x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)) / 2;
      close(val(qn), shoelace);
    });
    each('g6-area', 3, (qn) => {
      const [b1, b2, h] = nums(qn.prompt);
      // a trapezoid is a rectangle (b1 x h) plus a triangle ((b2 - b1) x h / 2)
      close(val(qn), b1 * h + ((b2 - b1) * h) / 2);
    });
  });
  it('volume: counting cubes and surface area', () => {
    each('g6-volume', 4, (qn) => {
      const [l, w, h] = nums(qn.prompt);
      // count unit squares on the outside of an l x w x h box
      let faces = 0;
      for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) for (let k = 0; k < h; k++) faces += Number(i === 0) + Number(i === l - 1) + Number(j === 0) + Number(j === w - 1) + Number(k === 0) + Number(k === h - 1);
      close(val(qn), faces);
    });
  });
  it('statistics: mean, median, IQR and missing value', () => {
    const list = (qn: Question) => qn.prompt.split(':')[1].split(',').map(Number);
    each('g6-stats', 2, (qn) => {
      const xs = list(qn);
      close(val(qn) * xs.length, xs.reduce((a, b) => a + b, 0));
    });
    each('g6-stats', 3, (qn) => {
      const xs = list(qn);
      const m = val(qn);
      // half the values sit at or below the median, half at or above
      expect(xs.filter((x) => x <= m).length).toBeGreaterThanOrEqual(xs.length / 2);
      expect(xs.filter((x) => x >= m).length).toBeGreaterThanOrEqual(xs.length / 2);
    });
    each('g6-stats', 4, (qn) => {
      const s = list(qn).sort((a, b) => a - b);
      close(val(qn), (s[5] + s[6]) / 2 - (s[1] + s[2]) / 2);
    });
    each('g6-stats', 5, (qn) => {
      const [mean, ...known] = nums(qn.prompt);
      close((known.reduce((a, b) => a + b, 0) + val(qn)) / 5, mean);
    });
  });
});

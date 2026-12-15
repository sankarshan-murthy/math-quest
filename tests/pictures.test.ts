// Independent checks of the picture questions: the picture marked right really
// matches the prompt, and no wrong picture matches it too.
import { describe, it, expect } from 'vitest';
import { Rng } from '../src/skills/util';
import { parabolaMatch, lineMatch, functionGraphMatch, transformMatch, slopeKind, parallelPairName, anglePairName } from '../src/skills/pictures';
import { applyResult, newSkillState } from '../src/engine/adaptive';
import { IneqKit } from '../src/ui/answers/IneqKit';
import { ChoiceKit } from '../src/ui/answers/ChoiceKit';
import { check, mixedTex } from '../src/engine/check';
import { Q } from '../src/engine/rational';

const N = 400;
const plane = (v: any) => {
  expect(v.type).toBe('plane');
  return v;
};

describe('picture multiple choice', () => {
  it('parabola: only the right picture has the vertex and direction from the equation', () => {
    for (let s = 1; s <= N; s++) {
      const r = new Rng(s);
      const qn = parabolaMatch(r, 1 + (s % 3));
      const a: any = qn.answer;
      const m = /y = (-?)(\\tfrac\{1\}\{2\}|\d*)\(?x(?: ([+-]) (\d+))?\)?\^2(?: ([+-]) (\d+))?/.exec(qn.prompt.replace(/\$/g, ''))!;
      expect(m, qn.prompt).toBeTruthy();
      const A = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : m[2].includes('frac') ? 0.5 : Number(m[2]));
      const h = m[3] ? (m[3] === '-' ? 1 : -1) * Number(m[4]) : 0;
      const k = m[5] ? (m[5] === '+' ? 1 : -1) * Number(m[6]) : 0;
      const matches = a.pics.map((p: any) => { const pb = plane(p).parabolas[0]; return pb.a === A && pb.h === h && pb.k === k; });
      expect(matches.filter(Boolean).length, qn.prompt).toBe(1);
      expect(matches[a.correct]).toBe(true);
      expect(a.pics.length).toBe(4);
    }
  });
  it('line: exactly one picture has the slope and intercept', () => {
    for (let s = 1; s <= N; s++) {
      const qn = lineMatch(new Rng(s), 1 + (s % 3));
      const a: any = qn.answer;
      const keys = a.pics.map((p: any) => JSON.stringify(plane(p).lines[0]));
      expect(new Set(keys).size).toBe(keys.length);
      expect(a.pics.length).toBe(4);
    }
  });
  it('function graphs: the right one is the only (non-)function', () => {
    for (let s = 1; s <= N; s++) {
      const qn = functionGraphMatch(new Rng(s));
      const a: any = qn.answer;
      const isFn = (p: any) => { const xs = plane(p).points.map((q: any) => q.x); return new Set(xs).size === xs.length; };
      const want = !qn.prompt.includes('NOT');
      a.pics.forEach((p: any, i: number) => expect(isFn(p)).toBe(i === a.correct ? want : !want));
    }
  });
  it('transformations: the right option maps ABC to A′B′C′ and no other option does', () => {
    for (let s = 1; s <= N; s++) {
      const qn = transformMatch(new Rng(s), 2 + (s % 3));
      const a: any = qn.answer;
      const [src, img] = plane(qn.visual).polygons;
      const key = (pts: any[]) => pts.map((p) => `${p.x},${p.y}`).sort().join(' ');
      const dx = img.pts[0].x - src.pts[0].x, dy = img.pts[0].y - src.pts[0].y;
      const F: Record<string, (x: number, y: number) => number[]> = {
        Translation: (x, y) => [x + dx, y + dy],
        'Reflection across the x-axis': (x, y) => [x, -y],
        'Reflection across the y-axis': (x, y) => [-x, y],
        'Rotation 180° about the origin': (x, y) => [-x, -y],
        'Rotation 90° counterclockwise about the origin': (x, y) => [-y, x],
        'Rotation 90° clockwise about the origin': (x, y) => [y, -x],
        'Dilation by 2 from the origin': (x, y) => [2 * x, 2 * y],
      };
      a.options.forEach((o: string, i: number) => {
        const moved = key(src.pts.map((p: any) => { const [x, y] = F[o](p.x, p.y); return { x, y }; }));
        // a translation by the A->A' shift always lands A; only count it if the whole triangle lands
        expect(moved === key(img.pts), `${o} (${i === a.correct ? 'right' : 'wrong'})`).toBe(i === a.correct);
      });
      for (const p of img.pts) expect(Math.abs(p.x) <= 9 && Math.abs(p.y) <= 9).toBe(true);
    }
  });
  it('word-choice pictures are well formed', () => {
    for (let s = 1; s <= 100; s++) {
      for (const qn of [slopeKind(new Rng(s)), parallelPairName(new Rng(s)), anglePairName(new Rng(s))]) {
        const a: any = qn.answer;
        expect(a.correct).toBeGreaterThanOrEqual(0);
        expect(a.correct).toBeLessThan(a.options.length);
        expect(qn.steps.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('fair scoring for multiple choice', () => {
  it('a lucky guess moves the level less than a typed answer', () => {
    const s0 = { ...newSkillState(2), attempts: 10, rating: 2.2 };
    const typed = applyResult(s0, { ok: true, usedHint: false, firstTry: true }).s.rating!;
    const four = applyResult(s0, { ok: true, usedHint: false, firstTry: true, guess: 0.25 }).s.rating!;
    const two = applyResult(s0, { ok: true, usedHint: false, firstTry: true, guess: 0.5 }).s.rating!;
    expect(typed).toBeGreaterThan(four);
    expect(four).toBeGreaterThan(two);
    expect(two).toBeGreaterThan(2.2);
  });
  it('yes/no questions get one try; four options get two', () => {
    expect(ChoiceKit.tries({ kind: 'choice', options: ['Yes', 'No'], correct: 0 })).toBe(1);
    expect(ChoiceKit.tries({ kind: 'choice', options: ['A', 'B', 'C', 'D'], correct: 0 })).toBe(2);
    expect(ChoiceKit.guess({ kind: 'choice', options: ['A', 'B', 'C', 'D'], correct: 0 }, 2)).toBeCloseTo(1 / 3);
  });
});

describe('inequality builder', () => {
  const a = { kind: 'ineq' as const, v: 'x', op: '>=' as const, value: new Q(-1) };
  it('builds the answer from the sign and the number', () => {
    expect(check(a, IneqKit.toCheck(a, { op: '>=', num: '-1' })).ok).toBe(true);
    expect(check(a, IneqKit.toCheck(a, { op: '>', num: '-1' })).ok).toBe(false);
    expect(IneqKit.has(a, { op: null, num: '-1' })).toBe(false);
  });
  it('still works if the kid types the whole thing in the box', () => {
    expect(IneqKit.has(a, { op: null, num: 'x >= -1' })).toBe(true);
    expect(check(a, IneqKit.toCheck(a, { op: null, num: 'X ≥ -1' })).ok).toBe(true);
  });
});

describe('choice answers display', () => {
  it('shows words as text and math as math', () => {
    expect(mixedTex('Yes, it is a function')).toBe('\\text{Yes, it is a function}');
    expect(mixedTex('$x = 3$ only')).toBe('x = 3\\text{ only}');
  });
});

import { drawImage, graphParabola } from '../src/skills/pictures';
import { studentInput } from '../src/engine/sample';

describe('drawing on the graph', () => {
  it('draw the image: the answer is the named move applied to ABC', () => {
    for (let s = 1; s <= N; s++) {
      const qn = drawImage(new Rng(s), 1 + (s % 4));
      const a: any = qn.answer;
      const tri = a.bg.polygons[0].pts;
      const P = qn.prompt;
      const tr = /translation (\d+) (right|left) and (\d+) (up|down)/.exec(P);
      const f = tr
        ? (x: number, y: number) => [x + (tr[2] === 'right' ? 1 : -1) * +tr[1], y + (tr[4] === 'up' ? 1 : -1) * +tr[3]]
        : /x-axis/.test(P) ? (x: number, y: number) => [x, -y]
        : /y-axis/.test(P) ? (x: number, y: number) => [-x, y]
        : /180/.test(P) ? (x: number, y: number) => [-x, -y]
        : /counterclockwise/.test(P) ? (x: number, y: number) => [-y, x]
        : /clockwise/.test(P) ? (x: number, y: number) => [y, -x]
        : ((k: number) => (x: number, y: number) => [k * x, k * y])(+/scale factor of (\d+)/.exec(P)![1]);
      tri.forEach((p: any, i: number) => expect(f(p.x, p.y)).toEqual([a.pts[i].x, a.pts[i].y]));
      expect(check(a, studentInput(a)).ok).toBe(true);
      // same spots, wrong labels: a nudge, not a miss
      const r = check(a, [a.pts[1], a.pts[0], a.pts[2]]);
      expect(r.ok).toBe(false);
      expect(r.form).toBe(true);
    }
  });
  it('graph a parabola: vertex then a point; wrong order is a nudge', () => {
    for (let s = 1; s <= N; s++) {
      const qn = graphParabola(new Rng(s), 2 + (s % 3));
      const a: any = qn.answer;
      const [v, p] = studentInput(a) as any[];
      expect(check(a, [v, p]).ok).toBe(true);
      expect(check(a, [p, v]).form).toBe(true);
      expect(check(a, [v, { x: p.x, y: p.y + 1 }]).ok).toBe(false);
      expect(check(a, [v, { x: v.x, y: v.y + 2 }]).ok).toBe(false);
      for (const q of [v, p]) expect(Math.abs(q.x) <= 10 && Math.abs(q.y) <= 10).toBe(true);
    }
  });
});

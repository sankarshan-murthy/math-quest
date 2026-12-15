// Geometry for Math 8.2 (Graham MS), following the course's learning outcomes:
// congruence, proofs & constructions; similarity, proofs & trig; 3-D shapes;
// algebra and geometry through coordinates; circles.
import { Q, q } from '../engine/rational';
import { lineTex } from '../engine/check';
import { Skill, Question, Figure, Pt } from './types';
import { Rng, t, p, mc, mcFixed } from './util';
import { partitionPlot } from './pictures';

export const CONG = 'Congruence Castle: Congruence, Proofs & Constructions';
export const SIM = 'Similarity Springs: Similarity, Proofs & Trig';
export const SOLID = 'Solid City: 3-D Shapes & Volume';
export const COORD = 'Coordinate Cove: Algebra Meets Geometry';
export const CIRC = 'Circle Circus: Circles';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [12, 16, 20], [15, 20, 25]];
const seg = (a: string) => `\\overline{${a}}`;
const ang = (a: string) => `\\angle ${a}`;
const tri = (a: string) => `\\triangle ${a}`;
/** coefficient of x in TeX: 1 -> '', -1 -> '-' */
const cx = (n: number) => (n === 1 ? '' : n === -1 ? '-' : String(n));

// ---------- drawing helpers ----------

function centroid(v: Pt[]): Pt {
  return [(v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3];
}
function vertexLabels(v: Pt[], names: string): Figure['labels'] {
  const c = centroid(v);
  return v.map((pt, i) => {
    const dx = pt[0] - c[0], dy = pt[1] - c[1], L = Math.hypot(dx, dy) || 1;
    return { at: [pt[0] + (dx / L) * 18, pt[1] + (dy / L) * 18] as Pt, text: names[i] };
  });
}

// ============ Congruence, Proofs & Constructions ============

type Part = { side: [number, number] } | { angle: number };
const CRITERIA = ['SSS', 'SAS', 'ASA', 'AAS', 'HL'];
const NONE = 'Not enough information';

function congruenceFigure(parts: Part[], right: boolean, n1: string, n2: string, mirror: boolean): Figure {
  const base: Pt[] = right ? [[30, 40], [170, 175], [30, 175]] : [[25, 175], [175, 175], [75, 45]];
  const t1 = base;
  const t2: Pt[] = base.map(([x, y]) => [mirror ? 400 - x : x + 205, y]);
  const fig: Figure = { type: 'figure', w: 410, h: 210, polys: [{ pts: t1 }, { pts: t2, fill: 'rgba(56,189,248,0.14)' }], segs: [], angles: [], labels: [...vertexLabels(t1, n1)!, ...vertexLabels(t2, n2)!] };
  let s = 0, a = 0;
  for (const pt of parts) {
    if ('side' in pt) {
      s++;
      const [i, j] = pt.side;
      for (const T of [t1, t2]) fig.segs!.push({ a: T[i], b: T[j], ticks: s });
    } else {
      a++;
      const i = pt.angle;
      for (const T of [t1, t2]) fig.angles!.push({ at: T[i], p: T[(i + 1) % 3], q: T[(i + 2) % 3], n: a });
    }
  }
  if (right) for (const T of [t1, t2]) fig.angles!.push({ at: T[2], p: T[0], q: T[1], right: true });
  return fig;
}

export const congruence: Skill = {
  id: 'hs-congruence',
  name: 'Triangle Congruence (SSS, SAS, ASA, AAS, HL)',
  unit: CONG,
  grade: 'G',
  std: 'G-CO.B.7-8, G-SRT.B.5',
  gen(level, r): Question {
    if (level >= 4 && r.bool(level === 4 ? 0.6 : 0.4)) return cpctc(level, r);
    const pool = level === 1 ? ['SSS', 'SAS'] : level === 2 ? ['SSS', 'SAS', 'ASA', 'AAS'] : ['SSS', 'SAS', 'ASA', 'AAS', 'HL', 'SSA', 'AAA'];
    const kind = r.pick(pool);
    const v = r.int(0, 2), v1 = (v + 1) % 3, v2 = (v + 2) % 3;
    let parts: Part[];
    let right = false;
    switch (kind) {
      case 'SSS': parts = [{ side: [0, 1] }, { side: [1, 2] }, { side: [2, 0] }]; break;
      case 'SAS': parts = [{ side: [v, v1] }, { angle: v }, { side: [v, v2] }]; break;
      case 'ASA': parts = [{ angle: v }, { side: [v, v1] }, { angle: v1 }]; break;
      case 'AAS': parts = [{ angle: v }, { angle: v1 }, r.bool() ? { side: [v1, v2] } : { side: [v2, v] }]; break;
      case 'HL': right = true; parts = [{ side: [0, 1] }, r.bool() ? { side: [2, 0] } : { side: [2, 1] }]; break;
      case 'SSA': parts = [{ side: [v, v1] }, { side: [v1, v2] }, { angle: v }]; break;
      default: parts = [{ angle: 0 }, { angle: 1 }, { angle: 2 }];
    }
    const L1 = 'ABC', L2 = 'DEF';
    const mirror = level >= 3 && r.bool();
    const givens = parts.map((pt) => ('side' in pt ? `${seg(L1[pt.side[0]] + L1[pt.side[1]])} \\cong ${seg(L2[pt.side[0]] + L2[pt.side[1]])}` : `${ang(L1[pt.angle])} \\cong ${ang(L2[pt.angle])}`));
    if (right) givens.unshift(`${ang('C')} \\text{ and } ${ang('F')} \\text{ are right angles}`);
    const correct = kind === 'SSA' || kind === 'AAA' ? NONE : kind;
    const why: Record<string, string> = {
      SSS: 'All three pairs of sides are congruent: SSS.',
      SAS: `Two sides and the angle BETWEEN them (${L1[v]} is where the two marked sides meet): SAS.`,
      ASA: `Two angles and the side BETWEEN them (side ${L1[v] + L1[v1]} joins the two marked angles): ASA.`,
      AAS: 'Two angles and a side that is NOT between them: AAS.',
      HL: 'Right triangles with congruent hypotenuses and one pair of congruent legs: HL.',
      SSA: 'Two sides and an angle that is NOT between them (SSA) does not prove congruence: two different triangles can fit.',
      AAA: 'Three angles (AAA) only prove the triangles are SIMILAR: same shape, but maybe a different size.',
    };
    return {
      prompt: `Given: ${givens.map(t).join(', ')}. Which shortcut proves ${t(`${tri(L1)} \\cong ${tri(L2)}`)}?`,
      answer: mc(r, correct, r.shuffle([...CRITERIA, NONE].filter((c) => c !== correct))),
      visual: congruenceFigure(parts, right, L1, L2, mirror),
      hints: ['Match the marks: tick marks show congruent sides, arcs show congruent angles.', 'Is the angle BETWEEN the two sides (included), or not? SSA and AAA never prove congruence.'],
      steps: [why[kind]],
    };
  },
};

const TRI_NAMES = [['ABC', 'DEF'], ['PQR', 'XYZ'], ['JKL', 'MNO'], ['RST', 'UVW']];

function cpctc(level: number, r: Rng): Question {
  const [n1, n2raw] = r.pick(TRI_NAMES);
  const perm = r.shuffle([0, 1, 2]);
  const n2 = perm.map((i) => n2raw[i]).join('');
  // n1[i] corresponds to n2[i]
  if (level === 4 && r.bool()) {
    const side = r.bool();
    if (side) {
      const i = r.int(0, 2), j = (i + 1 + r.int(0, 1)) % 3;
      const correct = seg(n2[i] + n2[j]);
      const others = [[0, 1], [1, 2], [0, 2]].map(([a, b]) => seg(n2[a] + n2[b])).filter((s) => s !== correct && s !== seg(n2[j] + n2[i]));
      return {
        prompt: `${t(`${tri(n1)} \\cong ${tri(n2)}`)}. Which side is congruent to ${t(seg(n1[i] + n1[j]))}?`,
        answer: mc(r, t(correct), others.map(t)),
        hints: ['The ORDER of the letters tells you which parts match.', `${n1[i]} matches ${n2[i]} and ${n1[j]} matches ${n2[j]}.`],
        steps: [`${n1[i]} ↔ ${n2[i]}, ${n1[j]} ↔ ${n2[j]}, so ${t(`${seg(n1[i] + n1[j])} \\cong ${correct}`)} (CPCTC).`],
      };
    }
    const i = r.int(0, 2);
    return {
      prompt: `${t(`${tri(n1)} \\cong ${tri(n2)}`)}. Which angle is congruent to ${t(ang(n1[i]))}?`,
      answer: mc(r, t(ang(n2[i])), [0, 1, 2].filter((k) => k !== i).map((k) => t(ang(n2[k])))),
      hints: ['The ORDER of the letters tells you which parts match.'],
      steps: [`The ${['1st', '2nd', '3rd'][i]} letters match: ${t(`${ang(n1[i])} \\cong ${ang(n2[i])}`)} (CPCTC).`],
    };
  }
  // algebra with corresponding parts
  const x = r.int(2, 12);
  let a = r.int(2, 7), c = r.int(1, 6);
  while (c === a) c = r.int(1, 6);
  const angle = level === 5 && r.bool();
  const target = angle ? r.int(35, 110) : r.int(8, 40);
  const b = target - a * x, d = target - c * x;
  const i = r.int(0, 2), j = (i + 1) % 3;
  const e1 = `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}`, e2 = `${c === 1 ? '' : c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}`;
  const askValue = level === 5;
  const what1 = angle ? `m${ang(n1[i])} = (${e1})^\\circ` : `${n1[i] + n1[j]} = ${e1}`;
  const what2 = angle ? `m${ang(n2[i])} = (${e2})^\\circ` : `${n2[i] + n2[j]} = ${e2}`;
  if ((b === 0 || d === 0)) return cpctc(level, r);
  return {
    prompt: `${t(`${tri(n1)} \\cong ${tri(n2)}`)}, with ${t(what1)} and ${t(what2)}. ${askValue ? `Find ${angle ? t(`m${ang(n2[i])}`) + ' in degrees' : 'the length ' + t(n2[i] + n2[j])}.` : 'Find x.'}`,
    answer: { kind: 'num', value: q(askValue ? target : x) },
    hints: [`${angle ? t(ang(n1[i])) + ' and ' + t(ang(n2[i])) : t(seg(n1[i] + n1[j])) + ' and ' + t(seg(n2[i] + n2[j]))} are corresponding parts, so they are equal (CPCTC).`, 'Set the expressions equal and solve for x.', ...(askValue ? ['Then plug x back in.'] : [])],
    steps: [t(`${e1} = ${e2}`), t(`${cx(a - c)}x = ${d - b}`), t(`x = ${x}`), ...(askValue ? [t(`${c === 1 ? '' : c}(${x}) ${d >= 0 ? '+' : '-'} ${Math.abs(d)} = ${target}`)] : [])],
  };
}

const REASONS: { s: string; r: string; lvl: number; not?: string[] }[] = [
  { s: `M is the midpoint of ${t(seg('AB'))}, so ${t(`${seg('AM')} \\cong ${seg('MB')}`)}.`, r: 'Definition of midpoint', lvl: 1 },
  { s: `${t(`\\overrightarrow{BD}`)} bisects ${t(ang('ABC'))}, so ${t(`${ang('ABD')} \\cong ${ang('DBC')}`)}.`, r: 'Definition of angle bisector', lvl: 1 },
  { s: `Two triangles share side ${t(seg('AC'))}, so ${t(`${seg('AC')} \\cong ${seg('AC')}`)}.`, r: 'Reflexive Property', lvl: 1 },
  { s: `${t(ang('1'))} and ${t(ang('2'))} are vertical angles, so ${t(`${ang('1')} \\cong ${ang('2')}`)}.`, r: 'Vertical Angles Theorem', lvl: 1 },
  { s: `${t(ang('1'))} and ${t(ang('2'))} form a linear pair, so ${t(`m${ang('1')} + m${ang('2')} = 180^\\circ`)}.`, r: 'Linear Pair Postulate (linear pairs are supplementary)', lvl: 1 },
  { s: `${t(`\\overline{AB} \\perp \\overline{CD}`)} at E, so ${t(ang('AEC'))} is a right angle.`, r: 'Definition of perpendicular lines', lvl: 2 },
  { s: `Point B is on ${t(seg('AC'))}, so ${t('AB + BC = AC')}.`, r: 'Segment Addition Postulate', lvl: 2 },
  { s: `Lines ${t('\\ell \\parallel m')} are cut by a transversal, and ${t(ang('3'))} and ${t(ang('6'))} are alternate interior angles, so ${t(`${ang('3')} \\cong ${ang('6')}`)}.`, r: 'Alternate Interior Angles Theorem', lvl: 2 },
  { s: `Lines ${t('\\ell \\parallel m')} are cut by a transversal, and ${t(ang('1'))} and ${t(ang('5'))} are corresponding angles, so ${t(`${ang('1')} \\cong ${ang('5')}`)}.`, r: 'Corresponding Angles Postulate', lvl: 2 },
  { s: `In ${t(tri('ABC'))}, ${t(`m${ang('A')} + m${ang('B')} + m${ang('C')} = 180^\\circ`)}.`, r: 'Triangle Angle Sum Theorem', lvl: 2 },
  { s: `We already proved ${t(`${tri('ABC')} \\cong ${tri('DEF')}`)}, so ${t(`${seg('BC')} \\cong ${seg('EF')}`)}.`, r: 'CPCTC (corresponding parts of congruent triangles are congruent)', lvl: 3 },
  { s: `${t(`${seg('AB')} \\cong ${seg('CD')}`)} and ${t(`${seg('CD')} \\cong ${seg('EF')}`)}, so ${t(`${seg('AB')} \\cong ${seg('EF')}`)}.`, r: 'Transitive Property', lvl: 3, not: ['Substitution Property'] },
  { s: `${t(`m${ang('1')} = 40^\\circ`)} and ${t(`m${ang('1')} + m${ang('2')} = 180^\\circ`)}, so ${t(`40^\\circ + m${ang('2')} = 180^\\circ`)}.`, r: 'Substitution Property', lvl: 3, not: ['Transitive Property'] },
  { s: `In ${t(tri('ABC'))}, ${t(`${seg('AB')} \\cong ${seg('AC')}`)}, so ${t(`${ang('B')} \\cong ${ang('C')}`)}.`, r: 'Isosceles Triangle (Base Angles) Theorem', lvl: 3 },
  { s: `Point P is on the perpendicular bisector of ${t(seg('AB'))}, so ${t('PA = PB')}.`, r: 'Perpendicular Bisector Theorem', lvl: 4 },
  { s: `${t(ang('ACD'))} is an exterior angle of ${t(tri('ABC'))}, so ${t(`m${ang('ACD')} = m${ang('A')} + m${ang('B')}`)}.`, r: 'Exterior Angle Theorem', lvl: 4 },
  { s: `${t('3x + 5 = 20')}, so ${t('3x = 15')}.`, r: 'Subtraction Property of Equality', lvl: 4 },
  { s: `${t('3x = 15')}, so ${t('x = 5')}.`, r: 'Division Property of Equality', lvl: 4 },
  { s: `${t('2(x + 4) = 18')}, so ${t('2x + 8 = 18')}.`, r: 'Distributive Property', lvl: 4 },
  { s: `${t(`${ang('1')} \\cong ${ang('2')}`)}, so the lines cut by the transversal (where ${t(ang('1'))} and ${t(ang('2'))} are corresponding angles) are parallel.`, r: 'Converse of the Corresponding Angles Postulate', lvl: 5, not: ['Corresponding Angles Postulate'] },
  { s: `${t(ang('1'))} and ${t(ang('2'))} are both supplementary to ${t(ang('3'))}, so ${t(`${ang('1')} \\cong ${ang('2')}`)}.`, r: 'Congruent Supplements Theorem', lvl: 5 },
];

export const proofReasons: Skill = {
  id: 'hs-proof-reasons',
  name: 'Proofs: Statements & Reasons',
  unit: CONG,
  grade: 'G',
  std: 'G-CO.C.9-10',
  gen(level, r) {
    const pool = REASONS.filter((x) => x.lvl <= level && x.lvl >= Math.max(1, level - 2));
    const item = r.pick(pool);
    const distract = r.shuffle(REASONS.filter((x) => x.r !== item.r && !(item.not ?? []).includes(x.r) && !(x.not ?? []).includes(item.r)).map((x) => x.r));
    return {
      prompt: `In a two-column proof, which REASON justifies this statement? ${item.s}`,
      answer: mc(r, item.r, distract),
      hints: ['Read what the statement USES (a midpoint? parallel lines? a shared side?) and match it to the definition, postulate or theorem about that.'],
      steps: [`${item.s.replace(/\.$/, '')}: ${item.r}.`],
    };
  },
};

const CONSTRUCTIONS: { q: string; a: string; d: string[]; lvl: number }[] = [
  { q: 'With the compass open more than half of AB, you draw arcs from A and from B that cross above and below the segment. Then you connect the two crossing points. What did you construct?', a: 'The perpendicular bisector of AB', d: ['The angle bisector', 'A line parallel to AB', 'A copy of segment AB'], lvl: 1 },
  { q: 'From vertex B you draw an arc that crosses both sides of ∠ABC. From those two crossing points you draw equal arcs that meet at D, then draw ray BD. What did you construct?', a: 'The bisector of ∠ABC', d: ['The perpendicular bisector of AC', 'A copy of ∠ABC', 'A line parallel to BC'], lvl: 1 },
  { q: 'Which tools are allowed in a classical geometric construction?', a: 'A compass and a straightedge', d: ['A ruler and a protractor', 'A protractor and a compass', 'A calculator and a ruler'], lvl: 1 },
  { q: 'With the compass set to length AB, you draw a circle centered at A and a circle centered at B. You connect A, B and one point where the circles cross. What shape is it?', a: 'An equilateral triangle', d: ['A right triangle', 'A square', 'An isosceles right triangle'], lvl: 2 },
  { q: 'Keeping the compass set to the radius of a circle, you mark arcs all the way around the circle and connect neighboring marks. What polygon do you get?', a: 'A regular hexagon', d: ['A square', 'An equilateral triangle', 'A regular octagon'], lvl: 2 },
  { q: 'To construct a square inscribed in a circle, you draw a diameter. What do you construct next?', a: 'The perpendicular bisector of that diameter (a second diameter)', d: ['The bisector of a 60° angle', 'A tangent line at one end', 'A chord equal to the radius'], lvl: 3 },
  { q: 'Why does the perpendicular bisector construction work? Each point where the arcs cross is…', a: 'The same distance from A and from B', d: ['The midpoint of AB', 'On the circle with diameter AB', 'Twice as far from A as from B'], lvl: 3 },
  { q: 'Every point on the bisector of an angle is…', a: 'The same distance from both sides of the angle', d: ['The same distance from both endpoints', 'On the angle’s vertex', 'Perpendicular to both sides'], lvl: 3 },
  { q: 'To construct a line through point P parallel to line ℓ, you draw a transversal through P and copy its angle with ℓ at P. Which fact makes the new line parallel?', a: 'If corresponding angles are congruent, the lines are parallel', d: ['Vertical angles are congruent', 'A linear pair is supplementary', 'The angles in a triangle add to 180°'], lvl: 4 },
  { q: 'The three perpendicular bisectors of a triangle’s sides meet at one point. What is it called?', a: 'The circumcenter', d: ['The incenter', 'The centroid', 'The orthocenter'], lvl: 4 },
  { q: 'The three angle bisectors of a triangle meet at one point. What is it called?', a: 'The incenter', d: ['The circumcenter', 'The centroid', 'The orthocenter'], lvl: 4 },
  { q: 'The three medians of a triangle (vertex to midpoint of the opposite side) meet at the…', a: 'Centroid', d: ['Circumcenter', 'Incenter', 'Orthocenter'], lvl: 4 },
  { q: 'Which point is the center of the circle that passes through all three vertices of a triangle?', a: 'The circumcenter', d: ['The incenter', 'The centroid', 'The midpoint of the longest side'], lvl: 5 },
  { q: 'Which point is the center of the largest circle that fits inside a triangle, touching all three sides?', a: 'The incenter', d: ['The circumcenter', 'The centroid', 'The orthocenter'], lvl: 5 },
  { q: 'You copy ∠A at point P: an arc from A crosses the sides at B and C; the same arc from P crosses a ray at Q. What do you measure with the compass next?', a: 'The distance BC, to mark it from Q', d: ['The distance AB, to mark it from P', 'The angle with a protractor', 'The distance AP'], lvl: 5 },
];

export const constructions: Skill = {
  id: 'hs-constructions',
  name: 'Geometric Constructions',
  unit: CONG,
  grade: 'G',
  std: 'G-CO.D.12-13, G-C.A.3',
  gen(level, r) {
    const pool = CONSTRUCTIONS.filter((x) => x.lvl <= level && x.lvl >= level - 2);
    const it = r.pick(pool);
    return {
      prompt: it.q,
      answer: mc(r, it.a, r.shuffle(it.d)),
      hints: ['Picture the compass arcs: points where equal arcs cross are the SAME distance from the arc centers.'],
      steps: [it.a + '.'],
    };
  },
};

// ============ Similarity, Proofs & Trig ============

export const dilations: Skill = {
  id: 'hs-dilations',
  name: 'Dilations',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.A.1-2',
  gen(level, r): Question {
    const kInt = q(r.pick([2, 3, 4]));
    const kFrac = q(1, r.pick([2, 3, 4]));
    if (level === 1) {
      const k = r.bool() ? kInt : kFrac;
      const x = k.d * r.int(-5, 5), y = k.d * r.nz(-5, 5);
      return {
        prompt: `Point ${t(`P(${x}, ${y})`)} is dilated by a scale factor of ${t(k.tex())} with the origin as the center. Where is ${t("P'")}? Type it as (x, y).`,
        answer: { kind: 'pair', x: k.mul(x), y: k.mul(y) },
        hints: ['Centered at the origin, multiply BOTH coordinates by the scale factor.'],
        steps: [t(`(${x} \\cdot ${k.tex()},\\ ${y} \\cdot ${k.tex()}) = (${k.mul(x).tex()}, ${k.mul(y).tex()})`)],
        placeholder: '(x, y)',
      };
    }
    if (level === 2) {
      const k = r.pick([q(2), q(3), q(5, 2), q(1, 2), q(2, 3), q(3, 2), q(1, 3)]);
      const len = k.d * r.int(2, 8);
      const img = k.mul(len);
      const enlarge = k.lt(1) ? 'reduction' : 'enlargement';
      return {
        prompt: `A segment ${len} cm long is dilated, and its image is ${t(img.tex())} cm long. What is the scale factor? (Is it an enlargement or a reduction?)`,
        answer: { kind: 'num', value: k },
        hints: ['Scale factor = image length ÷ original length.'],
        steps: [t(`k = \\dfrac{${img.tex()}}{${len}} = ${k.tex()}`), `k ${k.lt(1) ? '< 1' : '> 1'}, so it is a ${enlarge}.`],
        placeholder: 'e.g. 3/2',
      };
    }
    if (level === 3) {
      // center not at origin
      const k = r.bool(0.7) ? kInt : q(1, 2);
      const a = r.int(-4, 4), b = r.int(-4, 4);
      const dx = k.d * r.nz(-4, 4), dy = k.d * r.int(-4, 4);
      const x = a + dx, y = b + dy;
      const X = k.mul(dx).add(a), Y = k.mul(dy).add(b);
      return {
        prompt: `Point ${t(`P(${x}, ${y})`)} is dilated by a scale factor of ${t(k.tex())} with center ${t(`C(${a}, ${b})`)}. Find ${t("P'")}. Type it as (x, y).`,
        answer: { kind: 'pair', x: X, y: Y },
        hints: ['Find how far P is from the center: (x − a, y − b).', 'Multiply that distance by k, then add it back to the center.'],
        steps: [t(`P - C = (${dx}, ${dy})`), t(`${k.tex()}(${dx}, ${dy}) = (${k.mul(dx).tex()}, ${k.mul(dy).tex()})`), t(`P' = (${a} + ${p(k.mul(dx))},\\ ${b} + ${p(k.mul(dy))}) = (${X.tex()}, ${Y.tex()})`)],
        placeholder: '(x, y)',
      };
    }
    if (level === 4) {
      // dilating a line about the origin: y = mx + b -> y = mx + kb
      const m = q(r.nz(-4, 4), r.pick([1, 1, 2]));
      const b = q(r.nz(-6, 6));
      const k = r.pick([q(2), q(3), q(1, 2)]);
      const kb = k.mul(b);
      return {
        prompt: `The line ${t(`y = ${lineTex(m, b)}`)} is dilated by a scale factor of ${t(k.tex())} with the origin as the center. What is the equation of the image line? (y = mx + b)`,
        answer: { kind: 'expr', value: `(${m.toString()})*x + (${kb.toString()})`, vars: ['x'], display: `y = ${lineTex(m, kb)}` },
        hints: ['A dilation maps a line to a PARALLEL line, so the slope stays the same.', `The y-intercept (0, ${b.toString()}) moves to (0, ${b.toString()} × k).`],
        steps: [`Same slope: ${t(`m = ${m.tex()}`)}`, t(`(0, ${b.tex()}) \\to (0, ${kb.tex()})`), t(`y = ${lineTex(m, kb)}`)],
        placeholder: 'y = ...',
      };
    }
    // level 5: find the center of dilation from a point and its image
    const k = r.pick([q(2), q(3), q(-1), q(1, 2)]);
    const a = r.int(-4, 4), b = r.int(-4, 4);
    const dx = k.d * r.nz(-3, 3), dy = k.d * r.nz(-3, 3);
    const P = [a + dx, b + dy];
    const P2 = [k.mul(dx).add(a), k.mul(dy).add(b)];
    return {
      prompt: `A dilation with scale factor ${t(k.tex())} maps ${t(`P(${P[0]}, ${P[1]})`)} to ${t(`P'(${P2[0].tex()}, ${P2[1].tex()})`)}. Find the center of the dilation. Type it as (x, y).`,
      answer: { kind: 'pair', x: q(a), y: q(b) },
      hints: ["P' = C + k(P − C). Write this for x and for y.", 'Solve each one for the center coordinate.'],
      steps: [t(`${P2[0].tex()} = c_x + ${p(k)}(${P[0]} - c_x) \\Rightarrow c_x = ${a}`), t(`${P2[1].tex()} = c_y + ${p(k)}(${P[1]} - c_y) \\Rightarrow c_y = ${b}`), t(`C = (${a}, ${b})`)],
      placeholder: '(x, y)',
    };
  },
};

export const triangleSimilarity: Skill = {
  id: 'hs-triangle-similarity',
  name: 'Similar Triangles: AA, SAS~, SSS~ & Side Splitter',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.B.4-5',
  gen(level, r): Question {
    if (level <= 2 || (level === 3 && r.bool())) return similarityCriterion(level, r);
    return sideSplitter(level, r);
  },
};

const SIM_OPTS = ['AA~', 'SAS~', 'SSS~', 'Not similar'];

function similarityCriterion(level: number, r: Rng): Question {
  const kind = level === 1 ? 'AA' : r.pick(['AA', 'SAS', 'SSS']);
  const similar = level === 1 ? r.bool(0.75) : r.bool(0.7);
  if (kind === 'AA') {
    const A = r.int(30, 80), B = r.int(30, 80);
    const C = 180 - A - B;
    // second triangle: give D = A and F = C (so E = B) or break it
    let F = C;
    if (!similar) {
      do F = r.int(25, 100); while (F === C || F === B || A + F >= 170);
    }
    const E = 180 - A - F;
    const same = [A, B, C].sort((x, y) => x - y).join() === [A, E, F].sort((x, y) => x - y).join();
    return {
      prompt: `In ${t(tri('ABC'))}, ${t(`m${ang('A')} = ${A}^\\circ`)} and ${t(`m${ang('B')} = ${B}^\\circ`)}. In ${t(tri('DEF'))}, ${t(`m${ang('D')} = ${A}^\\circ`)} and ${t(`m${ang('F')} = ${F}^\\circ`)}. Are the triangles similar? If so, by which rule?`,
      answer: mcFixed(SIM_OPTS, same ? 0 : 3),
      hints: ['Find the third angle of each triangle (angles add to 180°).', 'Two pairs of equal angles is enough: AA~.'],
      steps: [t(`m${ang('C')} = 180 - ${A} - ${B} = ${C}^\\circ`), t(`m${ang('E')} = 180 - ${A} - ${F} = ${E}^\\circ`), same ? 'The angles match, so the triangles are similar by AA~.' : 'The angles don’t match, so the triangles are not similar.'],
    };
  }
  const k = r.pick([q(2), q(3), q(3, 2), q(5, 2), q(4, 3)]);
  const s = [r.int(2, 9), r.int(2, 9), r.int(2, 9)].map((x) => x * k.d);
  while (s[0] + s[1] <= s[2] || s[0] + s[2] <= s[1] || s[1] + s[2] <= s[0] || s[0] === s[1]) {
    s[0] = r.int(2, 9) * k.d;
    s[1] = r.int(2, 9) * k.d;
    s[2] = r.int(2, 9) * k.d;
  }
  const big = s.map((x) => k.mul(x));
  if (!similar) {
    // nudge one side so the ratios differ
    big[1] = big[1].add(r.pick([1, -1]) * k.n);
    const b = big.map((x) => x.toNumber());
    if (b[0] + b[1] <= b[2] || b[0] + b[2] <= b[1] || b[1] + b[2] <= b[0]) return similarityCriterion(level, r);
  }
  if (kind === 'SAS') {
    const angA = r.int(35, 120);
    return {
      prompt: `${t(tri('ABC'))} has ${t(`AB = ${s[0]}`)}, ${t(`AC = ${s[1]}`)}, and ${t(`m${ang('A')} = ${angA}^\\circ`)}. ${t(tri('DEF'))} has ${t(`DE = ${big[0].tex()}`)}, ${t(`DF = ${big[1].tex()}`)}, and ${t(`m${ang('D')} = ${angA}^\\circ`)}. Are the triangles similar? If so, by which rule?`,
      answer: mcFixed(SIM_OPTS, similar ? 1 : 3),
      hints: ['The angle is between the two sides in both triangles. Compare the side ratios DE/AB and DF/AC.'],
      steps: [t(`\\dfrac{DE}{AB} = \\dfrac{${big[0].tex()}}{${s[0]}} = ${big[0].div(s[0]).tex()},\\quad \\dfrac{DF}{AC} = \\dfrac{${big[1].tex()}}{${s[1]}} = ${big[1].div(s[1]).tex()}`), similar ? 'Equal ratios and equal included angles: similar by SAS~.' : 'The ratios are different, so the triangles are not similar.'],
    };
  }
  return {
    prompt: `${t(tri('ABC'))} has sides ${s.join(', ')}. ${t(tri('DEF'))} has sides ${big.map((x) => x.tex()).map(t).join(', ')} (listed in matching order). Are the triangles similar? If so, by which rule?`,
    answer: mcFixed(SIM_OPTS, similar ? 2 : 3),
    hints: ['Divide each side of DEF by the matching side of ABC. Are all three ratios the same?'],
    steps: [`Ratios: ${big.map((x, i) => t(`\\tfrac{${x.tex()}}{${s[i]}} = ${x.div(s[i]).tex()}`)).join(', ')}`, similar ? 'All three ratios are equal: similar by SSS~.' : 'The ratios are not all equal, so the triangles are not similar.'],
  };
}

function splitterFigure(lab: { AD: string; DB: string; AE: string; EC: string; DE?: string; BC?: string }): Figure {
  const A: Pt = [170, 25], B: Pt = [40, 200], C: Pt = [320, 200];
  const tpar = 0.45;
  const D: Pt = [A[0] + (B[0] - A[0]) * tpar, A[1] + (B[1] - A[1]) * tpar];
  const E: Pt = [A[0] + (C[0] - A[0]) * tpar, A[1] + (C[1] - A[1]) * tpar];
  const mid = (u: Pt, v: Pt): Pt => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
  const labels: Figure['labels'] = [
    { at: [A[0], A[1] - 14], text: 'A' }, { at: [B[0] - 14, B[1] + 6], text: 'B' }, { at: [C[0] + 14, C[1] + 6], text: 'C' },
    { at: [D[0] - 16, D[1]], text: 'D' }, { at: [E[0] + 16, E[1]], text: 'E' },
    { at: [mid(A, D)[0] - 24, mid(A, D)[1]], text: lab.AD, anchor: 'end', accent: true },
    { at: [mid(D, B)[0] - 24, mid(D, B)[1]], text: lab.DB, anchor: 'end', accent: true },
    { at: [mid(A, E)[0] + 24, mid(A, E)[1]], text: lab.AE, anchor: 'start', accent: true },
    { at: [mid(E, C)[0] + 24, mid(E, C)[1]], text: lab.EC, anchor: 'start', accent: true },
  ];
  if (lab.DE) labels.push({ at: [mid(D, E)[0], mid(D, E)[1] - 14], text: lab.DE, accent: true });
  if (lab.BC) labels.push({ at: [mid(B, C)[0], B[1] + 22], text: lab.BC, accent: true });
  return {
    type: 'figure', w: 360, h: 230,
    polys: [{ pts: [A, B, C] }],
    segs: [{ a: D, b: E, arrows: 1 }, { a: B, b: C, arrows: 1 }],
    labels,
  };
}

function sideSplitter(level: number, r: Rng): Question {
  if (level <= 4) {
    // AD/DB = AE/EC, all integers
    const a = r.int(2, 9), b = r.int(2, 9), k = q(r.int(2, 9), r.int(2, 6));
    const AD = a * k.d, DB = b * k.d;
    const AE = k.mul(AD), EC = k.mul(DB);
    if (!AE.isInt() || !EC.isInt() || AE.n > 60 || EC.n > 60) return sideSplitter(level, r);
    const findDE = level === 4 && r.bool();
    if (findDE) {
      const BC = (AD + DB) * r.int(1, 3);
      const DE = q(BC * AD, AD + DB);
      return {
        prompt: `In ${t(tri('ABC'))}, ${t(`\\overline{DE} \\parallel \\overline{BC}`)}. ${t(`AD = ${AD}`)}, ${t(`DB = ${DB}`)}, and ${t(`BC = ${BC}`)}. Find ${t('DE')}.`,
        answer: { kind: 'num', value: DE },
        visual: splitterFigure({ AD: String(AD), DB: String(DB), AE: '', EC: '', DE: '?', BC: String(BC) }),
        hints: ['△ADE ~ △ABC (AA~: they share ∠A, and the parallel lines make corresponding angles equal).', 'Use the WHOLE side: DE/BC = AD/AB, where AB = AD + DB.'],
        steps: [t(`AB = ${AD} + ${DB} = ${AD + DB}`), t(`\\dfrac{DE}{${BC}} = \\dfrac{${AD}}{${AD + DB}} \\Rightarrow DE = ${DE.tex()}`)],
      };
    }
    return {
      prompt: `In ${t(tri('ABC'))}, ${t(`\\overline{DE} \\parallel \\overline{BC}`)}, with D on ${t(seg('AB'))} and E on ${t(seg('AC'))}. ${t(`AD = ${AD}`)}, ${t(`DB = ${DB}`)}, and ${t(`AE = ${AE.n}`)}. Find ${t('EC')}.`,
      answer: { kind: 'num', value: EC },
      visual: splitterFigure({ AD: String(AD), DB: String(DB), AE: String(AE.n), EC: '?' }),
      hints: ['Side Splitter Theorem: a line parallel to one side splits the other two sides proportionally.', 'AD/DB = AE/EC'],
      steps: [t(`\\dfrac{${AD}}{${DB}} = \\dfrac{${AE.n}}{EC}`), t(`EC = \\dfrac{${AE.n} \\cdot ${DB}}{${AD}} = ${EC.tex()}`)],
    };
  }
  // level 5: algebra. AD = a, AE = b, DB = x + c1, EC = px + c2
  for (;;) {
    const a = r.int(2, 9), b = r.int(2, 12);
    if (a === b) continue;
    const x = r.int(2, 10), c1 = r.int(-1, 6);
    const DB = x + c1;
    if (DB <= 0 || (b * DB) % a) continue;
    const EC = (b * DB) / a;
    const pp = r.int(1, 4);
    const c2 = EC - pp * x;
    if (pp * a === b) continue; // equation must have exactly one solution
    const e1 = `x ${c1 >= 0 ? '+' : '-'} ${Math.abs(c1)}`.replace(' + 0', '');
    const e2 = `${pp === 1 ? '' : pp}x ${c2 >= 0 ? '+' : '-'} ${Math.abs(c2)}`.replace(/ [+-] 0$/, '');
    return {
      prompt: `In ${t(tri('ABC'))}, ${t(`\\overline{DE} \\parallel \\overline{BC}`)}. ${t(`AD = ${a}`)}, ${t(`DB = ${e1}`)}, ${t(`AE = ${b}`)}, and ${t(`EC = ${e2}`)}. Find x.`,
      answer: { kind: 'num', value: q(x) },
      visual: splitterFigure({ AD: String(a), DB: e1, AE: String(b), EC: e2 }),
      hints: ['Side Splitter: AD/DB = AE/EC.', 'Cross-multiply, then solve the linear equation.'],
      steps: [t(`\\dfrac{${a}}{${e1}} = \\dfrac{${b}}{${e2}}`), t(`${a}(${e2}) = ${b}(${e1})`), t(`x = ${x}`)],
    };
  }
}

// ============ 3-D Shapes ============

const SECTIONS: { q: string; a: string; lvl: number }[] = [
  { q: 'A cube is sliced by a plane parallel to one of its faces. What shape is the cross-section?', a: 'Square', lvl: 1 },
  { q: 'A cylinder is sliced by a plane parallel to its base. What shape is the cross-section?', a: 'Circle', lvl: 1 },
  { q: 'A sphere is sliced by a plane. What shape is the cross-section?', a: 'Circle', lvl: 1 },
  { q: 'A rectangular prism (a box) is sliced parallel to its base. What shape is the cross-section?', a: 'Rectangle', lvl: 1 },
  { q: 'A cone is sliced by a plane parallel to its base. What shape is the cross-section?', a: 'Circle', lvl: 2 },
  { q: 'A cylinder is sliced straight down through its axis (perpendicular to the base). What shape is the cross-section?', a: 'Rectangle', lvl: 2 },
  { q: 'A cone is sliced straight down through its apex (tip), perpendicular to the base. What shape is the cross-section?', a: 'Triangle', lvl: 2 },
  { q: 'A square pyramid is sliced by a plane parallel to its base. What shape is the cross-section?', a: 'Square', lvl: 2 },
  { q: 'A cube is sliced through three corners that are all next to the same corner. What shape is the cross-section?', a: 'Triangle', lvl: 3 },
  { q: 'A cube is sliced by a plane through two opposite edges (cutting the cube diagonally in half). What shape is the cross-section?', a: 'Rectangle', lvl: 3 },
  { q: 'A rectangle is spun around one of its sides. What solid does it sweep out?', a: 'Cylinder', lvl: 3 },
  { q: 'A right triangle is spun around one of its legs. What solid does it sweep out?', a: 'Cone', lvl: 3 },
  { q: 'A semicircle is spun around its diameter. What solid does it sweep out?', a: 'Sphere', lvl: 3 },
];
const SHAPES = ['Square', 'Rectangle', 'Triangle', 'Circle', 'Trapezoid', 'Hexagon', 'Oval (ellipse)'];
const SOLIDS = ['Cylinder', 'Cone', 'Sphere', 'Pyramid', 'Prism'];

export const crossSections: Skill = {
  id: 'hs-cross-sections',
  name: 'Cross-Sections, Spinning Shapes & Scaling Volume',
  unit: SOLID,
  grade: 'G',
  std: 'G-GMD.A.1, G-GMD.B.4',
  gen(level, r): Question {
    if (level >= 4 || (level === 3 && r.bool(0.3))) {
      const kind = r.pick(level === 5 ? ['spinCone', 'scale', 'cavalieri'] : ['spinCyl', 'spinCone', 'scale']);
      if (kind === 'scale') {
        const k = r.pick([2, 3, 4, 5]);
        const solid = r.pick(['cone', 'cylinder', 'pyramid', 'sphere', 'prism']);
        const V = r.int(2, 30);
        return {
          prompt: `A ${solid} has a volume of ${V} cm³. Every length of the ${solid} is multiplied by ${k} to make a similar ${solid}. What is the new volume, in cm³?`,
          answer: { kind: 'num', value: q(V * k ** 3) },
          hints: ['Lengths scale by k, areas by k², and volumes by k³.'],
          steps: [t(`${V} \\times ${k}^3 = ${V} \\times ${k ** 3} = ${V * k ** 3}`)],
        };
      }
      if (kind === 'cavalieri') {
        return {
          prompt: 'Two stacks of 20 identical coins have the same height. One stack is straight and the other leans to the side. How do their volumes compare?',
          answer: mcFixed(['They are equal', 'The straight stack is bigger', 'The leaning stack is bigger', 'You can’t tell'], 0),
          hints: ['Cavalieri’s Principle: same height and same cross-section area at every level means same volume.'],
          steps: ['Every slice of both stacks is one coin with the same area, and the heights match, so the volumes are equal (Cavalieri’s Principle).'],
        };
      }
      const w = r.int(1, 7), h = r.int(2, 10);
      if (kind === 'spinCyl') {
        return {
          prompt: `A rectangle ${w} units wide and ${h} units tall is spun around its ${h}-unit side. Find the volume of the solid it makes, in terms of π.`,
          answer: { kind: 'expr', value: `${w * w * h}*pi`, vars: ['pi'], display: `${w * w * h}\\pi` },
          hints: ['Spinning a rectangle around a side makes a cylinder.', `The side it spins around is the height (${h}); the other side is the radius (${w}).`, 'V = πr²h'],
          steps: ['It makes a cylinder.', t(`V = \\pi (${w})^2 (${h}) = ${w * w * h}\\pi`)],
          placeholder: 'e.g. 12pi',
        };
      }
      let hh = h;
      if ((w * w * hh) % 3) hh = 3 * r.int(1, 4);
      const V = (w * w * hh) / 3;
      return {
        prompt: `A right triangle with legs ${w} and ${hh} is spun around the leg of length ${hh}. Find the volume of the solid it makes, in terms of π.`,
        answer: { kind: 'expr', value: `${V}*pi`, vars: ['pi'], display: `${V}\\pi` },
        hints: ['Spinning a right triangle around a leg makes a cone.', `The leg it spins around is the height (${hh}); the other leg is the radius (${w}).`, 'V = ⅓πr²h'],
        steps: ['It makes a cone.', t(`V = \\tfrac13 \\pi (${w})^2 (${hh}) = ${V}\\pi`)],
        placeholder: 'e.g. 12pi',
      };
    }
    const it = r.pick(SECTIONS.filter((x) => x.lvl <= level));
    const opts = SOLIDS.includes(it.a) ? SOLIDS : SHAPES;
    return {
      prompt: it.q,
      answer: mc(r, it.a, r.shuffle(opts.filter((o) => o !== it.a))),
      hints: ['Imagine slicing a real object (a block of cheese, a can, an ice cream cone) and looking at the cut face.'],
      steps: [it.a + '.'],
    };
  },
};

// ============ Coordinates ============

export const coordGeometry: Skill = {
  id: 'hs-coord-geometry',
  name: 'Coordinate Geometry: Slopes, Partitions & Proofs',
  unit: COORD,
  grade: 'G',
  std: 'G-GPE.B.4-6',
  gen(level, r): Question {
    if (level === 1) {
      const m = q(r.nz(-6, 6), r.pick([1, 1, 2, 3, 4]));
      const perp = r.bool();
      const b = r.int(-8, 8);
      const ans = perp ? m.inv().neg() : m;
      return {
        prompt: `Line ℓ is ${t(`y = ${lineTex(m, q(b))}`)}. What is the slope of a line ${perp ? 'PERPENDICULAR' : 'PARALLEL'} to ℓ?`,
        answer: { kind: 'num', value: ans },
        hints: perp ? ['Perpendicular slopes are opposite reciprocals: flip the fraction and change the sign.'] : ['Parallel lines have the same slope.'],
        steps: [perp ? t(`m = ${m.tex()} \\Rightarrow m_\\perp = ${ans.tex()}`) : t(`m_\\parallel = ${m.tex()}`)],
        placeholder: 'e.g. -2/3',
      };
    }
    if (level === 2) {
      const m = q(r.nz(-5, 5), r.pick([1, 2, 3]));
      const rel = r.pick(['par', 'perp', 'neither'] as const);
      const m2 = rel === 'par' ? m : rel === 'perp' ? m.inv().neg() : r.pick([m.inv(), m.neg(), m.add(1)]);
      const b1 = r.int(-6, 6);
      let b2 = r.int(-6, 6);
      if (m2.eq(m) && b2 === b1) b2 = b1 + r.pick([-3, 2, 4]);
      const truth = m.eq(m2) ? 0 : m.mul(m2).eq(-1) ? 1 : 2;
      return {
        prompt: `Are these lines parallel, perpendicular, or neither? ${t(`y = ${lineTex(m, q(b1))}`)} and ${t(`y = ${lineTex(m2, q(b2))}`)}`,
        answer: mcFixed(['Parallel', 'Perpendicular', 'Neither'], truth),
        hints: ['Compare the slopes. Same slope → parallel. Slopes multiply to −1 → perpendicular.'],
        steps: [t(`m_1 = ${m.tex()},\\ m_2 = ${m2.tex()}`), ['Same slopes: parallel.', t(`${m.tex()} \\cdot ${p(m2)} = -1`) + ': perpendicular.', 'Neither condition holds: neither.'][truth]],
      };
    }
    if (level === 3) {
      const m = q(r.nz(-4, 4), r.pick([1, 2, 3]));
      const perp = r.bool();
      const m2 = perp ? m.inv().neg() : m;
      const x0 = m2.d * r.int(-3, 3), y0 = r.int(-6, 6);
      const b2 = q(y0).sub(m2.mul(x0));
      return {
        prompt: `Write the equation of the line through ${t(`(${x0}, ${y0})`)} that is ${perp ? 'perpendicular' : 'parallel'} to ${t(`y = ${lineTex(m, q(r.int(-5, 5)))}`)}. Use the form y = mx + b.`,
        answer: { kind: 'expr', value: `(${m2.toString()})*x + (${b2.toString()})`, vars: ['x'], display: `y = ${lineTex(m2, b2)}` },
        hints: [perp ? 'Use the opposite reciprocal slope.' : 'Use the same slope.', 'Plug the point into y = mx + b to find b.'],
        steps: [t(`m = ${m2.tex()}`), t(`${y0} = ${m2.tex()}(${x0}) + b \\Rightarrow b = ${b2.tex()}`), t(`y = ${lineTex(m2, b2)}`)],
        placeholder: 'y = ...',
      };
    }
    if (level === 4) {
      // partition a segment in ratio m:n
      const m = r.int(1, 4), n = r.int(1, 4);
      const s = m + n;
      const ax = r.int(-8, 4), ay = r.int(-8, 4);
      const dx = s * r.nz(-3, 3), dy = s * r.nz(-3, 3);
      const bx = ax + dx, by = ay + dy;
      const px = ax + (dx * m) / s, py = ay + (dy * m) / s;
      return {
        prompt: `Find point P on the segment from ${t(`A(${ax}, ${ay})`)} to ${t(`B(${bx}, ${by})`)} so that ${t(`AP : PB = ${m} : ${n}`)}. Type it as (x, y).`,
        answer: { kind: 'pair', x: q(px), y: q(py) },
        hints: [`P is ${m}/${s} of the way from A to B.`, 'P = A + (m/(m+n))·(B − A), for x and for y.'],
        steps: [t(`B - A = (${dx}, ${dy})`), t(`\\tfrac{${m}}{${s}}(${dx}, ${dy}) = (${(dx * m) / s}, ${(dy * m) / s})`), t(`P = (${ax} + ${p((dx * m) / s)},\\ ${ay} + ${p((dy * m) / s)}) = (${px}, ${py})`)],
        placeholder: '(x, y)',
      };
    }
    return classifyQuad(r);
  },
};

const QUAD_OPTS = ['Square', 'Rectangle (not a square)', 'Rhombus (not a square)', 'Parallelogram (none of these)'];
const LEN5: Pt[] = [[3, 4], [4, 3], [5, 0], [0, 5], [-3, 4], [-4, 3]];

function classifyQuad(r: Rng): Question {
  const kind = r.int(0, 3);
  let u: Pt, v: Pt;
  if (kind === 0) {
    u = [r.nz(-3, 3), r.int(-3, 3)];
    v = [-u[1], u[0]];
  } else if (kind === 1) {
    u = [r.nz(-3, 3), r.int(-2, 2)];
    const k = r.pick([2, 3]);
    v = [-u[1] * k, u[0] * k];
    if (r.bool()) [u, v] = [v, u];
  } else if (kind === 2) {
    do {
      u = r.pick(LEN5);
      v = r.pick(LEN5);
    } while (u[0] * v[1] - u[1] * v[0] === 0 || u[0] * v[0] + u[1] * v[1] === 0);
  } else {
    do {
      u = [r.nz(-4, 4), r.int(-3, 3)];
      v = [r.int(-3, 3), r.nz(-4, 4)];
    } while (u[0] * v[1] - u[1] * v[0] === 0 || u[0] * v[0] + u[1] * v[1] === 0 || u[0] ** 2 + u[1] ** 2 === v[0] ** 2 + v[1] ** 2);
  }
  const rel: Pt[] = [[0, 0], u, [u[0] + v[0], u[1] + v[1]], v];
  const lo = [Math.min(...rel.map((z) => z[0])), Math.min(...rel.map((z) => z[1]))];
  const hi = [Math.max(...rel.map((z) => z[0])), Math.max(...rel.map((z) => z[1]))];
  if (hi[0] - lo[0] > 16 || hi[1] - lo[1] > 16) return classifyQuad(r);
  const A: Pt = [r.int(-8 - lo[0], 8 - hi[0]), r.int(-8 - lo[1], 8 - hi[1])];
  const B: Pt = [A[0] + u[0], A[1] + u[1]], C: Pt = [B[0] + v[0], B[1] + v[1]], D: Pt = [A[0] + v[0], A[1] + v[1]];
  const L = (w: Pt) => w[0] ** 2 + w[1] ** 2;
  const slope = (w: Pt) => (w[0] === 0 ? '\\text{undefined}' : q(w[1], w[0]).tex());
  const perp = u[0] * v[0] + u[1] * v[1] === 0, eqLen = L(u) === L(v);
  const truth = perp && eqLen ? 0 : perp ? 1 : eqLen ? 2 : 3;
  const pts = [A, B, C, D];
  return {
    prompt: `Quadrilateral ABCD has vertices ${['A', 'B', 'C', 'D'].map((n, i) => t(`${n}(${pts[i][0]}, ${pts[i][1]})`)).join(', ')}. It is a parallelogram. What is the most specific name for it?`,
    answer: mcFixed(QUAD_OPTS, truth),
    visual: { type: 'plane', min: -10, max: 10, polygon: pts.map(([x, y]) => ({ x, y })) },
    hints: ['Find the slopes of AB and BC. Perpendicular sides (slopes multiply to −1, or one is horizontal and one vertical) mean right angles.', 'Find the lengths of AB and BC (distance formula). Equal lengths mean all four sides are equal.'],
    steps: [
      t(`\\text{slope } AB = ${slope(u)},\\ \\text{slope } BC = ${slope(v)}`) + (perp ? ' → perpendicular' : ' → not perpendicular'),
      t(`AB = \\sqrt{${L(u)}},\\ BC = \\sqrt{${L(v)}}`) + (eqLen ? ' → equal' : ' → not equal'),
      QUAD_OPTS[truth] + '.',
    ],
  };
}

// ============ Circles ============

function inscribedFigure(arc: number, arcLabel: string, angLabel: string): Figure {
  const c: Pt = [160, 120], R = 95;
  const at = (deg: number): Pt => [c[0] + R * Math.cos((deg * Math.PI) / 180), c[1] - R * Math.sin((deg * Math.PI) / 180)];
  // drawn to scale: the intercepted arc is centered at the bottom, V at the top
  const A = at(270 - arc / 2), B = at(270 + arc / 2), V = at(90);
  const arcMid = at(270);
  return {
    type: 'figure', w: 320, h: 250,
    circles: [{ c, r: R }],
    segs: [{ a: V, b: A }, { a: V, b: B }],
    angles: [{ at: V, p: A, q: B, label: angLabel }],
    dots: [A, B, V, c],
    labels: [{ at: [V[0], V[1] - 14], text: 'V' }, { at: [A[0] + (A[0] < c[0] ? -14 : 14), A[1] + 8], text: 'A' }, { at: [B[0] + (B[0] < c[0] ? -14 : 14), B[1] + 8], text: 'B' }, { at: [arcMid[0], arcMid[1] + 18], text: arcLabel, accent: true }],
  };
}

export const circleAngles: Skill = {
  id: 'hs-circle-angles',
  name: 'Circles: Inscribed Angles, Tangents & Equations',
  unit: CIRC,
  grade: 'G',
  std: 'G-C.A.2-3, G-GPE.A.1',
  gen(level, r): Question {
    const pick = level === 1 ? 'inscribed' : level === 2 ? r.pick(['inscribed', 'semicircle']) : level === 3 ? r.pick(['quad', 'tangentLen', 'semicircle']) : level === 4 ? r.pick(['quadAlg', 'tangentAlg', 'tangentLen', 'chords']) : r.pick(['complete', 'complete', 'chords', 'tangentChord']);
    if (pick === 'inscribed') {
      const arc = 2 * r.int(20, 150);
      const rev = level >= 2 && r.bool();
      return {
        prompt: rev ? `Inscribed angle ${t(ang('AVB'))} measures ${arc / 2}°. What is the measure of the arc AB it intercepts?` : `Arc AB measures ${arc}°. What is the measure of the inscribed angle ${t(ang('AVB'))} that intercepts it?`,
        answer: { kind: 'num', value: q(rev ? arc : arc / 2) },
        visual: { ...inscribedFigure(arc, rev ? '?' : `${arc}°`, rev ? `${arc / 2}°` : '?'), note: '' },
        hints: ['An inscribed angle is HALF of the arc it intercepts.'],
        steps: [rev ? t(`\\text{arc} = 2 \\times ${arc / 2}^\\circ = ${arc}^\\circ`) : t(`\\tfrac12 \\times ${arc}^\\circ = ${arc / 2}^\\circ`)],
      };
    }
    if (pick === 'semicircle') {
      const a = r.int(15, 75);
      return {
        prompt: `Triangle ABC is inscribed in a circle, and ${t(seg('AB'))} is a diameter. If ${t(`m${ang('A')} = ${a}^\\circ`)}, what is ${t(`m${ang('B')}`)}?`,
        answer: { kind: 'num', value: q(90 - a) },
        hints: ['An angle inscribed in a semicircle is a right angle, so ∠C = 90°.', 'The angles of a triangle add to 180°.'],
        steps: [t(`m${ang('C')} = 90^\\circ`), t(`m${ang('B')} = 180 - 90 - ${a} = ${90 - a}^\\circ`)],
      };
    }
    if (pick === 'quad' || pick === 'quadAlg') {
      if (pick === 'quad') {
        const a = r.int(50, 130);
        return {
          prompt: `Quadrilateral ABCD is inscribed in a circle. If ${t(`m${ang('A')} = ${a}^\\circ`)}, what is ${t(`m${ang('C')}`)}?`,
          answer: { kind: 'num', value: q(180 - a) },
          hints: ['Opposite angles of an inscribed quadrilateral are supplementary (add to 180°).'],
          steps: [t(`180^\\circ - ${a}^\\circ = ${180 - a}^\\circ`)],
        };
      }
      for (;;) {
        const x = r.int(5, 30), a = r.int(2, 5), c = r.int(1, 4);
        const A = r.int(50, 130);
        const b = A - a * x, d = 180 - A - c * x;
        if (b === 0 || d === 0) continue;
        const e1 = `${a}x ${b > 0 ? '+' : '-'} ${Math.abs(b)}`, e2 = `${c === 1 ? '' : c}x ${d > 0 ? '+' : '-'} ${Math.abs(d)}`;
        return {
          prompt: `Quadrilateral ABCD is inscribed in a circle, with ${t(`m${ang('A')} = (${e1})^\\circ`)} and ${t(`m${ang('C')} = (${e2})^\\circ`)}. Find x.`,
          answer: { kind: 'num', value: q(x) },
          hints: ['Opposite angles of an inscribed quadrilateral add to 180°.', 'Set the sum equal to 180 and solve.'],
          steps: [t(`(${e1}) + (${e2}) = 180`), t(`${a + c}x ${b + d >= 0 ? '+' : '-'} ${Math.abs(b + d)} = 180`), t(`x = ${x}`)],
        };
      }
    }
    if (pick === 'tangentLen') {
      const [a, b, c] = r.pick(TRIPLES);
      const askT = r.bool();
      return {
        prompt: askT
          ? `${t(seg('PA'))} is tangent to circle O at A. The radius is ${a} and ${t(`OP = ${c}`)}. How long is the tangent segment ${t('PA')}?`
          : `${t(seg('PA'))} is tangent to circle O at A, with ${t(`PA = ${b}`)} and ${t(`OP = ${c}`)}. What is the radius of the circle?`,
        answer: { kind: 'num', value: q(askT ? b : a) },
        hints: ['A tangent is perpendicular to the radius at the point of tangency, so △OAP is a right triangle with hypotenuse OP.', 'Use the Pythagorean Theorem.'],
        steps: [t(`OA^2 + PA^2 = OP^2`), askT ? t(`PA = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}`) : t(`OA = \\sqrt{${c}^2 - ${b}^2} = \\sqrt{${c * c - b * b}} = ${a}`)],
      };
    }
    if (pick === 'tangentAlg') {
      for (;;) {
        const x = r.int(2, 12), a = r.int(2, 6), c = r.int(1, 5);
        if (a === c) continue;
        const L = r.int(10, 40);
        const b = L - a * x, d = L - c * x;
        if (b === 0 || d === 0) continue;
        const e1 = `${a}x ${b > 0 ? '+' : '-'} ${Math.abs(b)}`, e2 = `${c === 1 ? '' : c}x ${d > 0 ? '+' : '-'} ${Math.abs(d)}`;
        return {
          prompt: `From point P outside a circle, two tangent segments touch the circle at A and B. ${t(`PA = ${e1}`)} and ${t(`PB = ${e2}`)}. Find x.`,
          answer: { kind: 'num', value: q(x) },
          hints: ['Two tangent segments from the same outside point are congruent.'],
          steps: [t(`${e1} = ${e2}`), t(`${cx(a - c)}x = ${d - b}`), t(`x = ${x}`)],
        };
      }
    }
    if (pick === 'chords') {
      const a1 = r.int(30, 150), a2 = 2 * r.int(15, 80) - (a1 % 2);
      const val = (a1 + a2) / 2;
      return {
        prompt: `Two chords intersect inside a circle. The angle they form intercepts an arc of ${a1}°, and its vertical angle intercepts an arc of ${a2}°. What is the measure of the angle?`,
        answer: { kind: 'num', value: q(a1 + a2, 2) },
        hints: ['An angle formed by two chords inside a circle is HALF the SUM of the two intercepted arcs.'],
        steps: [t(`\\tfrac12(${a1}^\\circ + ${a2}^\\circ) = ${val}^\\circ`)],
      };
    }
    if (pick === 'tangentChord') {
      const arc = 2 * r.int(30, 150);
      return {
        prompt: `A tangent and a chord meet at the point of tangency, and the chord cuts off an arc of ${arc}° (inside the angle). What is the measure of the angle between the tangent and the chord?`,
        answer: { kind: 'num', value: q(arc / 2) },
        hints: ['An angle formed by a tangent and a chord is half of the intercepted arc, just like an inscribed angle.'],
        steps: [t(`\\tfrac12 \\times ${arc}^\\circ = ${arc / 2}^\\circ`)],
      };
    }
    // complete the square
    const h = r.nz(-7, 7), k = r.nz(-7, 7), rad = r.int(1, 9);
    const D = -2 * h, E = -2 * k, F = h * h + k * k - rad * rad;
    const askCenter = r.bool();
    const term = (c: number, v: string) => (c === 0 ? '' : ` ${c > 0 ? '+' : '-'} ${Math.abs(c)}${v}`);
    const eqn = `x^2 + y^2${term(D, 'x')}${term(E, 'y')}${term(F, '')} = 0`;
    return {
      prompt: `The circle ${t(eqn)}. ${askCenter ? 'What is its center? Type it as (x, y).' : 'What is its radius?'}`,
      answer: askCenter ? { kind: 'pair', x: q(h), y: q(k) } : { kind: 'num', value: q(rad) },
      hints: ['Complete the square for x and for y: add (half the coefficient)² to both sides.', 'Get the form (x − h)² + (y − k)² = r².'],
      steps: [
        t(`(x^2${term(D, 'x')} + ${h * h}) + (y^2${term(E, 'y')} + ${k * k}) = ${-F} + ${h * h} + ${k * k}`),
        t(`(x ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2 + (y ${k > 0 ? '-' : '+'} ${Math.abs(k)})^2 = ${rad * rad}`),
        `Center ${t(`(${h}, ${k})`)}, radius ${t(String(rad))}`,
      ],
      placeholder: askCenter ? '(x, y)' : undefined,
    };
  },
};

export const partition: Skill = {
  id: 'g-partition',
  name: 'Dividing a Segment (Midpoints & Ratios)',
  unit: COORD,
  grade: 'G',
  std: 'G-GPE.B.6',
  gen: (level, r) => partitionPlot(r, level),
};

export const geometry82Skills: Skill[] = [congruence, proofReasons, constructions, dilations, triangleSimilarity, crossSections, coordGeometry, partition, circleAngles];

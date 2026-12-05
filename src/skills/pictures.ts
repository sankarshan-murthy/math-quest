// Picture questions: "which graph matches?", "how are these angles related?".
// Each builder returns a full Question; skills mix them in with their typed ones.
import { Q, q } from '../engine/rational';
import { lineTex, vertexFormTex } from '../engine/check';
import { Question, Visual, Figure, Pt } from './types';
import { Rng, t, p, mcFixed } from './util';

const LETTERS = ['A', 'B', 'C', 'D'];
const VIEW = 8; // thumbnails show -8..8

/** Picture multiple choice. Distractors that look the same as the answer (or each other) are dropped. */
export function mcPics(r: Rng, correct: Visual, distractors: Visual[], count = 4) {
  const key = (v: Visual) => JSON.stringify(v);
  const seen = new Set([key(correct)]);
  const ds: Visual[] = [];
  for (const d of distractors) {
    if (seen.has(key(d))) continue;
    seen.add(key(d));
    ds.push(d);
    if (ds.length === count - 1) break;
  }
  const pics = r.shuffle([correct, ...ds]);
  return { kind: 'choice' as const, options: LETTERS.slice(0, pics.length), correct: pics.indexOf(correct), pics };
}

const thumb = (extra: Partial<Extract<Visual, { type: 'plane' }>>): Visual => ({ type: 'plane', min: -VIEW, max: VIEW, small: true, ...extra });

function vertexTex(a: number, h: number, k: number) {
  const A = a === 1 ? '' : a === -1 ? '-' : String(a);
  const inner = h === 0 ? 'x' : `x ${h > 0 ? '-' : '+'} ${Math.abs(h)}`;
  const sq = h === 0 ? 'x^2' : `(${inner})^2`;
  return `y = ${A}${sq}${k === 0 ? '' : ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}`}`;
}

/** Which graph shows y = a(x - h)^2 + k? Distractors are the classic sign mistakes. */
export function parabolaMatch(r: Rng, level: number): Question {
  const a = level <= 2 ? r.pick([1, -1]) : r.pick([1, -1, 2, -2, 0.5, -0.5]);
  const h = r.nz(-4, 4);
  const k = r.int(-5, 5);
  const shape = (aa: number, hh: number, kk: number) => thumb({ parabolas: [{ a: aa, h: hh, k: kk }], points: [{ x: hh, y: kk }] });
  const aTex = a === 0.5 ? '\\tfrac{1}{2}' : a === -0.5 ? '-\\tfrac{1}{2}' : null;
  let eq = vertexTex(a, h, k);
  if (aTex) eq = eq.replace(/^y = -?0\.5/, `y = ${aTex}`);
  return {
    prompt: `Which graph shows ${t(eq)}?`,
    answer: mcPics(r, shape(a, h, k), r.shuffle([shape(a, -h, k), shape(-a, h, k), shape(a, h, -k), shape(-a, -h, k), shape(a, h + 2, k)])),
    hints: ['In y = a(x − h)² + k the vertex (the turning point) is (h, k).', 'Careful: (x − 3) means h = 3, and (x + 3) means h = −3.', `a is ${a > 0 ? 'positive, so it opens UP' : 'negative, so it opens DOWN'}.`],
    steps: [`Vertex: ${t(`(${h}, ${k})`)}.`, `${t(`a = ${aTex ?? a}`)} is ${a > 0 ? 'positive, so the parabola opens up' : 'negative, so the parabola opens down'}.`, 'Find the graph with that vertex that opens that way.'],
  };
}

/** Which graph shows y = mx + b? */
export function lineMatch(r: Rng, level: number): Question {
  const m = level <= 1 ? r.nz(-3, 3) : r.pick([q(1, 2), q(-1, 2), q(2, 3), q(-3, 2), q(r.nz(-3, 3))]);
  const M = Q.of(m);
  let b = r.int(-4, 4);
  if (b === 0 && r.bool()) b = 2;
  const ln = (mm: Q, bb: number) => thumb({ lines: [{ m: mm.toNumber(), b: bb }], points: [{ x: 0, y: bb }] });
  const flip = M.neg();
  const recip = M.eq(0) ? M : new Q(M.d * Math.sign(M.n), Math.abs(M.n));
  return {
    prompt: `Which graph shows ${t(`y = ${lineTex(M, new Q(b))}`)}?`,
    answer: mcPics(r, ln(M, b), [...r.shuffle([ln(flip, b), ln(M, -b), ln(recip, b), ln(flip, -b)]), ln(M, b > 0 ? b - 3 : b + 3), ln(M.mul(2), b), ln(flip, b + 2)]),
    hints: ['Start with the y-intercept b: where does the line cross the y-axis?', `Slope ${t(M.tex())}: ${M.n > 0 ? 'uphill' : 'downhill'} from left to right, rise ${Math.abs(M.n)} for every ${M.d} across.`],
    steps: [`The line crosses the y-axis at ${t(`(0, ${b})`)}.`, `It goes ${M.n > 0 ? 'up' : 'down'} ${Math.abs(M.n)} for every ${M.d} to the right (slope ${t(M.tex())}).`],
  };
}

/** Is the slope positive, negative, zero, or undefined? */
export function slopeKind(r: Rng): Question {
  const kind = r.int(0, 3);
  const b = r.int(-4, 4);
  const v: Visual =
    kind === 2
      ? { type: 'plane', min: -7, max: 7, lines: [{ m: 0, b }] }
      : kind === 3
        ? { type: 'plane', min: -7, max: 7, segments: [{ a: { x: b, y: -7 }, b: { x: b, y: 7 } }] }
        : { type: 'plane', min: -7, max: 7, lines: [{ m: (kind === 0 ? 1 : -1) * r.pick([0.5, 1, 2, 3]), b }] };
  const why = ['It goes UP from left to right.', 'It goes DOWN from left to right.', 'It is flat (horizontal): no rise at all.', 'It is straight up and down (vertical): the run is 0, and you can’t divide by 0.'];
  return {
    prompt: 'What kind of slope does this line have?',
    answer: mcFixed(['Positive', 'Negative', 'Zero', 'Undefined'], kind),
    visual: v,
    hints: ['Read it like a hill, from left to right.', 'Flat lines have slope 0. Vertical lines have an undefined slope.'],
    steps: [why[kind]],
  };
}

type T = { name: string; f: (x: number, y: number) => [number, number] };

/** Which transformation maps triangle ABC onto A′B′C′? */
export function transformMatch(r: Rng, level: number): Question {
  const dx = r.nz(-5, 5), dy = r.nz(-5, 5);
  const all: T[] = [
    { name: 'Translation', f: (a, b) => [a + dx, b + dy] },
    { name: 'Reflection across the x-axis', f: (a, b) => [a, -b] },
    { name: 'Reflection across the y-axis', f: (a, b) => [-a, b] },
    { name: 'Rotation 180° about the origin', f: (a, b) => [-a, -b] },
    { name: 'Rotation 90° counterclockwise about the origin', f: (a, b) => [-b, a] },
    { name: 'Rotation 90° clockwise about the origin', f: (a, b) => [b, -a] },
    { name: 'Dilation by 2 from the origin', f: (a, b) => [2 * a, 2 * b] },
  ];
  const pool = level <= 2 ? all.slice(0, 4) : level === 3 ? all.slice(0, 6) : all;
  for (let tries = 0; ; tries++) {
    const x0 = r.int(1, 5) * r.sign(), y0 = r.int(1, 5) * r.sign();
    const tri: [number, number][] = [[x0, y0], [x0 + r.int(2, 3) * Math.sign(x0), y0], [x0, y0 + r.int(2, 4) * Math.sign(y0)]];
    const T0 = r.pick(pool);
    const img = tri.map(([a, b]) => T0.f(a, b));
    const inView = (p: [number, number][]) => p.every(([a, b]) => Math.abs(a) <= 9 && Math.abs(b) <= 9);
    if (!inView(img) && tries < 50) continue;
    const key = (p: [number, number][]) => p.map((v) => v.join(',')).sort().join(' ');
    // only offer moves that would NOT land the triangle in the same spot
    const others = all.filter((o) => o !== T0 && key(tri.map(([a, b]) => o.f(a, b))) !== key(img));
    const opts = [T0.name, ...r.shuffle(others).slice(0, 3).map((o) => o.name)];
    const shuffled = r.shuffle(opts);
    const pts = (p: [number, number][]) => p.map(([a, b]) => ({ x: a, y: b }));
    return {
      prompt: 'Which transformation maps triangle ABC onto triangle A′B′C′?',
      answer: { kind: 'choice', options: shuffled, correct: shuffled.indexOf(T0.name) },
      visual: {
        type: 'plane',
        min: -10,
        max: 10,
        polygons: [
          { pts: pts(tri), color: '#38bdf8', labels: ['A', 'B', 'C'] },
          { pts: pts(img), color: '#f472b6', labels: ['A′', 'B′', 'C′'], dashed: true },
        ],
      },
      hints: ['Compare a point and its image: A and A′.', 'Same size and same direction: translation. Flipped: reflection. Turned: rotation. Bigger: dilation.'],
      steps: [`A ${t(`(${tri[0][0]}, ${tri[0][1]})`)} goes to A′ ${t(`(${img[0][0]}, ${img[0][1]})`)}.`, `That is a ${T0.name.toLowerCase()}${T0.name === 'Translation' ? ` (${Math.abs(dx)} ${dx > 0 ? 'right' : 'left'}, ${Math.abs(dy)} ${dy > 0 ? 'up' : 'down'})` : ''}.`],
    };
  }
}

/** How are angles 1 and 2 related? (vertical, supplementary, complementary) */
export function anglePairName(r: Rng): Question {
  const kind = r.pick(['linear', 'vertical', 'complement'] as const);
  const opts = ['Vertical angles (equal)', 'Supplementary (add to 180°)', 'Complementary (add to 90°)'];
  const correct = kind === 'vertical' ? 0 : kind === 'linear' ? 1 : 2;
  return {
    prompt: 'How are angle 1 and angle 2 related?',
    answer: mcFixed(opts, correct),
    visual: { type: 'angles', kind, labels: ['∠1', '∠2'] },
    hints: ['Do they make a straight line? A right angle? Or are they across from each other where two lines cross?'],
    steps: [
      kind === 'vertical'
        ? 'They are across from each other where two lines cross: vertical angles, which are always equal.'
        : kind === 'linear'
          ? 'Together they make a straight line, so they add to 180°: supplementary.'
          : 'Together they make a right angle, so they add to 90°: complementary.',
    ],
  };
}

/** Parallel lines cut by a transversal: name the angle pair. */
export function parallelPairName(r: Rng): Question {
  // two horizontal parallel lines and a transversal going up to the right
  const U: Pt = [255, 70], L: Pt = [165, 170];
  const dir: Pt = [0.669, -0.743]; // along the transversal, upward
  const ray = (at: Pt, d: Pt, k = 60): Pt => [at[0] + d[0] * k, at[1] + d[1] * k];
  const R: Pt = [1, 0], Lf: Pt = [-1, 0], Up = dir, Dn: Pt = [-dir[0], -dir[1]];
  // the four angles at a crossing, as [ray, ray]
  const quad: Record<string, [Pt, Pt]> = { TR: [R, Up], TL: [Up, Lf], BL: [Lf, Dn], BR: [Dn, R] };
  const pairs = [
    { name: 'Corresponding', same: true, list: [['TR', 'TR'], ['TL', 'TL'], ['BL', 'BL'], ['BR', 'BR']] },
    { name: 'Alternate interior', same: true, list: [['BL', 'TR'], ['BR', 'TL']] },
    { name: 'Alternate exterior', same: true, list: [['TL', 'BR'], ['TR', 'BL']] },
    { name: 'Same-side interior', same: false, list: [['BL', 'TL'], ['BR', 'TR']] },
  ];
  const kind = r.int(0, 3);
  const [qu, ql] = r.pick(pairs[kind].list);
  const swap = r.bool();
  const mark = (at: Pt, qd: string, label: string) => ({ at, p: ray(at, quad[qd][0]), q: ray(at, quad[qd][1]), label });
  const f: Figure = {
    type: 'figure',
    w: 420,
    h: 240,
    segs: [
      { a: [20, 70], b: [400, 70], arrows: 1 },
      { a: [20, 170], b: [400, 170], arrows: 1 },
      { a: [120, 220], b: [300, 20] },
    ],
    angles: [mark(U, qu, swap ? '2' : '1'), mark(L, ql, swap ? '1' : '2')],
    note: 'The two horizontal lines are parallel.',
  };
  return {
    prompt: 'The two lines are parallel. What kind of angle pair are angle 1 and angle 2?',
    answer: mcFixed(pairs.map((p) => p.name), kind),
    visual: f,
    hints: ['Interior means between the parallel lines; exterior means outside them.', 'Alternate means on opposite sides of the transversal (the slanted line).'],
    steps: [`They are ${pairs[kind].name.toLowerCase()} angles, so they are ${pairs[kind].same ? 'equal' : 'supplementary (they add to 180°)'}.`],
  };
}

/** Which graph shows y as a function of x? */
export function functionGraphMatch(r: Rng): Question {
  const plot = (pts: { x: number; y: number }[]) => thumb({ points: pts.map((p) => ({ ...p, color: '#38bdf8' })) });
  const fn = () => {
    const xs = r.shuffle([-6, -4, -2, 0, 2, 4, 6]).slice(0, 5);
    return xs.map((x) => ({ x, y: r.int(-6, 6) }));
  };
  const notFn = () => {
    const pts = fn();
    const dup = pts[r.int(0, pts.length - 1)];
    let y = r.int(-6, 6);
    while (y === dup.y) y = r.int(-6, 6);
    return [...pts, { x: dup.x, y }];
  };
  const pickFn = r.bool(0.6); // "which IS a function" (else "which is NOT")
  const good = pickFn ? plot(fn()) : plot(notFn());
  const bad = [0, 1, 2].map(() => (pickFn ? plot(notFn()) : plot(fn())));
  return {
    prompt: pickFn ? 'Which graph shows y as a FUNCTION of x?' : 'Which graph does NOT show y as a function of x?',
    answer: mcPics(r, good, bad),
    hints: ['A function gives exactly ONE y for each x.', 'Look for two points stacked straight above each other (same x). That breaks the rule.'],
    steps: [pickFn ? 'In the right graph, no two points share the same x. The others each have two points in one vertical line.' : 'That graph has two points in one vertical line (same x, different y), so it is not a function.'],
  };
}

// ---------- Questions answered by drawing on the graph ----------

/** Graph y = a(x - h)^2 + k by tapping the vertex and one more point. */
export function graphParabola(r: Rng, level: number): Question {
  const a = level <= 2 ? q(r.pick([1, -1])) : level === 3 ? q(r.pick([1, -1, 2, -2])) : r.pick([q(1, 2), q(-1, 2), q(2), q(-2), q(3), q(-1)]);
  const h = r.int(-5, 5), k = level <= 2 ? r.int(-6, 6) : a.n > 0 ? r.int(-7, 3) : r.int(-3, 7);
  const dx = a.d;
  const y2 = a.mul(dx * dx).add(k).toNumber();
  return {
    prompt: `Graph ${t(vertexFormTex(a, h, k))}. Tap the vertex first, then one more point on the parabola.`,
    answer: { kind: 'plotParabola', a, h, k },
    hints: [
      'In y = a(x − h)² + k the vertex is (h, k). Watch the sign of h!',
      `From the vertex, go ${dx} to the right: y changes by a·${dx}² = ${a.mul(dx * dx).toString()}.`,
    ],
    steps: [
      `Vertex: ${t(`(${h}, ${k})`)}.`,
      `${t(`x = ${h + dx}`)}: ${t(`y = ${a.tex()}(${dx})^2 ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${y2}`)}, so ${t(`(${h + dx}, ${y2})`)} is on it.`,
      `It opens ${a.n > 0 ? 'up' : 'down'} because ${t(`a = ${a.tex()}`)} is ${a.n > 0 ? 'positive' : 'negative'}.`,
    ],
  };
}

const SHAPE_MOVES: { name: (dx: number, dy: number, k: number) => string; f: (x: number, y: number, dx: number, dy: number, k: number) => [number, number]; rule: string; level: number }[] = [
  { name: (dx, dy) => `a translation ${Math.abs(dx)} ${dx > 0 ? 'right' : 'left'} and ${Math.abs(dy)} ${dy > 0 ? 'up' : 'down'}`, f: (x, y, dx, dy) => [x + dx, y + dy], rule: 'add the same amounts to every x and every y', level: 1 },
  { name: () => 'a reflection across the x-axis', f: (x, y) => [x, -y], rule: '(x, y) → (x, −y)', level: 2 },
  { name: () => 'a reflection across the y-axis', f: (x, y) => [-x, y], rule: '(x, y) → (−x, y)', level: 2 },
  { name: () => 'a rotation of 180° about the origin', f: (x, y) => [-x, -y], rule: '(x, y) → (−x, −y)', level: 3 },
  { name: () => 'a rotation of 90° counterclockwise about the origin', f: (x, y) => [-y, x], rule: '(x, y) → (−y, x)', level: 3 },
  { name: () => 'a rotation of 90° clockwise about the origin', f: (x, y) => [y, -x], rule: '(x, y) → (y, −x)', level: 3 },
  { name: (_dx, _dy, k) => `a dilation by a scale factor of ${k} centered at the origin`, f: (x, y, _dx, _dy, k) => [k * x, k * y], rule: 'multiply every coordinate by the scale factor', level: 4 },
];

/** Draw the image of triangle ABC by tapping A′, B′, C′. */
export function drawImage(r: Rng, level: number): Question {
  const pool = SHAPE_MOVES.filter((m) => m.level <= level && m.level >= Math.min(level, 4) - 1);
  for (;;) {
    const mv = r.pick(pool);
    const dx = r.nz(-5, 5), dy = r.nz(-5, 5), k = 2;
    const big = mv.level === 4;
    const x0 = r.int(big ? 1 : 1, big ? 3 : 5) * r.sign(), y0 = r.int(big ? 1 : 1, big ? 3 : 5) * r.sign();
    const tri: [number, number][] = [[x0, y0], [x0 + r.int(1, big ? 2 : 3) * Math.sign(x0), y0], [x0, y0 + r.int(1, big ? 2 : 3) * Math.sign(y0)]];
    const img = tri.map(([x, y]) => mv.f(x, y, dx, dy, k));
    const ok = (l: [number, number][]) => l.every(([x, y]) => Math.abs(x) <= 9 && Math.abs(y) <= 9);
    const key = (l: [number, number][]) => l.map((p) => p.join(',')).sort().join(' ');
    if (!ok(tri) || !ok(img) || key(img) === key(tri)) continue;
    const name = mv.name(dx, dy, k);
    const L = ['A', 'B', 'C'];
    return {
      prompt: `Draw the image of triangle ABC after ${name}. Tap where A′, B′ and C′ go.`,
      answer: {
        kind: 'plotShape',
        pts: img.map(([x, y]) => ({ x, y })),
        labels: ['A′', 'B′', 'C′'],
        bg: { polygons: [{ pts: tri.map(([x, y]) => ({ x, y })), color: '#38bdf8', labels: L }] },
      },
      hints: [`Move one point at a time. Rule: ${mv.rule}.`, `A is at (${tri[0][0]}, ${tri[0][1]}). Where does it go?`],
      steps: tri.map(([x, y], i) => `${L[i]}${t(`(${x}, ${y})`)} → ${L[i]}′${t(`(${img[i][0]}, ${img[i][1]})`)}`),
    };
  }
}

/** Divide a segment: tap the point P with AP : PB = m : n (or the midpoint). */
export function partitionPlot(r: Rng, level: number): Question {
  for (;;) {
    const [m, n] = level === 1 ? [1, 1] : level === 2 ? r.pick([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]]) : r.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4], [3, 4]]);
    const s = m + n;
    const flat = level === 2 && r.bool();
    const dx = s * r.nz(-3, 3) * (flat && r.bool() ? 0 : 1) || s * r.nz(-2, 2);
    const dy = flat && dx !== 0 && r.bool() ? 0 : s * r.nz(-3, 3);
    const ax = r.int(-9, 9), ay = r.int(-9, 9);
    const bx = ax + dx, by = ay + dy;
    if (Math.abs(bx) > 9 || Math.abs(by) > 9 || (dx === 0 && dy === 0)) continue;
    const px = ax + (dx * m) / s, py = ay + (dy * m) / s;
    const words = level >= 4 && r.bool();
    const frac = `\\tfrac{${m}}{${s}}`;
    const mid = m === n;
    return {
      prompt: mid
        ? `Tap the midpoint of segment AB.`
        : words
          ? `Point P is ${t(frac)} of the way from A to B. Tap P.`
          : `Tap point P on segment AB so that ${t(`AP : PB = ${m} : ${n}`)}.`,
      answer: {
        kind: 'plotPoint',
        x: px,
        y: py,
        bg: { segments: [{ a: { x: ax, y: ay }, b: { x: bx, y: by }, ends: true }], points: [{ x: ax, y: ay, label: 'A' }, { x: bx, y: by, label: 'B' }] },
      },
      hints: mid
        ? ['The midpoint is halfway: average the x’s and average the y’s.']
        : [`Split AB into ${s} equal parts (${m} + ${n}). P is ${m} part${m > 1 ? 's' : ''} from A.`, `From A to B: ${dx >= 0 ? 'right' : 'left'} ${Math.abs(dx)}, ${dy >= 0 ? 'up' : 'down'} ${Math.abs(dy)}. One part is ${Math.abs(dx / s)} across and ${Math.abs(dy / s)} ${dy >= 0 ? 'up' : 'down'}.`],
      steps: mid
        ? [t(`\\left(\\tfrac{${ax} + ${p(bx)}}{2},\\ \\tfrac{${ay} + ${p(by)}}{2}\\right) = (${px}, ${py})`)]
        : [
            `From A to B: ${t(`(${dx}, ${dy})`)}. P is ${t(frac)} of that: ${t(`(${(dx * m) / s}, ${(dy * m) / s})`)}.`,
            t(`P = (${ax} + ${p((dx * m) / s)},\\ ${ay} + ${p((dy * m) / s)}) = (${px}, ${py})`),
          ],
    };
  }
}

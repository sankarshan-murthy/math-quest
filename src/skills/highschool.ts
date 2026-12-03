// High school intro: Geometry, Trigonometry, Algebra 2 / Pre-Calculus.
import { Q, q, gcd } from '../engine/rational';
import { polyTex } from '../engine/check';
import { Skill, Question } from './types';
import { Rng, t, p, mc, dec } from './util';
import { simplifyRoot } from './grade8';
import { CONG, SIM, SOLID, COORD, CIRC } from './geometry82';

const TRIG = 'Trig Temple: Trigonometry';
const PRE = 'Summit: Algebra 2 & Pre-Calculus';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29], [9, 40, 41], [12, 16, 20], [15, 8, 17]];

/** TeX for k√r with k, r integers (r squarefree or 1). */
export function radTex(k: number, r: number) {
  if (r === 1) return String(k);
  return `${k === 1 ? '' : k === -1 ? '-' : k}\\sqrt{${r}}`;
}

/** Round v to `places`, but report whether v sits too close to a rounding boundary to be fair. */
function nearBoundary(v: number, places: number) {
  const s = v * 10 ** places;
  const frac = s - Math.floor(s);
  return Math.abs(frac - 0.5) < 0.02;
}

const deg = (x: number) => (x * Math.PI) / 180;
const toDeg = (x: number) => (x * 180) / Math.PI;

// ---------------- Geometry ----------------

export const midpointDistance: Skill = {
  id: 'hs-midpoint-distance',
  name: 'Midpoint & Distance',
  unit: COORD,
  grade: 'G',
  std: 'G-GPE.B.4-7',
  gen(level, r) {
    const x1 = r.int(-9, 9), y1 = r.int(-9, 9);
    if (level <= 2 || (level === 4 && r.bool())) {
      // midpoint; level 1 even differences, later halves allowed
      let x2 = r.int(-9, 9), y2 = r.int(-9, 9);
      if (level === 1) {
        x2 = x1 + 2 * r.nz(-4, 4);
        y2 = y1 + 2 * r.nz(-4, 4);
      }
      if (x2 === x1 && y2 === y1) x2 = x1 + 2;
      const mx = q(x1 + x2, 2), my = q(y1 + y2, 2);
      return {
        prompt: `Find the midpoint of the segment from ${t(`(${x1}, ${y1})`)} to ${t(`(${x2}, ${y2})`)}. Type it as (x, y).`,
        answer: { kind: 'pair', x: mx, y: my },
        hints: ['The midpoint averages the coordinates: ((x₁ + x₂)/2, (y₁ + y₂)/2).'],
        steps: [t(`x = \\dfrac{${x1} + ${p(x2)}}{2} = ${mx.tex()}`), t(`y = \\dfrac{${y1} + ${p(y2)}}{2} = ${my.tex()}`)],
        placeholder: '(x, y)',
      };
    }
    if (level === 3) {
      // distance with a Pythagorean triple
      const [a, b, c] = r.pick(TRIPLES.filter((tr) => tr[2] <= 17));
      const dx = a * r.sign(), dy = b * r.sign();
      return {
        prompt: `Find the distance between ${t(`(${x1}, ${y1})`)} and ${t(`(${x1 + dx}, ${y1 + dy})`)}.`,
        answer: { kind: 'num', value: q(c) },
        hints: ['d = √((x₂ − x₁)² + (y₂ − y₁)²)'],
        steps: [t(`d = \\sqrt{${p(dx)}^2 + ${p(dy)}^2} = \\sqrt{${a * a + b * b}} = ${c}`)],
      };
    }
    // distance as simplified radical
    let dx: number, dy: number, s: number;
    do {
      dx = r.nz(-8, 8);
      dy = r.nz(-8, 8);
      s = dx * dx + dy * dy;
    } while (Number.isInteger(Math.sqrt(s)));
    const [k, rad] = simplifyRoot(s);
    // keep the points on a sensible grid
    const x2 = x1 + dx, y2 = y1 + dy;
    return {
      prompt: `Find the exact distance between ${t(`(${x1}, ${y1})`)} and ${t(`(${x2}, ${y2})`)}. Simplify the square root.`,
      answer: { kind: 'radical', coef: k, rad },
      hints: ['d = √((x₂ − x₁)² + (y₂ − y₁)²)', 'Then pull perfect squares out of the root.'],
      steps: [t(`d = \\sqrt{${p(dx)}^2 + ${p(dy)}^2} = \\sqrt{${s}}${k > 1 ? ` = ${radTex(k, rad)}` : ''}`)],
      placeholder: 'e.g. 2√13',
    };
  },
};

const NICE_N = [3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36];
const NAMES_N: Record<number, string> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 12: 'dodecagon' };
const polyName = (n: number) => NAMES_N[n] ?? `${n}-gon`;

export const polygonAngles: Skill = {
  id: 'hs-polygon-angles',
  name: 'Angles in Polygons',
  unit: CONG,
  grade: 'G',
  std: 'G-CO.C.11, 7.G.B.5',
  gen(level, r) {
    const n = r.pick(level <= 2 ? [3, 4, 5, 6, 8, 10, 12] : NICE_N);
    const sum = 180 * (n - 2);
    const each = sum / n;
    if (level === 1) {
      return {
        prompt: `What is the sum of the interior angles of a ${polyName(n)} (${n} sides)?`,
        answer: { kind: 'num', value: q(sum) },
        hints: ['Sum of interior angles = (n − 2) × 180°.'],
        steps: [t(`(${n} - 2) \\times 180^\\circ = ${sum}^\\circ`)],
      };
    }
    if (level <= 3) {
      const ext = r.bool();
      return {
        prompt: ext ? `What is the measure of each EXTERIOR angle of a regular ${polyName(n)}?` : `What is the measure of each interior angle of a regular ${polyName(n)}?`,
        answer: { kind: 'num', value: q(ext ? 360 / n : each) },
        hints: ext ? ['The exterior angles of any polygon add to 360°.'] : ['Find the interior angle sum, (n − 2) × 180°, then divide by n.'],
        steps: ext ? [t(`360^\\circ \\div ${n} = ${360 / n}^\\circ`)] : [t(`(${n} - 2) \\times 180^\\circ = ${sum}^\\circ`), t(`${sum}^\\circ \\div ${n} = ${each}^\\circ`)],
      };
    }
    // reverse: find n
    const useExt = level === 5 && r.bool();
    return {
      prompt: useExt ? `Each exterior angle of a regular polygon measures ${360 / n}°. How many sides does it have?` : `Each interior angle of a regular polygon measures ${each}°. How many sides does it have?`,
      answer: { kind: 'num', value: q(n), form: 'integer' },
      hints: useExt ? ['Exterior angles add to 360°, so n = 360 ÷ (one exterior angle).'] : ['Each exterior angle = 180° − interior angle.', 'Then n = 360° ÷ exterior angle.'],
      steps: useExt ? [t(`n = 360 \\div ${360 / n} = ${n}`)] : [t(`180^\\circ - ${each}^\\circ = ${180 - each}^\\circ`), t(`n = 360 \\div ${180 - each} = ${n}`)],
    };
  },
};

export const similarTriangles: Skill = {
  id: 'hs-similar',
  name: 'Similar Figures',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.B.5',
  gen(level, r) {
    const k = level <= 2 ? q(r.int(2, 5)) : q(r.pick([3, 5, 7, 2, 4]), r.pick([2, 3, 4]));
    if (k.eq(1)) return similarTriangles.gen(level, r);
    let sides = [r.int(2, 12), r.int(2, 12), r.int(2, 12)].sort((a, b) => a - b);
    while (sides[0] + sides[1] <= sides[2]) sides = [r.int(3, 12), r.int(3, 12), r.int(3, 12)].sort((a, b) => a - b);
    const big = sides.map((s) => k.mul(s));
    if (level === 5) {
      // area ratio
      const A = r.int(2, 30);
      const A2 = k.mul(k).mul(A);
      return {
        prompt: `Two similar triangles have a scale factor of ${t(k.tex())} (big to small). The small triangle has an area of ${A} cm². What is the area of the big triangle?`,
        answer: { kind: 'num', value: A2 },
        hints: ['Areas scale by the SQUARE of the scale factor.'],
        steps: [t(`${A} \\times \\left(${k.tex()}\\right)^2 = ${A} \\times ${k.mul(k).tex()} = ${A2.tex()}`)],
      };
    }
    const i = r.int(0, 2), j = (i + 1 + r.int(0, 1)) % 3;
    return {
      prompt: `Triangle ABC is similar to triangle DEF. The sides of ABC are ${sides.join(', ')}. The side of DEF matching the ${sides[i]} side is ${dec2(big[i])}. How long is the side of DEF matching the ${sides[j]} side?`,
      answer: { kind: 'num', value: big[j] },
      hints: ['Find the scale factor: (DEF side) ÷ (matching ABC side).', 'Multiply the other side by the scale factor.'],
      steps: [t(`k = \\dfrac{${dec2(big[i])}}{${sides[i]}} = ${k.tex()}`), t(`${sides[j]} \\times ${k.tex()} = ${big[j].tex()}`)],
    };
  },
};

function dec2(x: Q) {
  return x.isTerminating() ? dec(x) : x.tex();
}

export const specialRight: Skill = {
  id: 'hs-special-right',
  name: 'Special Right Triangles',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.C.6',
  gen(level, r) {
    const s = r.int(2, 12);
    const kind = level <= 2 ? '45' : level === 3 ? '30' : r.pick(['45', '30']);
    if (kind === '45') {
      const reverse = level >= 2 && r.bool();
      if (!reverse)
        return {
          prompt: `A 45°-45°-90° triangle has legs of length ${s}. Find the exact length of the hypotenuse.`,
          answer: { kind: 'radical', coef: s, rad: 2 },
          visual: { type: 'rightTriangle', a: String(s), b: String(s), c: '?' },
          hints: ['In a 45-45-90 triangle, hypotenuse = leg × √2.'],
          steps: [t(`\\text{hyp} = ${s}\\sqrt{2}`)],
          placeholder: 'e.g. 5√2',
        };
      // hypotenuse given as integer (even) -> leg = h/√2 = (h/2)√2
      const h = 2 * s;
      return {
        prompt: `A 45°-45°-90° triangle has a hypotenuse of ${h}. Find the exact length of each leg (simplified).`,
        answer: { kind: 'radical', coef: s, rad: 2 },
        hints: ['leg = hypotenuse ÷ √2.', 'Rationalize: multiply top and bottom by √2.'],
        steps: [t(`\\text{leg} = \\dfrac{${h}}{\\sqrt{2}} = \\dfrac{${h}\\sqrt{2}}{2} = ${s}\\sqrt{2}`)],
        placeholder: 'e.g. 5√2',
      };
    }
    // 30-60-90: short s, long s√3, hyp 2s
    const given = level <= 3 ? 'short' : r.pick(['short', 'hyp', 'long'] as const);
    const want = given === 'short' ? r.pick(['long', 'hyp'] as const) : given === 'hyp' ? r.pick(['short', 'long'] as const) : r.pick(['short', 'hyp'] as const);
    const val = { short: [s, 1], long: [s, 3], hyp: [2 * s, 1] } as const;
    const label = { short: 'shorter leg', long: 'longer leg', hyp: 'hypotenuse' };
    const [gk, gr] = val[given];
    const [wk, wr] = val[want];
    return {
      prompt: `In a 30°-60°-90° triangle, the ${label[given]} is ${t(radTex(gk, gr))}. Find the exact length of the ${label[want]}.`,
      answer: { kind: 'radical', coef: wk, rad: wr },
      hints: ['Sides of a 30-60-90 triangle are in the ratio  short : long : hyp = 1 : √3 : 2.', 'Find the short leg first.'],
      steps: [`Short leg = ${t(String(s))}`, `${label[want][0].toUpperCase() + label[want].slice(1)} = ${t(radTex(wk, wr))}`],
      placeholder: 'e.g. 4√3 or 8',
    };
  },
};

export const arcsSectors: Skill = {
  id: 'hs-arcs-sectors',
  name: 'Arcs, Sectors & Circle Equations',
  unit: CIRC,
  grade: 'G',
  std: 'G-C.B.5, G-GPE.A.1',
  gen(level, r) {
    if (level >= 4 && r.bool()) {
      const h = r.int(-8, 8), k = r.int(-8, 8), rad = r.int(1, 9);
      const askCenter = r.bool();
      const xt = h === 0 ? 'x^2' : `(${polyTex([[1, 'x'], [-h, '']])})^2`;
      const yt = k === 0 ? 'y^2' : `(${polyTex([[1, 'y'], [-k, '']])})^2`;
      return {
        prompt: `For the circle ${t(`${xt} + ${yt} = ${rad * rad}`)}, ${askCenter ? 'what is the center? Type it as (x, y).' : 'what is the radius?'}`,
        answer: askCenter ? { kind: 'pair', x: q(h), y: q(k) } : { kind: 'num', value: q(rad) },
        hints: ['The equation (x − h)² + (y − k)² = r² has center (h, k) and radius r.', 'Watch the signs: (x + 3) means h = −3.'],
        steps: [`Center ${t(`(${h}, ${k})`)}, radius ${t(`\\sqrt{${rad * rad}} = ${rad}`)}`],
        placeholder: askCenter ? '(x, y)' : undefined,
      };
    }
    const angle = r.pick(level <= 2 ? [90, 180, 60, 120, 45, 270] : [30, 40, 72, 135, 150, 210, 240, 300, 80, 100]);
    const rad = r.int(2, 12);
    const frac = q(angle, 360);
    const area = level >= 2 && r.bool();
    const val = area ? frac.mul(rad * rad) : frac.mul(2 * rad);
    return {
      prompt: `A circle has radius ${rad}. Find the ${area ? 'area of a sector' : 'length of an arc'} with a central angle of ${angle}°. Give an exact answer in terms of π.`,
      answer: { kind: 'expr', value: `(${val.toString()})*pi`, vars: ['pi'], display: `${val.isInt() ? val.n : val.tex()}\\pi` },
      hints: [`The ${area ? 'sector' : 'arc'} is ${angle}/360 of the whole circle.`, area ? 'Whole area = πr².' : 'Whole circumference = 2πr.'],
      steps: [t(`\\dfrac{${angle}}{360} = ${frac.tex()}`), area ? t(`${frac.tex()} \\times \\pi (${rad})^2 = ${val.tex()}\\pi`) : t(`${frac.tex()} \\times 2\\pi(${rad}) = ${val.tex()}\\pi`)],
      placeholder: 'e.g. 3pi or 5pi/2',
    };
  },
};

export const surfaceVolume: Skill = {
  id: 'hs-surface-volume',
  name: 'Surface Area & Volume (Solids)',
  unit: SOLID,
  grade: 'G',
  std: 'G-GMD.A.3',
  gen(level, r): Question {
    const kind = level <= 2 ? r.pick(['cylSA', 'pyr']) : r.pick(['cylSA', 'sphSA', 'pyr', 'coneSA']);
    if (kind === 'cylSA') {
      const rad = r.int(1, 8), h = r.int(2, 12);
      const SA = 2 * rad * rad + 2 * rad * h;
      return {
        prompt: `Find the total surface area of a cylinder with radius ${rad} and height ${h}, in terms of π.`,
        answer: { kind: 'expr', value: `${SA}*pi`, vars: ['pi'] },
        visual: { type: 'solid', kind: 'cylinder', labels: { r: String(rad), h: String(h) } },
        hints: ['Two circles (top and bottom) plus the curved side.', 'SA = 2πr² + 2πrh'],
        steps: [t(`2\\pi(${rad})^2 + 2\\pi(${rad})(${h}) = ${2 * rad * rad}\\pi + ${2 * rad * h}\\pi = ${SA}\\pi`)],
        placeholder: 'e.g. 48pi',
      };
    }
    if (kind === 'sphSA') {
      const rad = r.int(1, 10);
      return {
        prompt: `Find the surface area of a sphere with radius ${rad}, in terms of π.`,
        answer: { kind: 'expr', value: `${4 * rad * rad}*pi`, vars: ['pi'] },
        visual: { type: 'solid', kind: 'sphere', labels: { r: String(rad) } },
        hints: ['SA = 4πr²'],
        steps: [t(`4\\pi(${rad})^2 = ${4 * rad * rad}\\pi`)],
        placeholder: 'e.g. 36pi',
      };
    }
    if (kind === 'coneSA') {
      const [a, b, c] = r.pick(TRIPLES.filter((x) => x[0] <= 9));
      // radius a, height b, slant c
      const SA = a * a + a * c;
      return {
        prompt: `A cone has radius ${a} and height ${b}. Find its total surface area in terms of π. (Hint: find the slant height first.)`,
        answer: { kind: 'expr', value: `${SA}*pi`, vars: ['pi'] },
        visual: { type: 'solid', kind: 'cone', labels: { r: String(a), h: String(b) } },
        hints: ['Slant height ℓ = √(r² + h²).', 'SA = πr² + πrℓ'],
        steps: [t(`\\ell = \\sqrt{${a}^2 + ${b}^2} = ${c}`), t(`\\pi(${a})^2 + \\pi(${a})(${c}) = ${a * a}\\pi + ${a * c}\\pi = ${SA}\\pi`)],
        placeholder: 'e.g. 24pi',
      };
    }
    const s = r.int(2, 12);
    let h = r.int(2, 15);
    if ((s * s * h) % 3) h = 3 * r.int(1, 5);
    const V = (s * s * h) / 3;
    return {
      prompt: `A square pyramid has a base ${s} m on each side and a height of ${h} m. What is its volume in cubic meters?`,
      answer: { kind: 'num', value: q(V) },
      hints: ['A pyramid is one third of a prism: V = ⅓ × (base area) × height.'],
      steps: [t(`\\text{base} = ${s}^2 = ${s * s}`), t(`V = \\tfrac13 (${s * s})(${h}) = ${V}`)],
    };
  },
};

// ---------------- Trigonometry ----------------

export const trigRatios: Skill = {
  id: 'hs-trig-ratios',
  name: 'Trig Ratios (SOH-CAH-TOA)',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.C.6',
  gen(level, r) {
    const [a, b, c] = r.pick(TRIPLES);
    // angle A is opposite side a, adjacent side b
    const fn = level === 1 ? 'sin' : level === 2 ? r.pick(['sin', 'cos']) : r.pick(['sin', 'cos', 'tan']);
    const atB = level >= 4 && r.bool();
    const opp = atB ? b : a, adj = atB ? a : b;
    const val = fn === 'sin' ? q(opp, c) : fn === 'cos' ? q(adj, c) : q(opp, adj);
    const ang = atB ? 'B' : 'A';
    return {
      prompt: `Right triangle ABC has its right angle at C. Side ${t('a = BC = ' + a)}, ${t('b = AC = ' + b)}, and hypotenuse ${t('c = AB = ' + c)}. Find ${t(`\\${fn} ${ang}`)} as a fraction.`,
      answer: { kind: 'num', value: val },
      visual: { type: 'rightTriangle', a: `a = ${a}`, b: `b = ${b}`, c: `c = ${c}` },
      hints: ['SOH-CAH-TOA: sin = Opposite/Hypotenuse, cos = Adjacent/Hypotenuse, tan = Opposite/Adjacent.', `For angle ${ang}, the opposite side is ${atB ? 'b' : 'a'} and the adjacent leg is ${atB ? 'a' : 'b'}.`],
      steps: [t(`\\${fn} ${ang} = \\dfrac{${fn === 'cos' ? adj : opp}}{${fn === 'tan' ? adj : c}} = ${val.tex()}`)],
      placeholder: 'fraction, e.g. 3/5',
    };
  },
};

export const trigSolve: Skill = {
  id: 'hs-trig-solve',
  name: 'Solving Right Triangles',
  unit: SIM,
  grade: 'G',
  std: 'G-SRT.C.8',
  gen(level, r) {
    if (level >= 4 && r.bool()) {
      // find an angle from two sides, nearest degree
      let a: number, b: number, A: number;
      do {
        a = r.int(2, 20);
        b = r.int(2, 20);
        A = toDeg(Math.atan(a / b));
      } while (nearBoundary(A, 0));
      const withHyp = level === 5 && r.bool();
      const hyp = Math.sqrt(a * a + b * b);
      if (withHyp && !Number.isInteger(hyp)) return trigSolve.gen(level, r);
      return {
        prompt: withHyp
          ? `In right triangle ABC (right angle at C), the side opposite angle A is ${a} and the hypotenuse is ${hyp}. Find angle A to the nearest degree.`
          : `In right triangle ABC (right angle at C), the side opposite angle A is ${a} and the side adjacent to A is ${b}. Find angle A to the nearest degree.`,
        answer: { kind: 'approx', value: A, places: 0 },
        hints: [withHyp ? 'Opposite and hypotenuse → use sine: A = sin⁻¹(opp/hyp).' : 'Opposite and adjacent → use tangent: A = tan⁻¹(opp/adj).', 'Make sure your calculator is in DEGREE mode.'],
        steps: [withHyp ? t(`A = \\sin^{-1}\\left(\\tfrac{${a}}{${hyp}}\\right) \\approx ${A.toFixed(2)}^\\circ`) : t(`A = \\tan^{-1}\\left(\\tfrac{${a}}{${b}}\\right) \\approx ${A.toFixed(2)}^\\circ`), `Rounded: ${Math.round(A)}°`],
        placeholder: 'degrees, e.g. 37',
      };
    }
    // find a side given an angle and a side, nearest tenth
    for (;;) {
      const A = r.int(15, 75);
      const known = r.int(4, 30);
      const given = level <= 2 ? 'hyp' : r.pick(['hyp', 'adj', 'opp'] as const);
      const want = given === 'hyp' ? r.pick(['opp', 'adj'] as const) : given === 'adj' ? r.pick(['opp', 'hyp'] as const) : r.pick(['adj', 'hyp'] as const);
      const s = Math.sin(deg(A)), c = Math.cos(deg(A)), tn = Math.tan(deg(A));
      // all sides relative to hyp = 1
      const rel = { hyp: 1, opp: s, adj: c };
      const v = (known / rel[given]) * rel[want];
      if (nearBoundary(v, 1) || v > 200) continue;
      const fn = (given === 'hyp' || want === 'hyp') ? ((given === 'opp' || want === 'opp') ? 'sin' : 'cos') : 'tan';
      const name = { hyp: 'hypotenuse', opp: 'side opposite angle A', adj: 'side adjacent to angle A' };
      const relTex = { sin: '\\sin', cos: '\\cos', tan: '\\tan' }[fn];
      const eqn =
        fn === 'tan'
          ? want === 'opp' ? `x = ${known}\\tan ${A}^\\circ` : `x = \\dfrac{${known}}{\\tan ${A}^\\circ}`
          : want === 'hyp' ? `x = \\dfrac{${known}}{${relTex} ${A}^\\circ}` : `x = ${known}${relTex} ${A}^\\circ`;
      void tn;
      return {
        prompt: `In right triangle ABC, angle C = 90° and angle A = ${A}°. The ${name[given]} is ${known}. Find the ${name[want]}, rounded to the nearest tenth.`,
        answer: { kind: 'approx', value: v, places: 1 },
        hints: ['Label the sides from angle A: opposite, adjacent, hypotenuse.', `Which ratio uses the ${given === 'hyp' ? 'hypotenuse' : given === 'opp' ? 'opposite' : 'adjacent'} side and the ${want === 'hyp' ? 'hypotenuse' : want === 'opp' ? 'opposite' : 'adjacent'} side? That's ${fn}.`, 'Calculator in DEGREE mode!'],
        steps: [t(eqn), t(`x \\approx ${v.toFixed(3)} \\approx ${v.toFixed(1)}`)],
        placeholder: 'e.g. 12.4',
      };
    }
  },
};

const UC: { d: number; r: string; sin: string; cos: string; tan: string }[] = [
  { d: 0, r: '0', sin: '0', cos: '1', tan: '0' },
  { d: 30, r: '\\tfrac{\\pi}{6}', sin: '\\tfrac{1}{2}', cos: '\\tfrac{\\sqrt{3}}{2}', tan: '\\tfrac{\\sqrt{3}}{3}' },
  { d: 45, r: '\\tfrac{\\pi}{4}', sin: '\\tfrac{\\sqrt{2}}{2}', cos: '\\tfrac{\\sqrt{2}}{2}', tan: '1' },
  { d: 60, r: '\\tfrac{\\pi}{3}', sin: '\\tfrac{\\sqrt{3}}{2}', cos: '\\tfrac{1}{2}', tan: '\\sqrt{3}' },
  { d: 90, r: '\\tfrac{\\pi}{2}', sin: '1', cos: '0', tan: '\\text{undefined}' },
];
const neg = (s: string) => (s === '0' ? '0' : s === '\\text{undefined}' ? s : s.startsWith('-') ? s.slice(1) : '-' + s);

export const unitCircle: Skill = {
  id: 'hs-unit-circle',
  name: 'Radians & the Unit Circle',
  unit: TRIG,
  grade: 'T',
  std: 'F-TF.A.1-3',
  gen(level, r) {
    if (level <= 2) {
      // degree <-> radian conversion
      const k = r.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const d = r.pick([6, 4, 3, 2]);
      const radQ = q(k, d); // radians = radQ * pi
      const degrees = radQ.mul(180);
      if (!degrees.isInt() || degrees.n > 720) return unitCircle.gen(level, r);
      const toRad = r.bool();
      if (toRad)
        return {
          prompt: `Convert ${degrees.n}° to radians. Give an exact answer in terms of π.`,
          answer: { kind: 'expr', value: `(${radQ.toString()})*pi`, vars: ['pi'], display: `${radQ.eq(1) ? '' : radQ.tex()}\\pi` },
          hints: ['Multiply by π/180.'],
          steps: [t(`${degrees.n} \\times \\dfrac{\\pi}{180} = ${radQ.eq(1) ? '' : radQ.tex()}\\pi`)],
          placeholder: 'e.g. 3pi/4',
        };
      return {
        prompt: `Convert ${t(`${radQ.eq(1) ? '' : radQ.tex()}\\pi`)} radians to degrees.`,
        answer: { kind: 'num', value: degrees },
        hints: ['Multiply by 180/π.'],
        steps: [t(`${radQ.eq(1) ? '' : radQ.tex()}\\pi \\times \\dfrac{180}{\\pi} = ${degrees.n}^\\circ`)],
        placeholder: 'degrees',
      };
    }
    // exact values; level 3 first quadrant, 4-5 any quadrant
    const base = r.pick(UC);
    const fn = r.pick(['sin', 'cos', 'tan'] as const);
    let angle = base.d;
    let value = base[fn];
    if (level >= 4) {
      const quad = r.int(1, 4);
      if (base.d === 0 || base.d === 90) return unitCircle.gen(3, r);
      angle = quad === 1 ? base.d : quad === 2 ? 180 - base.d : quad === 3 ? 180 + base.d : 360 - base.d;
      const sSign = quad <= 2 ? 1 : -1, cSign = quad === 1 || quad === 4 ? 1 : -1;
      const sign = fn === 'sin' ? sSign : fn === 'cos' ? cSign : sSign * cSign;
      value = sign < 0 ? neg(base[fn]) : base[fn];
    }
    const pool = ['0', '1', '-1', '\\tfrac{1}{2}', '-\\tfrac{1}{2}', '\\tfrac{\\sqrt{2}}{2}', '-\\tfrac{\\sqrt{2}}{2}', '\\tfrac{\\sqrt{3}}{2}', '-\\tfrac{\\sqrt{3}}{2}', '\\sqrt{3}', '-\\sqrt{3}', '\\tfrac{\\sqrt{3}}{3}', '-\\tfrac{\\sqrt{3}}{3}', '\\text{undefined}'];
    const near = [neg(value), base.sin, base.cos, base.tan, ...r.shuffle(pool)];
    const useRad = level === 5 && r.bool();
    const radLabel = radiansTex(angle);
    return {
      prompt: `Find the exact value of ${t(`\\${fn}\\left(${useRad ? radLabel : angle + '^\\circ'}\\right)`)}.`,
      answer: mc(r, value, near),
      hints: ['On the unit circle, a point is (cos θ, sin θ), and tan θ = sin θ / cos θ.', ...(level >= 4 ? ['Find the reference angle, then decide the sign from the quadrant (All Students Take Calculus).'] : [])],
      steps: [
        ...(useRad ? [t(`${radLabel} = ${angle}^\\circ`)] : []),
        ...(angle !== base.d ? [`Reference angle: ${base.d}°. ${fn} is ${value.startsWith('-') ? 'negative' : 'positive'} in that quadrant.`] : []),
        t(`\\${fn}(${angle}^\\circ) = ${value}`),
      ],
    };
  },
};

function radiansTex(d: number) {
  const f = q(d, 180);
  if (f.n === 0) return '0';
  if (f.d === 1) return `${f.n === 1 ? '' : f.n}\\pi`;
  return `\\tfrac{${f.n === 1 ? '' : f.n}\\pi}{${f.d}}`;
}

// ---------------- Algebra 2 / Pre-Calculus ----------------

export const composition: Skill = {
  id: 'hs-composition',
  name: 'Composition of Functions',
  unit: PRE,
  grade: 'P',
  std: 'F-BF.A.1c',
  gen(level, r) {
    const a = r.nz(-5, 5), b = r.int(-9, 9), c = r.nz(-4, 4), d = r.int(-9, 9);
    const quadF = level >= 3;
    // f(x) = a x + b   or   a x^2 + b ; g(x) = c x + d
    const fTex = quadF ? polyTex([[a, 'x^2'], [b, '']]) : polyTex([[a, 'x'], [b, '']]);
    const gTex = polyTex([[c, 'x'], [d, '']]);
    const f = (x: number) => (quadF ? a * x * x + b : a * x + b);
    const g = (x: number) => c * x + d;
    if (level <= 3 || level === 4) {
      const x = r.int(-5, 5);
      const gx = g(x);
      const swap = level >= 2 && r.bool();
      const val = swap ? g(f(x)) : f(gx);
      return {
        prompt: `Let ${t(`f(x) = ${fTex}`)} and ${t(`g(x) = ${gTex}`)}. Find ${t(swap ? `g(f(${x}))` : `f(g(${x}))`)}.`,
        answer: { kind: 'num', value: q(val) },
        hints: ['Work from the inside out: evaluate the inner function first.', 'Then plug that result into the outer function.'],
        steps: swap ? [t(`f(${x}) = ${f(x)}`), t(`g(${f(x)}) = ${val}`)] : [t(`g(${x}) = ${gx}`), t(`f(${gx}) = ${val}`)],
      };
    }
    // f(g(x)) as an expression (linear f)
    const A = a * c, B = a * d + b;
    return {
      prompt: `Let ${t(`f(x) = ${polyTex([[a, 'x'], [b, '']])}`)} and ${t(`g(x) = ${gTex}`)}. Find ${t('f(g(x))')} and simplify.`,
      answer: { kind: 'expr', value: `${A}*x + ${B}`, vars: ['x'], form: 'combined' },
      hints: ['Replace x in f with the whole expression g(x).'],
      steps: [t(`f(g(x)) = ${a}(${gTex}) ${b < 0 ? '-' : '+'} ${Math.abs(b)}`), t(`= ${polyTex([[A, 'x'], [B, '']])}`)],
      placeholder: 'e.g. 6x - 1',
    };
  },
};

export const inverseFn: Skill = {
  id: 'hs-inverse',
  name: 'Inverse Functions',
  unit: PRE,
  grade: 'P',
  std: 'F-BF.B.4a',
  gen(level, r) {
    const a = level <= 2 ? r.pick([2, 3, 4, 5, -2, -3]) : r.nz(-6, 6) || 2;
    const aa = Math.abs(a) === 1 ? a * 2 : a;
    const b = r.int(-10, 10);
    const fTex = polyTex([[aa, 'x'], [b, '']]);
    if (level <= 2 || level === 4) {
      const y = r.int(-20, 20);
      const x = q(y - b, aa);
      return {
        prompt: `If ${t(`f(x) = ${fTex}`)}, find ${t(`f^{-1}(${y})`)}.`,
        answer: { kind: 'num', value: x },
        hints: [`f⁻¹(${y}) is the input that makes f(x) = ${y}.`, `Solve ${fTex} = ${y}.`],
        steps: [t(`${fTex} = ${y}`), t(`x = \\dfrac{${y} - ${p(b)}}{${aa}} = ${x.tex()}`)],
      };
    }
    return {
      prompt: `Find the inverse of ${t(`f(x) = ${fTex}`)}. Type ${t('f^{-1}(x)')} in terms of x.`,
      answer: { kind: 'expr', value: `(x - (${b}))/(${aa})`, vars: ['x'], display: `f^{-1}(x) = \\dfrac{${polyTex([[1, 'x'], [-b, '']])}}{${aa}}` },
      hints: ['Write y = f(x), swap x and y, then solve for y.'],
      steps: [t(`x = ${polyTex([[aa, 'y'], [b, '']])}`), t(`y = \\dfrac{${polyTex([[1, 'x'], [-b, '']])}}{${aa}}`)],
      placeholder: 'e.g. (x - 3)/2',
    };
  },
};

export const logarithms: Skill = {
  id: 'hs-logs',
  name: 'Logarithms',
  unit: PRE,
  grade: 'P',
  std: 'F-LE.A.4, F-BF.B.5',
  gen(level, r) {
    // base b = c^m, argument = c^n  -> log = n/m
    const c = r.pick([2, 3, 5, 10]);
    if (level <= 2) {
      const n = level === 1 ? r.int(0, c === 2 ? 6 : 4) : r.int(-3, c === 2 ? 6 : 4);
      const arg = q(c).pow(n);
      return {
        prompt: `Evaluate ${t(`\\log_{${c}}\\left(${arg.tex()}\\right)`)}.`,
        answer: { kind: 'num', value: q(n) },
        hints: [`Ask: ${c} to what power gives ${arg.toString()}?`],
        steps: [t(`${c}^{${n}} = ${arg.tex()}`), t(`\\log_{${c}}\\left(${arg.tex()}\\right) = ${n}`)],
      };
    }
    if (level === 3) {
      // fractional: log_{c^m}(c^n)
      const cc = r.pick([2, 3]);
      const m = r.int(2, 3), n = r.int(1, 5);
      const base = cc ** m, arg = cc ** n;
      const val = q(n, m);
      return {
        prompt: `Evaluate ${t(`\\log_{${base}}(${arg})`)}. (A fraction is OK.)`,
        answer: { kind: 'num', value: val },
        hints: [`Write both numbers as powers of ${cc}.`, `${base} = ${cc}^${m} and ${arg} = ${cc}^${n}.`],
        steps: [t(`${base}^x = ${arg} \\Rightarrow ${cc}^{${m}x} = ${cc}^{${n}}`), t(`${m}x = ${n} \\Rightarrow x = ${val.tex()}`)],
      };
    }
    // solve exponential equation with a common base: c^(ax + b) = c^k
    const a = r.nz(-3, 3), b = r.int(-5, 5);
    const x = q(r.int(-4, 4));
    const k = x.mul(a).add(b);
    if (!k.isInt() || Math.abs(k.n) > 6) return logarithms.gen(level, r);
    const rhs = q(c).pow(k.n);
    if (level === 5) {
      // log equation: log_c(ax + b) = k  with ax + b = c^k
      const kk = r.int(0, 3);
      const target = c ** kk;
      const A = r.int(1, 5);
      const B = target - A * x.n;
      return {
        prompt: `Solve for x: ${t(`\\log_{${c}}(${polyTex([[A, 'x'], [B, '']])}) = ${kk}`)}`,
        answer: { kind: 'num', value: x },
        hints: ['Rewrite in exponential form: log_b(M) = k means M = b^k.'],
        steps: [t(`${polyTex([[A, 'x'], [B, '']])} = ${c}^{${kk}} = ${target}`), t(`x = ${x.tex()}`)],
      };
    }
    return {
      prompt: `Solve for x: ${t(`${c}^{${polyTex([[a, 'x'], [b, '']])}} = ${rhs.tex()}`)}`,
      answer: { kind: 'num', value: x },
      hints: [`Write ${rhs.toString()} as a power of ${c}.`, 'If the bases match, the exponents must be equal.'],
      steps: [t(`${rhs.tex()} = ${c}^{${k.n}}`), t(`${polyTex([[a, 'x'], [b, '']])} = ${k.n} \\Rightarrow x = ${x.tex()}`)],
    };
  },
};

export const rationalExponents: Skill = {
  id: 'hs-rational-exponents',
  name: 'Rational Exponents',
  unit: PRE,
  grade: 'P',
  std: 'N-RN.A.1-2',
  gen(level, r) {
    const root = level <= 2 ? r.pick([2, 3]) : r.pick([2, 3, 4, 5]);
    const base = r.int(2, root === 2 ? 12 : root === 3 ? 5 : 3);
    const N = base ** root;
    const m = level <= 1 ? 1 : r.int(1, root === 2 ? 3 : 2);
    if (gcd(m, root) !== 1) return rationalExponents.gen(level, r);
    const negE = level >= 4 && r.bool();
    const e = q(negE ? -m : m, root);
    const val = q(base).pow(negE ? -m : m);
    if (Math.abs(val.n) > 1e6 || val.d > 1e6) return rationalExponents.gen(level, r);
    return {
      prompt: `Evaluate: ${t(`${N}^{${e.n < 0 ? '-' : ''}${e.abs().isInt() ? e.abs().n : `${e.abs().n}/${e.abs().d}`}}`)}`,
      answer: { kind: 'num', value: val },
      hints: ['The denominator of the exponent is a root; the numerator is a power.', ...(negE ? ['A negative exponent means take the reciprocal.'] : [])],
      steps: [t(`\\sqrt[${root}]{${N}} = ${base}`), t(`${base}^{${negE ? -m : m}} = ${val.tex()}`)],
    };
  },
};

export const complexNumbers: Skill = {
  id: 'hs-complex',
  name: 'Complex Numbers',
  unit: PRE,
  grade: 'P',
  std: 'N-CN.A.1-2',
  gen(level, r) {
    const cTex = (re: number, im: number) => {
      if (im === 0) return String(re);
      const imT = im === 1 ? 'i' : im === -1 ? '-i' : `${im}i`;
      if (re === 0) return imT;
      return `${re} ${im < 0 ? '-' : '+'} ${Math.abs(im) === 1 ? '' : Math.abs(im)}i`;
    };
    const ans = (re: number, im: number) => ({ kind: 'expr' as const, value: `${re} + (${im})*i`, vars: ['i'], complex: true, display: cTex(re, im) });
    if (level === 1) {
      const n = r.int(2, 40);
      const k = n % 4;
      const re = k === 0 ? 1 : k === 2 ? -1 : 0, im = k === 1 ? 1 : k === 3 ? -1 : 0;
      return {
        prompt: `Simplify ${t(`i^{${n}}`)}.`,
        answer: ans(re, im),
        hints: ['Powers of i repeat every 4: i, −1, −i, 1.', `Divide ${n} by 4 and look at the remainder.`],
        steps: [t(`${n} = 4 \\cdot ${Math.floor(n / 4)} + ${k}`), t(`i^{${n}} = i^{${k}} = ${cTex(re, im)}`)],
        placeholder: 'e.g. -i',
      };
    }
    const a = r.int(-9, 9), b = r.nz(-9, 9), c = r.int(-9, 9), d = r.nz(-9, 9);
    if (level === 2) {
      const sub = r.bool();
      const re = sub ? a - c : a + c, im = sub ? b - d : b + d;
      return {
        prompt: `Simplify: ${t(`(${cTex(a, b)}) ${sub ? '-' : '+'} (${cTex(c, d)})`)}. Write it as a + bi.`,
        answer: ans(re, im),
        hints: ['Combine real parts with real parts and imaginary parts with imaginary parts.'],
        steps: [t(`(${a} ${sub ? '-' : '+'} ${p(c)}) + (${b} ${sub ? '-' : '+'} ${p(d)})i = ${cTex(re, im)}`)],
        placeholder: 'e.g. 3 - 2i',
      };
    }
    if (level <= 4) {
      const re = a * c - b * d, im = a * d + b * c;
      return {
        prompt: `Multiply: ${t(`(${cTex(a, b)})(${cTex(c, d)})`)}. Write it as a + bi.`,
        answer: ans(re, im),
        hints: ['FOIL, just like binomials.', 'Then replace i² with −1 and combine.'],
        steps: [t(`${a * c} ${sgnS(a * d)}i ${sgnS(b * c)}i ${sgnS(b * d)}i^2`), t(`= ${a * c} ${sgnS(a * d + b * c)}i ${sgnS(-b * d)}`), t(`= ${cTex(re, im)}`)],
        placeholder: 'e.g. 7 + 22i',
      };
    }
    // solve (x - h)^2 = -n^2: x = h ± ni
    const n = r.int(1, 9);
    const h = r.int(-5, 5);
    const f = (hh: number, nn: number) => `x = ${hh === 0 ? '' : hh} \\pm ${nn === 1 ? '' : nn}i`;
    const correct = f(h, n);
    const wrong = [f(-h, n), f(h, n * n), `x = ${h === 0 ? '' : h} \\pm ${n}`, `x = ${h + n} \\text{ or } x = ${h - n}`];
    return {
      prompt: `Solve ${t(`${h === 0 ? 'x' : `(${polyTex([[1, 'x'], [-h, '']])})`}^2 = -${n * n}`)}.`,
      answer: mc(r, correct, wrong),
      hints: ['Take the square root of both sides: √(−n²) = ±ni.'],
      steps: [t(`${h === 0 ? 'x' : polyTex([[1, 'x'], [-h, '']])} = \\pm\\sqrt{-${n * n}} = \\pm ${n === 1 ? '' : n}i`), t(correct)],
    };
  },
};

function sgnS(v: number) {
  return v < 0 ? `- ${Math.abs(v)}` : `+ ${v}`;
}

export const highSchoolSkills = [midpointDistance, polygonAngles, similarTriangles, specialRight, arcsSectors, surfaceVolume, trigRatios, trigSolve, unitCircle, composition, inverseFn, logarithms, rationalExponents, complexNumbers];
void Q;

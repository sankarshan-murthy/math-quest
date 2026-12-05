import { Skill, Grade } from './types';
import { grade6Skills } from './grade6';
import { grade7Skills } from './grade7';
import { grade8Skills } from './grade8';
import { algebra1Skills } from './algebra1';
import { highSchoolSkills } from './highschool';
import { geometry82Skills } from './geometry82';

export const ALL_SKILLS: Skill[] = [...grade6Skills, ...grade7Skills, ...grade8Skills, ...algebra1Skills, ...geometry82Skills, ...highSchoolSkills];
export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(ALL_SKILLS.map((s) => [s.id, s]));

export type Track = '7.2' | '8.2';

export const TRACKS: Record<Track, { label: string; blurb: string; core: Grade[]; stretch: Grade[]; review: Grade[] }> = {
  '7.2': {
    label: 'Math 7.2 (accelerated 7th grade)',
    blurb: 'All of 7th grade math plus the first half of 8th grade, with 6th grade review.',
    core: ['7'],
    stretch: ['8'],
    review: ['6'],
  },
  '8.2': {
    label: 'Math 8.2 Advanced (Graham, Algebra 1 level)',
    blurb: 'The Graham 8.2 course: linear and exponential functions, quadratics, and geometry (congruence, similarity and trig, 3-D shapes, coordinates, circles). The unit circle is a stretch goal; Pre-Calc is in the Challenge zone.',
    core: ['8', 'A1', 'G'],
    stretch: ['T'],
    review: ['6', '7'],
  },
};

export type Role = 'core' | 'stretch' | 'review' | 'challenge';

export function roleFor(track: Track, s: Skill): Role {
  const t = TRACKS[track];
  if (t.core.includes(s.grade)) return 'core';
  if (t.stretch.includes(s.grade)) return 'stretch';
  if (t.review.includes(s.grade)) return 'review';
  return 'challenge';
}

export interface Unit {
  name: string;
  /** Plain-words subtitle under the fun world name */
  sub: string;
  emoji: string;
  color: string;
  skills: Skill[];
}

const UNIT_STYLE: Record<string, { emoji: string; color: string; sub?: string }> = {
  'Basecamp: Grade 6 Review': { emoji: '🏕️', color: '#38bdf8' },
  'Number Ninjas: Rational Numbers': { emoji: '🥷', color: '#a78bfa' },
  'Ratio Rapids: Proportions & Percents': { emoji: '🌊', color: '#22d3ee' },
  'Expression Engine: Expressions & Equations': { emoji: '⚙️', color: '#f59e0b', sub: 'Expressions, Equations & Inequalities' },
  'Shape Shop: Geometry': { emoji: '📐', color: '#34d399', sub: 'Angles, Circles, Area & Volume' },
  'Chance Canyon: Probability & Statistics': { emoji: '🎲', color: '#f472b6' },
  'Power Plant: Exponents & Roots': { emoji: '⚡', color: '#facc15' },
  'Line Lab: Linear Equations & Functions': { emoji: '📈', color: '#60a5fa' },
  'Transform Tower: Geometry': { emoji: '🗼', color: '#4ade80', sub: 'Transformations, Angles, Pythagorean Theorem & Volume' },
  'Polynomial Peak: Polynomials & Factoring': { emoji: '🏔️', color: '#fb923c' },
  'Quadratic Quest: Quadratics & Radicals': { emoji: '🚀', color: '#e879f9' },
  'Function Forest: Exponentials, Sequences & More': { emoji: '🌲', color: '#2dd4bf' },
  'Congruence Castle: Congruence, Proofs & Constructions': { emoji: '🏰', color: '#818cf8' },
  'Similarity Springs: Similarity, Proofs & Trig': { emoji: '♨️', color: '#14b8a6' },
  'Solid City: 3-D Shapes & Volume': { emoji: '🏙️', color: '#a3e635' },
  'Coordinate Cove: Algebra Meets Geometry': { emoji: '🏝️', color: '#06b6d4' },
  'Circle Circus: Circles': { emoji: '🎪', color: '#f43f5e' },
  'Trig Temple: Trigonometry': { emoji: '🏛️', color: '#f97316' },
  'Summit: Algebra 2 & Pre-Calculus': { emoji: '🗻', color: '#ef4444' },
};

export function unitsFor(track: Track): Unit[] {
  const order = (s: Skill) => {
    const r = roleFor(track, s);
    return r === 'core' ? 0 : r === 'stretch' ? 1 : r === 'review' ? 2 : 3;
  };
  const byUnit = new Map<string, Skill[]>();
  for (const s of ALL_SKILLS.slice().sort((a, b) => order(a) - order(b))) {
    if (!byUnit.has(s.unit)) byUnit.set(s.unit, []);
    byUnit.get(s.unit)!.push(s);
  }
  return [...byUnit.entries()].map(([name, skills]) => {
    const st = UNIT_STYLE[name] || { emoji: '⭐', color: '#94a3b8' };
    return { name, skills, emoji: st.emoji, color: st.color, sub: st.sub ?? (name.split(':')[1] ?? '').trim() };
  });
}

/** Extra words kids might search for, beyond each skill's name and world. */
export const KEYWORDS: Record<string, string> = {
  'g6-unit-rate': 'ratio per price',
  'g6-frac-div': 'fractions divide',
  'g6-gcf-lcm': 'factors multiples greatest common least common',
  'g6-order-ops': 'pemdas exponents powers',
  'g6-evaluate': 'substitute plug in variables',
  'g7-add-sub': 'integers negatives fractions decimals add subtract',
  'g7-mul-div': 'integers negatives fractions decimals multiply divide',
  'g7-number-line': 'compare order fractions',
  'g7-proportional': 'proportion ratio constant of proportionality unit rate',
  'g7-percent': 'percent tax tip discount markup sale',
  'g7-interest': 'percent money bank',
  'g7-scale': 'ratio map proportion',
  'g7-like-terms': 'combine like terms distribute distributive',
  'g7-two-step-eq': 'solve equations',
  'g7-two-step-ineq': 'inequality inequalities greater less solve graph number line',
  'g7-angles': 'angles supplementary complementary vertical',
  'g7-circles': 'pi radius diameter',
  'g7-area-volume': 'area surface area volume prism',
  'g7-probability': 'chance odds',
  'g7-stats': 'statistics average mean median mode range data',
  'g8-exponents': 'powers exponent rules negative exponents',
  'g8-sci-notation': 'scientific notation powers of ten',
  'g8-roots': 'square root cube root',
  'g8-irrational': 'irrational rational real numbers',
  'g8-multistep-eq': 'solve equations distribute variables both sides',
  'g8-slope': 'rise run rate of change graph',
  'g8-graph-line': 'graph lines slope intercept plot',
  'g8-write-line': 'equation of a line slope intercept y = mx + b',
  'g8-functions': 'function table input output',
  'g8-systems': 'system two equations substitution elimination',
  'g8-transformations': 'translate reflect rotate dilate translation reflection rotation dilation',
  'g8-triangle-angles': 'angles triangle parallel lines transversal',
  'g8-pythagorean': 'pythagorean theorem right triangle hypotenuse',
  'g8-volume': 'cylinder cone sphere',
  'a1-quad-solve': 'quadratic equations factoring zeros roots',
  'a1-quad-formula': 'quadratic formula discriminant',
  'a1-vertex': 'parabola vertex axis of symmetry graph quadratic',
  'a1-radicals': 'square roots simplify',
  'a1-exponential': 'growth decay',
  'a1-literal': 'formulas solve for a variable',
  'a1-abs-value': 'absolute value equations',
  'a1-linear-models': 'word problems',
  'hs-midpoint-distance': 'midpoint distance coordinate',
  'hs-coord-geometry': 'partition divide a segment ratio slope',
  'g-partition': 'divide line segment partition ratio midpoint split',
  'hs-trig-ratios': 'sine cosine tangent sin cos tan',
  'hs-logs': 'logarithms log',
};

/** Skills whose name, world or keywords contain every word of the query. */
export function searchSkills(query: string, pool: Skill[] = ALL_SKILLS): Skill[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return [];
  return pool.filter((s) => {
    const hay = `${s.name} ${s.unit} ${KEYWORDS[s.id] ?? ''}`.toLowerCase();
    // "inequalities" should find "inequality": long words also match on their first 6 letters
    return words.every((w) => hay.includes(w) || (w.length > 6 && hay.includes(w.slice(0, 6))));
  });
}

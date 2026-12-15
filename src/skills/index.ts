import { Skill, Grade } from './types';
import { grade6Skills } from './grade6';
import { grade6MoreSkills } from './grade6more';
import { grade7Skills } from './grade7';
import { grade8Skills } from './grade8';
import { algebra1Skills } from './algebra1';
import { highSchoolSkills } from './highschool';
import { geometry82Skills } from './geometry82';

export const ALL_SKILLS: Skill[] = [...grade6Skills, ...grade6MoreSkills, ...grade7Skills, ...grade8Skills, ...algebra1Skills, ...geometry82Skills, ...highSchoolSkills];
export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(ALL_SKILLS.map((s) => [s.id, s]));

/** Mountain View Whisman School District middle school math courses, plus
 *  "Above & Beyond" for high school math. See docs/MVWSD-levels.md for the
 *  district sources behind each mapping. */
export type Track = '6.1' | '6.2' | '7.0' | '7.1' | '7.2' | '8.0' | '8.1' | '8.2' | 'AB';
export const TRACK_ORDER: Track[] = ['6.1', '6.2', '7.0', '7.1', '7.2', '8.0', '8.1', '8.2', 'AB'];

/** A course lists grades ('7') or single skill ids ('g8-slope'). A skill id
 *  wins over its grade, so part of a grade can sit in a different group. */
type Sel = Grade | string;

export interface TrackInfo {
  /** Short name on buttons: "Math 7.1", "Above & Beyond" */
  name: string;
  label: string;
  blurb: string;
  /** Where this course leads next, from the district's placement letters */
  next: string;
  core: Sel[];
  stretch: Sel[];
  review: Sel[];
}

// Eureka Math Grade 8 Modules 2 (congruence: transformations, angle facts) and
// 3 (similarity, incl. the Pythagorean theorem proof) are taught in 7.1.
const G8_M2_M3 = ['g8-transformations', 'g8-triangle-angles', 'g8-pythagorean'];
// Eureka Algebra I Modules 1 to 3 (expressions and polynomials, equations and
// inequalities, linear and exponential functions) are taught in 7.2.
const A1_M1_M3 = ['a1-poly-add-sub', 'a1-poly-mul', 'a1-literal', 'a1-linear-models', 'a1-exponential', 'a1-sequences'];
// Eureka Grade 7 Modules 1 (ratios and proportional relationships) and 2
// (rational numbers): the "some 7th grade content" in Math 6.1. (Percent is Module 4.)
const G7_M1_M2 = ['g7-add-sub', 'g7-mul-div', 'g7-number-line', 'g7-proportional', 'g7-scale'];

export const TRACKS: Record<Track, TrackInfo> = {
  '6.1': {
    name: 'Math 6.1',
    label: 'Accelerated 6th grade',
    blurb: 'All of 6th grade math, with a first look at 7th grade ratios and rational numbers.',
    next: 'Leads to 7.1, and to Algebra 1 by the end of 8th grade.',
    core: ['6'],
    stretch: G7_M1_M2,
    review: [],
  },
  '6.2': {
    name: 'Math 6.2',
    label: 'Advanced 6th grade',
    blurb: 'All of 6th and 7th grade math in one year.',
    next: 'Leads to 7.2, and to Geometry by the end of 8th grade.',
    core: ['6', '7'],
    stretch: [],
    review: [],
  },
  '7.0': {
    name: 'Math 7',
    label: '7th grade',
    blurb: 'All of 7th grade math, with 6th grade review.',
    next: 'Leads to Math 8, then Algebra 1 in 9th grade.',
    core: ['7'],
    stretch: [],
    review: ['6'],
  },
  '7.1': {
    name: 'Math 7.1',
    label: 'Accelerated 7th grade',
    blurb: 'All of 7th grade plus half of 8th grade: transformations, angle facts and the Pythagorean theorem.',
    next: 'Leads to 8.1, and to Algebra 1 by the end of 8th grade.',
    core: ['7', ...G8_M2_M3],
    stretch: [],
    review: ['6'],
  },
  '7.2': {
    name: 'Math 7.2',
    label: 'Advanced 7th grade',
    blurb: 'All of 8th grade plus the first half of Algebra 1: polynomials, equations, and linear and exponential functions.',
    next: 'Leads to 8.2, and to Algebra 2 in 9th grade.',
    core: ['8', ...A1_M1_M3],
    stretch: [],
    review: ['7', '6'],
  },
  '8.0': {
    name: 'Math 8',
    label: '8th grade',
    blurb: 'All of 8th grade math, with 7th grade review.',
    next: 'Leads to Algebra 1 in 9th grade.',
    core: ['8'],
    stretch: [],
    review: ['7', '6'],
  },
  '8.1': {
    name: 'Math 8.1',
    label: 'Accelerated 8th grade (Algebra 1)',
    blurb: 'The rest of 8th grade (exponents, roots, linear equations and functions, volume) and all of Algebra 1.',
    next: 'Leads to Geometry in 9th grade.',
    core: ['8', 'A1'],
    stretch: [],
    review: [...G8_M2_M3, '7', '6'],
  },
  '8.2': {
    name: 'Math 8.2',
    label: 'Advanced 8th grade (Algebra 1 and Geometry)',
    blurb: 'Finishes Algebra 1 (quadratics and modeling) and covers Geometry: congruence, similarity and trig, 3-D shapes, coordinates and circles. The unit circle is a stretch goal.',
    next: 'Leads to Algebra 2 in 9th grade, on track for AP Calculus BC in 11th.',
    core: ['8', 'A1', 'G'],
    stretch: ['T'],
    review: ['6', '7'],
  },
  AB: {
    name: 'Above & Beyond',
    label: 'High school math',
    blurb: 'Algebra 1, Geometry, Algebra 2, trigonometry and pre-calculus, with 8th grade review.',
    next: 'For students who have finished middle school math, or want to go further.',
    core: ['A1', 'G', 'T', 'P'],
    stretch: [],
    review: ['8'],
  },
};

/** Old saved profiles and unknown values still open. */
export const trackName = (t: Track | null | undefined) => (t && TRACKS[t] ? TRACKS[t].name : 'Math');

export type Role = 'core' | 'stretch' | 'review' | 'challenge';

export function roleFor(track: Track, s: Skill): Role {
  const t = TRACKS[track] ?? TRACKS['7.2'];
  const groups: [Role, Sel[]][] = [['core', t.core], ['stretch', t.stretch], ['review', t.review]];
  for (const [role, sel] of groups) if (sel.includes(s.id)) return role;
  for (const [role, sel] of groups) if (sel.includes(s.grade)) return role;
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
  'Ratio Rodeo: Ratios, Rates & Percents': { emoji: '🤠', color: '#38bdf8' },
  'Fraction Falls: Fractions, Decimals & Factors': { emoji: '💧', color: '#60a5fa' },
  'Negative Nebula: Integers & the Coordinate Plane': { emoji: '🌌', color: '#c084fc' },
  'Variable Village: Expressions & Equations': { emoji: '🏘️', color: '#fbbf24' },
  'Area Arcade: Area, Surface Area & Volume': { emoji: '🕹️', color: '#34d399' },
  'Data Dock: Statistics': { emoji: '⚓', color: '#f472b6' },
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
  'g6-ratios': 'ratio table equivalent ratios proportion',
  'g6-percent': 'percent percentage tax',
  'g6-decimals': 'decimals add subtract multiply divide',
  'g6-integers': 'negative numbers opposite absolute value compare',
  'g6-coord': 'coordinate plane plot points quadrant graph reflect',
  'g6-equiv-expr': 'write expressions distributive property factor equivalent',
  'g6-one-step': 'solve equations inequality inequalities',
  'g6-area': 'area triangle parallelogram trapezoid polygon',
  'g6-volume': 'volume surface area prism cube net',
  'g6-stats': 'statistics mean median interquartile range iqr data',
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

/** Worlds whose name or subtitle match, or that hold a matching skill.
 *  An empty query lists every world. */
export function searchWorlds(query: string, units: Unit[]): Unit[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return units;
  const hits = new Set(searchSkills(query).map((s) => s.id));
  return units.filter((u) => {
    const hay = `${u.name} ${u.sub}`.toLowerCase();
    return words.every((w) => hay.includes(w) || (w.length > 6 && hay.includes(w.slice(0, 6)))) || u.skills.some((s) => hits.has(s.id));
  });
}

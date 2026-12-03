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
  emoji: string;
  color: string;
  skills: Skill[];
}

const UNIT_STYLE: Record<string, { emoji: string; color: string }> = {
  'Basecamp: Grade 6 Review': { emoji: '🏕️', color: '#38bdf8' },
  'Number Ninjas: Rational Numbers': { emoji: '🥷', color: '#a78bfa' },
  'Ratio Rapids: Proportions & Percents': { emoji: '🌊', color: '#22d3ee' },
  'Expression Engine: Expressions & Equations': { emoji: '⚙️', color: '#f59e0b' },
  'Shape Shop: Geometry': { emoji: '📐', color: '#34d399' },
  'Chance Canyon: Probability & Statistics': { emoji: '🎲', color: '#f472b6' },
  'Power Plant: Exponents & Roots': { emoji: '⚡', color: '#facc15' },
  'Line Lab: Linear Equations & Functions': { emoji: '📈', color: '#60a5fa' },
  'Transform Tower: Geometry': { emoji: '🗼', color: '#4ade80' },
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
  return [...byUnit.entries()].map(([name, skills]) => ({ name, skills, ...(UNIT_STYLE[name] || { emoji: '⭐', color: '#94a3b8' }) }));
}

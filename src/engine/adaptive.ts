// Adaptive engine: per-skill level (1-5) that moves with performance, XP, and
// the picker that chooses what to practice next in Quick Mix.
import { ALL_SKILLS, roleFor, Track, SKILL_BY_ID } from '../skills';
import { Skill } from '../skills/types';
import { Rng } from '../skills/util';

export interface SkillState {
  level: number; // 1..5, always floor(rating) capped at 5
  rating?: number; // continuous difficulty 1.0 .. 6.0 (6 = beat level 5)
  streak: number; // consecutive correct (for display)
  misses: number; // consecutive misses
  attempts: number;
  correct: number;
  mastered: boolean;
  lastSeen: number;
  recent: boolean[]; // last 10 results
  assist?: boolean; // open a hint on the next question
}

export const newSkillState = (level = 1): SkillState => ({ level, rating: level, streak: 0, misses: 0, attempts: 0, correct: 0, mastered: false, lastSeen: 0, recent: [] });

export const PLACEMENT = 3; // first N attempts move a whole level at a time
/**
 * Step sizes. A right answer moves the rating up by UP (more if fast), a final
 * wrong answer moves it down by DOWN. The rating settles where
 * success * UP = (1 - success) * DOWN, i.e. about 75% correct: hard enough to be
 * a challenge, easy enough to stay fun.
 */
export const UP = 0.34;
export const UP_FAST = 0.5;
export const UP_HINT = 0.1;
export const UP_RETRY = 0.15;
export const DOWN = 1.0;
export const MAX_RATING = 6;

export interface Outcome {
  ok: boolean;
  usedHint: boolean;
  firstTry: boolean;
  fast?: boolean;
  /** chance a blind guess was right (multiple choice); a lucky guess shouldn't level you up */
  guess?: number;
}

export interface Change {
  levelUp: boolean;
  levelDown: boolean;
  newlyMastered: boolean;
  xp: number;
}

export function ratingOf(s: SkillState): number {
  return s.rating ?? s.level + Math.min(s.streak, 2) * UP;
}

/** Apply one answered question to a skill's state. Pure: returns new state. */
export function applyResult(s0: SkillState, o: Outcome, now = Date.now()): { s: SkillState; change: Change } {
  const before = ratingOf(s0);
  const s: SkillState = { ...s0, recent: [...s0.recent, o.ok].slice(-10), lastSeen: now, attempts: s0.attempts + 1, assist: false };
  const change: Change = { levelUp: false, levelDown: false, newlyMastered: false, xp: 0 };
  const placing = s0.attempts < PLACEMENT;
  let r = before;
  if (o.ok) {
    s.correct++;
    s.misses = 0;
    s.streak = s0.streak + 1;
    change.xp = 10 + 5 * (s0.level - 1) + (o.firstTry ? 5 : 0) - (o.usedHint ? 5 : 0) + (o.fast ? 5 : 0);
    const g = Math.min(1, o.guess ?? 0);
    // placement jumps a whole level only when guessing was unlikely (4+ options or typed)
    if (placing && o.firstTry && !o.usedHint && g <= 0.25) r = Math.floor(r) + 1;
    else r += (o.usedHint ? UP_HINT : !o.firstTry ? UP_RETRY : o.fast ? UP_FAST : UP) * (1 - g);
  } else {
    s.streak = 0;
    s.misses = s0.misses + 1;
    change.xp = 2; // effort counts
    r -= placing ? 0.5 : DOWN;
    if (s.misses >= 2) {
      s.assist = true;
      s.misses = 0;
    }
  }
  r = Math.max(1, Math.min(MAX_RATING, Math.round(r * 1000) / 1000));
  s.rating = r;
  s.level = Math.min(5, Math.floor(r));
  if (s.level > s0.level) change.levelUp = true;
  if (s.level < s0.level) change.levelDown = true;
  if (r >= MAX_RATING && !s0.mastered) {
    s.mastered = true;
    change.newlyMastered = true;
    change.xp += 50;
  }
  change.xp = Math.max(change.xp, 1);
  return { s, change };
}

/** Progress (0..1) toward the next level, for the little bar on each question. */
export function levelProgress(s?: SkillState): number {
  if (!s) return 0;
  const r = ratingOf(s);
  return Math.max(0, Math.min(1, r - Math.floor(r)));
}

/** 0..100 progress for rings and the parent view. */
export function masteryPct(s?: SkillState): number {
  if (!s) return 0;
  if (s.mastered) return 100;
  return Math.min(99, Math.round(((ratingOf(s) - 1) / (MAX_RATING - 1)) * 100));
}

export function startLevel(track: Track, skill: Skill): number {
  const role = roleFor(track, skill);
  return role === 'review' ? 2 : 1;
}

/** Choose the next skill for Quick Mix: weak skills first, plus spaced review. */
export function pickSkill(
  track: Track,
  states: Record<string, SkillState>,
  skipped: string[],
  r: Rng,
  avoid?: string,
  now = Date.now(),
  only?: string[],
  /** skills from worlds the player added: they join Quick Mix even beyond the class */
  added: string[] = [],
): Skill {
  // Challenge skills (beyond the student's class) only appear when chosen from the map or in Test Prep.
  let pool = only
    ? ALL_SKILLS.filter((s) => only.includes(s.id) && s.id !== avoid)
    : ALL_SKILLS.filter((s) => !skipped.includes(s.id) && s.id !== avoid && (roleFor(track, s) !== 'challenge' || added.includes(s.id)));
  if (!pool.length) pool = ALL_SKILLS.filter((s) => only?.includes(s.id) ?? true);
  const DAY = 86400000;
  const weights = pool.map((s) => {
    const st = states[s.id];
    const role = roleFor(track, s);
    let w = role === 'core' ? 3 : role === 'stretch' || added.includes(s.id) ? 1.2 : role === 'review' ? 0.8 : 0.25;
    if (!st || st.attempts === 0) return w * 1.3; // new things are interesting
    const acc = st.recent.length ? st.recent.filter(Boolean).length / st.recent.length : 0.5;
    w *= 1 + (1 - acc) * 1.5; // weak spots come up more
    if (st.mastered) {
      const days = (now - st.lastSeen) / DAY;
      w *= days > 7 ? 1.2 : days > 3 ? 0.6 : 0.2; // spaced review
    }
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r.next() * total;
  for (let i = 0; i < pool.length; i++) {
    x -= weights[i];
    if (x <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** Player level from total XP: level n needs 100 * n(n+1)/2 XP in total. */
export function playerLevel(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let base = 0;
  for (;;) {
    const need = 100 * level;
    if (xp < base + need) return { level, into: xp - base, need };
    base += need;
    level++;
  }
}

export function skillName(id: string) {
  return SKILL_BY_ID[id]?.name ?? id;
}

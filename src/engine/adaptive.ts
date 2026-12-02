// Adaptive engine: per-skill level (1-5) that moves with performance, XP, and
// the picker that chooses what to practice next in Quick Mix.
import { ALL_SKILLS, roleFor, Track, SKILL_BY_ID } from '../skills';
import { Skill } from '../skills/types';
import { Rng } from '../skills/util';

export interface SkillState {
  level: number; // 1..5
  streak: number; // consecutive correct at this level
  misses: number; // consecutive misses
  attempts: number;
  correct: number;
  mastered: boolean;
  lastSeen: number;
  recent: boolean[]; // last 10 results
  assist?: boolean; // show a worked example on the next question
}

export const newSkillState = (level = 1): SkillState => ({ level, streak: 0, misses: 0, attempts: 0, correct: 0, mastered: false, lastSeen: 0, recent: [] });

export const UP_AFTER = 3; // correct in a row to level up
export const DOWN_AFTER = 2; // misses in a row to level down
export const PLACEMENT = 3; // first N attempts move faster

export interface Outcome {
  ok: boolean;
  usedHint: boolean;
  firstTry: boolean;
}

export interface Change {
  levelUp: boolean;
  levelDown: boolean;
  newlyMastered: boolean;
  xp: number;
}

/** Apply one answered question to a skill's state. Pure: returns new state. */
export function applyResult(s0: SkillState, o: Outcome, now = Date.now()): { s: SkillState; change: Change } {
  const s: SkillState = { ...s0, recent: [...s0.recent, o.ok].slice(-10), lastSeen: now, attempts: s0.attempts + 1, assist: false };
  const change: Change = { levelUp: false, levelDown: false, newlyMastered: false, xp: 0 };
  const placing = s0.attempts < PLACEMENT;
  if (o.ok) {
    s.correct++;
    s.misses = 0;
    change.xp = 10 + 5 * (s.level - 1) + (o.firstTry ? 5 : 0) - (o.usedHint ? 5 : 0);
    if (placing && !o.usedHint && o.firstTry && s.level < 5) {
      s.level++;
      s.streak = 0;
      change.levelUp = true;
    } else if (!o.usedHint) {
      s.streak++;
      if (s.streak >= UP_AFTER) {
        if (s.level < 5) {
          s.level++;
          change.levelUp = true;
        } else if (!s.mastered) {
          s.mastered = true;
          change.newlyMastered = true;
          change.xp += 50;
        }
        s.streak = 0;
      }
    }
  } else {
    s.streak = 0;
    s.misses++;
    change.xp = 2; // effort counts
    if (s.misses >= DOWN_AFTER) {
      if (s.level > 1) {
        s.level--;
        change.levelDown = true;
      }
      s.misses = 0;
      s.assist = true;
    }
  }
  change.xp = Math.max(change.xp, 1);
  return { s, change };
}

/** 0..100 progress for rings and the parent view. */
export function masteryPct(s?: SkillState): number {
  if (!s) return 0;
  if (s.mastered) return 100;
  return Math.min(99, Math.round(((s.level - 1) * UP_AFTER + s.streak) * (100 / (5 * UP_AFTER))));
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
): Skill {
  // Challenge skills (beyond the student's class) only appear when chosen from the map.
  const pool = ALL_SKILLS.filter((s) => !skipped.includes(s.id) && s.id !== avoid && roleFor(track, s) !== 'challenge');
  const DAY = 86400000;
  const weights = pool.map((s) => {
    const st = states[s.id];
    const role = roleFor(track, s);
    let w = role === 'core' ? 3 : role === 'stretch' ? 1.2 : role === 'review' ? 0.8 : 0.25;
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

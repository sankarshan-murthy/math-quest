// Goals and "you vs you": a daily goal for showing up (minutes practiced) and a
// weekly goal for growing (skills leveled up or mastered). Comparisons are only
// ever against the player's own past.
import { Profile, today } from './store';

const DAY = 86400000;

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Monday of the week that holds `d` (local time). */
export function weekStart(d = new Date()): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const back = (x.getDay() + 6) % 7; // Monday = 0
  return addDays(x, -back);
}

/** Average seconds per question, to estimate days from before minutes were kept per day. */
function avgSecs(p: Profile): number {
  const q = Object.values(p.days).reduce((a, b) => a + b, 0);
  return q ? Math.min(90, Math.max(15, p.seconds / q)) : 30;
}

/** Seconds practiced on a day (YYYY-MM-DD). */
export function secsOn(p: Profile, day: string): number {
  const s = p.daySecs?.[day];
  if (s !== undefined) return s;
  return Math.round((p.days[day] || 0) * avgSecs(p));
}

export const minutesOn = (p: Profile, day: string) => Math.floor(secsOn(p, day) / 60);
export const goalMet = (p: Profile, day: string) => secsOn(p, day) >= (p.dailyMinutes || 10) * 60;

/** Days in a row the daily goal was met, ending today (or yesterday, if today isn't done yet). */
export function goalStreak(p: Profile, now = new Date()): number {
  let d = new Date(now);
  if (!goalMet(p, today(d))) d = addDays(d, -1);
  let n = 0;
  while (goalMet(p, today(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Longest run of days with the daily goal met. */
export function bestGoalStreak(p: Profile): number {
  const days = Object.keys({ ...p.days, ...(p.daySecs ?? {}) }).filter((d) => goalMet(p, d)).sort();
  let best = 0, run = 0, prev = '';
  for (const d of days) {
    run = prev && today(addDays(new Date(prev + 'T12:00:00'), 1)) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Skills that went up a level between two practice sessions, from the attempt log
 *  (covers the time before level-ups were saved per day). */
function logGains(p: Profile): Record<string, Set<string>> {
  const out: Record<string, Set<string>> = {};
  const last: Record<string, number> = {};
  for (const a of p.log) {
    const prev = last[a.skill];
    if (prev !== undefined && a.level > prev) (out[today(new Date(a.ts))] ??= new Set()).add(a.skill);
    last[a.skill] = a.level;
  }
  return out;
}

/** Skills leveled up or mastered from `from` (inclusive) for `days` days. */
export function gainsIn(p: Profile, from: Date, days: number): string[] {
  const lg = logGains(p);
  const ids = new Set<string>();
  for (let i = 0; i < days; i++) {
    const d = today(addDays(from, i));
    for (const id of p.gains?.[d] ?? []) ids.add(id);
    for (const id of lg[d] ?? []) ids.add(id);
  }
  return [...ids];
}

export interface Span {
  minutes: number;
  questions: number;
  daysMet: number;
  skills: number;
  /** % right, or null with too few answers to say */
  accuracy: number | null;
}

export function span(p: Profile, from: Date, days: number): Span {
  let secs = 0, questions = 0, daysMet = 0;
  for (let i = 0; i < days; i++) {
    const d = today(addDays(from, i));
    secs += secsOn(p, d);
    questions += p.days[d] || 0;
    if (goalMet(p, d)) daysMet++;
  }
  const start = from.getTime(), end = addDays(from, days).getTime();
  const tries = p.log.filter((a) => a.ts >= start && a.ts < end);
  return {
    minutes: Math.round(secs / 60),
    questions,
    daysMet,
    skills: gainsIn(p, from, days).length,
    accuracy: tries.length >= 5 ? Math.round((100 * tries.filter((a) => a.ok).length) / tries.length) : null,
  };
}

/** This week so far against the same days of last week, so it's a fair race. */
export function youVsYou(p: Profile, now = new Date()) {
  const mon = weekStart(now);
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - mon.getTime()) / DAY) + 1;
  return { days, now: span(p, mon, days), then: span(p, addDays(mon, -7), days) };
}

/** Personal bests to beat. */
export function bests(p: Profile) {
  const all = Object.keys({ ...p.days, ...(p.daySecs ?? {}) });
  const bestDay = all.reduce((m, d) => Math.max(m, minutesOn(p, d)), 0);
  // best full week of minutes, over the weeks that have any practice
  const weeks = new Set(all.map((d) => today(weekStart(new Date(d + 'T12:00:00')))));
  let bestWeek = 0;
  for (const w of weeks) bestWeek = Math.max(bestWeek, span(p, new Date(w + 'T00:00:00'), 7).minutes);
  return { bestDay, bestWeek, bestStreak: bestGoalStreak(p), bestCombo: p.bestCombo };
}

export const weeklyDone = (p: Profile, now = new Date()) => gainsIn(p, weekStart(now), 7).length >= (p.weeklyGoal || 3);

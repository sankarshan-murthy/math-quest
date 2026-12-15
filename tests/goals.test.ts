import { describe, it, expect } from 'vitest';
import { goalStreak, gainsIn, weekStart, youVsYou, bests, addDays, weeklyDone, secsOn } from '../src/goals';
import { Profile, today, upgrade } from '../src/store';

const P = (over: Partial<Profile>): Profile => upgrade({ id: 'k', name: 'K', avatar: '🦊', color: '#f00', track: '7.2', xp: 0, skills: {}, skipped: [], log: [], days: {}, badges: [], bestCombo: 0, seconds: 0, fastCount: 0, focus: null, updatedAt: 0, ...over } as Profile);
// Wednesday 2026-12-16, noon
const WED = new Date(2026, 11, 16, 12);
const d = (n: number) => today(addDays(WED, n));

describe('goals', () => {
  it('weeks start on Monday', () => {
    expect(today(weekStart(WED))).toBe('2026-12-14');
    expect(today(weekStart(new Date(2026, 11, 20, 9)))).toBe('2026-12-14'); // Sunday
  });
  it('the daily goal is time, and the streak counts days it was met', () => {
    const p = P({ dailyMinutes: 10, daySecs: { [d(0)]: 700, [d(-1)]: 601, [d(-2)]: 599, [d(-3)]: 900 } });
    expect(goalStreak(p, WED)).toBe(2);
    // today not done yet: the streak still counts through yesterday
    const q = P({ dailyMinutes: 10, daySecs: { [d(0)]: 60, [d(-1)]: 900 } });
    expect(goalStreak(q, WED)).toBe(1);
  });
  it('old days without saved minutes are estimated from questions', () => {
    const p = P({ seconds: 3000, days: { [d(-9)]: 50, [d(-8)]: 50 } }); // 30 s a question
    expect(secsOn(p, d(-9))).toBe(1500);
  });
  it('weekly goal counts skills leveled up or mastered since Monday, also from the log', () => {
    const mon = weekStart(WED);
    const p = P({
      weeklyGoal: 2,
      gains: { [d(-1)]: ['g8-slope'], [d(-7)]: ['g8-roots'] },
      log: [
        { skill: 'g8-systems', level: 1, ok: true, ts: addDays(mon, 0).getTime() + 1000 },
        { skill: 'g8-systems', level: 2, ok: true, ts: addDays(mon, 0).getTime() + 2000 },
      ],
    });
    expect(gainsIn(p, mon, 7).sort()).toEqual(['g8-slope', 'g8-systems']);
    expect(weeklyDone(p, WED)).toBe(true);
  });
  it('you vs you compares the same days of last week', () => {
    const p = P({ daySecs: { [d(0)]: 600, [d(-1)]: 600, [d(-7)]: 300, [d(-12)]: 6000 }, days: { [d(0)]: 10, [d(-7)]: 4 } });
    const v = youVsYou(p, WED);
    expect(v.days).toBe(3);
    expect(v.now.minutes).toBe(20);
    // only last Monday to Wednesday counts, not the Friday before it
    expect(v.then.minutes).toBe(5);
    expect(bests(p).bestDay).toBe(100);
  });
});

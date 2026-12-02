import { mergeStores } from '../src/sync';
import { Store, Profile } from '../src/store';

const base = (over: Partial<Profile>): Profile => ({
  id: 'lola', name: 'Lola', avatar: '🦊', color: '#f00', track: '8.2', xp: 0, skills: {}, skipped: [], log: [], days: {}, badges: [],
  bestCombo: 0, dailyGoal: 15, seconds: 0, fastCount: 0, focus: null, updatedAt: 0, ...over,
});
const st = (profiles: Profile[]): Store => ({ version: 1, sound: true, profiles });
const sk = (level: number, lastSeen: number, attempts: number) => ({ level, rating: level, streak: 0, misses: 0, attempts, correct: attempts, mastered: false, lastSeen, recent: [] });

describe('family sync merge', () => {
  it('keeps work from both devices', () => {
    const laptop = base({ xp: 500, updatedAt: 10, skills: { a: sk(3, 100, 20), b: sk(2, 50, 5) }, log: [{ skill: 'a', level: 3, ok: true, ts: 100 }], days: { '2026-12-01': 10 }, badges: ['first'] });
    const ipad = base({ xp: 300, updatedAt: 20, color: '#0f0', skills: { b: sk(4, 200, 9), c: sk(1, 150, 2) }, log: [{ skill: 'b', level: 4, ok: true, ts: 200 }], days: { '2026-12-01': 4, '2026-12-02': 6 }, badges: ['combo5'] });
    const m = mergeStores(st([laptop]), st([ipad])).profiles[0];
    expect(m.xp).toBe(500);
    expect(m.color).toBe('#0f0'); // settings from the newer copy
    expect(m.skills.a.level).toBe(3);
    expect(m.skills.b.level).toBe(4); // most recently practiced copy wins
    expect(m.skills.c).toBeDefined();
    expect(m.log.map((x) => x.ts)).toEqual([100, 200]);
    expect(m.days).toEqual({ '2026-12-01': 10, '2026-12-02': 6 });
    expect(m.badges.sort()).toEqual(['combo5', 'first']);
  });
  it('a fresh device adopts the family progress', () => {
    const fresh = base({ track: null });
    const fam = base({ xp: 900, updatedAt: 5, skills: { a: sk(5, 10, 40) } });
    const m = mergeStores(st([fresh]), st([fam])).profiles[0];
    expect(m.track).toBe('8.2');
    expect(m.xp).toBe(900);
  });
});

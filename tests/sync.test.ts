import { mergeStores } from '../src/sync';
import { Store, Profile } from '../src/store';

const base = (over: Partial<Profile>): Profile => ({
  id: 'lola', name: 'Lola', avatar: '🦊', color: '#f00', track: '8.2', xp: 0, skills: {}, skipped: [], log: [], days: {}, badges: [],
  bestCombo: 0, dailyGoal: 15, dailyMinutes: 10, weeklyGoal: 3, daySecs: {}, gains: {}, addedWorlds: [], seconds: 0, fastCount: 0, focus: null, updatedAt: 0, ...over,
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
  it('adds up XP earned on different devices without double counting', () => {
    const t = (xp: number) => ({ xp, seconds: xp, fastCount: 0 });
    const a = base({ xp: 143, seconds: 143, tally: { base: t(100), devA: t(43) } });
    const b = base({ xp: 187, seconds: 187, tally: { base: t(100), devB: t(87) } });
    const m = mergeStores(st([a]), st([b])).profiles[0];
    expect(m.xp).toBe(230);
    expect(m.seconds).toBe(230);
    // merging again with either side changes nothing
    expect(mergeStores(st([m]), st([a])).profiles[0].xp).toBe(230);
    expect(mergeStores(st([b]), st([m])).profiles[0].xp).toBe(230);
  });
  it('treats old copies without per-device totals as a shared base', () => {
    const old = base({ xp: 143 });
    const upgraded = base({ xp: 153, tally: { base: { xp: 143, seconds: 0, fastCount: 0 }, devA: { xp: 10, seconds: 0, fastCount: 0 } } });
    expect(mergeStores(st([upgraded]), st([old])).profiles[0].xp).toBe(153);
  });
  it('adds up minutes per day and level-ups from both devices', () => {
    const a = base({ daySecs: { '2026-12-01': 300 }, gains: { '2026-12-01': ['x'] } });
    const b = base({ daySecs: { '2026-12-01': 200, '2026-12-02': 50 }, gains: { '2026-12-01': ['y'] } });
    const m = mergeStores(st([a]), st([b])).profiles[0];
    expect(m.daySecs).toEqual({ '2026-12-01': 300, '2026-12-02': 50 });
    expect(m.gains['2026-12-01'].sort()).toEqual(['x', 'y']);
  });
  it('a removed kid stays removed after syncing, and Guest stays last', () => {
    const guest = base({ id: 'guest', name: 'Guest' });
    const local: Store = { ...st([guest, base({ id: 'k2', name: 'New kid' })]), removed: ['lola'] };
    const remote = st([base({}), base({ id: 'guest', name: 'Guest' })]);
    const m = mergeStores(local, remote);
    expect(m.profiles.map((p) => p.id)).toEqual(['k2', 'guest']);
    expect(m.removed).toEqual(['lola']);
  });
});


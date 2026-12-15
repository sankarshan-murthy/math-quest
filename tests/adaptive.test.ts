import { applyResult, newSkillState, masteryPct, pickSkill, playerLevel } from '../src/engine/adaptive';
import { Rng } from '../src/skills/util';
import { roleFor, SKILL_BY_ID } from '../src/skills';

const ok = { ok: true, usedHint: false, firstTry: true };
const miss = { ok: false, usedHint: false, firstTry: false };

describe('adaptive engine', () => {
  it('places quickly, then needs 3 in a row to level up', () => {
    let s = newSkillState(1);
    for (let i = 0; i < 3; i++) s = applyResult(s, ok).s; // placement: +1 each
    expect(s.level).toBe(4);
    s = applyResult(s, ok).s;
    s = applyResult(s, ok).s;
    expect(s.level).toBe(4);
    s = applyResult(s, ok).s;
    expect(s.level).toBe(5);
  });
  it('a miss drops the rating a full step, and two misses open a hint', () => {
    let s = { ...newSkillState(3), attempts: 10 };
    const r1 = applyResult(s, miss);
    expect(r1.s.level).toBe(2);
    expect(r1.change.levelDown).toBe(true);
    const r2 = applyResult(r1.s, miss);
    expect(r2.s.assist).toBe(true);
  });
  it('fast answers climb faster than slow ones', () => {
    const base = { ...newSkillState(2), attempts: 10 };
    const slow = applyResult(base, ok).s.rating!;
    const fast = applyResult(base, { ...ok, fast: true }).s.rating!;
    expect(fast).toBeGreaterThan(slow);
    expect(applyResult(base, { ...ok, fast: true }).change.xp).toBeGreaterThan(applyResult(base, ok).change.xp);
  });
  it('settles where the student gets about 75% right', () => {
    // simulated student whose chance of success falls as the rating rises past their ability
    for (const ability of [2.2, 3.4, 4.6]) {
      const r = new Rng(42);
      let s = newSkillState(1);
      let right = 0, n = 0;
      for (let i = 0; i < 4000; i++) {
        const rating = s.rating ?? s.level;
        const pOk = 1 / (1 + Math.exp(2.2 * (rating - ability)));
        const okNow = r.next() < pOk;
        s = applyResult(s, okNow ? ok : miss).s;
        if (i > 200) {
          n++;
          right += okNow ? 1 : 0;
        }
      }
      const rate = right / n;
      expect(rate).toBeGreaterThan(0.66);
      expect(rate).toBeLessThan(0.84);
    }
  });
  it('hints do not build the streak', () => {
    let s = { ...newSkillState(2), attempts: 10 };
    for (let i = 0; i < 5; i++) s = applyResult(s, { ok: true, usedHint: true, firstTry: true }).s;
    expect(s.level).toBe(2);
  });
  it('masters after a streak at level 5', () => {
    let s = { ...newSkillState(5), attempts: 10 };
    let mastered = false;
    for (let i = 0; i < 3; i++) {
      const r = applyResult(s, ok);
      s = r.s;
      mastered ||= r.change.newlyMastered;
    }
    expect(mastered).toBe(true);
    expect(masteryPct(s)).toBe(100);
  });
  it('quick mix never picks skipped or challenge skills', () => {
    const r = new Rng(1);
    for (let i = 0; i < 2000; i++) {
      const s = pickSkill('7.2', {}, ['g7-percent'], r);
      expect(s.id).not.toBe('g7-percent');
      expect(roleFor('7.2', s)).not.toBe('challenge');
    }
  });
  it('player levels', () => {
    expect(playerLevel(0).level).toBe(1);
    expect(playerLevel(100).level).toBe(2);
    expect(playerLevel(299).level).toBe(2);
    expect(playerLevel(300).level).toBe(3);
  });
  it('tracks map grades sensibly', () => {
    expect(roleFor('8.2', SKILL_BY_ID['a1-factor-trinomial'])).toBe('core');
    expect(roleFor('7.2', SKILL_BY_ID['a1-factor-trinomial'])).toBe('challenge');
    // MVWSD 7.2 covers all of grade 8 and Algebra 1 modules 1 to 3
    expect(roleFor('7.2', SKILL_BY_ID['g8-slope'])).toBe('core');
  });
  it('worlds added from search join Quick Mix', () => {
    const r = new Rng(2);
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) seen.add(pickSkill('6.1', {}, [], r, undefined, Date.now(), undefined, ['hs-logs']).id);
    expect(seen.has('hs-logs')).toBe(true);
    expect(seen.has('hs-complex')).toBe(false);
  });
});

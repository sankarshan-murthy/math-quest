import { describe, it, expect } from 'vitest';
import { searchSkills, KEYWORDS, SKILL_BY_ID } from '../src/skills';

const ids = (q: string) => searchSkills(q).map((s) => s.id);

describe('skill search', () => {
  it('finds skills by plain words kids use', () => {
    expect(ids('inequalities')).toContain('g7-two-step-ineq');
    expect(ids('inequality')).toContain('g7-two-step-ineq');
    expect(ids('Parabola')).toContain('a1-vertex');
    expect(ids('slope')).toContain('g8-slope');
    expect(ids('pythagorean')).toContain('g8-pythagorean');
    expect(ids('reflection')).toContain('g8-transformations');
  });
  it('finds a skill through its world name', () => {
    expect(ids('line lab').length).toBeGreaterThan(2);
  });
  it('only has keywords for real skills', () => {
    for (const id of Object.keys(KEYWORDS)) expect(SKILL_BY_ID[id], id).toBeTruthy();
  });
  it('returns nothing for an empty query', () => {
    expect(ids('  ')).toEqual([]);
  });
});

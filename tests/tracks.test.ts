// The MVWSD course levels (see docs/MVWSD-levels.md for the sources).
import { describe, it, expect } from 'vitest';
import { ALL_SKILLS, SKILL_BY_ID, TRACKS, TRACK_ORDER, roleFor, unitsFor, searchWorlds, Track } from '../src/skills';

const core = (t: Track) => ALL_SKILLS.filter((s) => roleFor(t, s) === 'core').map((s) => s.id);
const role = (t: Track, id: string) => roleFor(t, SKILL_BY_ID[id]);

describe('MVWSD course levels', () => {
  it('has every level, in order', () => {
    expect(TRACK_ORDER).toEqual(['6.1', '6.2', '7.0', '7.1', '7.2', '8.0', '8.1', '8.2', 'AB']);
    for (const t of TRACK_ORDER) expect(TRACKS[t].name).toBeTruthy();
  });
  it('every skill id named in a course exists', () => {
    for (const t of TRACK_ORDER)
      for (const sel of [...TRACKS[t].core, ...TRACKS[t].stretch, ...TRACKS[t].review])
        if (sel.length > 2) expect(SKILL_BY_ID[sel], `${t}: ${sel}`).toBeDefined();
  });
  it('every course has a real class to practice', () => {
    for (const t of TRACK_ORDER) expect(core(t).length, t).toBeGreaterThanOrEqual(12);
  });
  it('6.1 is grade 6 with a first look at grade 7; 6.2 is grades 6 and 7', () => {
    expect(role('6.1', 'g6-ratios')).toBe('core');
    expect(role('6.1', 'g7-add-sub')).toBe('stretch');
    expect(role('6.1', 'g7-probability')).toBe('challenge');
    expect(role('6.2', 'g7-probability')).toBe('core');
    expect(role('6.2', 'g8-slope')).toBe('challenge');
  });
  it('7.1 adds Grade 8 Modules 2 and 3 to grade 7; 8.1 covers the rest of grade 8 and Algebra 1', () => {
    for (const id of ['g8-transformations', 'g8-triangle-angles', 'g8-pythagorean']) {
      expect(role('7.1', id)).toBe('core');
      expect(role('7.0', id)).toBe('challenge');
    }
    expect(role('7.1', 'g8-slope')).toBe('challenge');
    expect(role('8.1', 'g8-slope')).toBe('core');
    expect(role('8.1', 'g8-transformations')).toBe('review');
    expect(role('8.1', 'a1-quad-formula')).toBe('core');
    expect(role('8.1', 'hs-congruence')).toBe('challenge');
  });
  it('7.2 is grade 8 plus Algebra 1 Modules 1 to 3; 8.2 finishes Algebra 1 and adds Geometry', () => {
    expect(role('7.2', 'g8-systems')).toBe('core');
    expect(role('7.2', 'a1-exponential')).toBe('core');
    expect(role('7.2', 'a1-quad-formula')).toBe('challenge');
    expect(role('8.2', 'a1-quad-formula')).toBe('core');
    expect(role('8.2', 'hs-congruence')).toBe('core');
    expect(role('8.2', 'hs-unit-circle')).toBe('stretch');
  });
  it('Above & Beyond is high school math', () => {
    expect(role('AB', 'hs-logs')).toBe('core');
    expect(role('AB', 'hs-unit-circle')).toBe('core');
    expect(role('AB', 'g8-slope')).toBe('review');
  });
  it('world search finds worlds by name, subtitle or a skill inside', () => {
    const units = unitsFor('6.1');
    expect(searchWorlds('', units).length).toBe(units.length);
    expect(searchWorlds('trig', units).map((u) => u.name)).toContain('Trig Temple: Trigonometry');
    expect(searchWorlds('parabola', units).map((u) => u.name)).toContain('Quadratic Quest: Quadratics & Radicals');
    expect(searchWorlds('zzzz', units)).toEqual([]);
  });
});
